import { test } from "node:test";
import assert from "node:assert/strict";
import { titlePageTask, checkTitlePage } from "../src/titlepage.ts";
import { partsOf } from "../src/consensus.ts";

const task = titlePageTask({ id: "AAlexandrina-133756", title: "ديوان النابغة الذبياني", pages: 140 });

test("a title page task offers the first eight images", () => {
  assert.equal(task.images.length, 8);
  assert.match(task.images[3], /\/page\/n3_w1200\.jpg$/);
});

test("the title page's fields are taken as copied, and the year must be a print year", () => {
  const ok = checkTitlePage(task, { task: task.id, page: 2, title: "ديوان النابغة الذبياني", publisher: "مطبعة الهلال", place: "مصر", year: "سنة ١٩١١" });
  assert.equal(ok.verdict, "ACCEPTED");
  const out = (ok as any).output;
  assert.deepEqual(out.links.map((l: any) => l.field), ["title", "publisher", "place", "year"]);
  assert.equal(out.links[0].source.ref, "scan/AAlexandrina-133756/n0002");
  assert.equal(checkTitlePage(task, { task: task.id, page: 2, title: "ديوان", year: "2011" }).verdict, "REJECTED");
  assert.equal(checkTitlePage(task, { task: task.id, page: 9, title: "ديوان" }).verdict, "REJECTED");
  assert.equal(checkTitlePage(task, { task: task.id, page: 0 }).verdict, "REJECTED");
});

test("two owners agree on the same words, vowels and hamza forms aside", () => {
  const a = (checkTitlePage(task, { task: task.id, page: 2, title: "ديوانُ النابغةِ", publisher: "مطبعة الهلال" }) as any).output;
  const b = (checkTitlePage(task, { task: task.id, page: 2, title: "ديوان النابغه", publisher: "مطبعة الهلال" }) as any).output;
  assert.deepEqual(partsOf("titlepage", {}, a), partsOf("titlepage", {}, b));
});
