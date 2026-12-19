import assert from "node:assert/strict";
import { test } from "node:test";
import { dateOf, numberOf, splitTitle } from "../shelf-series.ts";
import { personName } from "../shelf-many.ts";

test("numbers as digits, Roman numerals and words", () => {
  assert.deepEqual(["05", "V", "xiv", "Five", "third", "word"].map(numberOf), [5, 5, 14, 5, 3, null]);
});
test("a volume is taken off its series' name", () => {
  const r = splitTitle("The Life of Johnson, Volume 3 of 6");
  assert.equal(r.base, "The Life of Johnson"); assert.equal(r.more, "الجزء الثالث");
});
test("an issue of a magazine keeps its number and date", () => {
  const r = splitTitle("The Atlantic Monthly, Volume 05, No. 28, February, 1860");
  assert.equal(r.base, "The Atlantic Monthly"); assert.equal(r.more, "المجلد 5، العدد 28، فبراير 1860");
});
test("a title with no volume comes back whole", () => {
  assert.deepEqual(splitTitle("Lady Audley's Secret"), { base: "Lady Audley's Secret", more: "", tail: "" });
});
test("a rank is not a first name", () => {
  assert.equal(personName("Marcus Aurelius, Emperor of Rome"), "Marcus Aurelius"); assert.equal(personName("Doyle, Arthur Conan, Sir"), "Arthur Conan Doyle");
});
test("a date in Arabic", () => assert.equal(dateOf("September 12, 1840"), "12 سبتمبر 1840"));
