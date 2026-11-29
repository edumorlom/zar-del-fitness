import gym from "../../../db/gimnasio.json" with { type: "json" };
import { gymStreet, portalUrl } from "../../lib/site-address.ts";
import { ANTON, bandRow, box, buttonRow, esc, F, greeting, heading, heroRow, image, page, smallLabel, textRow } from "./email-layout.ts";
import { dateOf, longDate, longDateTime, timeOf, waNumber } from "./format.ts";

const when = (d: Date) => longDateTime(d).toLowerCase();

const whenRow = (label: string, d: Date) =>
  bandRow(
    box(
      `${smallLabel(label)}<div style="padding-top:6px;${ANTON};font-size:34px;line-height:42px;color:#ffffff;text-transform:uppercase">${longDate(dateOf(d))}</div><div class="nc" style="${ANTON};font-size:34px;line-height:42px;color:#e7c152">${timeOf(d)} h</div>`
    )
  );

const fact = (label: string, value: string) =>
  `<div style="${F};font-size:15px;line-height:26px;color:#a3a3a3">${label}: <span style="color:#ffffff">${value}</span></div>`;

type RequestEmail = { name: string; email: string | null; phone: string | null; coach: string | null; start: Date };

export function renderRequestEmail(r: RequestEmail) {
  const phone = r.phone && waNumber(r.phone);
  const facts = [
    r.email && fact("Correo", `<a class="nc" href="mailto:${esc(r.email)}" style="color:#e7c152">${esc(r.email)}</a>`),
    r.phone && fact("Teléfono", phone ? `<a class="nc" href="https://wa.me/${phone}" style="color:#e7c152">${esc(r.phone)}</a>` : esc(r.phone)),
    fact("Coach", r.coach ? esc(r.coach) : "sin coach"),
  ].filter(Boolean);
  const rows =
    `<tr><td><img src="cid:logo" width="600" alt="Zar del Fitness" style="display:block;border:0;width:100%;height:auto;font-family:Arial,sans-serif;font-size:22px;line-height:30px;color:#e7c152"></td></tr>\n` +
    `<tr><td class="p" style="padding:16px 40px 0">${box(heading("Nuevo pedido de turno"))}</td></tr>\n` +
    textRow(`<strong style="color:#ffffff">${esc(r.name)}</strong> pidió un turno de control.`, 16) +
    whenRow("Para el", r.start) +
    `<tr><td class="p" style="padding:24px 40px 0">${box(facts.join(""))}</td></tr>\n` +
    textRow("Confirmalo, movelo o rechazalo desde la agenda. Cuando lo confirmes, al cliente le llega un correo.") +
    buttonRow(`${portalUrl}/agenda`, "Ver en la agenda", 238);
  return {
    subject: `Pedido de turno: ${r.name}, ${when(r.start)}`,
    html: page({ title: "Nuevo pedido de turno", preheader: `${esc(r.name)} pidió un turno para el ${when(r.start)}.`, rows }),
    attachments: [image("logo", "logo.jpg"), image("boton", "agenda-boton.png")],
  };
}

type ConfirmedEmail = { name: string; start: Date; requested: Date | null };

export function renderConfirmedEmail(c: ConfirmedEmail) {
  const moved = c.requested && c.requested.getTime() !== c.start.getTime();
  const rows =
    heroRow("Zar del Fitness. Tu turno está confirmado.") +
    textRow(`${greeting(c.name)} Tu turno de control está confirmado. Te esperamos.`) +
    whenRow("Tu turno", c.start) +
    (moved ? textRow(`Lo habías pedido para el ${when(c.requested!)}: te lo pasamos a este horario.`, 20) : "") +
    textRow(
      `<strong style="color:#ffffff">Dónde:</strong> ${esc(gym.gimnasio)}, ${esc(gymStreet)}.<br>Si no podés venir, cancelalo desde Mi Portal así liberás el horario.`
    ) +
    buttonRow(`${portalUrl}/turno`, "Ver mi turno", 198);
  return {
    subject: "Tu turno está confirmado",
    html: page({
      title: "Tu turno está confirmado",
      preheader: `Te esperamos el ${when(c.start)}.`,
      rows,
      help: "¿Necesitás cambiarlo? Escribinos por WhatsApp.",
    }),
    attachments: [image("hero", "turno-hero.jpg"), image("boton", "turno-boton.png")],
  };
}
