import { test } from "node:test";
import assert from "node:assert/strict";
import { recheck, loadTasks } from "../recheck.ts";

const IMRU = { sadr: "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" };

test("a result that today's checker refuses is listed with its reason", () => {
  const tasks = loadTasks("data", new Set());
  const ok = { id: 1, task_id: "meter/example-02", owner: "a", checker: "meter-0.1.0", created_at: "", result: { task: "meter/example-02", meter: "tawil", lines: [{ n: 1, ...IMRU }] } };
  const bad = { ...ok, id: 2, result: { ...ok.result, meter: "kamil" } };
  const r = recheck([ok, bad, { ...ok, id: 3, task_id: "meter/gone" }], tasks, new Map());
  assert.equal(r.checked, 2);
  assert.deepEqual(r.missing, ["meter/gone"]);
  assert.equal(r.failed.length, 1);
  assert.equal(r.failed[0].id, 2);
});

test("a checker pull request is compared by the submissions each report lists as refused", async () => {
  const { failingIds } = await import("../checker-pr.ts");
  const md = "# Re-check\n\n- Results checked: 3\n\n| Submission | Task | Owner | Accepted by | Reason now |\n| --- | --- | --- | --- | --- |\n| 7 | `evidence/x` | a | e | why |\n| 12 | `meter/y` | b | m | why |\n";
  assert.deepEqual([...failingIds(md)], [7, 12]);
  assert.equal(failingIds("Nothing to review.\n").size, 0);
});
