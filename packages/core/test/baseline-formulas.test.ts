import { test } from "node:test";
import assert from "node:assert/strict";
import { RefIndex, findExact } from "../src/baseline.ts";

const refs = [
  { id: "quran/1:1", text: "بسم الله الرحمن الرحيم" },
  { id: "quran/2:255", text: "الله لا إله إلا هو الحي القيوم لا تأخذه سنة ولا نوم" },
  { id: "poem/x/p0001#1", text: "فيا جار رسول الله صلى الله عليه في مسجده … ومن زكى ومن كبر في الليل والضحى" },
];

test("a formula is not a quotation; a poetry match must cover a whole half-line", () => {
  const index = new RefIndex(refs);
  assert.deepEqual(findExact("بسم الله الرحمن الرحيم قال الشيخ", index), [], "the basmala opening a book");
  assert.deepEqual(findExact("قال رسول الله صلى الله عليه وسلم كذا", index), [], "four words inside a verse");
  assert.equal(findExact("قال تعالى الله لا إله إلا هو الحي القيوم", index)[0]?.refs[0], "quran/2:255");
  assert.equal(findExact("وأنشد ومن زكى ومن كبر في الليل والضحى", index)[0]?.refs[0], "poem/x/p0001#1");
});
