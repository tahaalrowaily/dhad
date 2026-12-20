import { test } from "node:test";
import assert from "node:assert/strict";
import { cent, cover, died, first } from "../../apps/site/src/works.js";

const book = (o = {}) => ({ id: "citation/x", slug: "x", title: "البخلاء", author: "الجاحظ", died: 255, kind: "book", hall: 4, size: 17, ...o });

test("a typed book has a drawn cover of its own, the same every time", () => {
  const a = cover(book()), b = cover(book({ id: "citation/y" }));
  assert.equal(a, cover(book())); assert.notEqual(a, b); assert.match(a, /class="ck art ar"/); assert.match(a, /البخلاء/);
});
test("a translated book names its author, then its translator, and its old author is not of the Jahiliyya", () => {
  assert.equal(first("هوميروس، ترجمة سليمان البستاني"), "هوميروس، ترجمة سليمان البستاني");
  assert.equal(first("نقاش، سليم بن خليل"), "سليم بن خليل نقاش");
  const w = book({ author: "هوميروس، ترجمة سليمان البستاني", died: 1 });
  assert.equal(died(w), ""); assert.equal(cent(w), 15); assert.equal(died(book({ died: 1 })), "جاهلي");
});
