import assert from "node:assert/strict";
import { test } from "node:test";
import { hasClerkSession, signedIn } from "./clerk-cookies.ts";

test("con sesión sólo si Clerk tiene un __client_uat que no es 0", () => {
  assert.equal(signedIn("a=1; __client_uat=1762530000"), true);
  assert.equal(signedIn("__client_uat_Ab-1x=1762530000; a=1"), true);
  assert.equal(signedIn("__client_uat=0; __client_uat_Ab1=0"), false);
  assert.equal(signedIn("a=1; x__client_uat=17"), false);
  assert.equal(signedIn(""), false);
});

test("reconoce la cookie de sesión que luego verificará Clerk", () => {
  assert.ok(hasClerkSession([{ name: "__session", value: "jwt" }]));
  assert.ok(hasClerkSession([{ name: "__session_dev", value: "jwt" }]));
  assert.equal(hasClerkSession([{ name: "__client_uat", value: "1" }]), false);
  assert.equal(hasClerkSession([{ name: "__session", value: "" }]), false);
});
