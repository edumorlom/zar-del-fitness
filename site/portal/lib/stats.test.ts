import assert from "node:assert/strict";
import { test } from "node:test";
import { dashboard } from "./stats.ts";

test("dashboard: cobertura, controles por semana, mejoras y por coach", () => {
  const base = { plan: null, active: true, client_since: "2025-01-01", coach_id: 7, coach_name: "Zar", coach_photo: null, last_fat: null, prev_fat: null };
  const rows = [
    { ...base, id: 1, last_date: "2026-10-30", plan: "Premium", last_fat: 14, prev_fat: 16 }, // al día, mejoró
    { ...base, id: 2, last_date: "2026-09-25", last_fat: 20, prev_fat: 19 }, // por vencer, no mejoró
    { ...base, id: 3, last_date: "2026-01-01", client_since: "2026-10-20" }, // atrasado, alta reciente
    { ...base, id: 4, last_date: null }, // sin control
    { ...base, id: 5, last_date: "2026-10-30", active: false }, // dado de baja: no cuenta
  ];
  const checkins = [{ date: "2026-10-30", client_id: 1 }, { date: "2026-09-25", client_id: 2 }];
  const d = dashboard(rows, checkins, "2026-11-03");
  assert.equal(d.total, 4);
  assert.deepEqual(d.by, { "al-dia": 1, "por-vencer": 1, atrasado: 1, "sin-control": 1 });
  assert.equal(d.coverage, 25);
  assert.equal(d.coverageWithDue, 50);
  assert.equal(d.last30, 1);
  assert.equal(d.prev30, 1);
  assert.equal(d.improved, 1);
  assert.equal(d.comparable, 2);
  assert.equal(d.newLast, 1);
  assert.equal(d.weeks.length, 12);
  assert.equal(d.weeks.at(-1)!.week, "2026-11-02"); // el lunes de esta semana
  assert.equal(d.weeks.reduce((s, w) => s + w.count, 0), 2);
  assert.equal(d.plans.find((p) => p.plan === "Premium")!.n, 1);
  assert.deepEqual(d.perCoach[0], { id: 7, name: "Zar", photo: null, clients: 4, coverage: 25, checkins30: 1, late: 1 });
});

test("el tablero no adelanta altas ni controles futuros de la misma semana", () => {
  const row = { id: 1, plan: null, active: true, client_since: "2026-11-04", coach_id: null, coach_name: null, coach_photo: null,
    last_date: null, last_fat: null, prev_fat: null };
  const d = dashboard([row], [{ date: "2026-11-04", client_id: 1 }], "2026-11-03");
  assert.equal(d.newLast, 0);
  assert.equal(d.last30, 0);
  assert.equal(d.weeks.at(-1)!.count, 0);
});
