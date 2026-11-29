"use server";

import { refresh } from "next/cache";
import { requireViewer } from "~/lib/auth";
import type { FormState } from "~/lib/form";
import { fromLocalInput } from "~/lib/format";
import { getLang } from "~/lib/lang";
import { decideAppointment, requestSlot } from "~/lib/turnos";

function respond(result: { ok: boolean; mensaje: string }): FormState {
  if (!result.ok) return { error: result.mensaje };
  refresh();
  return { ok: result.mensaje };
}

export async function requestAppointment(_: FormState, form: FormData) {
  const viewer = await requireViewer();
  if (!viewer.scopes.includes("user")) return { error: "Los turnos los pide el cliente desde su cuenta." };
  return respond(await requestSlot(viewer.id, new Date(String(form.get("start") ?? "")), await getLang()));
}

export async function cancelAppointment(_: FormState, form: FormData) {
  return respond(await decideAppointment(await requireViewer(), Number(form.get("id")), { kind: "cancel" }, await getLang()));
}

export async function confirmAppointment(_: FormState, form: FormData) {
  return respond(await decideAppointment(await requireViewer(), Number(form.get("id")), { kind: "confirm" }));
}

export async function moveAppointment(_: FormState, form: FormData) {
  const viewer = await requireViewer();
  const start = fromLocalInput(String(form.get("start") ?? ""));
  if (!start) return { error: "Elegí un horario." };
  return respond(await decideAppointment(viewer, Number(form.get("id")), { kind: "move", start }));
}

export async function rejectAppointment(_: FormState, form: FormData) {
  return respond(await decideAppointment(await requireViewer(), Number(form.get("id")), { kind: "reject" }));
}
