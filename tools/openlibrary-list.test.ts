import assert from "node:assert/strict";
import { test } from "node:test";
import { edition, ofFaith, plain, row, yearOf } from "./openlibrary-list.ts";

const line = (o: object) => `/type/edition\t/books/OL1M\t1\t2026-01-01\t${JSON.stringify(o)}`;
const BOOK = { title: "Voyage en Égypte", subtitle: "et en Syrie", ocaid: "voyage00voln", publish_date: "[c1887]", authors: [{ key: "/authors/OL2A" }], languages: [{ key: "/languages/fre" }], subjects: ["Egypt", "Egypt", "Syria"] };

test("the year is the first that can be one", () => {
  assert.equal(yearOf("[c1887]"), 1887);
  assert.equal(yearOf("May 12, 1901"), 1901);
  assert.equal(yearOf("19--"), 0);
  assert.equal(yearOf(undefined), 0);
});
test("a scanned book printed to 1930 is kept, with its author", () => {
  const e = edition(line(BOOK))!;
  assert.equal(row(e, new Map([["/authors/OL2A", ["Volney", 1820]]])), "voyage00voln\tVoyage en Égypte: et en Syrie\tVolney\t1820\t1887\tfre\tEgypt; Syria");
  assert.equal(row({ ...e, by: "par Volney" }, new Map()).split("\t")[2], "par Volney");
});
test("newer books, books without a scan and religious works are left", () => {
  assert.equal(edition(line({ ...BOOK, publish_date: "1931" })), null);
  assert.equal(edition(line({ ...BOOK, ocaid: undefined })), null);
  assert.equal(ofFaith({ title: "Sermons" }), true);
  assert.equal(ofFaith({ title: "A history", lc_classifications: ["BX 1234"] }), true);
  assert.equal(ofFaith({ title: "A history", dewey_decimal_class: ["270"] }), true);
  assert.equal(ofFaith({ title: "Logic", lc_classifications: ["BC71"] }), false);
  assert.equal(ofFaith({ title: "The goddard family" }), false);
});
test("marks and case do not matter when a title is looked for", () => assert.equal(plain("Égypte, L’Orient"), "egypte l orient"));
