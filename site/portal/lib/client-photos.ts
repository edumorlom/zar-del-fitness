import "server-only";
import { randomUUID } from "node:crypto";
import { photoKeys, type Photo } from "./photo-file.ts";
import { putThumbnails } from "./thumbnails.ts";
import { db } from "./db.ts";
import { bucketFromEnv, deleteObject, putObject } from "./storage.ts";

/** La carpeta del cliente en el bucket usa su external_id. Si todavía no tiene uno, se genera. */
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
    await putThumbnails(bucket, key, photo.bytes);
    await putObject(bucket, key, photo.bytes, photo.contentType);
    return null;
  } catch (e) {
    await deleteFiles([key]);
    console.error("Falló la carga de la foto", e instanceof Error ? e.name : "Error");
    return "No se pudo subir la foto. Probá de nuevo.";
  }
}

export async function deleteFiles(keys: string[]) {
  const bucket = bucketFromEnv();
  if (!bucket) return;
  const all = [...new Set(keys.flatMap(photoKeys))];
  for (let i = 0; i < all.length; i += 6) {
    await Promise.all(all.slice(i, i + 6).map((k) => deleteObject(bucket, k).catch(() => console.error("Falló el borrado de un archivo privado"))));
  }
}
