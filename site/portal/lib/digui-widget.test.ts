import assert from "node:assert/strict";
import { test } from "node:test";
import { syncChatIdentity } from "./digui-widget.ts";

function page() {
  const calls: unknown[][] = [];
  const host = new EventTarget();
  function loadChat() {
    Object.assign(host, { diguiChat: { identify: (...args: unknown[]) => calls.push(args) } });
    host.dispatchEvent(new Event("digui:chat-ready"));
  }
  return { host, calls, loadChat };
}

const member = { customerId: "45", exp: 1800003600, signature: "signed" };
const identified = [{ customer_id: "45" }, member.exp, member.signature];
const guest = [{}, 0, ""];

test("si Clerk confirma la sesión mientras se descarga el chat, Digui recibe el cliente al arrancar", () => {
  const { host, calls, loadChat } = page();
  const stop = syncChatIdentity(host, {});
  stop();
  syncChatIdentity(host, member);
  loadChat();
  assert.deepEqual(calls, [identified]);
});

test("cambiar de cuenta mientras se descarga el chat descarta la firma anterior", () => {
  const { host, calls, loadChat } = page();
  const stop = syncChatIdentity(host, { ...member, customerId: "12", signature: "old" });
  stop();
  syncChatIdentity(host, member);
  loadChat();
  assert.deepEqual(calls, [identified]);
});

test("al cerrar sesión antes de que cargue el chat, Digui sólo recibe al visitante", () => {
  const { host, calls, loadChat } = page();
  const stop = syncChatIdentity(host, member);
  stop();
  syncChatIdentity(host, {});
  loadChat();
  assert.deepEqual(calls, [guest]);
});

test("con el chat ya cargado actualiza el cliente de inmediato y lo retira al salir", () => {
  const { host, calls, loadChat } = page();
  loadChat();
  const stop = syncChatIdentity(host, member);
  assert.deepEqual(calls, [identified]);
  stop();
  assert.deepEqual(calls, [identified, guest]);
});
