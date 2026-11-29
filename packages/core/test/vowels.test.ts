import { test } from "node:test";
import assert from "node:assert/strict";
import { stripVowels, scoreLine, scoreVowelling, markedShare } from "../src/vowels.ts";

const REF = "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ";

test("a program is given the bare letters; alif wasla is a plain alif", () => {
  assert.equal(stripVowels(REF), "بسقط اللوى بين الدخول فحومل");
  assert.ok(markedShare(REF) > 0.6);
  assert.equal(markedShare(stripVowels(REF)), 0);
});

test("a perfect vowelling scores zero; sukun and no mark count the same", () => {
  assert.deepEqual(scoreVowelling([REF], [REF]).der, 0);
  // the same line with every sukun left out, and the wasla written as a plain alif
  const noSukun = REF.replace(/ْ/g, "").replace(/ٱ/g, "ا");
  assert.equal(scoreLine(REF, noSukun).errors, 0);
});

test("wrong marks count per letter; a case ending is told apart; shadda order does not matter", () => {
  const out = "بِسِقْطُ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ"; // the last letter of the first word
  const s = scoreLine(REF, out);
  assert.equal(s.errors, 1);
  assert.equal(s.endErrors, 1);
  assert.equal(s.wordErrors, 1);
  const total = scoreVowelling([REF], [out]);
  assert.ok(total.der > 0 && total.der_no_end === 0);
  // kasra written before shadda is the same marks
  assert.equal(scoreLine("ٱللِّوَى", "ٱللِّوَى".replace("ِّ", "ِّ")).errors, 0);
});

test("changed letters or a missing line count the whole line wrong", () => {
  const s = scoreLine(REF, "بسقط اللوا بين الدخول فحومل");
  assert.ok(s.mismatch && s.errors === s.letters);
  const t = scoreVowelling([REF, REF], [REF]);
  assert.equal(t.mismatched, 1);
  assert.equal(t.der, 0.5);
});
