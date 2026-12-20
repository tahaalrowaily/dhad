import { test } from "node:test";
import assert from "node:assert/strict";
import { listed } from "./scan-lists.ts";

const x = { id: "bsb10224108", source: "bsb", title: "كتاب الأغاني", author: "أبو الفرج الأصفهاني", year: "1905", pages: 10 };
test("a hand-made list: each item once, public domain, on a shelf", () => {
  assert.ok(listed([[x]])[0].genre);
  assert.equal(listed([[{ ...x, genre: "periodical" }]])[0].genre, "periodical");
  assert.throws(() => listed([[x], [x]]), /twice/);
  assert.throws(() => listed([[{ ...x, year: "1950" }]]), /year/);
  assert.throws(() => listed([[{ ...x, pages: 0 }]]), /pages/);
});
test("a print held out by hand does not come back through a list", () =>
  assert.deepEqual(listed([[{ id: "bsb1", source: "bsb", title: "أ", author: "", year: "1900", pages: 2, genre: "other" }, { id: "bsb2", source: "bsb", title: "ب", author: "", year: "1900", pages: 2, genre: "other" }]], {}, { bsb1: "held" }).map((x) => x.id), ["bsb2"]));
