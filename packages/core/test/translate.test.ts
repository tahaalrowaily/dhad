import { test } from "node:test";
import assert from "node:assert/strict";
import { checkTerms, checkTranslate, checkCompare, checkMend, digitGroups, hasForm, hasTerm, termsIn, plantIn, plantCaught, withPlant } from "../src/translate.ts";

const book = { id: "pg-1", title: "A Story", author: "A. Writer", lang: "en" };
const paras = [
  "CHAPTER I",
  "Mr. Holmes left London in 1887 with 1,250 pounds in his pocket. He did not say a word to anyone. The train was late, and the rain fell on the roofs of the city all that night.",
  "The rose is red,\nThe violet blue.",
];
const terms = [{ src: "Holmes", ar: "هولمز" }, { src: "London", ar: "لندن" }, { src: "Mr. Holmes", ar: "السيد هولمز" }, { src: "Paris", ar: "باريس" }];
const task = { id: "translate/pg-1/p0001", section: "translate" as const, book, passage: 1, paras, kinds: "hpv", terms };
const good = [
  "الفصل الأول",
  "غادر السيد هولمز لندن سنة ١٨٨٧ وفي جيبه ١٬٢٥٠ جنيهاً. لم يقل كلمة واحدة لأحد من الناس. تأخر القطار، وظل المطر يهطل على سطوح المدينة طوال تلك الليلة.",
  "الوردة حمراء،\nوالبنفسجة زرقاء.",
];
const reason = (ar: unknown, more = {}) => checkTranslate(task, { ar, ...more }).reason ?? "";
const change = (i: number, v: string) => good.map((g, k) => (k === i ? v : g));

test("a faithful translation passes", () => {
  const v = checkTranslate(task, { ar: good });
  assert.equal(v.verdict, "ACCEPTED", v.reason);
});
test("what a program can see wrong in a translation", () => {
  assert.match(reason(good.slice(0, 2)), /list of 3 paragraphs/);
  assert.match(reason(change(1, "")), /Paragraph 2 has no translation/);
  assert.match(reason(change(1, "غادر السيد هولمز لندن سنة ١٨٨٧ وفي جيبه ١٬٢٥٠ جنيهاً.")), /something was left out/);
  assert.match(reason(change(1, good[1].replace("١٨٨٧", "١٨٧٨"))), /loses the number 1887/);
  assert.match(reason(change(1, good[1].replace("لندن", "المدينة"))), /«London» is written «لندن»/);
  assert.match(reason(change(1, paras[1])), /Arabic letters/);
  assert.match(reason(change(2, "الوردة حمراء، والبنفسجة زرقاء.")), /verse of 2 lines/);
  assert.match(reason(change(1, good[1] + "\nسطر")), /no line breaks/);
  assert.match(reason(change(1, good[1] + " ﴿قل هو الله أحد﴾")), /marker/);
  assert.match(reason(change(1, good[1] + " {{quran:2:287}}")), /does not exist/);
  assert.match(reason(change(1, good[1] + " {{quran:2}}")), /not written as/);
  assert.equal(reason(change(1, good[1] + " {{quran:2:255}}")), "");
});
test("a fixed name may be left out with a reason", () => {
  assert.equal(reason(change(1, good[1].replace("لندن", "المدينة")), { exceptions: [{ src: "London", why: "the name is repeated by a pronoun here" }] }), "");
  assert.match(reason(change(1, good[1].replace("لندن", "المدينة")), { exceptions: [{ src: "London", why: "no" }] }), /exceptions/);
});
test("numbers in both scripts, ordinals and separators", () => {
  assert.deepEqual(digitGroups("1,234 and 5.30 in 1887"), ["1234", "5", "30", "1887"]);
  assert.deepEqual(digitGroups("١٬٢٣٤ و٥٫٣٠ سنة ١٨٨٧"), ["1234", "5", "30", "1887"]);
  assert.deepEqual(digitGroups("the 18th of 1901", true), ["1901"]);
});
test("names in the source and their forms in Arabic", () => {
  assert.ok(hasTerm("in May,", "May")); assert.ok(!hasTerm("the Mayor", "May"));
  for (const t of ["ولندن", "بلندن", "لِلَندَن"]) assert.ok(hasForm("سافر " + t + " أمس", "لندن"), t);
  assert.ok(hasForm("ذهب للبندقية", "البندقية")); assert.ok(!hasForm("ذهب إلى البندق", "البندقية"));
  assert.deepEqual(termsIn(["Mr. Holmes came"], terms).map((t) => t.src), ["Mr. Holmes"]);
});

