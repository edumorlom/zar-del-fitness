import dimensions from "./image-dimensions.json";

const sizes: Record<string, { w: number; h: number }> = dimensions;

export function imageSize(src: string) {
  if (!sizes[src]) throw new Error(`No existe la imagen ${src} en db/img/`);
  return sizes[src];
}
