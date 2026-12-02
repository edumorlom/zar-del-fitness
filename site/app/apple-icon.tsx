import path from "node:path";
import sharp from "sharp";

// El ícono de iPhone usa el mismo dibujo que el favicon, sobre un fondo negro opaco.
export const dynamic = "force-static";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const png = await sharp(path.join(process.cwd(), "app/icon.svg"), { density: 288 })
    .resize(size.width, size.height)
    .flatten({ background: "#000" })
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": contentType } });
}
