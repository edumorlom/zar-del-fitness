import { addDays, gymTime } from "./calendar.ts";
import { dateOf } from "./format.ts";
import { WEEKDAYS_ES } from "../../lib/i18n.ts";

export type Interval = { start: Date; end: Date };
type Hours = { days: number[]; windows: { from: string; to: string }[] };

export const SLOT_MINUTES = 30;
export const DAYS_AHEAD = 30;
export const MAX_DAILY_APPOINTMENTS = 5;
export const BAD_DAY = `Ese día no se puede pedir: elegí un viernes entre mañana y los próximos ${DAYS_AHEAD} días.`;
export const ONLY_FRIDAYS = "Los turnos se agendan únicamente los viernes.";
export const DAILY_LIMIT_MESSAGE = `Ese viernes ya tiene ${MAX_DAILY_APPOINTMENTS} turnos: elegí otro.`;
/** No se pide para dentro de menos de 12 horas: el turno lo tiene que confirmar alguien. */
const MIN_HOURS_AHEAD = 12;

export const hoursFrom = (h: { dias: string[]; turnos: { abre: string; cierra: string }[] }): Hours => ({
  days: h.dias.map((d) => WEEKDAYS_ES.indexOf(d)).filter((d) => d === 5),
  windows: h.turnos.map((t) => ({ from: t.abre, to: t.cierra })),
});

const weekday = (date: string) => gymTime(date, "12:00").getUTCDay();

export function daySlots(date: string, hours: Hours): Interval[] {
  if (!hours.days.includes(weekday(date))) return [];
  const slots: Interval[] = [];
  for (const w of hours.windows) {
    const close = gymTime(date, w.to).getTime();
    for (let t = gymTime(date, w.from).getTime(); t + SLOT_MINUTES * 60_000 <= close; t += SLOT_MINUTES * 60_000)
      slots.push({ start: new Date(t), end: new Date(t + SLOT_MINUTES * 60_000) });
  }
  return slots;
}

export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

export type SlotPolicy = "customer" | "coach" | "adminMove";
const earliestRequest = (now: Date) => now.getTime() + MIN_HOURS_AHEAD * 3_600_000;

export function slotTimeError(start: Date, hours: Hours, now: Date, policy: SlotPolicy) {
  if (!Number.isFinite(start.getTime())) return "invalid";
  if (policy === "adminMove") return start > now ? null : "past";
  const day = dateOf(start);
  const slots = daySlots(day, hours);
  if (!slots.length) return "friday";
  if (policy === "customer" && !bookableDays(dateOf(now), hours).includes(day)) return "window";
  if (start.getTime() < earliestRequest(now) || !slots.some((s) => s.start.getTime() === start.getTime())) return "occupied";
  return null;
}

// Un turno que cruza la medianoche consume el cupo del día en que empieza.
export const dayIsFull = (day: string, appointments: Interval[]) =>
  appointments.filter((a) => dateOf(a.start) === day).length >= MAX_DAILY_APPOINTMENTS;

/** Los tramos libres: hasta 5 turnos del portal por día; Google sólo bloquea horarios, no consume cupo. */
export function freeSlots(date: string, hours: Hours, appointments: Interval[], calendar: Interval[], now: Date): Interval[] {
  if (dayIsFull(date, appointments)) return [];
  const taken = [...appointments, ...calendar];
  const earliest = earliestRequest(now);
  return daySlots(date, hours).filter((s) => s.start.getTime() >= earliest && !taken.some((t) => overlaps(s, t)));
}

export function bookableDays(today: string, hours: Hours): string[] {
  const out: string[] = [];
  for (let i = 1; i <= DAYS_AHEAD; i++) {
    const d = addDays(today, i);
    if (hours.days.includes(weekday(d))) out.push(d);
  }
  return out;
}

export function monthGrid(month: string): string[] {
  const first = new Date(`${month}-01T12:00:00Z`);
  const start = first.getTime() - ((first.getUTCDay() + 6) % 7) * 86_400_000;
  return Array.from({ length: 42 }, (_, i) => new Date(start + i * 86_400_000).toISOString().slice(0, 10));
}

export function shiftMonth(month: string, by: number) {
  const d = new Date(`${month}-15T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}
