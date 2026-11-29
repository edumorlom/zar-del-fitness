import assert from "node:assert/strict";
import { test } from "node:test";
import { renderBroadcastEmail } from "./broadcast-email.ts";

test("el correo masivo: {nombre} en asunto y texto, párrafos, saltos de línea y todo escapado", () => {
  const { subject, html, attachments } = renderBroadcastEmail({
    name: "JUAN PÉREZ",
    subject: "{nombre}, novedades",
    body: "Hola, {Nombre}.\r\n\r\nPrimera línea\nsegunda <b>línea</b>\n\n\n\nChau",
  });
  assert.equal(subject, "Juan, novedades");
  assert.match(html, /Hola, Juan\./);
  assert.match(html, /Primera línea<br>segunda &#60;b&#62;línea&#60;\/b&#62;/);
  assert.match(html, />Chau</);
  assert.match(html, /<h2[^>]*>Juan, novedades<\/h2>/);
  const embedded = [...html.matchAll(/src="cid:([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(embedded, attachments.map((asset) => asset.content_id));
  assert.ok(embedded.length > 0);
  assert.match(html, /href="https:\/\/zardelfitness\.com\.ar\/portal\/ingresar"/);
  assert.match(html, /Escribinos por WhatsApp/);
  assert.doesNotMatch(html, /\{nombre\}/i);
});

test("el correo de promociones trae el link de baja; el aviso, no", () => {
  const url = "https://zardelfitness.com.ar/portal/correos?c=7&t=abc";
  const promo = renderBroadcastEmail({ name: "Ana", subject: "Promo", body: "Hola", unsubscribe: url });
  assert.match(promo.html, /href="https:\/\/zardelfitness\.com\.ar\/portal\/correos\?c=7&#38;t=abc"/);
  assert.match(promo.html, /date de baja acá/);
  assert.match(promo.html, /retiro o bloqueo, total o parcial/);
  const notice = renderBroadcastEmail({ name: "Ana", subject: "Cerramos el lunes", body: "Hola" });
  assert.doesNotMatch(notice.html, /date de baja/);
});
