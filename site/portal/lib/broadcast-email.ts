import { portalLogin } from "../../lib/site-address.ts";
import { buttonRow, esc, firstName, heading, heroRow, image, page, textRow } from "./email-layout.ts";

const images = [image("hero", "broadcast-hero.jpg"), image("boton", "broadcast-boton.png")];
const fill = (text: string, name: string) => text.replace(/\{nombre\}/gi, firstName(name));

export function renderBroadcastEmail({
  name,
  subject,
  body,
  unsubscribe,
}: {
  name: string;
  subject: string;
  body: string;
  /** El link para dejar de recibir promociones (portal/lib/consent.ts): en los de novedades y promociones, no en los avisos. */
  unsubscribe?: string;
}) {
  const title = fill(subject, name);
  const paragraphs = fill(body, name)
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const rows =
    heroRow(`Zar del Fitness. ${esc(title)}`) +
    textRow(heading(esc(title)), 32) +
    paragraphs.map((p, i) => textRow(esc(p).replace(/\n/g, "<br>"), i ? 16 : 24)).join("") +
    buttonRow(`${portalLogin}`, "Ingresar a Mi Portal", 271) +
    // Art. 27 de la Ley 25.326 (y del Decreto 1558/2001): en cada correo de publicidad, cómo pedir que no le manden más.
    (unsubscribe
      ? textRow(
          `<span style="font-size:13px;line-height:21px;color:#8a8a8a">Te escribimos porque sos cliente de Zar del Fitness. Podés pedir en cualquier momento el retiro o bloqueo, total o parcial, de tus datos de nuestra base de promociones: <a href="${esc(unsubscribe)}" style="color:#e7c152;text-decoration:underline">date de baja acá</a> o escribinos por WhatsApp.</span>`,
          32
        )
      : "");
  return {
    subject: title,
    attachments: images,
    html: page({ title: esc(title), preheader: esc(paragraphs[0] ?? title), rows, help: "¿Dudas? Escribinos por WhatsApp." }),
  };
}
