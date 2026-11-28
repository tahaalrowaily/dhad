import { test } from "node:test";
import assert from "node:assert/strict";
import { RefIndex, findExact, words, checkCitationSubmission, citationPoints } from "../src/index.ts";

// Poetry fixtures only: no sacred text is typed into tests.
const refs = [
  { id: "poem/a#1", text: "الخيل والليل والبيداء تعرفني … والسيف والرمح والقرطاس والقلم" },
  { id: "poem/b#1", text: "قفا نبك من ذكرى حبيب ومنزل … بسقط اللوى بين الدخول فحومل" },
  { id: "poem/c#1", text: "وقال قفا نبك من ذكرى حبيب ومنزل … وأطلال دار" },
];
const index = new RefIndex(refs);
const book = "# قال أبو الطيب: الخَيْلُ وَاللّيْلُ وَالبَيْداءُ PageV01P004 تَعرِفُني ... والسيف والرمح والقرطاس والقلم\n~~وأنشد: قفا نبك من ذكري حبيب ومنزل بسقط اللوى بين الدخول فحومل، وقيل غير ذلك.";

test("words keep their offsets and skip page markers", () => {
  const w = words(book);
  assert.equal(book.slice(w[0].start, w[0].end), "قال");
  assert.ok(!w.some((x) => /Page/.test(book.slice(x.start, x.end))));
});

test("the baseline finds a whole line across a page marker and lists every reference", () => {
  const found = findExact(book, index);
  assert.equal(found.length, 2);
  assert.deepEqual(found[0].refs, ["poem/a#1"]);
  assert.ok(book.slice(found[0].start, found[0].end).startsWith("الخَيْلُ"));
  assert.ok(book.slice(found[0].start, found[0].end).endsWith("والقلم"));
  // "ذكري" is a typo for "ذكرى" only after folding, so the line still matches exactly from "قفا".
  assert.deepEqual(found[1].refs, ["poem/b#1"]);
});

test("every baseline claim passes the checker", () => {
  const found = findExact(book, index);
  const map = new Map(refs.map((r) => [r.id, r.text]));
  const v = checkCitationSubmission("cite/1", book, { task: "cite/1", claims: found }, map);
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
});

test("known quotations score nothing, extensions 1, new ones 2, and cutting into one is refused", () => {
  const map = new Map(refs.map((r) => [r.id, r.text]));
  const found = findExact(book, index);
  const a = found[0];
  const known = [{ ...a, end: a.end - "والقلم".length - 1, refs: ["poem/a#1"] }]; // a shorter, earlier find
  const ext = checkCitationSubmission("t", book, { task: "t", claims: [a] }, map, known);
  assert.equal(ext.verdict, "ACCEPTED");
  assert.equal((ext as any).output[0].novelty, "extends");
  const same = checkCitationSubmission("t", book, { task: "t", claims: [known[0]] }, map, known);
  assert.equal((same as any).output[0].novelty, "known");
  const cut = checkCitationSubmission("t", book, { task: "t", claims: [{ ...a, start: a.start + 10 }] }, map, [a]);
  assert.equal(cut.verdict, "REJECTED");
  assert.match((cut as any).reason, /cuts into/);
  assert.equal(citationPoints([{ novelty: "new" }, { novelty: "extends" }, { novelty: "known" }], 40), 3);
  assert.equal(citationPoints(Array(30).fill({ novelty: "new" }), 40), 40);
});
