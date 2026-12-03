import { GYM_TIME_ZONE } from "../../lib/gym-time.ts";
import { portalUrl } from "../../lib/site-address.ts";
import { addMonths } from "./calendar.ts";
import { buttonRow, greeting, heroRow, image, page, textRow } from "./email-layout.ts";
import { niceDate, statsRow } from "./email-checkin.ts";

const REMINDER_MONTHS = 2;
const PREVIOUS_REMINDER_MONTHS = 1;
const REMINDER_HOURS = { from: 9, to: 21 };

const REMINDER_SUBJECT = "Es hora de tu nueva evaluación";
const REMINDER_IMAGES = [image("hero", "recordatorio-hero.jpg"), image("boton", "recordatorio-boton.png")];

type ReminderEmail = {
  name: string;
  today: string;
  /** La última evaluación. Las del portal anterior traen sólo el peso (o nada), sin % graso ni la anterior. */
  last: { date: string; weight: number | null; fat: number | null };
  prev: { date: string; weight: number; fat: number } | null;
  /** Si la última es del portal anterior: sin la anterior, no dice "Tu primera evaluación". */
  legacy: boolean;
};

const hourIn = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: GYM_TIME_ZONE });

export function inSendingHours(now: Date) {
  const h = Number(hourIn.format(now));
  return h >= REMINDER_HOURS.from && h < REMINDER_HOURS.to;
}

type ReminderCandidate = {
  /** La fecha de la última evaluación (la del portal o, si no hay, la del portal anterior). */
  last: string | null;
  reminded: string | null;
  nextControl: Date | null;
  booked: boolean;
};

export function reminderDue(c: ReminderCandidate, today: string, now: Date) {
  if (!c.last || c.booked || (c.nextControl && c.nextControl > now)) return null;
  const due = addMonths(c.last, REMINDER_MONTHS);
  // Los recordatorios enviados con el plazo anterior también cuentan para esta evaluación.
  if (due > today || (c.reminded && c.reminded >= addMonths(c.last, PREVIOUS_REMINDER_MONTHS))) return null;
  return due;
}

export function elapsed(date: string, today: string) {
  let months = 0;
  while (addMonths(date, months + 1) <= today) months++;
  if (months >= 12) {
    const years = Math.floor(months / 12);
    return years === 1 ? "Ya pasó más de un año" : `Ya pasaron más de ${years} años`;
  }
  const more = addMonths(date, months) === today ? "" : "más de ";
  return months <= 1 ? `Ya pasó ${more}un mes` : `Ya pasaron ${more}${months} meses`;
}

export function renderReminderEmail(e: ReminderEmail) {
  const date = niceDate(e.last.date, e.today);
  const since = e.prev ? niceDate(e.prev.date, e.last.date) : undefined;
  const stats = statsRow(e.last, e.prev, since, e.legacy ? "" : "Tu primera evaluación");
  const rows =
    heroRow("Zar del Fitness. Es hora de tu nueva evaluación.") +
    textRow(
      `${greeting(e.name)} ${elapsed(e.last.date, e.today)} desde tu última evaluación, el ${date}. Es momento de hacer la próxima: así vemos cómo venís y ajustamos tu entrenamiento y tu alimentación.${stats ? " Estos fueron tus números:" : ""}`
    ) +
    stats +
    textRow("Pedí tu turno de control desde Mi Portal y elegí el horario que te quede mejor.", stats ? 32 : 24) +
    buttonRow(`${portalUrl}/turno`, "Pedir mi turno", 216);
  return {
    subject: REMINDER_SUBJECT,
    html: page({
      title: REMINDER_SUBJECT,
      preheader: `${elapsed(e.last.date, e.today)} desde tu última evaluación. Pedí tu turno desde Mi Portal.`,
      rows,
      help: "¿Preferís coordinarlo por WhatsApp? Escribinos.",
    }),
    attachments: REMINDER_IMAGES,
  };
}
