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
