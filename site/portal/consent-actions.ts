"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { canManage, homeOf } from "~/lib/access";
import { requireViewer } from "~/lib/auth";
import { recordConsents } from "~/lib/consent";
import { verifyUnsubscribe } from "~/lib/unsubscribe";
import { getClient } from "~/lib/data";
import type { FormState } from "~/lib/form";
import { getLang } from "~/lib/lang";
import { pick } from "@/lib/i18n";

export async function saveMyConsents(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const tr = pick(await getLang());
  if (!viewer.scopes.includes("user")) return { error: tr("Esta página es para los clientes.", "This page is for clients.") };
  const { missing, completed } = await recordConsents(viewer.id, { kind: "client", form });

  if (missing === "terminos")
    return { error: tr("Para usar el portal tenés que aceptar los términos y la privacidad.", "To use the portal you need to accept the terms and privacy policy.") };
  if (missing === "transferencia")
    return {
      error: tr(
        "Para usar el portal necesitamos tu consentimiento para guardar tus datos en nuestros proveedores del exterior.",
        "To use the portal we need your consent to store your data with our providers abroad."
      ),
    };
  if (missing === "salud")
    return {
      error: tr(
        "Sin el consentimiento de salud no podemos guardar tus evaluaciones. Si no querés darlo, escribinos y borramos tus datos de salud.",
        "Without health consent we can't store your evaluations. If you don't want to give it, write to us and we'll delete your health data."
      ),
    };

  refresh();
  if (completed) redirect(homeOf(viewer));
  if (form.get("salud") !== "on")
    return {
      ok: tr(
        "Guardado. Retiraste el consentimiento de salud: tu coach ya no va a cargar evaluaciones. Si querés que borremos las que hay, escribinos.",
        "Saved. You withdrew your health consent: your coach won't record new evaluations. If you want us to delete the existing ones, write to us."
      ),
    };
  return { ok: tr("Guardado.", "Saved.") };
}

export async function saveClientConsents(clientId: number, _: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const client = await getClient(clientId);
  if (!client || !canManage(viewer, client)) return { error: "No podés cargar los permisos de este cliente." };
  const { changed: n } = await recordConsents(clientId, { kind: "staff", form, by: viewer.id });
  refresh();
  return { ok: n ? `Guardado: ${n} ${n === 1 ? "cambio" : "cambios"}.` : "No había nada que cambiar." };
}

export async function unsubscribe(userId: number, token: string): Promise<FormState> {
  if (!verifyUnsubscribe(userId, token)) return { error: "Este link no es válido. / This link is not valid." };
  await recordConsents(userId, { kind: "unsubscribe" });
  return { ok: "Listo: no te vamos a mandar más promociones. / Done: we won't send you any more offers." };
}
