"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import type { PhotoSize } from "~/lib/photo-file";

// El navegador envía la sesión a la misma ruta para cada tamaño. Sólo el visor pide el original.
type Props = Omit<ImageProps, "src" | "loader" | "unoptimized"> & { src: string; size?: PhotoSize };

export function PortalPhoto({ alt, src, size, ...props }: Props) {
  const [failed, setFailed] = useState<string>();
  const small = size ? `${src}${src.includes("?") ? "&" : "?"}size=${size}` : null;
  const useSmall = small && failed !== small;
  return <Image {...props} alt={alt} src={useSmall ? small : src} unoptimized onError={useSmall ? () => setFailed(small) : undefined} />;
}
