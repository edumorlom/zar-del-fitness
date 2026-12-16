import sharp from "sharp";
import { PHOTO_SIZES, thumbnailKey } from "./photo-file.ts";
import { putObject, type Bucket } from "./storage.ts";

export async function thumbnails(key: string, bytes: Uint8Array) {
  const photo = sharp(bytes, { limitInputPixels: 50_000_000 }).autoOrient();
  const { format } = await photo.metadata();
  if (format !== "jpeg" && format !== "png") throw new Error("Formato de foto inválido");
  return Promise.all(PHOTO_SIZES.map(async (size) => {
    const target = thumbnailKey(key, size);
    if (!target) throw new Error("Clave de foto inválida");
    const width = size === "avatar" ? 192 : 640;
    const data = await photo.clone().resize({ width, height: width * 2, fit: "inside", withoutEnlargement: true })
      .webp({ quality: size === "avatar" ? 75 : 82 }).toBuffer();
    return { key: target, size, bytes: new Uint8Array(data) };
  }));
}

export async function putThumbnails(bucket: Bucket, key: string, bytes: Uint8Array) {
  const variants = await thumbnails(key, bytes);
  // Esperar ambas escrituras antes de intentar limpiar una subida parcial.
  const results = await Promise.allSettled(variants.map((v) => putObject(bucket, v.key, v.bytes, "image/webp")));
  const failed = results.find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
  return variants;
}
