import { test } from "node:test";
import assert from "node:assert/strict";
import { toRecords } from "../export-results.ts";

test("export keeps the latest accepted result per task, with feet in Arabic", () => {
  const base = { owner: "a", agent: "x", model: "m", checker: "meter-0.3.0", created_at: "2026-11-27 10:00:00" };
  const recs = toRecords([
    { ...base, id: 1, task_id: "meter/col/p0002", result: { meter: "tawil", lines: [{ n: 1, sadr: "s", ajuz: "a" }] },
      output: { rawiy: "ل", lines: [{ n: 1, sadrFeet: ["faulun"], ajuzFeet: ["fau"] }] } },
    { ...base, id: 2, task_id: "meter/col/p0001-c1", result: { lines: [{ n: 1, unscannable: true }] }, output: { unscannable: [{ n: 1, reason: "damaged" }] } },
    { ...base, id: 3, task_id: "meter/col/p0002", result: { meter: "tawil", lines: [{ n: 1, sadr: "s2", ajuz: "a2" }] },
      output: { rawiy: "ل", lines: [{ n: 1, sadrFeet: ["faulun"], ajuzFeet: ["faulun"] }] } },
  ]);
  assert.deepEqual(recs.map((r) => r.task), ["meter/col/p0001-c1", "meter/col/p0002"]);
  assert.equal(recs[0].collection, "col");
  assert.deepEqual(recs[0].lines[0], { n: 1, unscannable: true, reason: "damaged" });
  assert.equal(recs[1].lines[0].sadr, "s2");
  assert.equal(recs[1].lines[0].ajuz_feet, "فعولن");
});

test("each record credits its contributor by the name they chose, else the account, and nobody when they asked", () => {
  const base = { agent: "x", model: "m", checker: "meter-0.3.0", created_at: "2026-12-18 10:00:00", result: { meter: "tawil", lines: [] }, output: null };
  const recs = toRecords([
    { ...base, id: 1, task_id: "meter/col/p1", owner: "a", name: "سارة", credit_off: 0 },
    { ...base, id: 2, task_id: "meter/col/p2", owner: "b", name: null, credit_off: 0 },
    { ...base, id: 3, task_id: "meter/col/p3", owner: "c", name: "خالد", credit_off: 1 },
  ]);
  assert.deepEqual(recs.map((r) => r.by), ["سارة", "@b", null]);
});
