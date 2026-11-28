// Quién es el cliente para el chat de Digui (su conector SQL busca sus filas por customer_id), firmado para que el
// visitante no lo cambie. Lo verifica assistant/visitors.py en el repo de Digui.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** La recepcionista de Zar en Digui: el chat que carga portal/components/DiguiChat.tsx. */
export const DIGUI_RECEPTIONIST = "zardelfitness-com-ar-a6ee069f50c6145f";

/**
 * exp (segundos Unix) y la firma: HMAC-SHA256 (hex) del JSON {"exp","params","receptionist"}, sin espacios y con las
 * claves ordenadas (las de params también).
 * La identidad vence en una hora.
 */
export function signVisitor(secret: string, receptionist: string, params: Record<string, string>, exp = Math.floor(Date.now() / 1000) + 3600) {
  const sorted = Object.fromEntries(Object.keys(params).sort().map((key) => [key, params[key]]));
  const signature = createHmac("sha256", secret).update(JSON.stringify({ exp, params: sorted, receptionist })).digest("hex");
  return { exp, signature };
}

export const CHAT_HOST = "zardelfitness.com.ar";
export const CHAT_ORIGIN = `https://${CHAT_HOST}`;
export const CHAT_PASS_PATH = "/digui/chat-pass";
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
