import assert from "node:assert/strict";
import { test } from "node:test";
import { days, fromLocalInput, longDate, num, shortDate, toLocalInput, waNumber } from "./format.ts";

test("fechas y números en castellano, en hora de Buenos Aires", () => {
  assert.equal(longDate("2026-11-09"), "Lunes 9 de noviembre");
  assert.equal(shortDate("2026-11-09"), "09/11/2026");
  assert.equal(num(80.94), "80,9");
  assert.equal(days(1), "1 día");
  assert.equal(days(12), "12 días");
  // 19:00 en Buenos Aires es 22:00 UTC, y vuelve igual al input
  const at = fromLocalInput("2026-11-09T19:00")!;
  assert.equal(at.toISOString(), "2026-11-09T22:00:00.000Z");
  assert.equal(toLocalInput(at), "2026-11-09T19:00");
  // Lo que no es un momento que exista no es una fecha (V8 leería "pronto" como el 1 de enero de 2000)
  for (const v of ["", "pronto", "2026-02-31T10:00", "2026-11-09T24:00", "2026-11-09"]) assert.equal(fromLocalInput(v), null, v);
});

test("WhatsApp: a los números de acá sin país les pone 549", () => {
  assert.equal(waNumber("1161250214"), "5491161250214");
  assert.equal(waNumber("011 6125-0214"), "5491161250214");
  assert.equal(waNumber("+54 11 6125 0214"), "5491161250214");
  assert.equal(waNumber("+54 9 11 6125-0214"), "5491161250214");
  assert.equal(waNumber("+44 7700 900123"), "447700900123");
});