const names = ["Holmes", "London", "But"].map((src) => ({ src, count: 3, example: src }));
const tt = { id: "terms/pg-1", section: "terms" as const, book, names, opening: paras, chapters: ["CHAPTER I"] };
const answer = { title_ar: "قصة", author_ar: "أ. كاتب", chapters: ["الفصل الأول"], terms: [{ src: "Holmes", ar: "هولمز" }, { src: "London", ar: "لندن" }, { src: "But", skip: "a common word" }] };
test("the names of a book", () => {
  const v = checkTerms(tt, answer);
  assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(v.output!.terms.length, 2);
  assert.match(checkTerms(tt, { ...answer, terms: answer.terms.slice(1) }).reason!, /have no answer: «Holmes»/);
  assert.match(checkTerms(tt, { ...answer, terms: [{ src: "Holmes", ar: "Holmes" }] }).reason!, /Arabic letters only/);
  assert.match(checkTerms(tt, { ...answer, title_ar: "A Story" }).reason!, /title_ar/);
  assert.match(checkTerms(tt, { ...answer, chapters: [] }).reason!, /1 chapter titles/);
  assert.match(checkTerms(tt, { ...answer, terms: [...answer.terms, { src: "Zanzibar", ar: "زنجبار" }] }).reason!, /neither in/);
});

const ct = { ...task, section: "compare" as const, round: 1, ar: good };
test("a comparison reads every paragraph and quotes what it marks", () => {
  assert.equal(checkCompare(ct, { read: [1, 2, 3], errors: [] }).verdict, "ACCEPTED");
  assert.match(checkCompare(ct, { read: [1, 3], errors: [] }).reason!, /lacks paragraphs 2/);
  const e = { p: 2, kind: "meaning", src: "left London", ar: "غادر السيد هولمز", note: "the verb is wrong here" };
  assert.equal(checkCompare(ct, { read: [1, 2, 3], errors: [e] }).verdict, "ACCEPTED");
  assert.match(checkCompare(ct, { read: [1, 2, 3], errors: [{ ...e, src: "left Paris" }] }).reason!, /not in paragraph 2 of the original/);
  assert.match(checkCompare(ct, { read: [1, 2, 3], errors: [{ ...e, ar: "وصل" }] }).reason!, /not in paragraph 2 of the translation/);
});
test("a planted mistake is seen, or not", () => {
  const p = plantIn(paras, good, () => 0)!;
  assert.equal(p.p, 2); assert.equal(p.kind, "missing");
  assert.ok(!withPlant(good, p)[1].includes(p.from.trim()));
  const num = plantIn(paras, good, () => 0.99)!;
  assert.equal(num.kind, "number"); assert.notEqual(withPlant(good, num)[1], good[1]);
  const other = { p: 1, kind: "arabic" as const, ar: "الفصل", note: "a better word exists" };
  assert.deepEqual(plantCaught([other], p), { caught: false, rest: [other] });
  assert.deepEqual(plantCaught([other, { p: 2, kind: "missing", src: "He did not say a word", note: "left out of it" }], p), { caught: true, rest: [other] });
});
test("a correction answers each marked paragraph and passes again", () => {
  const mt = { ...ct, section: "mend" as const, errors: [{ p: 2, kind: "meaning" as const, note: "wrong verb there" }] };
  const fixed = good[1].replace("غادر", "ترك");
  const v = checkMend(mt, { ar: { 2: fixed } });
  assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(v.output!.ar[1], fixed); assert.equal(v.output!.ar[0], good[0]);
  assert.match(checkMend(mt, { ar: { 1: "الباب الأول" } }).reason!, /was not marked/);
  assert.match(checkMend(mt, { ar: { 2: good[1] } }).reason!, /unchanged/);
  assert.match(checkMend(mt, { ar: {} }).reason!, /no answer: 2/);
  assert.equal(checkMend(mt, { ar: {}, kept: [{ p: 2, why: "the original says exactly this" }] }).verdict, "ACCEPTED");
});
