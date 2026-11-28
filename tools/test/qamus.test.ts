import { test } from "node:test";
import assert from "node:assert/strict";
import { qamusRoot, findQamusEntries, fold } from "../qamus.ts";

test("roots from chapter (last letter), section (first letter) and headword", () => {
  assert.equal(qamusRoot("الدجوب", "د", ["ب"]), "دجب");         // article and a long vowel dropped
  assert.equal(qamusRoot("دحبه", "د", ["ب"]), "دحب");           // a pronoun after the root
  assert.equal(qamusRoot("ادرعبت", "د", ["ب"]), "درعب");        // added letters before and after
  assert.equal(qamusRoot("دب", "د", ["ب"]), "دبب");             // a doubled root written once
  assert.equal(qamusRoot("الأباءة", "ء", ["ء"]), fold("أبأ"));   // hamza kept as hamza
  assert.equal(qamusRoot("شاد", "ش", ["د"], "شاد الحائط يشيده"), "شيد"); // hollow: the line shows ي
  assert.equal(qamusRoot("الشوع", "ش", ["ع"]), "شوع");
  assert.equal(qamusRoot("حكوت", "ح", ["و", "ي"]), "حكو");      // the last chapter takes و or ي
  assert.equal(qamusRoot("كتب", "د", ["ب"]), null);            // does not fit this section
});

test("entries follow the chapters and sections; a paragraph that does not fit continues the entry", () => {
  const text = "#META#Header#End#\n# | باب الباء\n# | فصل الدال\n# دأب في عمله : جد\n# الدجوب كشكور : الوعاء\n# وقيل غير ذلك\n# PageV01P107 الدنب كقنب : القصير\n# | فصل الذال\n# ذأب : فزع\n";
  const e = findQamusEntries(text);
  assert.deepEqual(e.map((x) => x.root), [fold("دأب"), "دجب", "دنب", fold("ذأب")]);
  assert.ok(text.slice(e[1].start, e[1].end).includes("وقيل غير ذلك")); // joined to الدجوب
  assert.ok(!text.slice(e[2].start, e[2].end).includes("فصل الذال"));  // a section heading ends an entry
});
