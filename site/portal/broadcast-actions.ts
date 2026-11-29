"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { requireViewer } from "~/lib/auth";
import { renderBroadcastEmail } from "~/lib/broadcast-email";
import { unsubscribeUrl } from "~/lib/unsubscribe";
import { BODY_LIMIT, SUBJECT_LIMIT, broadcastAudience, recipients, saveBroadcastTemplate } from "~/lib/broadcast";
import { RESEND_GAP_MS, sendMail } from "~/lib/mail";
import { type FormState, text } from "~/lib/form";

/**
 * Broadcast (sólo el admin): guarda la plantilla y les manda el correo a los clientes elegidos, por grupo (todos, un
 * plan, sin plan, los de un coach) o uno por uno. Sólo a los activos con correo, una vez por dirección. Se manda
 * después de responder, de a uno: con cientos de clientes tarda unos minutos.
 * Dos tipos (kind): "promo" (novedades y promociones, lo común) no les llega a quienes se dieron de baja y trae el link
 * para darse de baja (art. 27 de la Ley 25.326); "aviso" (un cierre, un cambio de horario: algo del servicio) les llega a
 * todos, sin ese link. Un aviso no puede ser publicidad.
 */
export async function sendBroadcast(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  if (!viewer.scopes.includes("admin")) return { error: "Sólo el admin manda correos masivos." };
  const subject = text(form, "subject");
  const body = text(form, "body");
  if (!subject || !body) return { error: "Completá el asunto y el mensaje." };
  if (subject.length > SUBJECT_LIMIT || body.length > BODY_LIMIT) return { error: "El asunto o el mensaje son demasiado largos." };

  const promo = form.get("kind") !== "aviso";
  const { clients } = await broadcastAudience();
  const to = recipients(clients, form, promo);
  if (!to.length)
    return { error: `Elegí a quién mandarlo: ningún cliente activo con correo${promo ? " (que no se haya dado de baja de las promociones)" : ""} coincide.` };

  await saveBroadcastTemplate(subject, body);
  refresh();
  after(async () => {
    let failed = 0;
    for (const r of to) {
      const mail = renderBroadcastEmail({ name: r.name, subject, body, unsubscribe: promo ? unsubscribeUrl(r.id) : undefined });
      if (!(await sendMail({ to: r.email, ...mail }))) failed++;
    }
    console.log(`Broadcast "${subject}": ${to.length - failed} de ${to.length} enviados.`);
  });
  const n = to.length;
  return { ok: `Enviando a ${n} ${n === 1 ? "cliente" : "clientes"}. Tarda unos ${Math.ceil((n * RESEND_GAP_MS) / 60_000)} min; la plantilla quedó guardada.` };
}
