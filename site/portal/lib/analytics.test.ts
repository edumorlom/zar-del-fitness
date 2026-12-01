import assert from "node:assert/strict";
import test from "node:test";
import { trackFormResult } from "./analytics.ts";
import type { FormState } from "./form.ts";

test("captures completion only after the action succeeds", async () => {
  const events: string[] = [];
  const { promise, resolve } = Promise.withResolvers<FormState>();
  const pending = trackFormResult(promise, "client_created", false, (event) => events.push(event));
  assert.deepEqual(events, []);

  const result = { ok: "Guardado.", redirectTo: "/portal/clientes/1" };
  resolve(result);
  assert.equal(await pending, result);
  assert.deepEqual(events, ["client_created"]);
});

test("captures only the rejection event for a returned form error", async () => {
  const events: string[] = [];
  const result = { error: "Revisá la fecha." };

  assert.equal(await trackFormResult(Promise.resolve(result), "checkin_created", false, (event) => events.push(event)), result);
  assert.deepEqual(events, ["checkin_created_rejected"]);
});

test("propagates a rejected action without capturing a completion", async () => {
  const events: string[] = [];
  const error = new Error("Write failed");
  const pending = trackFormResult(Promise.reject(error), "checkin_created", false, (event) => events.push(event));

  await assert.rejects(pending, error);
  assert.deepEqual(events, []);
});

test("does not repeat an attempt event when its action succeeds", async () => {
  const events: string[] = [];
  const capture = (event: string) => events.push(event);

  await trackFormResult(Promise.resolve({ ok: "Turno pedido." }), "booking_requested", true, capture);
  await trackFormResult(Promise.resolve({ error: "Horario ocupado." }), "booking_requested", true, capture);
  assert.deepEqual(events, ["booking_requested_rejected"]);
});

test("requires an explicit success result to capture a completion", async () => {
  const events: string[] = [];
  await trackFormResult(Promise.resolve(null), "checkin_deleted", false, (event) => events.push(event));
  assert.deepEqual(events, []);
});
