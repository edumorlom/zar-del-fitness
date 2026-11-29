import { sectionImage, ogContentType, ogSize } from "@/lib/og";

const image = sectionImage("en", "imagenPodcasts");

export const dynamic = "force-static";
export const alt = image.alt;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return image.render();
}
