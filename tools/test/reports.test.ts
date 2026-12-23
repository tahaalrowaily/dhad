import { test } from "node:test";
import assert from "node:assert/strict";
import { MOST, reportsFile } from "../reports.ts";

const report = (id: number, more = {}) => ({ id, task_id: `irab/quran/s00${id}a0001`, owner: "one", checker: "irab-0.7.0", reason: "its ending | does not show a سكون", note: "the م merges\ninto the ب", evidence: null, status: "open", created_at: "2026-12-22 20:25:30", ...more });
const text = (task: string, places: object[], more = {}) => ({ task, page: "https://dhadproject.org/x", owners: ["two"], at: "2026-12-22 14:40:00", places, ...more }) as any;

test("reports: one file lists what is open, each on one row of its table, and says how to answer it", () => {
  const md = reportsFile([report(1), report(2, { status: "accepted" }), report(3, { note: "ask @someone" })], [text("wujuh/a/00114", [{ kind: "note", where: "line 3", text: "يعين", what: "read يعني", reading: "يعني" }])]);
  assert.match(md, /2 reports are open/);
  assert.match(md, /1 place in 1 text\./);
  assert.ok(!md.includes("s002a0001"));
  const rows = md.split("\n").filter((l) => /^\| \[/.test(l));
  assert.equal(rows.length, 3);
  assert.ok(rows[0].includes("its ending \\| does not show") && rows[0].includes("the م merges into the ب"));
  assert.ok(!/@someone/.test(md), "a name in a note calls nobody");
  assert.match(md, /decline <report>/);
  assert.match(md, /settle <task> fixed/);
});
test("reports: no reading is offered for a sacred text; a long list says how many are left; nothing open says so", () => {
  assert.ok(!reportsFile([], [text("hadith/x/1", [{ kind: "note", where: "a", text: "b", what: "c", reading: "SECRET" }], { sacred: true })]).includes("SECRET"));
  assert.match(reportsFile(Array.from({ length: MOST + 5 }, (_, i) => report(i + 1)), null), /and 5 more/);
  const none = reportsFile([], []);
  assert.equal(none.match(/None is open\./g)?.length, 2);
  assert.ok(!none.includes("| --- |"));
});
