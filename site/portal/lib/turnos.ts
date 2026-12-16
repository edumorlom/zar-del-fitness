import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { after } from "next/server";
import horarios from "@db/horarios.json";
import { pick, type Lang } from "@/lib/i18n";
import { canManage, type Scope } from "./access";
import { reservesSlot } from "./appointment-status";
import { getAppointment, openAppointments, takenIntervals, type Appointment } from "./appointment-data";
import { renderConfirmedEmail, renderRequestEmail } from "./appointment-emails";
import { addDays, gymTime } from "./calendar";
import { syncCalendarEvent } from "./calendar-sync";
import { db, isRowId, tx } from "./db";
import { dateOf, longDate, longDateTime, timeOf, todayISO } from "./format";
import { busy, CALENDAR_OWNER, calendarConflict, deliverCalendarEvent } from "./google";
import { sendMail } from "./mail";
import { BAD_DAY, bookableDays, DAILY_LIMIT_MESSAGE, DAYS_AHEAD, dayIsFull, daySlots, freeSlots, hoursFrom, ONLY_FRIDAYS, overlaps, SLOT_MINUTES, slotTimeError, type SlotPolicy } from "./slots";

const hours = hoursFrom(horarios);
export const bookableDaysFrom = (today = todayISO()) => bookableDays(today, hours);
export const isBookableDay = (day: string) => bookableDaysFrom().includes(day);

const errors = {
  invalid: ["Elegí un horario.", "Pick a time."],
  past: ["Elegí un horario futuro.", "Pick a future time."],
  friday: [ONLY_FRIDAYS, "Check-ins are booked on Fridays only."],
  window: [BAD_DAY, `Pick a Friday between tomorrow and the next ${DAYS_AHEAD} days.`],
  full: [DAILY_LIMIT_MESSAGE, "That Friday is fully booked: pick another one."],
  occupied: ["Ese horario ya no está libre: elegí otro.", "That time is no longer free: pick another one."],
  conflict: ["Ese horario ya está tomado: elegí otro.", "That time is already taken: pick another one."],
  booked: ["Ya tenés un turno pedido. Si querés otro horario, cancelalo primero.", "You already have a booking. To pick another time, cancel it first."],
  gone: ["Ese turno ya no está.", "That booking no longer exists."],
} as const;
type BookingError = keyof typeof errors;
type Result = { ok: boolean; mensaje: string };
const fail = (code: BookingError, lang: Lang = "es"): Result => ({ ok: false, mensaje: errors[code][lang === "en" ? 1 : 0] });

const dayWindow = (day: string) => ({ from: gymTime(day, "00:00"), to: gymTime(addDays(day, 1), "00:00") });

export async function availableSlots(day: string) {
  if (!daySlots(day, hours).length) return [];
  const { from, to } = dayWindow(day);
  const appointments = await takenIntervals(from, to);
  if (dayIsFull(day, appointments)) return [];
  return freeSlots(day, hours, appointments, (await busy(from, to)) ?? [], new Date());
}

// Nunca esperar a Clerk ni a Google dentro de una transacción. Al volver, verificar de nuevo el
// turno y los límites locales, esta vez bajo los bloqueos de cliente y día.
async function preflight(start: Date, current: Appointment | null, policy: SlotPolicy): Promise<BookingError | null> {
  const error = slotTimeError(start, hours, new Date(), policy);
  if (error) return error;
  return await calendarConflict({ start, end: slotEnd(start) }, current?.google_event_id ?? null) ? "occupied" : null;
}

function unchanged(a: Appointment, before: Appointment) {
  return a.id === before.id && a.starts_at.getTime() === before.starts_at.getTime()
    && a.ends_at.getTime() === before.ends_at.getTime() && a.status === before.status
    && a.google_event_id === before.google_event_id;
}

function scheduleSync(eventId: string | null) {
  if (eventId) after(async () => { await syncCalendarEvent(eventId, deliverCalendarEvent); });
}

