import assert from "node:assert/strict";
import { test } from "node:test";
import { emailText } from "./test-email-text.ts";
import { renderEvaluationEmail } from "./evaluation-email.ts";
import { greeting } from "./email-layout.ts";

const empty = { goal: null, breakfast: null, morning_snack: null, lunch: null, afternoon_snack: null, dinner: null, supplements: null };

test("la evaluación compara medidas redondeadas e incluye el año si la anterior fue el año pasado", () => {
  const result = renderEvaluationEmail({
    name: "Juan", date: "2026-01-15", weight: 80.04, fat: 15.2,
    prev: { date: "2025-12-03", weight: 80, fat: 14.6 }, diet: null,
  });
  assert.match(result.html, /Igual que el 3 de diciembre de 2025/);
  assert.match(result.html, /\+0,6 puntos desde el 3 de diciembre de 2025/);
  assert.equal(result.subject, "Tu evaluación ya está disponible");
  assert.deepEqual(result.attachments.map((asset) => asset.content_id), ["hero", "boton"]);
});

test("el saludo usa el primer nombre, sin mayúsculas sostenidas, y escapado", () => {
  assert.equal(greeting("MELANIE WOLMAN"), "Hola, Melanie.");
  assert.equal(emailText(greeting("<b>Ana")), "Hola, <b>Ana.");
  assert.equal(greeting("  "), "Hola.");
});

test("el plan aparece sólo si tiene algo, escapado y con sus saltos de línea", () => {
  const base = { name: "Juan", date: "2026-11-11", weight: 78.6, fat: 15.2, prev: { date: "2026-10-03", weight: 80, fat: 16 } };
  const { html: withDiet } = renderEvaluationEmail({ ...base, diet: { ...empty, goal: "Bajar <grasa>", lunch: "Pollo\nEnsalada" } });
  assert.match(withDiet, /Tu plan de alimentación/);
  assert.match(emailText(withDiet), /Bajar <grasa>/);
  assert.match(emailText(withDiet), /Pollo\nEnsalada/);
  assert.doesNotMatch(withDiet, /Desayuno/);
  for (const diet of [null, empty]) assert.doesNotMatch(renderEvaluationEmail({ ...base, diet }).html, /plan de alimentación/);
});
