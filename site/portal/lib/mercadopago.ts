import "server-only";
import type { MpPayment } from "./payments";

const API = "https://api.mercadopago.com";

// Sin espacios ni el salto de línea que puede quedar al pegarlo en Railway: con eso, fetch ni siquiera manda el pedido.
const token = () => process.env.MP_ACCESS_TOKEN?.trim() || null;

export const mpConfigured = () => Boolean(token());

type Result<T> = { ok: true; data: T } | { ok: false; status: number | null; message: string };

type MpError = { at: Date; what: string; status: number | null; message: string };
// El último error, para mostrárselo al admin en Pagos (sin tener que entrar a los logs de Railway). Vive en la memoria
// del servidor: se borra con cada despliegue.
const g = globalThis as unknown as { mpLastError?: MpError };
const ACCOUNT_PATH = "/users/me";

async function failureMessage(response: Response) {
  const text = await response.text();
  const fallback = text.slice(0, 300);
  try {
    const details = JSON.parse(text);
    const causes = Array.isArray(details?.cause) ? details.cause.map((cause: { description?: string } | null) => cause?.description) : [];
    return [details?.message, ...causes].filter(Boolean).join(" · ") || fallback;
  } catch {
    return fallback;
  }
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<Result<T>> {
  const t = token();
  if (!t) return { ok: false, status: null, message: "Falta MP_ACCESS_TOKEN." };
  const fail = (status: number | null, message: string): Result<T> => {
    console.error(`Mercado Pago ${method} ${path}: ${status ?? "sin respuesta"} ${message}`);
    if (path !== ACCOUNT_PATH) g.mpLastError = { at: new Date(), what: `${method} ${path.replace(/\d{6,}/g, "…")}`, status, message };
    return { ok: false, status, message };
  };
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      return fail(res.status, await failureMessage(res));
    }
    return { ok: true, data: (await res.json()) as T };
  } catch (e) {
    return fail(null, e instanceof Error ? e.message : String(e));
  }
}

type Checkout = {
  /** El id de la fila en payments: vuelve en cada pago como external_reference. */
  reference: number;
  title: string;
  amount: number;
  currency: string;
  email: string | null;
  /** Adónde vuelve el cliente y adónde avisa Mercado Pago: el portal (https://…/portal, o http://localhost:3000/portal). */
  base: string;
};

/**
 * La preferencia de Checkout Pro: devuelve el link al que va el cliente a pagar. Mercado Pago sólo vuelve solo
 * (auto_return) y sólo avisa (notification_url) a una dirección https; en desarrollo, el pago se confirma al volver
 * (app/(portal)/portal/pago).
 */
export async function createPreference(c: Checkout) {
  const https = c.base.startsWith("https://");
  const back = `${c.base}/pago`;
  const r = await call<{ id: string; init_point: string }>("POST", "/checkout/preferences", {
    items: [{ id: `pase-${c.reference}`, title: c.title, quantity: 1, unit_price: c.amount, currency_id: c.currency }],
    payer: c.email ? { email: c.email } : undefined,
    external_reference: String(c.reference),
    back_urls: { success: back, pending: back, failure: back },
    ...(https && { auto_return: "approved", notification_url: `${c.base}/api/mercadopago` }),
    statement_descriptor: "ZAR DEL FITNESS",
  });
  return r.ok && r.data.id && r.data.init_point ? r.data : null;
}

/** El pago, tal cual lo tiene Mercado Pago: lo único que se cree (un aviso puede mandarlo cualquiera). */
export async function getPayment(id: string) {
  const r = await call<MpPayment>("GET", `/v1/payments/${encodeURIComponent(id)}`);
  return r.ok ? r.data : null;
}

type MpStatus =
  | { state: "missing" }
  | { state: "ok"; account: { nickname: string; email?: string }; hint: string; lastError: MpError | null }
  | { state: "error"; status: number | null; message: string; hint: string };

/**
 * ¿Mercado Pago acepta el token? Le pregunta de quién es la cuenta. `hint`: cómo empieza y cuánto mide el token cargado
 * (el principio es el número de la aplicación, que no es secreto), para ver si se copió cortado.
 */
export async function mpStatus(): Promise<MpStatus> {
  const t = token();
  if (!t) return { state: "missing" };
  const hint = `${t.slice(0, 20)}… (${t.length} caracteres${t.startsWith("APP_USR-") ? "" : t.startsWith("TEST-") ? ", de prueba" : ", no empieza con APP_USR-"})`;
  const r = await call<{ nickname: string; email?: string }>("GET", ACCOUNT_PATH);
  return r.ok
    ? { state: "ok", account: r.data, hint, lastError: g.mpLastError ?? null }
    : { state: "error", status: r.status, message: r.message, hint };
}
