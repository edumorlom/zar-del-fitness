import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import pg from "pg";

// Nunca usar DATABASE_URL del servicio ni las credenciales de correo.
const url = new URL(process.env.TEST_DATABASE_URL);
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
const schema = "test_" + randomUUID().replaceAll("-", "");
const admin = new pg.Client({ connectionString: url.href });
url.searchParams.set("options", "-csearch_path=" + schema);
process.env.DATABASE_URL = url.href;
delete process.env.ADMIN_EMAIL;
process.env.RESEND_API_KEY = "test";

test("portal en PostgreSQL", async (t) => {
  await admin.connect();
  await admin.query(`create schema ${schema}`);
  t.after(async () => {
    await admin.query(`drop schema ${schema} cascade`);
    await admin.end();
  });
  const { db } = await import("../portal/lib/db.ts");
  t.after(() => db.end());
  assert.equal((await db.query("select current_schema()")).rows[0].current_schema, schema);
  const { migrate } = await import("../portal/lib/migrate.ts");
  const { getClient, listClients, dashboardClients, CLIENT_PAGE_SIZE } = await import("../portal/lib/data.ts");
  const { sendEvaluationReminders } = await import("../portal/lib/reminders.ts");
  const { todayISO } = await import("../portal/lib/format.ts");
  const viewer = { id: 1, scopes: ["admin"] };
  // "Hoy" es el de la web, en hora argentina: el current_date de PostgreSQL (UTC) ya es mañana de 21 a 24 h.
  const today = todayISO();
  const day = `'${today}'::date`;
  const filters = { active: true, page: 1, today };
  const key = "alumnos/" + randomUUID() + "/foto.jpg?v=123";
  await t.test("base nueva y actualización concurrente de rutas sin perder versiones ni duplicar usuarios", async () => {
    await Promise.all([migrate(), migrate()]);
    await db.query("insert into users(name, photo_url, certificate_url) values ('Ana', $1, $2)", [
      "/archivos/" + key, "/archivos/" + key.replace("foto.jpg", "certificado.pdf"),
    ]);
    await db.query("truncate portal_migrations");
    await Promise.all([migrate(), migrate()]);
    const client = await getClient(1);
    assert.equal(client.photo_url, "/portal/archivos/" + key);
    assert.equal(client.certificate_url, "/portal/archivos/" + key.replace("foto.jpg", "certificado.pdf"));
    assert.equal((await db.query("select from users")).rowCount, 1);
    await db.query(`update users set pass_expires = ${day} + 30 where id = 1`);
    assert.notEqual((await getClient(1)).revision, client.revision);
  });
  await t.test("el retiro se interrumpe ante datos pendientes y se puede repetir", async () => {
    const retire = readFileSync(new URL("retire-portal.sql", import.meta.url), "utf8");
    const c = await db.connect();
    try {
      await c.query(`alter table users add column legacy_last_weight numeric, add column role text default 'user';
        update users set legacy_last_weight = 70;
        create table cancel_requests(id int)`);
      await assert.rejects(c.query(retire), /mediciones/);
      await c.query("rollback");
      await c.query("update users set legacy_last_weight = null, role = 'coach'");
      await assert.rejects(c.query(retire), /roles/);
      await c.query("rollback");
      await c.query("update users set role = 'user'; insert into cancel_requests values (1)");
      await assert.rejects(c.query(retire), /solicitudes/);
      await c.query("rollback");
      await c.query("delete from cancel_requests");
      await c.query(retire);
      await c.query(retire);
    } finally {
      c.release();
    }
  });
  await t.test("paginación estable, filtros por coach, último control y desempate por id", async () => {
    await db.query(`insert into users(name) select 'Ana' from generate_series(1, $1::int)`, [CLIENT_PAGE_SIZE]);
    await db.query(`update users set coach_id = 1 where id = 2;
      insert into checkins(client_id,date,weight_kg,body_fat_pct) values
        (2, ${day} - 46, 72, 23), (2, ${day} - 46, 71, 22)`);
    const a = await listClients(viewer, filters);
    const b = await listClients(viewer, { ...filters, page: 2 });
    assert.equal(a.total, CLIENT_PAGE_SIZE + 1);
    assert.equal(b.rows.length, 1);
    assert.ok(!a.rows.some((r) => r.id === b.rows[0].id));
    const coach = { id: 1, scopes: ["coach"] };
    assert.equal((await listClients(coach, { ...filters, coach: 3 })).total, 1);
    assert.equal((await listClients(viewer, { ...filters, status: "atrasado" })).total, 1);
    assert.equal((await listClients(viewer, { ...filters, order: "-medidas" })).rows[0].last_weight, 71);
    const [row] = await dashboardClients(coach, null, "");
    assert.deepEqual([row.last_fat, row.prev_fat], [22, 23]);
  });
  await t.test("recordatorios concurrentes, reservas y reintentos con transporte simulado", async (sub) => {
    let sent = 0;
    let ok = true;
    sub.mock.method(globalThis, "fetch", async () => {
      sent++;
      return new Response("", { status: ok ? 200 : 503 });
    });
    await db.query(`update users set email = id || '@example.org' where id <= 3;
      insert into checkins(client_id,date,weight_kg,body_fat_pct) values
        (1, ${day} - 90, 70, 22), (3, ${day} - 90, 72, 22);
      insert into appointments(client_id, starts_at, ends_at) values(3, now()+interval '1 day', now()+interval '2 days')`);
    await Promise.all([sendEvaluationReminders(), sendEvaluationReminders()]);
    assert.equal(sent, 1);
    await db.query("update appointments set status = 'cancelled'");
    ok = false;
    assert.equal(await sendEvaluationReminders(), 0);
    ok = true;
    assert.equal(await sendEvaluationReminders(), 1);
    assert.equal(await sendEvaluationReminders(), 0);
    assert.equal(sent, 3);
  });
  await t.test("Mercado Pago sin conexión retenida, devolución adelantada y avisos simultáneos", async (sub) => {
    process.env.MP_ACCESS_TOKEN = "test";
    const { settleMercadoPago } = await import("../portal/lib/payments-data.ts");
    const { rows: [order] } = await db.query(
      "insert into payments(client_id, method, plan, amount) values(2,'mercadopago','Premium',500) returning id"
    );
    const slow = Promise.withResolvers();
    const started = Promise.withResolvers();
    let first = true;
    let status = "approved";
    sub.mock.method(globalThis, "fetch", async (url) => {
      const data = { id: url.split("/").at(-1), status, external_reference: String(order.id), transaction_amount: 500, currency_id: "ARS" };
      if (first) {
        first = false;
        started.resolve();
        await slow.promise;
      }
      return Response.json(data);
    });
    const late = settleMercadoPago("00101");
    await started.promise;
    assert.equal(db.totalCount, db.idleCount);
    status = "refunded";
    assert.equal((await settleMercadoPago("101")).state, "reversed");
    slow.resolve();
    assert.equal((await late).state, "reversed");
    assert.equal((await getClient(2)).pass_expires, null);

    status = "approved";
    const results = await Promise.all([settleMercadoPago("102"), settleMercadoPago("102")]);
    assert.ok(results.every((x) => x.state === "approved" && x.passAfter === results[0].passAfter));
    assert.equal((await db.query("select from payments where status = 'approved'")).rowCount, 1);
    const until = (await getClient(2)).pass_expires;
    assert.ok(until);
    assert.equal((await settleMercadoPago("103")).state, "approved");
    assert.ok((await getClient(2)).pass_expires > until);
    status = "charged_back";
    assert.equal((await settleMercadoPago("103")).state, "reversed");
    assert.equal((await getClient(2)).pass_expires, until);
    status = "approved";
    assert.equal((await settleMercadoPago("103")).state, "reversed");
    assert.equal((await getClient(2)).pass_expires, until);
  });
  await t.test("Calendar sin transacciones abiertas, edición en vuelo y reintento tras una caída", async () => {
    const { syncCalendarEvent } = await import("../portal/lib/calendar-sync.ts");
    const eventId = randomUUID().replaceAll("-", "");
    const { rows: [a] } = await db.query(
      `insert into appointments(client_id, starts_at, ends_at, status, google_event_id)
       values(2, now()+interval '3 days', now()+interval '3 days 30 minutes', 'confirmed', $1) returning id,starts_at`, [eventId]
    );
    const started = Promise.withResolvers();
    const slow = Promise.withResolvers();
    const first = syncCalendarEvent(eventId, async (id, event, create) => {
      started.resolve({ id, event, create });
      return slow.promise;
    });
    const job = await started.promise;
    assert.equal(job.create, true);
    assert.equal(job.event.start.getTime(), a.starts_at.getTime());
    assert.equal(db.idleCount, db.totalCount);
    let duplicate = false;
    assert.equal(await syncCalendarEvent(eventId, async () => { duplicate = true; return true; }), false);
    assert.equal(duplicate, false);
    await db.query("update appointments set starts_at=starts_at+interval '1 hour', ends_at=ends_at+interval '1 hour' where id=$1", [a.id]);
    slow.resolve(true);
    assert.equal(await first, false);
    let moved;
    assert.equal(await syncCalendarEvent(eventId, async (_, e) => { moved = e; return true; }), true);
    assert.equal(moved.start.getTime(), a.starts_at.getTime() + 3600000);
    await db.query("update appointments set status='cancelled' where id=$1", [a.id]);
    let cancelled;
    assert.equal(await syncCalendarEvent(eventId, async (_, e) => { cancelled = e; return false; }), false);
    assert.equal(cancelled, null);
    assert.equal((await db.query("select attempts from calendar_sync")).rows[0].attempts, 1);
    await db.query("update calendar_sync set due_at=now(),lease_until=now()-interval '1 second'");
    assert.equal(await syncCalendarEvent(eventId, async (_, e) => e === null), true);
    assert.equal((await db.query("select from calendar_sync")).rowCount, 0);
  });
  await t.test("una reversión de transacción no publica el turno y el borrado en cascada encola la baja", async () => {
    const { tx } = await import("../portal/lib/db.ts");
    const insert = `insert into appointments(client_id, starts_at, ends_at, status, google_event_id)
      values(4, now()+interval '7 days', now()+interval '7 days 30 minutes','confirmed','calendar-test')`;
    await assert.rejects(tx(async (c) => { await c.query(insert); throw Error("rollback"); }), /rollback/);
    assert.equal((await db.query("select from calendar_sync")).rowCount, 0);
    await db.query(insert);
    await db.query("delete from users where id=4");
    assert.equal((await db.query("select appointment_id from calendar_sync where event_id='calendar-test'")).rows[0].appointment_id, null);
  });
  await t.test("una carga privada incompleta limpia ambos tamaños y el original", async (sub) => {
    const { uploadPhoto, deleteFiles } = await import("../portal/lib/client-photos.ts");
    const { photoKeys } = await import("../portal/lib/photo-file.ts");
    const { default: sharp } = await import("sharp");
    Object.assign(process.env, {
      BUCKET_ENDPOINT: "https://bucket.invalid", BUCKET_NAME: "test", BUCKET_ACCESS_KEY_ID: "test", BUCKET_SECRET_ACCESS_KEY: "test",
    });
    const original = key.split("?")[0];
    const bytes = await sharp({ create: { width: 40, height: 60, channels: 3, background: "#f9f9f9" } }).jpeg().toBuffer();
    const photo = { type: "jpg", contentType: "image/jpeg", bytes };
    let fail = true;
    const uploads = [];
    const deleted = [];
    sub.mock.method(console, "error", () => {});
    sub.mock.method(globalThis, "fetch", async (url, init) => {
      const path = new URL(url).pathname.slice(1);
      if (init.method === "DELETE") deleted.push(path);
      else {
        uploads.push(init.headers["Content-Type"]);
        if (fail && path.includes("/preview/")) return new Response(null, { status: 503 });
      }
      return new Response(null, { status: 200 });
    });
    assert.ok(await uploadPhoto(original, photo));
    assert.deepEqual(uploads, ["image/webp", "image/webp"]);
    assert.deepEqual(deleted.sort(), photoKeys(original).sort());
    fail = false;
    uploads.length = deleted.length = 0;
    assert.equal(await uploadPhoto(original, photo), null);
    assert.deepEqual(uploads, ["image/webp", "image/webp", "image/jpeg"]);
    assert.equal(deleted.length, 0);
    await deleteFiles([original]);
    assert.deepEqual(deleted.sort(), photoKeys(original).sort());
  });
});
