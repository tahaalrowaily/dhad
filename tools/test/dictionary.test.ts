import { test } from "node:test";
import assert from "node:assert/strict";
import { findEntries, splitEntry, makeDictionaryTasks } from "../dictionary-tasks.ts";
import { entryText } from "../../packages/core/src/index.ts";

const LISAN = "#META#Header#End#\n# بثأ\n# ] بثأ : بثاء : موضع معروف . [\n# بدأ\n# ] بدأ : في أسماء الله عز وجل المبدئ\n~~هو الذي أنشأ الأشياء . [\n";
const MUKHTAR = "#META#Header#End#\n# | 1 ( باب الهمزة )\n# الألف حرف هجاء\n# آخية في أ خ ا\n# أ ب ب الأب المرعى\n# أ ب د الأبد الدهر\n~~والجمع آباد\n# | 2 ( باب الباء )\n# ب ث ث بث الخبر نشره\n";
const MAQAYIS = "#META#Header#End#\n# | 2 ( باب الهمزة والخاء )\n# | ( أخ ) وأما الهمزة والخاء فأصلان | ( أد ) الهمزة والدال أصل واحد PageV01P009 @010@ ( فارغة ) وهو العظيم\n";

test("each dictionary's root markers become entries, and nothing between entries is lost", () => {
  assert.deepEqual(findEntries(LISAN, "lisan").map((e) => e.root), ["بثأ", "بدأ"]);
  const m = findEntries(MUKHTAR, "mukhtar");
  assert.deepEqual(m.map((e) => e.root), ["أبب", "أبد", "بثث"]);
  assert.equal(entryText(MUKHTAR.slice(m[1].start, m[1].end)), "أ ب د الأبد الدهر والجمع آباد"); // the chapter heading ends it
  const q = findEntries(MAQAYIS, "maqayis");
  assert.deepEqual(q.map((e) => e.root), ["أخ", "أد"]); // «( فارغة )» is not a root
  assert.ok(entryText(MAQAYIS.slice(q[1].start, q[1].end)).endsWith("وهو العظيم"));
});

test("long entries are read in parts cut at line breaks, and the parts rebuild the entry", () => {
  const long = Array.from({ length: 30 }, (_, i) => "سطر " + i + " " + "كلمة ".repeat(80).trim()).join("\n");
  const parts = splitEntry(long, 2000);
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.length <= 2000));
  assert.equal(parts.join("\n"), long);
});

test("tasks pin their source, carry the root, and are priced by length", () => {
  const { tasks } = makeDictionaryTasks(LISAN, { kind: "lisan", repo: "OpenITI/0725AH", commit: "0".repeat(40), path: "data/x/x.Lisan-ara1", title: "لسان العرب", author: "ابن منظور", license: "CC BY-NC-SA 4.0" });
  assert.equal(tasks.length, 2);
  assert.equal(tasks[1].root, "بدأ");
  assert.equal(tasks[1].id, "dict/x.Lisan/e00002");
  assert.equal(tasks[1].text, "بدأ\n] بدأ : في أسماء الله عز وجل المبدئ هو الذي أنشأ الأشياء . [");
  assert.deepEqual(tasks[1].source.range, [LISAN.indexOf("# بدأ"), LISAN.length]);
  assert.ok(tasks[1].price >= 2);
});
