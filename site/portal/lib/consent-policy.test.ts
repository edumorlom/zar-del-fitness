import assert from "node:assert/strict";
import { test } from "node:test";
import { consentChanges, type Consents } from "./consent-policy.ts";

const empty: Consents = { terminos: null, transferencia: null, salud: null, huella: null, imagen: null, marketing: null };
const signed = { granted: true, version: "v1", source: "portal" as const, at: "2026-11-10", recorded_by_name: null };
const enrolled = { ...empty, terminos: signed, transferencia: signed, salud: signed };

function checked(...fields: string[]) {
  const form = new FormData();
  for (const field of fields) form.set(field, "on");
  return form;
}

test("el alta incompleta no deja respuestas parciales y renovar registra la versión nueva", () => {
  const incomplete = consentChanges(empty, "v1", { kind: "client", form: checked("terminos", "salud") });
  assert.equal(incomplete.missing, "transferencia");
  assert.deepEqual(incomplete.changes, []);
  const renewal = consentChanges(enrolled, "v2", { kind: "client", form: checked("terminos", "salud", "transferencia") });
  assert.equal(renewal.completed, true);
  assert.ok(renewal.changes.some((c) => c.kind === "terminos" && c.granted));
  assert.ok(!renewal.changes.some((c) => c.kind === "salud" || c.kind === "transferencia"));
});

test("el cliente puede retirar salud sin revocar los términos; las casillas de papel sin respuesta siguen sin respuesta", () => {
  const changed = consentChanges(enrolled, "v1", { kind: "client", form: checked("transferencia") });
  assert.ok(changed.changes.some((c) => c.kind === "salud" && !c.granted));
  assert.ok(!changed.changes.some((c) => c.kind === "terminos"));
  const staff = consentChanges(empty, "v1", { kind: "staff", form: checked("salud"), by: 7 });
  assert.deepEqual(staff.changes, [{ kind: "salud", granted: true }]);
});

test("la baja por correo sólo afecta promociones y se puede repetir", () => {
  assert.deepEqual(consentChanges(empty, "v1", { kind: "unsubscribe" }).changes, [{ kind: "marketing", granted: false }]);
  const unsubscribed = { ...enrolled, marketing: { ...signed, granted: false } };
  assert.deepEqual(consentChanges(unsubscribed, "v1", { kind: "unsubscribe" }).changes, []);
});
