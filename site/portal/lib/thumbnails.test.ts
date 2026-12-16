import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { FILE_KEY, photoKeys, thumbnailKey } from "./photo-file.ts";
import { thumbnails } from "./thumbnails.ts";

const key = "alumnos/acfe1a85-7a44-4609-97c8-34725ac361ad/progreso/0b6f4c1e-2d3a-4f5b-9c8d-7e6f5a4b3c2d.jpg";

test("se generan ambos tamaños WebP, sin metadatos, conservando la proporción", async () => {
  const bytes = await sharp({ create: { width: 900, height: 1350, channels: 3, background: "#987654" } }).jpeg().withMetadata().toBuffer();
  const variants = await thumbnails(key, bytes);
  assert.deepEqual(photoKeys(key), [key, ...variants.map((v) => v.key)]);
  for (const v of variants) {
    assert.doesNotMatch(v.key, FILE_KEY);
    const meta = await sharp(v.bytes).metadata();
    assert.equal(meta.format, "webp");
    assert.equal(meta.exif, undefined);
    assert.equal(meta.width, v.size === "avatar" ? 192 : 640);
    assert.equal(meta.height, meta.width * 1.5);
    assert.ok(v.bytes.length < bytes.length);
  }
});

test("ni certificados ni tamaños arbitrarios generan claves y se rechazan imágenes rotas", async () => {
  const certificate = key.replace(/progreso\/.+$/, "certificado.jpg");
  assert.deepEqual(photoKeys(certificate), [certificate]);
  assert.equal(thumbnailKey(key, "../otro"), null);
  assert.equal(thumbnailKey(key + "/../foto.jpg", "avatar"), null);
  await assert.rejects(thumbnails(key, new Uint8Array([255, 216, 255])));
});
