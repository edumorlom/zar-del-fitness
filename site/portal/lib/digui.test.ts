import assert from "node:assert/strict";
import { test } from "node:test";
import { newChatSession, SESSION_SECONDS, validChatSession } from "./chat-session.ts";
import { signVisitor } from "./digui.ts";

test("la firma es la misma que verifica Digui (su assistant/test_sql.py)", () => {
  assert.equal(
    signVisitor("s3cret", "rcp-1", { customer_id: "123" }, 1800003600).signature,
    "6c26fc6d87d4059c5c01ec0de54c5ab2433531fb639afb01d182a52106c1232d"
  );
});

test("firma los valores de identidad con las claves ordenadas y un vencimiento de una hora", () => {
  const before = Math.floor(Date.now() / 1000);
  const first = signVisitor("key", "rcp", { z: "á/3", a: "10" });
  assert.ok(first.exp >= before + 3600 && first.exp <= Math.floor(Date.now() / 1000) + 3600);
  assert.equal(first.signature, signVisitor("key", "rcp", { a: "10", z: "á/3" }, first.exp).signature);
});

test("la sesión anónima de la web se valida antes de pedir el pase", () => {
  const now = 1800000000000;
  const session = newChatSession("test", now);
  assert.ok(validChatSession("test", session, now));
  assert.notEqual(session, newChatSession("test", now));
  assert.equal(validChatSession("test", session, now + SESSION_SECONDS * 1000), false);
  assert.equal(validChatSession("different", session, now), false);
  assert.equal(validChatSession("test", session.slice(0, -4), now), false);
  assert.equal(validChatSession("test", undefined, now), false);
});
