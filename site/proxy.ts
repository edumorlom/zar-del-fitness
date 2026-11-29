import { clerkMiddleware } from "@clerk/nextjs/server";
import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server";
import { publicSite, withoutInvisible } from "@/lib/public-redirects";
import { isPortalPath } from "@/lib/portal-path";
import { isSiteAlias, requestHost, siteOrigin } from "@/lib/request-host";
import { siteUrl } from "@/lib/site-address";
import { hasClerkSession } from "~/lib/clerk-cookies";
import { CHAT_PASS_PATH } from "~/lib/digui-config";
import { attachChatSession } from "~/lib/chat-session";

// El servidor MCP de Digui (/portal/api/digui/mcp) lo llama el servidor de Digui con su clave, no una persona con sesión:
// va al portal sin Clerk, igual que sus instrucciones (/portal/api/digui). Los avisos de Mercado Pago
// (/portal/api/mercadopago), también: los manda su servidor.
const NO_SESSION = /^\/portal\/api\/(digui|mercadopago)(\/|$)/;

function toPortal(req: NextRequest) {
  const url = req.nextUrl.clone();
  if (!url.pathname.startsWith("/portal")) url.pathname = `/portal${url.pathname}`;
  return url;
}

const clerk = clerkMiddleware((_auth, req) => NextResponse.rewrite(toPortal(req)));

const publicClerk = clerkMiddleware((_auth, req) => publicSite(req));

async function dispatch(req: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = req.nextUrl;
  const visible = withoutInvisible(pathname);
  if (visible !== null) return NextResponse.redirect(new URL(visible + search, siteOrigin(requestHost(req.headers))), 301);
  if (pathname === CHAT_PASS_PATH) return NextResponse.next();
  if (!isPortalPath(pathname)) {
    return hasClerkSession(req.cookies.getAll()) ? publicClerk(req, event) : publicSite(req);
  }
  if (NO_SESSION.test(pathname)) return NextResponse.next();
  // El portal comparte con el sitio el dominio de las cookies de sesión.
  if (isSiteAlias(requestHost(req.headers))) return NextResponse.redirect(new URL(pathname + search, siteUrl), 308);
  return clerk(req, event);
}

export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  const response = await dispatch(req, event);
  if (response instanceof Response) attachChatSession(req, response);
  return response;
}

export const config = {
  matcher: [
    // Todo menos los archivos internos de Next.js y los estáticos. Las fotos y certificados del portal (/archivos/…)
    // terminan en .jpg/.png, pero pasan: el portal revisa quién los pide.
    "/((?!_next/static|_next/image|[^?]*\\.(?:css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|webmanifest)$).*)",
    "/archivos/(.*)",
    "/portal/archivos/(.*)",
  ],
};
