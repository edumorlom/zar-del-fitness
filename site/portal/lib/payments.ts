import { locales, type Lang } from "../../lib/i18n.ts";
import { addMonths, daysBetween } from "./calendar.ts";
import plans from "../../../db/planes.json" with { type: "json" };

export const IN_PERSON = ["cash", "card"] as const;
export type InPersonMethod = (typeof IN_PERSON)[number];
export const isInPerson = (method: string): method is InPersonMethod => IN_PERSON.some((m) => m === method);
export const METHODS = ["mercadopago", ...IN_PERSON] as const;
export type Method = (typeof METHODS)[number];
export const PAYMENT_STATUSES = ["pending", "approved", "cancelled"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const METHOD_LABEL: Record<Method, { es: string; en: string }> = {
  mercadopago: { es: "Mercado Pago", en: "Mercado Pago" },
  cash: { es: "Efectivo", en: "Cash" },
  card: { es: "Tarjeta en el local", en: "Card at the gym" },
};

export const PASS_PLAN = "Premium";
export const isPayable = (plan: string | null): plan is typeof PASS_PLAN => plan === PASS_PLAN;
const premium = plans.find((p) => p.id === "premium");
const price = premium?.precios[0];
export const planPrice = (plan: string | null) =>
  isPayable(plan) && premium && price ? { amount: price.monto, currency: price.moneda, name: premium.nombre.es } : null;

export const PASS_DUE_DAYS = 7;

export type PassStatus = "al-dia" | "por-vencer" | "vencido" | "sin-fecha";

export const PASS_LABEL: Record<PassStatus, string> = {
  "al-dia": "Al día",
  "por-vencer": "Por vencer",
  vencido: "Vencido",
  "sin-fecha": "Sin vencimiento",
};

/** Vencido desde el día siguiente al vencimiento: el día que vence, todavía entra. */
export function passStatus(expires: string | null, today: string): PassStatus {
  if (!expires) return "sin-fecha";
  const left = daysBetween(today, expires);
  return left < 0 ? "vencido" : left <= PASS_DUE_DAYS ? "por-vencer" : "al-dia";
}

/**
 * ¿Puede pagar con Mercado Pago desde su perfil? Si su plan se paga desde el portal y está activo, en cualquier momento:
 * pagar antes no le hace perder días (extendPass suma el mes a su vencimiento), y sin vencimiento cargado arranca hoy.
 */
export const canPayOnline = <T extends { plan: string | null; active: boolean }>(c: T): c is T & { plan: typeof PASS_PLAN } => isPayable(c.plan) && c.active;

/**
 * El vencimiento después de pagar: un mes más desde el vencimiento si todavía no pasó (pagar antes no le hace perder
 * días), o desde hoy si ya venció o no tenía.
 */
export const extendPass = (expires: string | null, today: string) =>
  addMonths(expires && expires >= today ? expires : today, 1);

export const money = (n: number, currency = "ARS", lang: Lang = "es") =>
  new Intl.NumberFormat(locales[lang].intl, { style: "currency", currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n);

/** Lo que importa de un pago de Mercado Pago (GET /v1/payments/:id). */
export type MpPayment = {
  id: number | string;
  status: string;
  external_reference: string | null;
  transaction_amount: number;
  currency_id: string;
};

/** Estados de Mercado Pago de un pago que todavía puede aprobarse (un ticket de Rapipago, una tarjeta en revisión). */
export const MP_IN_PROCESS = ["pending", "in_process", "authorized"];
/** Estados de un pago aprobado que se devolvió: el pase vuelve a como estaba. */
export const MP_REVERSED = ["refunded", "charged_back", "cancelled"];

export function paymentState(p: { status: PaymentStatus; mp_status: string | null }) {
  if (p.status !== "pending") return p.status;
  return MP_IN_PROCESS.includes(p.mp_status ?? "") ? "processing" : "review";
}

export function mpPaymentId(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const id = String(value);
  return /^\d{1,20}$/.test(id) ? id : null;
}

/**
 * El id del pago de un aviso de Mercado Pago, o null si no es de un pago. Llegan en dos formatos: Webhooks
 * (?type=payment&data.id=…, o en el cuerpo { type, data: { id } }) e IPN (?topic=payment&id=…).
 */
export function notifiedPaymentId(query: URLSearchParams, body: unknown): string | null {
  const b = (typeof body === "object" && body !== null ? body : {}) as { type?: unknown; topic?: unknown; data?: { id?: unknown } };
  const type = query.get("type") ?? query.get("topic") ?? b.type ?? b.topic;
  if (type !== "payment") return null;
  return mpPaymentId(query.get("data.id") ?? b.data?.id ?? query.get("id"));
}

/**
 * ¿Este pago de Mercado Pago paga esta fila? Mismo external_reference (el id de la fila), misma moneda y al menos el
 * monto. Si no coincide, no se acredita: lo revisa el admin.
 */
export const mpMatches = (p: MpPayment, row: { id: number; amount: number; currency: string }) =>
  p.external_reference === String(row.id) && p.currency_id === row.currency && p.transaction_amount >= row.amount;
