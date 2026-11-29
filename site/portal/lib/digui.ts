// Quién es el cliente para el chat de Digui (su conector SQL busca sus filas por customer_id), firmado para que el
// visitante no lo cambie. Lo verifica assistant/visitors.py en el repo de Digui.
import { createHmac } from "node:crypto";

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
