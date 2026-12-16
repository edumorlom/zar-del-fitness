// Ejecutar desde site/ con DATABASE_URL y las variables del bucket del mismo entorno.
// Sin --write sólo verifica los tamaños. Nunca guarda fotos ni claves en el disco.
import { db } from "../portal/lib/db.ts";
import { PHOTO_SIZES, storedKey, thumbnailKey } from "../portal/lib/photo-file.ts";
import { bucketFromEnv, signedUrl } from "../portal/lib/storage.ts";
import { putThumbnails } from "../portal/lib/thumbnails.ts";

const bucket = bucketFromEnv();
if (!bucket || !process.env.DATABASE_URL) throw new Error("Falta configurar la base o el bucket");
const write = process.argv.includes("--write");

async function read(key, method = "HEAD") {
  const response = await fetch(signedUrl(bucket, key, new Date(), 60, method), {
    method, redirect: "error", signal: AbortSignal.timeout(20000),
  });
  if (response.status === 404 && method === "HEAD") return 0;
  if (!response.ok) throw new Error(`Bucket ${method}: ${response.status}`);
  return method === "HEAD" ? Number(response.headers.get("content-length")) : new Uint8Array(await response.arrayBuffer());
}

try {
  const { rows } = await db.query(`
    select external_id, photo_url as url from users where photo_url is not null
    union select u.external_id, '/portal/archivos/' || p.key from progress_photos p join users u on u.id = p.client_id`);
  const totals = { photos: rows.length, processed: 0, missing: 0, original: 0, avatar: 0, preview: 0 };
  for (const { external_id, url } of rows) {
    const key = storedKey(url);
    if (!key || key.split("/")[1] !== external_id || !thumbnailKey(key, "avatar")) throw new Error("Referencia de foto inválida");
    const targets = PHOTO_SIZES.map((size) => thumbnailKey(key, size));
    const size = await read(key);
    if (!size || size > 25 * 1024 * 1024) throw new Error("Tamaño de origen inesperado");
    totals.original += size;
    let sizes = await Promise.all(targets.map((k) => read(k)));
    if (write && sizes.some((n) => !n)) {
      const variants = await putThumbnails(bucket, key, await read(key, "GET"));
      sizes = await Promise.all(targets.map((k) => read(k)));
      if (sizes.some((n, i) => n !== variants[i].bytes.length)) throw new Error("Falló la verificación de miniaturas");
      totals.processed++;
    }
    if (sizes.some((n) => !n)) totals.missing++;
    PHOTO_SIZES.forEach((s, i) => { totals[s] += sizes[i]; });
  }
  console.log(totals);
} finally {
  await db.end();
}
