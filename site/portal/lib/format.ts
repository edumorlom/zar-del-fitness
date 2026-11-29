import { GYM_TIME_ZONE } from "../../lib/gym-time.ts";
import { capitalize, locales, type Lang } from "../../lib/i18n.ts";

import { daysBetween, gymTime, parseDay } from "./calendar.ts";

// Railway corre en UTC; todas las fechas y horas del portal son locales al gimnasio.
const iso = new Intl.DateTimeFormat("en-CA", { timeZone: GYM_TIME_ZONE });
const local = new Intl.DateTimeFormat("sv-SE", { timeZone: GYM_TIME_ZONE, dateStyle: "short", timeStyle: "short" });
const long = (lang: Lang) => new Intl.DateTimeFormat(locales[lang].intl, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: GYM_TIME_ZONE });

export const todayISO = () => iso.format(new Date());

export const daysUntil = (date: string) => daysBetween(todayISO(), date);

export const longDate = (date: string, lang: Lang = "es") => {
  const s = long(lang).format(new Date(`${date}T00:00:00Z`));
  return lang === "en" ? s : capitalize(s).replace(",", "");
};

export const shortDate = (date: string) => date.split("-").reverse().join("/");

export const num = (n: number, digits = 1, lang: Lang = "es") =>
  n.toLocaleString(locales[lang].intl, { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const toLocalInput = (d: Date) => local.format(d).replace(" ", "T");

export const fromLocalInput = (v: string) => {
  const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) && parseDay(v.slice(0, 10)) ? gymTime(v.slice(0, 10), v.slice(11)) : null;
  // El viaje de ida y vuelta descarta lo que Date acomoda solo: el 31 de febrero, las 24:00.
  return d && !Number.isNaN(d.getTime()) && toLocalInput(d) === v ? d : null;
};

export const dateOf = (d: Date) => iso.format(d);

export const timeOf = (d: Date) => time.format(d);

export const longDateTime = (d: Date) => `${longDate(dateOf(d))} a las ${timeOf(d)} h`;

/** El número para wa.me: los de acá se guardan sin país ("1161250214", "011…") y WhatsApp los quiere con 549. */
export function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (d.length === 10) return `549${d}`;
  if (d.length === 12 && d.startsWith("54") && !d.startsWith("549")) return `549${d.slice(2)}`;
  return d; // ya trae 549 o es de afuera
}

export const monthYear = (date: string, lang: Lang = "es") =>
  new Intl.DateTimeFormat(locales[lang].intl, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export const days = (n: number, lang: Lang = "es") =>
  `${n} ${Math.abs(n) === 1 ? (lang === "en" ? "day" : "día") : lang === "en" ? "days" : "días"}`;
