import "server-only";
import type { PoolClient } from "pg";
import { db } from "./db.ts";
import type { Scope } from "./access.ts";
import { RESERVES_SLOT, type AppointmentStatus } from "./appointment-status.ts";

type Connection = Pick<PoolClient, "query">;

export type Appointment = {
  id: number;
  client_id: number;
  starts_at: Date;
  ends_at: Date;
  status: AppointmentStatus;
  requested_at: Date | null;
  google_event_id: string | null;
  calendar_retry: boolean;
  client_name: string;
  client_email: string | null;
  coach_id: number | null;
  coach_name: string | null;
};

const APPT = `select a.id, a.client_id, a.starts_at, a.ends_at, a.status, a.requested_at, a.google_event_id,
                     exists (select 1 from calendar_sync s where s.event_id = a.google_event_id and s.attempts > 0) as calendar_retry,
                     u.name as client_name, u.email as client_email, u.coach_id, c.name as coach_name
              from appointments a join users u on u.id = a.client_id left join users c on c.id = u.coach_id`;

export const OPEN_APPOINTMENT = `a.${RESERVES_SLOT} and a.ends_at > now()`;

export async function openAppointments(clientId: number, connection: Connection = db) {
  const { rows } = await connection.query<Appointment>(
    `${APPT} where a.client_id = $1 and ${OPEN_APPOINTMENT} order by a.starts_at`, [clientId]
  );
  return rows;
}

export async function getAppointment(id: number, connection: Connection = db) {
  const { rows } = await connection.query<Appointment>(`${APPT} where a.id = $1`, [id]);
  return rows[0] ?? null;
}

export async function listAppointments(viewer: { id: number; scopes: Scope[] }, from: Date, to: Date) {
  const { rows } = await db.query<Appointment>(
    `${APPT} where a.${RESERVES_SLOT} and a.starts_at < $2 and a.ends_at > $1
       and ($3::int is null or u.coach_id = $3)
     order by a.starts_at`,
    [from, to, viewer.scopes.includes("admin") ? null : viewer.id]
  );
  return rows;
}

export async function pendingRequests(viewer: { id: number; scopes: Scope[] }) {
  const { rows } = await db.query<Appointment>(
    `${APPT} where a.status = 'requested' and a.ends_at > now() and ($1::int is null or u.coach_id = $1)
     order by a.starts_at`,
    [viewer.scopes.includes("admin") ? null : viewer.id]
  );
  return rows;
}

export async function takenIntervals(from: Date, to: Date, exceptId: number | null = null, connection: Connection = db) {
  const { rows } = await connection.query<{ start: Date; end: Date }>(
    `select starts_at as start, ends_at as "end" from appointments
     where ${RESERVES_SLOT} and starts_at < $2 and ends_at > $1 and ($3::int is null or id <> $3)`,
    [from, to, exceptId]
  );
  return rows;
}
