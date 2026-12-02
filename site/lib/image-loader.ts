"use client";

// El loader de next/image (next.config.ts): para cada ancho del srcset, la copia en WebP más chica que alcanza
// (las hace scripts/copy-images.mjs antes de dev y build). Una imagen que no está en lib/image-widths.json (un SVG)
// va tal cual.
import { brandLogo, brandLogoVersion } from "./brand";
import widths from "./image-widths.json";
import { variantPath } from "./image-variants.mjs";

const available: Record<string, number[]> = widths;

export default function imageLoader({ src, width }: { src: string; width: number }) {
  const list = available[src];
  if (!list) return src;
  const variant = variantPath(src, list.find((w) => w >= width) ?? list[list.length - 1]);
  // La CDN guarda las variantes una semana. Cambiá la versión cuando cambie el logo.
  return src === brandLogo.src ? `${variant}?v=${brandLogoVersion}` : variant;
}