async function slotError(connection: PoolClient, start: Date, current: Appointment | null, policy: SlotPolicy): Promise<BookingError | null> {
  const timeError = slotTimeError(start, hours, new Date(), policy);
  if (timeError) return timeError;
  const day = dateOf(start);
  const end = slotEnd(start);
  // Después del bloqueo del cliente, las fechas que ocupa el turno se bloquean en orden.
  for (const date of new Set([day, dateOf(new Date(end.getTime() - 1))])) {
    await connection.query("select pg_advisory_xact_lock(1937076076, $1::int)", [Number(date.replaceAll("-", ""))]);
  }
  const { from, to } = policy === "adminMove" ? { from: start, to: end } : dayWindow(day);
  const appointments = await takenIntervals(from, to, current?.id ?? null, connection);
  if (policy !== "adminMove" && dayIsFull(day, appointments)) return "full";
  const slot = { start, end };
  if (appointments.some((a) => overlaps(a, slot))) return "occupied";
  return null;
}

function withClient(clientId: number, change: (connection: PoolClient) => Promise<Result>, lang: Lang = "es") {
  return tx(async (connection) => {
    const { rowCount } = await connection.query("select id from users where id = $1 for no key update", [clientId]);
    if (!rowCount) return fail("gone", lang);
    return change(connection);
  }).catch((error: unknown) => {
    if ((error as { code?: string }).code === "23505") return fail("conflict", lang);
    throw error;
  });
}

const slotEnd = (start: Date) => new Date(start.getTime() + SLOT_MINUTES * 60_000);

export async function requestSlot(clientId: number, start: Date, lang: Lang = "es"): Promise<Result> {
  if ((await openAppointments(clientId)).length) return fail("booked", lang);
  const conflict = await preflight(start, null, "customer");
  if (conflict) return fail(conflict, lang);
  const result = await withClient(clientId, async (connection) => {
    if ((await openAppointments(clientId, connection)).length) return fail("booked", lang);
    const error = await slotError(connection, start, null, "customer");
    if (error) return fail(error, lang);
    await connection.query(
      "insert into appointments (client_id, starts_at, ends_at, created_by) values ($1, $2, $3, $1)",
      [clientId, start, slotEnd(start)]
    );
    return { ok: true, mensaje: pick(lang)(
      `Pedido: ${longDateTime(start)}. Te avisamos cuando esté confirmado.`,
      `Requested: ${longDate(dateOf(start), "en")} at ${timeOf(start)}. We'll let you know once it's confirmed.`
    ) };
  }, lang);
  if (result.ok) mailRequest(clientId, start);
  return result;
}

function mailRequest(clientId: number, start: Date) {
  after(async () => {
    const { rows } = await db.query<{ name: string; email: string | null; phone: string | null; coach: string | null }>(
      "select u.name, u.email, u.phone, c.name as coach from users u left join users c on c.id = u.coach_id where u.id = $1", [clientId]
    );
    if (rows[0]) await sendMail({ to: CALENDAR_OWNER, ...renderRequestEmail({ ...rows[0], start }) });
  });
}

function mailConfirmed(clientId: number, start: Date, requested: Date | null) {
  after(async () => {
    const { rows: [recipient] } = await db.query<{ name: string; email: string }>(
      "select name, email from users where id = $1 and active and email is not null", [clientId]
    );
    if (recipient?.email) await sendMail({ to: recipient.email, ...renderConfirmedEmail({ name: recipient.name, start, requested }) });
  });
}

async function clearControl(connection: PoolClient, a: Appointment) {
  await connection.query("update users set next_control_at = null where id = $1 and next_control_at = $2", [a.client_id, a.starts_at]);
}

async function cancel(connection: PoolClient, a: Appointment, by: number) {
  await connection.query("update appointments set status = 'cancelled', decided_by = $2 where id = $1", [a.id, by]);
  await clearControl(connection, a);
}

export async function cancelSlot(clientId: number): Promise<Result> {
  let eventId: string | null = null;
  const result = await withClient(clientId, async (connection) => {
    const [a] = await openAppointments(clientId, connection);
    if (!a) return { ok: false, mensaje: "No tenés turnos pedidos ni confirmados." };
    await cancel(connection, a, clientId);
    eventId = a.google_event_id;
    return { ok: true, mensaje: `Cancelado tu turno del ${longDateTime(a.starts_at)}.` };
  });
  if (result.ok) scheduleSync(eventId);
  return result;
}

