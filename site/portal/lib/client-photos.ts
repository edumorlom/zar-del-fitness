import "server-only";
import { randomUUID } from "node:crypto";
import type { Photo } from "./photo-file";
import { db } from "./db";
import { bucketFromEnv, deleteObject, putObject } from "./storage";

/** La carpeta del cliente en el bucket usa su external_id, como las fotos del portal anterior; quien no tiene, recibe uno. */
export async function ensureExternalId(clientId: number) {
  const { rows } = await db.query<{ external_id: string }>(
    "update users set external_id = coalesce(external_id, $1) where id = $2 returning external_id",
    [randomUUID(), clientId]
  );
  return rows[0]?.external_id ?? null;
}

export async function uploadPhoto(key: string, photo: Photo): Promise<string | null> {
  const bucket = bucketFromEnv();
  if (!bucket) return "No se pueden subir fotos: faltan las variables del bucket.";
  try {
    await putObject(bucket, key, photo.bytes, photo.contentType);
    return null;
  } catch (e) {
    console.error(e);
    return "No se pudo subir la foto. Probá de nuevo.";
  }
}

export async function deleteFiles(keys: string[]) {
  const bucket = bucketFromEnv();
  if (bucket) await Promise.all(keys.map((k) => deleteObject(bucket, k).catch((e) => console.error(e))));
}
