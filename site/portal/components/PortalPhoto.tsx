import Image, { type ImageProps } from "next/image";

// /portal/archivos/ necesita la cookie de sesión del navegador para emitir el enlace firmado.
export function PortalPhoto({ alt, ...props }: Omit<ImageProps, "loader" | "unoptimized">) {
  return <Image {...props} alt={alt} unoptimized />;
}
