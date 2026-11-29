// Next sólo sirve public/. Las miniaturas nuevas se guardan en db/img/podcasts/ para versionarlas.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { imageWidths, variantPath } from "../lib/image-variants.mjs";
import { youtubeId, youtubeImage } from "../lib/youtube.mjs";

const site = fileURLToPath(new URL("..", import.meta.url));
const from = path.join(site, "..", "db", "img");
const to = path.join(site, "public", "img");

for (const { video } of JSON.parse(readFileSync(path.join(site, "..", "db", "podcasts.json"), "utf-8"))) {
  const id = youtubeId(video);
  if (!id) throw new Error(`db/podcasts.json: "${video}" no es un link de YouTube`);
  const dest = path.join(site, "..", "db", youtubeImage(id));
  if (existsSync(dest)) continue;
  // La de 1280×720 no la tienen todos los videos. La de 480×360 sí, con franjas negras arriba y abajo: se recortan.
  let thumb = await fetch(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
  const small = !thumb.ok;
  if (small) thumb = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
  if (!thumb.ok) throw new Error(`No se pudo bajar la miniatura de ${video} (db/podcasts.json): ${thumb.status}`);
  let img = sharp(Buffer.from(await thumb.arrayBuffer()));
  if (small) img = img.extract({ left: 0, top: 45, width: 480, height: 270 });
  mkdirSync(path.dirname(dest), { recursive: true });
  await img.webp({ quality: 80 }).toFile(dest);
  console.log(`Miniatura bajada de YouTube: db${youtubeImage(id)}`);
}

mkdirSync(to, { recursive: true });
for (const entry of readdirSync(to)) if (entry !== "_w") rmSync(path.join(to, entry), { recursive: true, force: true });
cpSync(from, to, { recursive: true });

const photos = (dir, base = "/img") =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? photos(path.join(dir, e.name), `${base}/${e.name}`) : /\.(jpe?g|png|webp)$/i.test(e.name) ? [`${base}/${e.name}`] : []
  );

const manifest = {};
const dimensions = {};
const keep = new Set();
for (const src of photos(from)) {
  const file = path.join(site, "..", "db", src);
  const { width, height } = await sharp(file).metadata();
  dimensions[src] = { w: width, h: height };
  // El ancho original va al final: una .webp se copia tal cual; una .jpg o .png, convertida a WebP. Un ancho casi
  // igual al original no vale la pena (la copia puede pesar más que la foto).
  const widths = [...imageWidths.filter((w) => w < width * 0.9), width];
  manifest[src] = widths;
  for (const w of widths) {
    const dest = path.join(site, "public", variantPath(src, w));
    keep.add(dest);
    if (existsSync(dest) && statSync(dest).mtimeMs > statSync(file).mtimeMs) continue;
    mkdirSync(path.dirname(dest), { recursive: true });
    if (w === width && src.endsWith(".webp")) copyFileSync(file, dest);
    else await sharp(file).resize({ width: w }).webp({ quality: 80 }).toFile(dest);
  }
}

const variants = (dir) =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? variants(path.join(dir, e.name)) : [path.join(dir, e.name)])) : [];
for (const f of variants(path.join(to, "_w"))) if (!keep.has(f)) rmSync(f);

writeFileSync(path.join(site, "lib", "image-widths.json"), JSON.stringify(manifest, null, 2) + "\n");
writeFileSync(path.join(site, "lib", "image-dimensions.json"), JSON.stringify(dimensions, null, 2) + "\n");
