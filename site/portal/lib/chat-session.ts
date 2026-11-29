import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { requestHost } from "../../lib/request-host.ts";
import { CHAT_HOST } from "./digui-config.ts";

export const CHAT_SESSION = "__Host-zar_chat";
export const SESSION_SECONDS = 24 * 3600;

function sessionMac(secret: string, value: string) {
  return createHmac("sha256", secret).update("zar-chat-session:" + value).digest("hex");
}

/** Sesión de navegación del chat. No contiene ni acredita un customer_id. */
export function newChatSession(secret: string, now = Date.now()) {
  const value = `${Math.floor(now / 1000) + SESSION_SECONDS}.${randomBytes(16).toString("hex")}`;
  return `${value}.${sessionMac(secret, value)}`;
}

export function validChatSession(secret: string, cookie: string | undefined, now = Date.now()) {
  const match = /^(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(cookie ?? "");
  if (!match || Number(match[1]) <= now / 1000) return false;
  return timingSafeEqual(Buffer.from(match[3], "hex"), Buffer.from(sessionMac(secret, match[1] + "." + match[2]), "hex"));
}

export function attachChatSession(req: NextRequest, response: Response) {
  const secret = process.env.DIGUI_SIGNING_SECRET;
  const document = req.headers.get("sec-fetch-dest") === "document" ||
    (!req.headers.has("sec-fetch-dest") && req.headers.get("accept")?.includes("text/html"));
  if (!secret || (req.method !== "GET" && req.method !== "HEAD") || requestHost(req.headers) !== CHAT_HOST ||
      response.status !== 200) return;

  // Todas las páginas públicas terminan en "/". También si un caché pide su HTML con Accept: */*,
  // la próxima visita tiene que pasar por acá para recibir su propia cookie.
  if (document || req.nextUrl.pathname.endsWith("/")) response.headers.set("Cache-Control", "private, no-store");
  if (!document || req.method !== "GET" || validChatSession(secret, req.cookies.get(CHAT_SESSION)?.value)) return;
  const session = newChatSession(secret);
  response.headers.append("Set-Cookie", `${CHAT_SESSION}=${session}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`);
}
