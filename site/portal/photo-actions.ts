"use server";

import { refresh } from "next/cache";
import { requireViewer } from "~/lib/auth";
import { deleteFiles, ensureExternalId, uploadPhoto } from "~/lib/client-photos";
import { newPhotoKey, readPhoto } from "~/lib/photo-file";
import { db } from "~/lib/db";
import { parseDay } from "~/lib/calendar";
import { type FormState, text } from "~/lib/form";
import { todayISO } from "~/lib/format";
import { managedClient } from "~/lib/managed-client";

/**
 * Una foto por llamada: el navegador ya la achicó (shrinkPhoto) y así cada una entra en serverActions.bodySizeLimit
 * aunque se elijan varias juntas.
 */
export async function addProgressPhoto(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const client = await managedClient(viewer, Number(form.get("client_id")));
  if (!client) return { error: "No podés subir fotos de este cliente." };
  const takenOn = text(form, "taken_on") || todayISO();
  if (!parseDay(takenOn) || takenOn > todayISO()) return { error: "Revisá la fecha: no puede ser futura." };
  const photo = await readPhoto(form.get("photo"));
  if ("error" in photo) return photo;

  const externalId = client.external_id ?? await ensureExternalId(client.id);
  if (!externalId) return { error: "Ese cliente ya no existe." };
  const key = newPhotoKey(externalId, "progreso", photo);
  const error = await uploadPhoto(key, photo);
  if (error) return { error };
  try {
    await db.query("insert into progress_photos (client_id, key, taken_on, uploaded_by) values ($1, $2, $3, $4)", [
      client.id, key, takenOn, viewer.id,
    ]);
  } catch (error) {
    await deleteFiles([key]);
    if ((error as { code?: string }).code === "23503") return { error: "Ese cliente ya no existe." };
    throw error;
  }
  refresh();
  return { ok: "Foto subida." };
}

export async function deleteProgressPhoto(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const id = Number(form.get("id"));
  const { rows } = await db.query<{ client_id: number; key: string }>("select client_id, key from progress_photos where id = $1", [id]);
  const photo = rows[0];
  if (!photo || !(await managedClient(viewer, photo.client_id))) return { error: "No podés borrar esta foto." };
  await db.query("delete from progress_photos where id = $1", [id]);
  await deleteFiles([photo.key]);
  refresh();
  return null;
}
