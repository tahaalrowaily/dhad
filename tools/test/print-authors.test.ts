import { test } from "node:test";
import assert from "node:assert/strict";
import { agreedDeaths, authorTasks } from "../print-authors.ts";
import { mostlyArabic } from "../scan-mixed.ts";

test("print authors: one task an author, whatever the points of his name", () => {
  const ts = authorTasks([{ id: "a1", title: "كتاب", author: "فوزى، ابراهيم", year: "1901", pages: 80 }, { id: "a2", title: "كتاب آخر", author: "فوزي، إبراهيم.", year: "1905", pages: 3 }, { id: "a3", title: "ثالث", author: "عمر، محمد", year: "1902" }]);
  assert.equal(ts.length, 2);
  assert.deepEqual(ts[0].prints.map((p) => p.id), ["a1", "a2"]);
  assert.equal(ts[0].images.length, 6);
  assert.match(ts[0].viewer, /^https:/);
});
test("print authors: two different owners a year apart at most", () => {
  const o = (died_ce: number) => ({ died_ce, source: { url: "https://x.org/1" } });
  const rows = [{ task_id: "t1", owner: "a", output: o(1919) }, { task_id: "t1", owner: "b", output: JSON.stringify(o(1920)) }, { task_id: "t2", owner: "a", output: o(1930) }, { task_id: "t2", owner: "a", output: o(1930) }, { task_id: "t3", owner: "a", output: o(1930) }, { task_id: "t3", owner: "b", output: o(1950) }, { task_id: "t4", owner: "a", output: { unknown: true } }];
  assert.deepEqual([...agreedDeaths(rows)], [["t1", { died_ce: 1920, url: "https://x.org/1" }]]);
});
test("mixed prints: Arabic in all three places, and not Persian", () => {
  assert.equal(mostlyArabic({ ar: [0.9, 0.8, 0.95] }), true);
  assert.equal(mostlyArabic({ ar: [0.9, 0.2, 0.95] }), false);
  assert.equal(mostlyArabic({ ar: [0.9, 0.9, 0.95], persian: true }), false);
  assert.equal(mostlyArabic(null), false);
});
