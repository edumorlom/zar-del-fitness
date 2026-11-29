import { ANTON, bandRow, box, esc, F, smallLabel } from "./email-layout.ts";
import { MEALS, type DietFields } from "./clients.ts";
import { num } from "./format.ts";

const dayMonth = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });
const dayMonthYear = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const niceDate = (date: string, ref = date) =>
  (date.slice(0, 4) === ref.slice(0, 4) ? dayMonth : dayMonthYear).format(new Date(`${date}T00:00:00Z`));

function change(now: number, before: number | undefined, unit: string, since: string | undefined) {
  if (before === undefined || since === undefined) return "Tu primera evaluación";
  const d = Math.round((now - before) * 10) / 10;
  if (d === 0) return `Igual que el ${since}`;
  return `${d > 0 ? "+" : "−"}${num(Math.abs(d))} ${unit} desde el ${since}`;
}

const stat = (label: string, value: string, unit: string, diff: string) =>
  `<td width="50%" valign="top" style="padding:0 12px 0 0">${box(
    `${smallLabel(label)}<div style="padding-top:6px;${ANTON};font-size:40px;line-height:46px;color:#ffffff">${value}<span style="font-size:20px;color:#dcdcdc"> ${unit}</span></div>${diff ? `<div style="padding-top:4px;${F};font-size:14px;line-height:22px;color:#a3a3a3">${diff}</div>` : ""}`
  )}</td>`;

type Numbers = { weight: number | null; fat: number | null };

export function statsRow(now: Numbers, prev: Numbers | null, since: string | undefined, first = "Tu primera evaluación") {
  const diff = (n: number, before: number | null | undefined, unit: string) =>
    prev ? change(n, before ?? undefined, unit, since) : first;
  const stats = [
    now.weight !== null && stat("Peso", num(now.weight), "kg", diff(now.weight, prev?.weight, "kg")),
    now.fat !== null && stat("% graso", num(now.fat), "%", diff(now.fat, prev?.fat, "puntos")),
  ].filter(Boolean);
  if (!stats.length) return "";
  return bandRow(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>\n${stats.join("\n")}\n</tr></table>`);
}

export function mealsTable(diet: DietFields) {
  const meals = MEALS.filter((m) => diet[m.key])
    .map(
      (m) =>
        `<tr><td style="padding:0 0 20px"><div style="${F};font-size:16px;line-height:24px;color:#ffffff;font-weight:700">${m.label}</div><div style="padding-top:4px;${F};font-size:15px;line-height:25px;color:#a3a3a3">${esc(diet[m.key]!).replace(/\r?\n/g, "<br>")}</div></td></tr>`
    )
    .join("");
  return meals ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">${meals}</table>` : "";
}
