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

test("long entries are read in even parts, the heading kept with its text, and the parts rebuild the entry", () => {
  const ws = (s: string) => s.replace(/\s+/g, " ");
  // A Lisan-shaped entry: the root alone on a line, then one very long paragraph of sentences.
  const entry = "أخا\n] أخا : " + Array.from({ length: 400 }, (_, i) => "الأخ من النسب معروف وقد يكون الصديق " + i + " .").join(" ");
  const parts = splitEntry(entry, 3000);
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.length <= 3000), "no part over the limit");
  assert.ok(parts[0].startsWith("أخا\n] أخا :") && parts[0].length > 1000, "the heading is not a part of its own");
  const sizes = parts.map((p) => p.length), mean = entry.length / parts.length;
  assert.ok(sizes.slice(0, -1).every((s) => Math.abs(s - mean) < mean * 0.3), `parts are even: ${sizes}`);
  assert.ok(parts.slice(0, -1).every((p) => p.endsWith(" .")), "cuts fall at the end of a sentence");
  assert.equal(ws(parts.join(" ")), ws(entry));
  // Line breaks are still the first choice.
  const lines = Array.from({ length: 30 }, (_, i) => "سطر " + i + " " + "كلمة ".repeat(80).trim()).join("\n");
  const lp = splitEntry(lines, 2000);
  assert.ok(lp.every((p) => p.length <= 2000));
  assert.equal(ws(lp.join(" ")), ws(lines));
  assert.ok(lp.slice(0, -1).every((p, i) => lines.includes(p + "\n")), "cut at line breaks");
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

test("heading-marked dictionaries: plain, spaced and bracketed roots; chapter titles end an entry", () => {
  const text = [
    "#META#Header#End#",
    "### | [كتاب الألف]",
    "### | (ء ب ر)",
    "# أبرت النخل أبرا لقحته",
    "### | [الألف مع التاء]",
    "### | أب د",
    "# لا أفعله أبد الآباد",
    "~~طويل الآباد",
    "### | [نفأ]",
    "# النفأ القطع من النبت",
    "### | (مقدمة) ms00008",
    "# كلام في أول الكتاب",
    "### | باب الثنائي الصحيح",
    "### | طسأ",
    "# طسئ الرجل",
  ].join("\n");
  const e = findEntries(text, "heading");
  assert.deepEqual(e.map((x) => x.root), ["أبر", "أبد", "نفأ", "طسأ"]);
  // al-Fayyumi's entry stops at the chapter title after it.
  assert.ok(!text.slice(e[0].start, e[0].end).includes("الألف مع التاء"));
  // The entry starts after its heading line.
  assert.equal(entryText(text.slice(e[1].start, e[1].end)), "لا أفعله أبد الآباد طويل الآباد");
});

test("Ibn Sida's al-Muhkam: a root named in letter words, and its other orders after «مقلوبه»", () => {
  const text = ["#META#Header#End#", "### | العين والكاف والزاي", "# عكز: العكاز عصا في أسفلها زج", "### | مقلوبه: (ك ع ز)", "# كعز الشيء جمعه", "### | ومن خفيف هذا الباب", "# كلام", "### | العين والضاد والراء", "# عضر حي من اليمن"].join("\n");
  const e = findEntries(text, "muhkam");
  assert.deepEqual(e.map((x) => x.root), ["عكز", "كعز", "عضر"]);
  assert.equal(entryText(text.slice(e[1].start, e[1].end)), "كعز الشيء جمعه"); // a chapter note ends it
});
