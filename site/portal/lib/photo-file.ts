import { randomUUID } from "node:crypto";

export const FILE_KEY = /^alumnos\/([0-9a-f-]{36})\/(foto|certificado|(?:progreso|perfil)\/[0-9a-f-]{36})\.(jpg|jpeg|png|pdf)$/;

export const PHOTO_MAX_MB = 5;

export type Photo = { bytes: Uint8Array<ArrayBuffer>; type: "jpg" | "png"; contentType: string };

export async function readPhoto(file: unknown): Promise<Photo | { error: string }> {
  if (!(file instanceof File) || file.size === 0) return { error: "Elegí una foto." };
  if (file.size > PHOTO_MAX_MB * 1024 * 1024) return { error: `La foto pesa más de ${PHOTO_MAX_MB} MB.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return { error: "La foto tiene que ser JPG o PNG." };
  return { bytes, type, contentType: type === "png" ? "image/png" : "image/jpeg" };
}

export function imageType(bytes: Uint8Array): "jpg" | "png" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if ([0x89, 0x50, 0x4e, 0x47].every((b, i) => bytes[i] === b)) return "png";
  return null;
}

export const newPhotoKey = (externalId: string, collection: "progreso" | "perfil", photo: Photo) =>
  `alumnos/${externalId}/${collection}/${randomUUID()}.${photo.type}`;

export function storedKey(url: string | null | undefined) {
  const prefix = "/portal/archivos/";
  const key = url?.startsWith(prefix) ? url.slice(prefix.length).split("?")[0] : null;
  return key && FILE_KEY.test(key) ? key : null;
}

export function managedProfileKey(url: string | null | undefined) {
  const key = storedKey(url);
  return key && (key.includes("/perfil/") || key.includes("/foto.")) ? key : null;
}

export const PHOTO_SIZES = ["avatar", "preview"] as const;
export type PhotoSize = typeof PHOTO_SIZES[number];

// Las miniaturas nunca tienen una ruta pública ni se aceptan como claves de entrada.
export function thumbnailKey(key: string, size: string) {
  const match = FILE_KEY.exec(key);
  if (!match || match[2] === "certificado" || match[3] === "pdf" || !PHOTO_SIZES.some((s) => s === size)) return null;
  return `thumbs/v1/${size}/${key}.webp`;
}

export function photoKeys(key: string) {
  return [key, ...PHOTO_SIZES.map((size) => thumbnailKey(key, size)).filter((s) => s !== null)];
}
