import { parseDay } from "./calendar.ts";
import { mcpGuide } from "./mcp-tools.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { customerId, dietReply, keyOk, phoneTail } from "./digui-api.ts";

test("las instrucciones anuncian la URL pública del servidor MCP", () => {
  for (const [headers, base] of [
    [{ host: "localhost:3000" }, "http://localhost:3000"],
    [{ host: "internal", "x-forwarded-host": "ZARdelfitness.com.ar, proxy.internal" }, "https://zardelfitness.com.ar"],
    [{}, "https://zardelfitness.com.ar"],
  ] as const) {
    const request = new Request("http://internal", { headers: new Headers(Object.entries(headers)) });
    assert.ok(mcpGuide(request).includes(`MCP: ${base}/portal/api/digui/mcp`));
  }
});

test("la clave: solo Bearer con la clave exacta, y nunca sin clave configurada", () => {
  assert.equal(keyOk("Bearer s3cret", "s3cret"), true);
  for (const h of [null, "", "s3cret", "Bearer s3cre", "Bearer s3cret ", "bearer s3cret"]) assert.equal(keyOk(h, "s3cret"), false, String(h));
  assert.equal(keyOk("Bearer ", ""), false);
  assert.equal(keyOk("Bearer x", undefined), false);
});
test("el teléfono: los últimos 7 dígitos, con o sin 9, 0 y 15", () => {
  for (const p of ["+54 9 11 5555-1234", "11 5555-1234", "011 15 5555-1234", "+5491155551234"]) assert.equal(phoneTail(p), "5551234", p);
  assert.equal(phoneTail("0351 15 555-1234"), phoneTail("+54 9 351 555-1234"));
  for (const p of [null, undefined, "", "123456", "abc"]) assert.equal(phoneTail(p), null, String(p));
});
test("customer_id: entero positivo, como número o texto", () => {
  assert.equal(customerId(12), 12); assert.equal(customerId("12"), 12);
  for (const v of ["12abc", "", " 12", 0, -3, 1.5, null, undefined, "0"]) assert.equal(customerId(v), null, String(v));
});
test("el día debe existir en el calendario", () => {
  assert.equal(parseDay("2026-11-06"), "2026-11-06");
  for (const d of [null, "", "2026-13-01", "2026-02-30", "06/11/2026", "2026-11-6"]) assert.equal(parseDay(d), null, String(d));
});

test("ver_dieta: el plan vigente, sólo las comidas cargadas y en el orden del portal", () => {
  const empty = { goal: null, breakfast: null, morning_snack: null, lunch: null, afternoon_snack: null, dinner: null, supplements: null };
  const r = dietReply({ ...empty, date: "2026-11-13", goal: " Bajar grasa ", dinner: "Merluza", breakfast: "Avena\nCafé", lunch: "  " });
  assert.equal(r.ok, true);
  assert.equal(r.mensaje, "Tu plan de alimentación es el de la evaluación del Viernes 13 de noviembre (objetivo: Bajar grasa). Tiene desayuno y cena.");
  assert.deepEqual(r.plan, {
    desde: "2026-11-13",
    objetivo: "Bajar grasa",
    comidas: [{ comida: "Desayuno", detalle: "Avena\nCafé" }, { comida: "Cena", detalle: "Merluza" }],
  });
  assert.match(dietReply({ ...empty, date: "2026-11-13", supplements: "Creatina" }).mensaje, /evaluación del Viernes 13 de noviembre\. Tiene suplementos\.$/);
  assert.match(dietReply({ ...empty, date: "2026-11-13", goal: "Ganar masa" }).mensaje, /No tiene comidas cargadas\.$/);
  assert.deepEqual(dietReply(null), { ok: true, mensaje: "Todavía no tenés un plan de alimentación cargado: te lo da tu coach en la evaluación.", plan: null });
});
