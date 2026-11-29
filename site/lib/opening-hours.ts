import horarios from "@db/horarios.json";
import { capitalize, fill, WEEKDAYS_ES, type Lang } from "./i18n";
import type { SiteCopy } from "./site-copy";

const list = (items: string[], and: string) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}` : items[0];

// En inglés los días salen de Intl ("Monday"); el 1/1/2023 fue domingo.
const weekdayEn = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });
const dayName = (n: number, lang: Lang) => (lang === "es" ? WEEKDAYS_ES[n] : weekdayEn.format(new Date(Date.UTC(2023, 0, 1 + n))));

const hours = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h + m / 60;
};
const clock = (time: string) => time.replace(/^0/, "");

const duration = (minutes: number) =>
  [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} h`, minutes % 60 && `${minutes % 60} min`]
    .filter(Boolean)
    .join(" ");

const slots = horarios.turnos.map((t) => ({
  from: hours(t.abre),
  to: hours(t.cierra),
  opens: clock(t.abre),
  closes: clock(t.cierra),
  lastEntry: clock(t.ultimoIngreso),
  label: `${clock(t.abre)} – ${clock(t.cierra)}`,
  opens24: t.abre,
  closes24: t.cierra,
}));
const openDays = horarios.dias.map((d) => WEEKDAYS_ES.indexOf(d));

export function openingHours(lang: Lang, t: SiteCopy["horario"]) {
  const names = openDays.map((d) => dayName(d, lang));
  const together = openDays.length > 2 && openDays.every((d, i) => i === 0 || d === openDays[i - 1] + 1);
  const daysText = together
    ? fill(t.desdeHasta, { desde: names[0], hasta: names[names.length - 1] })
    : list(names, t.y);
  const partOfDay = (hour: number) => (hour < 12 ? t.manana : hour < 20 ? t.tarde : t.noche);

  return {
    days: openDays,
    englishDays: openDays.map((day) => dayName(day, "en")),
    daysLabel: capitalize(daysText),
    daysText,
    slots,
    slotsText: list(slots.map((s) => fill(t.desdeHasta, { desde: s.opens, hasta: s.closes })), t.y),
    lastEntries: list(slots.map((s) => `${s.lastEntry} ${partOfDay(s.from)}`), t.y),
    classLength: duration(horarios.minutosPorClase),
    range: {
      from: Math.floor(Math.min(...slots.map((s) => s.from))) - 1,
      to: Math.ceil(Math.max(...slots.map((s) => s.to))) + 1,
    },
  };
}
