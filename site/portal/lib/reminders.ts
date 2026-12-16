import "server-only";
import { db } from "./db.ts";
import { sendMail } from "./mail.ts";
import { OPEN_APPOINTMENT } from "./appointment-data.ts";
import { isEmail } from "./form.ts";
import { todayISO } from "./format.ts";
import { inSendingHours, reminderDue, renderReminderEmail } from "./reminder-email.ts";

// El recordatorio de la evaluación (reminder-email.ts), automático: el servidor se fija una vez por hora (y al arrancar)
// a qué cliente activo se le cumplieron dos meses desde su última evaluación y le manda el correo, de 9 a 21 h. Cada envío se
// anota en users.evaluation_reminder_on antes de mandarlo, en la misma consulta que se fija que no se haya mandado: si
// durante un despliegue corren dos servidores, le llega uno solo. Si Resend no lo acepta, se borra la marca y se vuelve a
// intentar a la hora siguiente.

const EVERY_MS = 60 * 60 * 1000;

type Candidate = {
  id: number;
  email: string | null;
  reminded: string | null;
  next_control_at: Date | null;
  booked: boolean;
  last_id: number;
  last_date: string;
};

type Measurements = {
  name: string;
  weight_kg: number;
  body_fat_pct: number;
  prev_date: string | null;
  prev_weight: number | null;
  prev_fat: number | null;
};

const booked = `exists (select from appointments a where a.client_id = u.id and ${OPEN_APPOINTMENT})`;
const eligible = `'user' = any(u.scopes) and u.active and u.email is not null
  and (u.next_control_at is null or u.next_control_at <= now())`;

export async function sendEvaluationReminders() {
  const now = new Date();
  const today = todayISO();
  const { rows } = await db.query<Candidate>(
    `select u.id, u.email, u.evaluation_reminder_on as reminded, u.next_control_at, ${booked} as booked,
            l.id as last_id, l.date as last_date
     from users u
     join lateral (select id, date from checkins where client_id = u.id order by date desc, id desc limit 1) l on true
     where ${eligible} and (u.evaluation_reminder_on is null or u.evaluation_reminder_on <= l.date)`
  );

  let sent = 0;
  for (const r of rows) {
    const due = reminderDue({ last: r.last_date, reminded: r.reminded, nextControl: r.next_control_at, booked: r.booked }, today, now);
    if (!due || !isEmail(r.email)) continue;
    // Volver a comprobar la ficha al reservar el envío. Sólo leer las medidas de quien lo va a recibir.
    const { rows: [m] } = await db.query<Measurements>(
      `with claimed as (
         update users u set evaluation_reminder_on = $2
         where u.id = $1 and u.evaluation_reminder_on is not distinct from $3::date
           and u.email = $4 and ${eligible} and not ${booked}
           and (select (id, date) = ($5::int, $6::date) from checkins
                where client_id = u.id order by date desc, id desc limit 1)
         returning u.id, u.name
       )
       select c.name, l.weight_kg, l.body_fat_pct, p.date as prev_date, p.weight_kg as prev_weight, p.body_fat_pct as prev_fat
       from claimed c join checkins l on l.id = $5
       left join lateral (select date, weight_kg, body_fat_pct from checkins
                          where client_id = c.id and (date, id) < (l.date, l.id) order by date desc, id desc limit 1) p on true`,
      [r.id, today, r.reminded, r.email, r.last_id, r.last_date]
    );
    if (!m) continue;
    const mail = renderReminderEmail({
      name: m.name,
      today,
      last: { date: r.last_date, weight: m.weight_kg, fat: m.body_fat_pct },
      prev: m.prev_date ? { date: m.prev_date, weight: m.prev_weight!, fat: m.prev_fat! } : null,
    });
    if (await sendMail({ to: r.email, ...mail })) {
      sent++;
    } else {
      await db.query("update users set evaluation_reminder_on = $3 where id = $1 and evaluation_reminder_on = $2", [r.id, today, r.reminded]);
    }
  }
  if (sent) console.log(`Recordatorios de evaluación: ${sent} enviado${sent === 1 ? "" : "s"}.`);
  return sent;
}

export function startEvaluationReminders() {
  const g = globalThis as unknown as { evaluationReminders?: NodeJS.Timeout };
  if (g.evaluationReminders) return;
  let running = false;
  const tick = async () => {
    if (running || !inSendingHours(new Date())) return;
    running = true;
    try {
      await sendEvaluationReminders();
    } catch (err) {
      console.error("No se pudieron mandar los recordatorios de evaluación:", err);
    } finally {
      running = false;
    }
  };
  g.evaluationReminders = setInterval(tick, EVERY_MS);
  g.evaluationReminders.unref();
  void tick();
}
