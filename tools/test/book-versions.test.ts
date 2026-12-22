// The comparison of a typed book with its other prints, as it is packed for GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleaned, unmarked } from "../book-versions.ts";

test("the marks of the file format are no words of the book", () => {
  assert.equal(unmarked("~~من"), "من");
  assert.equal(unmarked("قال # > أنا PageV01P044 ms12"), "قال أنا");
  assert.equal(unmarked(null), null);
});
test("a difference that was only a mark, a vowel or a hamza on an alif is no difference, and the counts follow", () => {
  const r = cleaned({ id: "b", sources: [{ id: "A" }, { id: "B" }], units: {
    part001: { s: { A: "d", B: "x" }, d: { A: [["~~من", "من"], ["أحمد", "احمد"]] } },
    part002: { s: { A: "d", B: "a" }, d: { A: [["#", null], ["طهر", "ظهر"]] }, dn: { A: 40 } },
  } });
  assert.deepEqual(r.units.part001, { s: { A: "a", B: "x" }, d: {} });
  assert.deepEqual(r.units.part002.d, { A: [["طهر", "ظهر"]] }); assert.equal(r.units.part002.dn.A, 39);
  assert.deepEqual(r.sources.map((s: any) => s.counts), [{ agree: 1, differs: 1, absent: 0 }, { agree: 1, differs: 0, absent: 1 }]);
  assert.deepEqual(r.counts, { units: 2, agree: 2, differs: 0, absent: 0, all: 0 });
});
