import { test } from "node:test";
import assert from "node:assert/strict";
import { foldWord, foldedWords, unitAgreement, alifSpelling } from "../src/agreement.ts";

const W = (s: string) => foldedWords(s).w;

test("folding: marks, alif forms, hamza seats, ابن", () => {
  assert.equal(foldWord("أَخْبَرَنَا"), "اخبرنا");
  assert.equal(foldWord("ابن"), "بن");
  assert.equal(foldWord("يتوضؤون"), foldWord("يتوضئون"));
  assert.equal(foldWord("قال:"), "قال");
  assert.deepEqual(foldedWords("قال: «نعم» .").w, ["قال", "نعم"]);
});

const A1 = "حدثنا عبد الله بن يوسف قال اخبرنا مالك عن هشام بن عروة عن ابيه عن عائشة ام المؤمنين";
const A2 = "ان الحارث بن هشام سأل رسول الله فقال يا رسول الله كيف يأتيك الوحي فقال احيانا يأتيني مثل صلصلة الجرس";
const A3 = "حدثنا يحيى بن بكير قال حدثنا الليث عن عقيل عن ابن شهاب عن عروة بن الزبير عن عائشة انها قالت اول ما بدئ به";

test("units agree, differ by a word, or are missing from the other source", () => {
  const a = [...W(A1), ...W(A2), ...W(A3)];
  // The other source: the first unit the same, a word changed in the second, the third not there.
  const b = W(A1 + " " + A2.replace("يأتيك", "يجيئك") + " وقال عمار ثلاث من جمعهن فقد جمع الايمان");
  const r = unitAgreement([W(A1).length, W(A2).length, W(A3).length], a, b);
  assert.equal(r[0].state, "agree");
  assert.equal(r[1].state, "differs");
  assert.deepEqual(r[1].diffs.map((d) => d.other), [["يجيءك"]]);
  assert.equal(r[2].state, "absent");
});

test("spacing alone is no difference, and numbering does not matter", () => {
  const a = W(A2.replace("فقال يا", "فقال مالك عن فلان يا"));
  const b = W("كلام قبله لا يعني شيئا هنا " + A2.replace("فقال يا", "فقال ما لك عن فلان يا"));
  const r = unitAgreement([a.length], a, b);
  assert.equal(r[0].state, "agree");
});

test("a long alif left out is a spelling, not a difference; short words stay apart", () => {
  assert.ok(alifSpelling("السماوات", "السموات"));
  assert.ok(!alifSpelling("قال", "قل"));
  assert.ok(!alifSpelling("ييسر", "يسر"));
});
