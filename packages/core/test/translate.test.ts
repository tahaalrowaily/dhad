import { test } from "node:test";
import assert from "node:assert/strict";
import { checkTerms, checkTranslate, checkCompare, checkMend, digitGroups, hasForm, hasTerm, termsIn, literalSigns, plantIn, plantCaught, withPlant } from "../src/translate.ts";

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
  assert.equal(reason(change(2, "الوردة حمراء، والبنفسجة زرقاء.")), "");
  assert.match(reason(change(2, "الوردة حمراء،\nوالبنفسجة زرقاء،\nوالسماء صافية.")), /verse of 2 lines/);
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
  assert.equal(checkCompare(ct, { reads: "natural", read: [1, 2, 3], errors: [] }).verdict, "ACCEPTED");
  assert.match(checkCompare(ct, { read: [1, 3], errors: [] }).reason!, /lacks paragraphs 2/);
  const e = { p: 2, kind: "meaning", src: "left London", ar: "غادر السيد هولمز", note: "the verb is wrong here" };
  assert.equal(checkCompare(ct, { reads: "natural", read: [1, 2, 3], errors: [e] }).verdict, "ACCEPTED");
  assert.match(checkCompare(ct, { reads: "natural", read: [1, 2, 3], errors: [{ ...e, src: "left Paris" }] }).reason!, /not in paragraph 2 of the original/);
  assert.match(checkCompare(ct, { reads: "natural", read: [1, 2, 3], errors: [{ ...e, ar: "وصل" }] }).reason!, /not in paragraph 2 of the translation/);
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

const said = (n: number, after: boolean) => Array.from({ length: n }, (_, i) => (after ? `«جاء رقم ${i}»، قالت أليس.` : `قالت أليس: «جاء رقم ${i}».`));
test("Arabic that follows the foreign sentence is seen, and good Arabic is not", () => {
  assert.match(literalSigns(said(5, true))!, /5 speeches are followed/);
  assert.equal(literalSigns(said(9, false)), null); assert.equal(literalSigns(said(4, true)), null);
  assert.equal(literalSigns([...said(5, true), ...said(6, false)]), null, "a speech now and then may stand first");
  assert.match(literalSigns(["إنه كلب صغير، كما تعلم، وهو ماهر كما ترى."])!, /filler/);
  assert.match(literalSigns(["تم بناء البيت وقام بزيارة أهله، وتم الترحيب به من قبل أهله بشكل جميل."])!, /hidden behind/);
  assert.match(literalSigns(["جاء, ثم ذهب"])!, /Arabic marks/);
  assert.equal(literalSigns(["تمّت القصة، وقام الرجل من مجلسه قبل المساء."]), null);
  assert.match(reason(change(1, good[1] + " وقد تم بناء السور وقام بزيارة أهله وتم الترحيب به بشكل جميل.")), /reads as a translation/);
});
const long = { ...task, paras: [Array.from({ length: 12 }, () => "He kicked the bucket and that was that, as they say in the old town.").join(" ")], kinds: "p", terms: [] };
const longAr = [Array.from({ length: 12 }, () => "مات الرجل، وانقضى الأمر كما يقول أهل البلدة القديمة.").join(" ")];
test("the hard phrases are worked out before a long passage is sent", () => {
  const go = (more: object) => checkTranslate(long, { ar: longAr, ...more }).reason ?? "";
  const h = [{ src: "kicked the bucket", means: "مات", ar: "مات الرجل" }, { src: "that was that", means: "انتهى الأمر", ar: "وانقضى الأمر" }, { src: "as they say", means: "كما يقال", ar: "كما يقول أهل البلدة" }];
  assert.match(go({}), /Give "hard"/); assert.match(go({ hard: h.slice(1) }), /at least 3/);
  assert.equal(go({ hard: h }), ""); assert.equal(go({ hard: [], plain: "the passage is a list of dates and weights" }), "");
  assert.match(go({ hard: [{ ...h[0], src: "kicked a bucket" }, h[1], h[2]] }), /not in the passage/);
  assert.match(go({ hard: [{ ...h[0], ar: "ركل الدلو" }, h[1], h[2]] }), /not in your translation/);
  assert.match(go({ hard: [h[0], h[0], h[2]] }), /twice/);
});
test("a comparison judges how the Arabic reads, and a literal sentence is an error with its better wording", () => {
  const c = { ...ct, ar: good }, e = { p: 2, kind: "literal", src: "He did not say a word", ar: "لم يقل كلمة واحدة", note: "the idiom went over word for word" };
  assert.match(checkCompare(c, { read: [1, 2, 3], errors: [] }).reason!, /read the Arabic alone first/);
  assert.match(checkCompare(c, { reads: "translated", read: [1, 2, 3], errors: [] }).reason!, /mark the sentences/);
  assert.match(checkCompare(c, { reads: "translated", read: [1, 2, 3], errors: [e] }).reason!, /needs "fix"/);
  assert.deepEqual(checkCompare(c, { reads: "translated", read: [1, 2, 3], errors: [{ ...e, fix: "ولم ينبس ببنت شفة" }] }).output!.reads, "translated");
  const l = { ...c, paras: long.paras, ar: longAr, kinds: "p" };
  assert.match(checkCompare(l, { reads: "natural", read: [1], errors: [] }).reason!, /"weakest"/);
  assert.equal(checkCompare(l, { reads: "natural", weakest: { p: 1, ar: "وانقضى الأمر كما يقول", why: "repeated, but it stands" }, read: [1], errors: [] }).verdict, "ACCEPTED");
});
test("a passage that reads as a translation is written again, any paragraph of it", () => {
  const mt = { ...ct, section: "mend" as const, errors: [{ p: 2, kind: "literal" as const, note: "word for word" }] }, two = { 2: good[1].replace("غادر", "ترك"), 3: "الورد أحمر،\nوالبنفسج أزرق." };
  assert.match(checkMend(mt, { ar: two }).reason!, /was not marked/);
  assert.equal(checkMend({ ...mt, rewrite: true }, { ar: two }).verdict, "ACCEPTED");
});
test("two lines of verse may become one", () => {
  const v = { ...task, paras: ["One is red,\nTwo is blue,\nThree is gold,\nFour is you."], kinds: "v", terms: [] };
  assert.equal(checkTranslate(v, { ar: ["الأول أحمر والثاني أزرق،\nوالثالث ذهب والرابع أنت."] }).verdict, "ACCEPTED");
  assert.match(checkTranslate(v, { ar: ["الأول أحمر والثاني أزرق والثالث ذهب والرابع أنت."] }).reason!, /a line for each two/);
});
