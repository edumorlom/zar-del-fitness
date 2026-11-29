import assert from "node:assert/strict";
import { test } from "node:test";
import { bookableDays, daySlots, freeSlots, hoursFrom, monthGrid, shiftMonth, slotTimeError } from "./slots.ts";

const hours = hoursFrom({ dias: ["lunes", "viernes"], turnos: [{ abre: "08:00", cierra: "12:00" }] });
const now = new Date("2026-11-08T12:00:00Z");
const appointments = Array.from({ length: 5 }, (_, i) => ({
  start: new Date(Date.parse("2026-11-13T11:00:00Z") + i * 30 * 60_000),
  end: new Date(Date.parse("2026-11-13T11:30:00Z") + i * 30 * 60_000),
}));

test("el admin puede mover a cualquier minuto futuro, incluso fuera de los viernes y con poca anticipación", () => {
  const sunday = new Date("2026-11-08T09:07:00-03:00");
  const lateFriday = new Date("2026-11-13T23:47:00-03:00");
  assert.equal(slotTimeError(sunday, hours, now, "adminMove"), null);
  assert.equal(slotTimeError(lateFriday, hours, now, "adminMove"), null);
  assert.equal(slotTimeError(sunday, hours, now, "customer"), "friday");
  assert.equal(slotTimeError(lateFriday, hours, now, "customer"), "occupied");
  assert.equal(slotTimeError(appointments[0].start, hours, now, "customer"), null);
  assert.ok(slotTimeError(now, hours, now, "adminMove"));
  assert.ok(slotTimeError(new Date(NaN), hours, now, "adminMove"));
});

test("un turno movido a un minuto intermedio ocupa ambos horarios de cliente que se superponen", () => {
  const moved = { start: new Date("2026-11-13T08:17:00-03:00"), end: new Date("2026-11-13T08:47:00-03:00") };
  const free = freeSlots("2026-11-13", hours, [moved], [], now);
  assert.equal(free[0].start.toISOString(), "2026-11-13T12:00:00.000Z");
});

test("el quinto turno se puede pedir y después se cierra la disponibilidad de todo el viernes", () => {
  assert.equal(freeSlots("2026-11-13", hours, appointments.slice(0, 4), [], now).length, 4);
  assert.deepEqual(freeSlots("2026-11-13", hours, appointments, [], now), []);
});

test("los eventos de Google bloquean horarios pero no consumen los 5 cupos de control", () => {
  assert.equal(freeSlots("2026-11-13", hours, [], appointments, now).length, 3);
});

test("turnos: viernes en los tramos del gimnasio, sin lo ocupado ni lo de dentro de 12 horas", () => {
  const hours = hoursFrom({ dias: ["lunes", "martes", "miércoles", "jueves", "viernes"], turnos: [{ abre: "08:00", cierra: "12:00" }, { abre: "14:30", cierra: "21:00" }] });
  assert.equal(daySlots("2026-11-07", hours).length, 0); // sábado: cerrado
  for (const day of ["2026-11-08", "2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12", "2026-11-14"]) {
    assert.deepEqual(daySlots(day, hours), [], day);
  }
  const friday = daySlots("2026-11-13", hours);
  assert.equal(friday.length, 8 + 13); // 08:00–12:00 y 14:30–21:00 de a 30 minutos
  assert.equal(friday[0].start.toISOString(), "2026-11-13T11:00:00.000Z"); // 08:00 en Buenos Aires
  assert.equal(friday.at(-1)!.start.toISOString(), "2026-11-13T23:30:00.000Z"); // el último arranca 20:30
  // Ocupado de 08:15 a 09:00 (Google) y el turno de las 15:00 (portal): se van 08:00, 08:30 y 15:00
  const taken = [
    { start: new Date("2026-11-13T11:15:00Z"), end: new Date("2026-11-13T12:00:00Z") },
    { start: new Date("2026-11-13T18:00:00Z"), end: new Date("2026-11-13T18:30:00Z") },
  ];
  const free = freeSlots("2026-11-13", hours, [taken[1]], [taken[0]], new Date("2026-11-08T12:00:00Z"));
  assert.equal(free.length, friday.length - 3);
  // Con "ahora" el viernes 05:00, no entra nada antes de las 17:00
  const late = freeSlots("2026-11-13", hours, [], [], new Date("2026-11-13T08:00:00Z"));
  assert.equal(late[0].start.toISOString(), "2026-11-13T20:00:00.000Z");
  assert.deepEqual(bookableDays("2026-11-06", hours), ["2026-11-13", "2026-11-20", "2026-11-27", "2026-12-04"]);
  assert.deepEqual(bookableDays("2026-11-06", hoursFrom({ dias: ["lunes"], turnos: [{ abre: "08:00", cierra: "12:00" }] })), []);
  const grid = monthGrid("2026-11"); // noviembre 2026 empieza un domingo
  assert.equal(grid.length, 42);
  assert.equal(grid[0], "2026-10-26"); // el lunes anterior
  assert.equal(grid[6], "2026-11-01");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
});

test("el turno de la noche anterior bloquea su intervalo y conserva el cupo del viernes", () => {
  const midnightHours = hoursFrom({ dias: ["viernes"], turnos: [{ abre: "00:00", cierra: "01:00" }] });
  const overnight = { start: new Date("2026-11-12T23:47:00-03:00"), end: new Date("2026-11-13T00:17:00-03:00") };
  const free = freeSlots("2026-11-13", midnightHours, [overnight, ...appointments.slice(0, 4)], [], now);
  assert.deepEqual(free.map((s) => s.start.toISOString()), ["2026-11-13T03:30:00.000Z"]);
});
