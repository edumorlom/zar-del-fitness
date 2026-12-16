import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "./db.ts";

export type CalendarEvent = { start: Date; end: Date; client: string; email: string | null; coach: string | null };
export type Deliver = (id: string, event: CalendarEvent | null, create: boolean) => Promise<boolean>;

type Job = { revision: string; appointment_id: number | null; create_event: boolean };

// El UPDATE se confirma antes de salir a Google. Una réplica caída deja una reserva con vencimiento.
// Los cambios durante el envío aumentan la revisión, sin pisar la reserva del envío en curso.
export async function syncCalendarEvent(id: string, deliver: Deliver): Promise<boolean> {
  const lease = randomUUID();
  const { rows: [job] } = await db.query<Job>(
    `update calendar_sync set lease = $2, lease_until = now() + interval '2 minutes'
     where event_id = $1 and due_at <= now() and (lease_until is null or lease_until < now())
     returning revision, appointment_id, create_event`, [id, lease]
  );
  if (!job) return false;

  const args = [id, lease, job.revision];
  let ok = false;
  try {
    const event = job.appointment_id === null ? null : (await db.query<CalendarEvent>(
      `select a.starts_at as start, a.ends_at as "end", u.name as client, u.email, c.name as coach
       from appointments a join users u on u.id = a.client_id left join users c on c.id = u.coach_id
       where a.id = $1 and a.google_event_id = $2 and a.status = 'confirmed'`,
      [job.appointment_id, id]
    )).rows[0];
    // No crear invitaciones para un turno que ya pasó durante una caída del proveedor.
    ok = event === undefined || (event !== null && event.end <= new Date()) || await deliver(id, event, job.create_event);
  } catch {
    console.warn("No se pudo sincronizar el turno con Google Calendar.");
  }

  if (ok) {
    const { rowCount } = await db.query("delete from calendar_sync where event_id = $1 and lease = $2 and revision = $3", args);
    if (rowCount) return true;
  }
  // Si hubo una edición mientras respondía Google, la versión nueva queda lista para el próximo ciclo.
  await db.query(
    `update calendar_sync set lease = null, lease_until = null,
       attempts = case when revision = $3 then attempts + 1 else 0 end,
       due_at = case when revision = $3 then now() + interval '30 seconds' * power(2, least(attempts, 7)) else now() end
     where event_id = $1 and lease = $2`, args
  );
  return false;
}

export function startCalendarSync(deliver: Deliver) {
  const g = globalThis as unknown as { calendarSync?: NodeJS.Timeout };
  if (g.calendarSync) return;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const { rows } = await db.query<{ event_id: string }>(
        `select event_id from calendar_sync where due_at <= now() and (lease_until is null or lease_until < now())
         order by due_at limit 20`
      );
      for (const { event_id } of rows) await syncCalendarEvent(event_id, deliver);
    } catch {
      console.error("Error al procesar la cola de Google Calendar.");
    } finally {
      running = false;
    }
  };
  g.calendarSync = setInterval(tick, 30_000);
  g.calendarSync.unref();
  void tick();
}
