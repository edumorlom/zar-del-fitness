import { createHash, timingSafeEqual } from "node:crypto";
import { MEALS } from "./clients.ts";
import type { Diet } from "./data.ts";
import { longDate } from "./format.ts";

export const NO_FILE_PHONE = "No encontramos tu ficha con este número: pedí el turno desde el portal o escribile al Zar.";
export const NO_FILE_ID = "No encontramos tu ficha: pedí el turno desde el portal o escribile al Zar.";

const sha = (s: string) => createHash("sha256").update(s).digest();

// Se hashean ambos lados para que timingSafeEqual compare largos iguales y no filtre el de la clave.
export function keyOk(header: string | null, key: string | undefined): boolean {
  if (!key || header === null) return false;
  return timingSafeEqual(sha(header), sha(`Bearer ${key}`));
}

// Los últimos 7 dígitos ignoran el +54, el 9, el 0 y el 15, que cada quien escribe distinto.
export function phoneTail(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length < 7 ? null : digits.slice(-7);
}

// Digui puede mandar el id como número o como texto; todo lo demás es un error de quien llama.
export function customerId(v: unknown): number | null {
  const n = typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v;
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : null;
}

const list = new Intl.ListFormat("es", { type: "conjunction" });

/**
 * La respuesta de ver_dieta: el plan vigente (getDiet en portal/lib/data.ts) con las comidas en el orden del portal y
 * sólo las que se cargaron, como las ve el cliente en Mi progreso.
 */
export function dietReply(diet: Diet | null) {
  if (!diet) return { ok: true, mensaje: "Todavía no tenés un plan de alimentación cargado: te lo da tu coach en la evaluación.", plan: null };
  const comidas = MEALS.filter((m) => diet[m.key]?.trim()).map((m) => ({ comida: m.label, detalle: diet[m.key]!.trim() }));
  const goal = diet.goal?.trim() || null;
  return {
    ok: true,
    mensaje:
      `Tu plan de alimentación es el de la evaluación del ${longDate(diet.date)}${goal ? ` (objetivo: ${goal})` : ""}.` +
      (comidas.length ? ` Tiene ${list.format(comidas.map((c) => c.comida.toLowerCase()))}.` : " No tiene comidas cargadas."),
    plan: { desde: diet.date, objetivo: goal, comidas },
  };
}
