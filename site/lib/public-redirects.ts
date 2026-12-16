import { type NextRequest, NextResponse } from "next/server";
import { isSiteAlias, requestHost, siteOrigin } from "./request-host";

// Caracteres invisibles que a veces se pegan a un link al copiarlo o escribirlo en Instagram, Facebook o WhatsApp (el
// 2026-11-21, un U+2060 después de una nota del blog, que daba 404): espacios de ancho cero, unión de palabras, guion
// blando, marcas de dirección del texto y el BOM.
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/**
 * La ruta sin los caracteres invisibles, o null si no tiene. Sin ellos pueden quedar dos barras seguidas (/nota/<invisible>/): van
 * juntas, así tampoco queda una ruta "//otro-dominio" a la que redirigir. encodeURI codifica la "\".
 */
export function withoutInvisible(pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const visible = path.replace(INVISIBLE, "");
  return visible === path ? null : encodeURI(visible.replace(/\/{2,}/g, "/"));
}

// Archivos sin extensión que genera Next.js: no llevan "/" al final.
const FILE = /(\.[a-z0-9]+|\/(opengraph-image|twitter-image)(-[a-z0-9]+)?|\/apple-icon)$/i;

export function publicSite(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host = requestHost(req.headers);
  const origin = siteOrigin(host);
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 301);

  if (isSiteAlias(host)) return to(pathname + search);

  if (!pathname.endsWith("/") && !FILE.test(pathname)) return to(`${pathname}/${search}`);
  return NextResponse.next();
}
