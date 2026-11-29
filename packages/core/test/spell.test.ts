import { test } from "node:test";
import assert from "node:assert/strict";
import { SPELL_AFF, parseAff, expandEntry, checkSpellSubmission, misspellingsOf, type SpellTask } from "../src/spell.ts";

const aff = parseAff(SPELL_AFF);

test("the affix file reads into its classes, with the counts its headers give", () => {
  for (const [flag, n] of [["A", 14], ["D", 14], ["V", 28], ["T", 15], ["P", 11]] as const) assert.equal(aff.get(flag)!.rules.length, n, flag);
  assert.equal(aff.get("D")!.cross, false);
});

test("an entry expands as Hunspell expands it", () => {
  const f = new Set(expandEntry("كتاب/ADP", aff));
  for (const w of ["كتاب", "والكتاب", "بالكتاب", "للكتاب", "كتابه", "وكتابه", "بكتابهم", "كتابي"]) assert.ok(f.has(w), w);
  assert.ok(!f.has("الكتابه"), "the article never takes a pronoun");
  const t = new Set(expandEntry("مدينة/AT", aff));
  for (const w of ["مدينتها", "مدينات", "بمدينته", "مدينتان"]) assert.ok(t.has(w), w);
  const v = new Set(expandEntry("كتب/VI", aff));
  for (const w of ["يكتب", "يكتبون", "ستكتبين", "فنكتب"]) assert.ok(v.has(w), w);
});

const task: SpellTask = { id: "spell/ar/s0001", section: "spell", aff: "ar-dhad-1", words: ["كتاب", "الكتاب", "بالكتاب", "كتابه", "وكتابه"], misspellings: ["كتابة"] };

test("entries that make every word and no misspelling are accepted", () => {
  const v = checkSpellSubmission(task, { task: task.id, entries: ["كتاب/ADP"] });
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  assert.equal((v as any).output.entries, 1);
});

test("a missing word, a misspelling, an unknown flag, or more entries than words are refused", () => {
  assert.match((checkSpellSubmission(task, { task: task.id, entries: ["كتاب/AP"] }) as any).reason, /الكتاب/);
  assert.match((checkSpellSubmission(task, { task: task.id, entries: ["كتاب/ADPF"] }) as any).reason, /misspellings: كتابة/);
  assert.match((checkSpellSubmission(task, { task: task.id, entries: ["كتاب/AZ"] }) as any).reason, /flag Z/);
  assert.match((checkSpellSubmission(task, { task: task.id, entries: task.words.concat("كتب") }) as any).reason, /At most 5/);
  // Listing every word as it is always passes.
  assert.equal(checkSpellSubmission(task, { task: task.id, entries: task.words }).verdict, "ACCEPTED");
});

test("the usual misspellings of a word", () => {
  assert.deepEqual(misspellingsOf("مدينة"), ["مدينه"]);
  assert.ok(misspellingsOf("على").includes("علي"));
  assert.ok(misspellingsOf("أكل").includes("اكل"));
  assert.ok(misspellingsOf("سائل").includes("ساءل"));
});
