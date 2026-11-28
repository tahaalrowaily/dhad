import { test } from "node:test";
import assert from "node:assert/strict";
import { wordDiffs } from "../edition-compare.ts";

const split = (s: string) => s.split(" ");
const base = "قال أبو القاسم الحسن بن بشر الآمدي في كتابه هذا إن الشعر صناعة لها أصول يعرفها أهلها ولولا ذلك لما فضل شاعر على شاعر وقد قيل في ذلك أقوال كثيرة";

test("a one-letter difference between editions is found where it is", () => {
  const b = base.replace("ولولا", "ولؤلا");
  const d = wordDiffs(split(base), split(b));
  assert.deepEqual(d.map((x) => [x.aKey, x.bKey]), [["ولولا", "ولؤلا"]]);
  assert.equal(split(base)[d[0].a], "ولولا");
});

test("extra text in one edition is skipped, not reported word by word", () => {
  const b = base.replace("صناعة", "صناعة وهذه حاشية طويلة من المحقق لا توجد في النسخة الأولى أبدا");
  assert.deepEqual(wordDiffs(split(base), split(b)), []);
});
