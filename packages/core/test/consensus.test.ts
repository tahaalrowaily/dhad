import { test } from "node:test";
import assert from "node:assert/strict";
import { consensus, partsOf, trustLevel } from "../src/index.ts";

const meter = (owner: string, sadr2: string, independent = true) => ({ owner, section: "meter", independent, output: null,
  result: { meter: "tawil", lines: [{ n: 1, sadr: "قِفَا نَبْكِ", ajuz: "بِسِقْطِ ٱللِّوَى" }, { n: 2, sadr: sadr2, ajuz: "فَتُوضِحَ" }] } });

test("same work from several owners: grouped, counted, ranked", () => {
  const c = consensus([meter("a", "فَتُوضِحَ فَالْمِقْرَاةِ"), meter("b", "فَتُوضِحَ فَالْمِقْرَاةِ"), meter("c", "فَتُوضِحُ فَالْمِقْرَاةِ", false)]);
  assert.equal(c.owners, 3);
  assert.equal(c.independent, 2);
  assert.equal(c.level, "confirmed");          // the largest group of identical results has two owners
  assert.deepEqual(c.groups.map((g) => g.owners.length), [2, 1]);
  const line1 = c.parts.find((p) => p.key.startsWith("1:"))!;
  assert.equal(line1.owners, 3);               // all three agree on line 1
  assert.equal(line1.level, "trusted");
  assert.equal(line1.independent, 2);
});

test("an owner counts once, with their latest result; trust levels", () => {
  const c = consensus([meter("a", "x"), meter("a", "فَتُوضِحَ"), meter("b", "فَتُوضِحَ")]);
  assert.equal(c.owners, 2);
  assert.equal(c.level, "confirmed");
  assert.deepEqual([1, 2, 3, 5].map(trustLevel), ["single", "confirmed", "trusted", "trusted"]);
});

test("parts per section", () => {
  assert.deepEqual(partsOf("citation", null, [{ start: 3, end: 9, refs: ["b", "a"] }]), ["3-9:a,b"]);
  assert.deepEqual(partsOf("dictionary", null, { shape: "headword@0,sense@2" }), ["headword@0", "sense@2"]);
  assert.deepEqual(partsOf("lemma", { words: [{ kind: "noun", root: "أبد" }, { kind: "function" }] }, null), ["0:noun:ءبد", "1:function:"]);
  assert.deepEqual(partsOf("morph", null, { bab: "نصر", forms: [{ key: "IV.past.ءخرج" }] }), ["bab:نصر", "IV.past.ءخرج"]);
});
