import { test } from "node:test";
import assert from "node:assert/strict";
import { slipsIn, classify } from "../src/index.ts";

// Poetry fixtures only.
const ref = "قفا نبك من ذكرى حبيب ومنزل … بسقط اللوى بين الدخول فحومل";
const at = (book: string, s: string) => ({ start: book.indexOf(s), end: book.indexOf(s) + s.length });

test("a letter slip and a changed word are each one slip, with the book's offsets", () => {
  const book = "وأنشد: قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخل وحومل. ثم قال";
  const s = slipsIn(book, at(book, "قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخل وحومل"), ref);
  assert.deepEqual(s.map((x) => [x.book, x.ref, x.class]), [["الدخل", "الدخول", "letters"], ["وحومل", "فحومل", "letters"]]);
  assert.equal(book.slice(s[0].start, s[0].end), "الدخل");
});

test("an exact quotation has no slips; a stray space joins back", () => {
  const book = "قفا نبك من ذكرى حبيب و منزل";
  assert.deepEqual(slipsIn(book, { start: 0, end: book.length }, ref).map((x) => [x.book, x.ref]), [["و منزل", "ومنزل"]]);
  const exact = "قفا نبك من ذكرى حبيب ومنزل";
  assert.deepEqual(slipsIn(exact, { start: 0, end: exact.length }, ref), []);
});

test("classes: spelling only, a letter or two, a different word", () => {
  assert.equal(classify("ولاكن", "ولكن"), "spelling");
  assert.equal(classify("الدخل", "الدخول"), "letters");
  assert.equal(classify("في الابعد", "للابعد"), "word");
});
