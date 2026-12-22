// Copied words turned into places: the same for the CLI and for work sent straight to the server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fillOffsets, withPlaces } from "../src/index.ts";

const T = "قال الشاعر: قِفا نَبكِ من ذكرى\n~~حبيب ومنزل، ثم قال: قفا نبك مرة أخرى.", cut = (r: { start: number; end: number }) => T.slice(r.start, r.end);

test("words stand where the text has them, vowels and line breaks aside, one after another", () => {
  const { marks } = fillOffsets({ marks: [{ text: "قفا نبك", label: "x" }, { text: "قفا نبك", label: "y" }, { text: "ذكرى حبيب", label: "z" }] }, T);
  assert.deepEqual(marks.map(cut), ["قِفا نَبكِ", "قفا نبك", "ذكرى\n~~حبيب"]); assert.ok(!("text" in marks[0])); assert.equal(marks[1].label, "y");
});
test("a pair, a run's clauses, claims and verses; places already given are kept", () => {
  assert.equal(cut(fillOffsets({ marks: [{ text: "حبيب", label: "x", pair: { text: "ومنزل" } }] }, T).marks[0].pair), "ومنزل");
  assert.equal(cut(fillOffsets({ runs: [{ clauses: [{ text: "ثم قال" }] }] }, T).runs[0].clauses[0]), "ثم قال");
  assert.deepEqual(fillOffsets({ claims: [{ start: 1, end: 4 }] }, T).claims, [{ start: 1, end: 4 }]);
  assert.equal(cut(fillOffsets({ verses: [{ text: "مرة أخرى", meter: "tawil" }] }, T).verses[0]), "مرة أخرى");
});
test("words that are not there are named; kinds whose answers name no places are left alone", () => {
  const p = withPlaces({ section: "gist", text: T }, { marks: [{ text: "كلام آخر" }] }); assert.ok("problem" in p && /كلام آخر/.test(p.problem));
  const verses = [{ sadr: "أ", ajuz: "ب" }]; assert.deepEqual(withPlaces({ section: "scan", text: T }, { verses }), { sub: { verses } });
  for (const bad of [null, "x", { marks: null }, { marks: [null] }, { runs: [{}] }]) assert.ok(withPlaces({ section: "gist", text: T }, bad));
});
