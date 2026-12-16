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
  const filters = { active: true, page: 1, today: todayISO() };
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
    await db.query("update users set pass_expires = current_date + 30 where id = 1");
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
        (2, current_date - 46, 72, 23), (2, current_date - 46, 71, 22)`);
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
  await t.test("recordatorios concurrentes, reservas y reintentos con transporte simulado", async () => {
    let sent = 0;
    let ok = true;
    t.mock.method(globalThis, "fetch", async () => {
      sent++;
      return new Response("", { status: ok ? 200 : 503 });
    });
    await db.query(`update users set email = id || '@example.org' where id <= 3;
      insert into checkins(client_id,date,weight_kg,body_fat_pct) values
        (1, current_date - 90, 70, 22), (3, current_date - 90, 72, 22);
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
});
