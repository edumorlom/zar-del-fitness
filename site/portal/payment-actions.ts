"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { pick } from "@/lib/i18n";
import { canHandlePayments } from "~/lib/access";
import { requireViewer } from "~/lib/auth";
import { getClient } from "~/lib/data";
import { db, isRowId } from "~/lib/db";
import { decimal, type FormState, text } from "~/lib/form";
import { shortDate } from "~/lib/format";
import { requestHost, siteOrigin } from "@/lib/request-host";
import { getLang } from "~/lib/lang";
import { mpConfigured } from "~/lib/mercadopago";
import { canPayOnline, isInPerson, isPayable, METHOD_LABEL, planPrice } from "~/lib/payments";
import { beginCheckout, cancelPayment, recordInPerson } from "~/lib/payments-data";

export async function payWithMercadoPago(): Promise<FormState> {
  const viewer = await requireViewer();
  const tr = pick(await getLang());
  const client = viewer.scopes.includes("user") ? await getClient(viewer.id) : null;
  if (!client || !canPayOnline(client))
    return { error: tr("Tu plan no se paga desde el portal: consultá en el gimnasio.", "Your plan can't be paid from the portal: ask at the gym.") };
  const price = planPrice(client.plan);
  if (!price || !mpConfigured())
    return { error: tr("El pago con Mercado Pago no está disponible ahora. Podés pagar en el gimnasio.", "Paying with Mercado Pago isn't available right now. You can pay at the gym.") };

  const base = `${siteOrigin(requestHost(await headers()))}/portal`;
  const checkout = await beginCheckout(client, price, base);
  if (!checkout) return { error: tr("Mercado Pago no respondió. Probá de nuevo en un rato.", "Mercado Pago didn't respond. Try again in a while.") };
  redirect(checkout);
}

export async function recordPayment(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  if (!canHandlePayments(viewer)) return { error: "No podés cargar pagos." };
  const clientId = Number(text(form, "client_id"));
  const method = text(form, "method");

  const amount = Math.round(decimal(form, "amount") * 100) / 100;
  const note = text(form, "note").slice(0, 300) || null;

  if (!isRowId(clientId)) return { error: "Elegí el cliente." };
  if (!isInPerson(method)) return { error: "Elegí cómo pagó: efectivo o tarjeta." };
  if (!(amount > 0 && amount <= 100_000_000)) return { error: "Revisá el monto." };
  const { rows } = await db.query<{ name: string; plan: string | null; scopes: string[] }>("select name, plan, scopes from users where id = $1", [clientId]);
  const client = rows[0];
  if (!client || !client.scopes.includes("user")) return { error: "Ese cliente no existe." };
  if (!isPayable(client.plan)) return { error: "Por ahora los pagos son sólo del plan Premium." };

  const after = await recordInPerson({
    clientId,
    plan: client.plan,
    method,
    amount,
    currency: planPrice(client.plan)?.currency ?? "ARS",
    note,
    by: viewer.id,
  });
  refresh();
  return { ok: `Pago de ${client.name} (${METHOD_LABEL[method].es.toLowerCase()}) cargado: el pase vence el ${shortDate(after)}.` };
}

export async function voidPayment(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  if (!viewer.scopes.includes("admin")) return { error: "Sólo el admin puede anular pagos." };
  const r = await cancelPayment(Number(form.get("id")), viewer.id);
  if (!r) return { error: "Ese pago ya no está aprobado." };
  refresh();
  const refund = r.method === "mercadopago" ? " Si hay que devolver el dinero, hacelo desde Mercado Pago." : "";
  return {
    ok: r.reverted
      ? `Pago anulado: el pase volvió a como estaba.${refund}`
      : `Pago anulado. El pase no se tocó porque después hubo otro pago: corregí el vencimiento en la ficha.${refund}`,
  };
}
