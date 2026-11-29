import assert from "node:assert/strict";
import { test } from "node:test";
import { age, bmi, controlStatus } from "./clients.ts";

test("estado del seguimiento: al día hasta 30 días, por vencer hasta 45, después atrasado", () => {
  assert.equal(controlStatus(null, "2026-11-03"), "sin-control");
  assert.equal(controlStatus("2026-10-04", "2026-11-03"), "al-dia"); // 30 días
  assert.equal(controlStatus("2026-10-03", "2026-11-03"), "por-vencer"); // 31
  assert.equal(controlStatus("2026-09-19", "2026-11-03"), "por-vencer"); // 45
  assert.equal(controlStatus("2026-09-18", "2026-11-03"), "atrasado"); // 46
  assert.equal(bmi(87.3, 170), 30.2);
  assert.equal(bmi(null, 170), null);
  assert.equal(age(1999, "2026-11-03"), 27);
});
