import { type NextRequest, NextResponse } from "next/server";
import { routes } from "./public-routes";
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

// Lo que el sitio anterior tenía y este no (la tienda, WordPress, los archivos por fecha, dos notas borradas): 410, para
// que Google lo saque rápido.
const GONE =
  /^\/((tienda|carrito|checkout|finalizar-compra|mi-cuenta|producto|product|categoria-producto|product-category|guia-de-entrenadores|guia-de-gimnasios|category|tag|author|feed|comments|wp-admin|wp-content|wp-includes|wp-json)(\/.*)?|(wp-login|xmlrpc|wp-cron)\.php|(en\/)?[0-9]{4}(\/[0-9]{2}(\/[0-9]{2})?)?\/?|(en\/)?[0-9]{4}\/[0-9]{2}\/[0-9]{2}\/[^/]+\/(feed|amp)\/?|2021\/01\/04\/que-son-los-quemadores-de-grasa\/?|en\/2021\/01\/04\/what-are-fat-burners\/?)$/;
const SITEMAPS = /^\/(sitemap\/?|sitemap\.xml\/|sitemap\.html|sitemap_index\.xml|wp-sitemap\.xml|(post|page|product|category)-sitemap\.xml)$/;
// Archivos sin extensión que genera Next.js: no llevan "/" al final.
const FILE = /(\.[a-z0-9]+|\/(opengraph-image|twitter-image)(-[a-z0-9]+)?|\/apple-icon)$/i;

/**
 * La página 404 del sitio con el código 410. Un rewrite no puede cambiar el código, así que se pide la 404 al mismo
 * servidor (por adentro, sin salir a internet) y se devuelve con 410.
 */
async function gone(req: NextRequest) {
  const page = await fetch(`http://127.0.0.1:${process.env.PORT ?? 3000}/404/`, {
    headers: { host: req.headers.get("host") ?? "" },
  }).catch(() => null);
  return new NextResponse(page ? await page.text() : "Gone", {
    status: 410,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "max-age=0" },
  });
}

export async function publicSite(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host = requestHost(req.headers);
  const origin = siteOrigin(host);
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 301);

  if (isSiteAlias(host)) return to(pathname + search);

  let m: RegExpMatchArray | null;
  // Idiomas: /es/… sin el prefijo; /spanish/ y /english/ fueron los prefijos unas horas el 2026-10-11.
  if ((m = pathname.match(/^\/(?:es|spanish)(?:\/(.*))?$/))) return to(`/${m[1] ?? ""}${search}`);
  if ((m = pathname.match(/^\/english(?:\/(.*))?$/))) return to(`/en/${m[1] ?? ""}${search}`);
  if ((m = pathname.match(/^(.*\/)index\.html$/))) return to(m[1] + search);
  // Páginas viejas cuyo contenido hoy es una sección del inicio.
  if (/^\/(servicios|entrenamiento-online|entrenamiento-presencial|sistema-general-dirigido|producto\/reto-de-los-25-dias-(online|presencial))\/?$/.test(pathname))
    return to("/#programas");
  if (/^\/(sobre-ronald|entrenadores)\/?$/.test(pathname)) return to("/#zar");
  if (/^\/transformaciones-(online|presencial)\/?$/.test(pathname)) return to("/#resultados");
  if ((m = pathname.match(/^\/(en\/)?blog\/page\/[0-9]+\/?$/))) return to(`/${m[1] ?? ""}blog/`);
  // Las URLs de siempre de las páginas legales (las de WordPress y las que se suelen probar), a las de ahora.
  if (/^\/(politica-de-privacidad|privacy-policy|privacidad-y-cookies|aviso-de-privacidad)\/?$/.test(pathname))
    return to(routes.privacidad[pathname.startsWith("/privacy") ? "en" : "es"]);
  if (/^\/(terminos-y-condiciones|condiciones|terms|terms-and-conditions)\/?$/.test(pathname))
    return to(routes.terminos[pathname.startsWith("/terms") ? "en" : "es"]);
  if (SITEMAPS.test(pathname)) return to("/sitemap.xml");
  if (GONE.test(pathname)) return gone(req);
  if (!pathname.endsWith("/") && !FILE.test(pathname)) return to(`${pathname}/${search}`);
  return NextResponse.next();
}
