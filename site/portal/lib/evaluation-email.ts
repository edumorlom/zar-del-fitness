import { portalUrl } from "../../lib/site-address.ts";
import { box, buttonRow, esc, F, greeting, heading, heroRow, image, page, textRow } from "./email-layout.ts";
import { mealsTable, niceDate, statsRow } from "./email-checkin.ts";
import type { DietFields } from "./clients.ts";

type EvaluationEmail = {
  name: string;
  date: string;
  weight: number;
  fat: number;
  prev: { date: string; weight: number; fat: number } | null;
  diet: DietFields | null;
};

const SUBJECT = "Tu evaluación ya está disponible";
const IMAGES = [image("hero", "evaluacion-hero.jpg"), image("boton", "evaluacion-boton.png")];

function dietRows(diet: DietFields) {
  const goal = diet.goal
    ? `<div style="padding-top:8px;${F};font-size:15px;line-height:25px;color:#a3a3a3">Objetivo: <strong style="color:#e7c152">${esc(diet.goal)}</strong></div>`
    : "";
  const meals = mealsTable(diet);
  return (
    `<tr><td class="p" style="padding:56px 40px 24px">${box(`${heading("Tu plan de alimentación")}${goal}`)}</td></tr>\n` +
    (meals ? `<tr><td class="p" style="padding:0 40px 8px">${box(meals)}</td></tr>\n` : "")
  );
}

export function renderEvaluationEmail(e: EvaluationEmail) {
  const date = niceDate(e.date);
  const since = e.prev ? niceDate(e.prev.date, e.date) : undefined;
  const hasDiet = Boolean(e.diet && Object.values(e.diet).some(Boolean));
  const rows =
    heroRow("Zar del Fitness. Tu evaluación ya está lista.") +
    textRow(
      `${greeting(e.name)} Ya está cargada tu evaluación del ${date}. En Mi Portal vas a ver tus medidas y cómo venís evolucionando.${hasDiet ? " Abajo te dejamos tu plan de alimentación." : ""}`
    ) +
    statsRow(e, e.prev, since) +
    buttonRow(`${portalUrl}/mi-progreso`, "Ver mi evaluación", 250) +
    (hasDiet ? dietRows(e.diet!) : "");
  const html = page({ title: SUBJECT, preheader: `Tu evaluación del ${date} ya está en Mi Portal.`, rows, help: "¿Dudas sobre tu evaluación? Escribinos por WhatsApp." });
  return { html, subject: SUBJECT, attachments: IMAGES };
}
