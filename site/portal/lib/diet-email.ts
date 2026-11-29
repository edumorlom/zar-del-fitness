import { portalUrl } from "../../lib/site-address.ts";
import type { DietFields } from "./clients.ts";
import { ANTON, bandRow, box, buttonRow, esc, greeting, heroRow, image, page, smallLabel, textRow } from "./email-layout.ts";
import { mealsTable } from "./email-checkin.ts";

const DIET_SUBJECT = "Tu nuevo plan de alimentación";
const DIET_IMAGES = [image("hero", "dieta-hero.jpg"), image("boton", "dieta-boton.png")];

type DietEmail = { name: string; diet: DietFields };

const goalRow = (goal: string) =>
  bandRow(box(`${smallLabel("Tu objetivo")}<div class="nc" style="padding-top:6px;${ANTON};font-size:30px;line-height:38px;color:#e7c152;text-transform:uppercase">${esc(goal)}</div>`));

export function renderDietEmail(e: DietEmail) {
  const meals = mealsTable(e.diet);
  const rows =
    heroRow("Zar del Fitness. Tu nuevo plan de alimentación.") +
    textRow(`${greeting(e.name)} Te armamos un nuevo plan de alimentación. Acá lo tenés completo, y siempre a mano en Mi Portal.`) +
    (e.diet.goal ? goalRow(e.diet.goal) : "") +
    (meals ? `<tr><td class="p" style="padding:32px 40px 0">${box(meals)}</td></tr>\n` : "") +
    buttonRow(`${portalUrl}/mi-progreso#alimentacion`, "Ver mi plan", 185);
  const html = page({
    title: DIET_SUBJECT,
    preheader: "Tu plan de alimentación cambió: acá lo tenés completo.",
    rows,
    help: "¿Dudas sobre tu plan? Escribinos por WhatsApp.",
  });
  return { html, subject: DIET_SUBJECT, attachments: DIET_IMAGES };
}
