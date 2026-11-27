import { test } from "node:test";
import assert from "node:assert/strict";
import { checkClaim, checkCitationSubmission, matchKey, lettersKey } from "../src/index.ts";

// Fixture references are poetry lines, so no sacred text is typed into tests.
const refs = new Map([
  ["poem/mutanabbi#1", "الخيل والليل والبيداء تعرفني والسيف والرمح والقرطاس والقلم"],
  ["poem/imru#1", "قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل"],
  ["poem/short#1", "قفا نبك"],
]);
const book = "قال أبو الطيب: «الخَيْلُ وَاللّيْلُ وَالبَيْداءُ تَعرِفُني» ثم قال غيره قفا نبك من ذكري حبيب ومنزل وانتهى";
const span = (s: string) => ({ start: book.indexOf(s), end: book.indexOf(s) + s.length });

test("keys ignore vowels and alif forms", () => {
  assert.equal(matchKey("إِنَّ ٱلْعِلْمَ"), "ان العلم");
  assert.equal(lettersKey("ٱلْخَيْلُ"), "الخيل");
});

test("an exact quotation with vowel marks matches", () => {
  const r = checkClaim(book, { ...span("الخَيْلُ وَاللّيْلُ وَالبَيْداءُ تَعرِفُني"), kind: "poem", refs: ["poem/mutanabbi#1"] }, refs);
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.label, "exact");
});

test("a one-letter typo in the book is a near match", () => {
  const r = checkClaim(book, { ...span("قفا نبك من ذكري حبيب ومنزل"), kind: "poem", refs: ["poem/imru#1"] }, refs);
  assert.equal(r.ok, true, r.reason);
});

test("the wrong reference is rejected", () => {
  const r = checkClaim(book, { ...span("الخَيْلُ وَاللّيْلُ وَالبَيْداءُ تَعرِفُني"), kind: "poem", refs: ["poem/imru#1"] }, refs);
  assert.equal(r.ok, false);
});

test("short common phrases do not count", () => {
  const r = checkClaim(book, { ...span("قال أبو"), kind: "poem", refs: ["poem/mutanabbi#1"] }, refs);
  assert.equal(r.ok, false);
});

test("a span matching several references must list them all", () => {
  const r = checkClaim(book, { ...span("قفا نبك"), kind: "poem", refs: ["poem/short#1"] }, refs);
  assert.equal(r.ok, false);
  assert.match(r.reason ?? "", /also matches/);
});

test("offsets outside the book are rejected", () => {
  const r = checkClaim(book, { start: 5, end: 99999, kind: "poem", refs: ["poem/imru#1"] }, refs);
  assert.equal(r.ok, false);
});

test("overlapping claims are rejected as a whole", () => {
  const a = span("الخَيْلُ وَاللّيْلُ وَالبَيْداءُ تَعرِفُني");
  const v = checkCitationSubmission("cite/1", book, { task: "cite/1", claims: [
    { ...a, kind: "poem", refs: ["poem/mutanabbi#1"] },
    { start: a.start + 3, end: a.end, kind: "poem", refs: ["poem/mutanabbi#1"] },
  ] }, refs);
  assert.equal(v.verdict, "REJECTED");
});