export async function moveSlot(clientId: number, start: Date): Promise<Result> {
  const [before] = await openAppointments(clientId);
  if (!before) return { ok: false, mensaje: "No tenés un turno para mover: pedí uno nuevo." };
  if (before.starts_at.getTime() === start.getTime()) return { ok: false, mensaje: "Tu turno ya es en ese horario." };
  const conflict = await preflight(start, before, "customer");
  if (conflict) return fail(conflict);
  const result = await withClient(clientId, async (connection) => {
    const [a] = await openAppointments(clientId, connection);
    if (!a || !unchanged(a, before)) return fail("gone");
    const error = await slotError(connection, start, a, "customer");
    if (error) return fail(error);
    await connection.query(
      `update appointments set starts_at = $2, ends_at = $3, status = 'requested',
              google_event_id = null, requested_at = null, decided_by = null where id = $1`,
      [a.id, start, slotEnd(start)]
    );
    await clearControl(connection, a);
    return { ok: true, mensaje: `Movido: ${longDateTime(start)}. Queda pedido hasta que el Zar lo confirme.` };
  });
  if (result.ok) {
    scheduleSync(before.google_event_id);
    mailRequest(clientId, start);
  }
  return result;
}

type Decision = { kind: "confirm" | "cancel" | "reject" } | { kind: "move"; start: Date };

export async function decideAppointment(viewer: { id: number; scopes: Scope[] }, id: number, decision: Decision, lang: Lang = "es"): Promise<Result> {
  const pendingOnly = decision.kind === "confirm" || decision.kind === "reject";
  const gone = pendingOnly ? { ok: false, mensaje: "Ese pedido ya no está." } : fail("gone", lang);
  if (!isRowId(id)) return gone;
  const before = await getAppointment(id);
  const allowed = (a: Appointment) => reservesSlot(a.status) && (!pendingOnly || a.status === "requested")
    && (canManage(viewer, a) || (decision.kind === "cancel" && viewer.id === a.client_id));
  if (!before || !allowed(before)) return gone;
  const policy = viewer.scopes.includes("admin") ? "adminMove" : "coach";
  if (decision.kind === "move") {
    if (decision.start.getTime() === before.starts_at.getTime()) return { ok: false, mensaje: "Es el mismo horario." };
    const conflict = await preflight(decision.start, before, policy);
    if (conflict) return fail(conflict);
  }
  let afterCommit: (() => void) | undefined;
  const result = await withClient(before.client_id, async (connection) => {
    const a = await getAppointment(id, connection);
    if (!a || !unchanged(a, before) || !allowed(a)) return gone;
    if (decision.kind === "cancel") {
      await cancel(connection, a, viewer.id);
      afterCommit = () => scheduleSync(a.google_event_id);
      return { ok: true, mensaje: pick(lang)("Turno cancelado.", "Booking cancelled.") };
    }
    if (decision.kind === "reject") {
      await connection.query("update appointments set status = 'rejected', decided_by = $2 where id = $1", [id, viewer.id]);
      return { ok: true, mensaje: "Pedido rechazado." };
    }
    const moved = decision.kind === "move";
    const start = decision.kind === "move" ? decision.start : a.starts_at;
    if (moved) {
      const error = await slotError(connection, start, a, policy);
      if (error) return fail(error);
    }
    const end = moved ? slotEnd(start) : a.ends_at;
    const requested = a.requested_at ?? (moved ? a.starts_at : null);
    const eventId = a.google_event_id ?? randomUUID().replaceAll("-", "");
    await connection.query(
      `update appointments set starts_at = $2, ends_at = $3, status = 'confirmed',
              google_event_id = $4, decided_by = $5, requested_at = $6 where id = $1`, [id, start, end, eventId, viewer.id, requested]
    );
    await connection.query("update users set next_control_at = $2 where id = $1", [a.client_id, start]);
    afterCommit = () => {
      scheduleSync(eventId);
      mailConfirmed(a.client_id, start, requested);
    };
    return { ok: true, mensaje: moved ? `Movido al ${longDateTime(start)} y confirmado.` : "Confirmado. Se sincronizará con Google Calendar." };
  }, lang);
  if (result.ok) afterCommit?.();
  return result;
}
