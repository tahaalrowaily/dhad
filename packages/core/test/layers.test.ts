import { test } from "node:test";
import assert from "node:assert/strict";
import { checkGlossSubmission, checkLemmaSubmission, checkMarkup, prosePlace, proseLines, withWords } from "../src/index.ts";

const text = Array.from({ length: 30 }, (_, i) => (i === 27 ? "والسحاب" : "كلمة")).join(" ") + " PageV01P002\nآخر";
test("a long text is cut into numbered lines, and a word's address leads back to its place", () => {
  const L = proseLines(text);
  assert.deepEqual(L.map((l) => [l.n, l.sadr.split(" ").length]), [[1, 25], [2, 7]]); // the page mark stays in the line, and is not counted
  const [p, none] = prosePlace(text, [{ n: 2, i: 2 }, { n: 9, i: 0 }]);
  assert.equal(text.slice(p!.start, p!.end), "والسحاب"); assert.equal(none, null);
  const last = prosePlace(text, [{ n: 2, i: 5 }])[0]!; assert.equal(text.slice(last.start, last.end), "آخر");
});
test("a hard word of a book part is checked at its line and place", () => {
  const t = withWords({ id: "gloss/0001A.B.C/part001", section: "gloss", text, book: { title: "ك" } }), E = new Map([["dict/x/e1", { root: "سحب", text: "السحاب الغيم الذي يكون عنه المطر" }]]);
  const g = { n: 2, half: "sadr" as const, i: 2, root: "سحب", entry: "dict/x/e1", explain: "السحاب الغيم" };
  assert.equal(checkGlossSubmission(t, { task: t.id, glosses: [g] }, E).verdict, "ACCEPTED");
  assert.equal(checkGlossSubmission(t, { task: t.id, glosses: [{ ...g, i: 3 }] }, E).verdict, "REJECTED");
});
test("a narration's words follow from its text, a Quran bracket is not part of a word", () => {
  const t = withWords({ id: "lemma/hadith/x/1", section: "lemma", hadith: "x/1", text: "قال زيد ﴿كلاما﴾ ." });
  assert.deepEqual(t.words, ["قال", "زيد", "كلاما"]);
  assert.equal(checkLemmaSubmission(t, { task: t.id, words: [{ w: "قال", kind: "verb", root: "قول" }, { w: "زيد", kind: "name" }, { w: "كلاما", kind: "noun", root: "كلم" }] } as any, () => true).verdict, "ACCEPTED");
});
test("in a book a name is marked once; in a poem it may come again", () => {
  const body = "زيد في مكة ثم زيد", marks = [{ start: 0, end: 3, label: "person" }, { start: 14, end: 17, label: "person" }];
  const book = checkMarkup("names", { id: "names/0001A.B.C/part001", text: body }, { task: "names/0001A.B.C/part001", marks });
  assert.equal(book.verdict, "REJECTED"); assert.match((book as any).reason, /once/);
  assert.equal(checkMarkup("names", { id: "names/0001A.Diwan/p0001", text: body }, { task: "names/0001A.Diwan/p0001", marks }).verdict, "ACCEPTED");
});
