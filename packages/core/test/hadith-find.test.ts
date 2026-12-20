import { test } from "node:test";
import assert from "node:assert/strict";
import { around, findHadith, findWords, packList, pairAt, pairsOf, shardFile, unpackList } from "../src/hadith-find.ts";

const TEXTS = ["إنما الأعمال بالنيات وإنما لكل امرئ ما نوى", "الدين النصيحة قلنا لمن قال لله ولكتابه ولرسوله", "لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه", "بني الإسلام على خمس"];
const files = new Map<number, Map<string, number[]>>();
TEXTS.forEach((t, n) => { for (const p of pairsOf(findWords(t))) { const { shard, key } = pairAt(p), m = files.get(shard) ?? files.set(shard, new Map()).get(shard)!; m.set(key, [...(m.get(key) ?? []), n]); } });
const read = async (n: number) => (files.has(n) ? shardFile(files.get(n)!) : "");

test("a list of numbers survives being written as letters", () => {
  for (const L of [[0], [5], [0, 1, 2, 63568], [31, 32, 33, 1000, 40000], Array.from({ length: 400 }, (_, i) => i * 7)]) assert.deepEqual(unpackList(packList(L)), L);
});
test("a hadith is found with or without its marks, and by two words of it", async () => {
  assert.deepEqual(await findHadith("إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ", read), { hits: [0], whole: true });
  assert.deepEqual((await findHadith("الدين النصيحه", read)).hits, [1]);
  assert.deepEqual((await findHadith("النصيحة الدين", read)).hits, []); // the order of the words is theirs
});
test("a quotation with a word written differently is found as near, not as the same", async () => {
  assert.deepEqual(await findHadith("لا يؤمن أحدكم حتى يحب لأخيه ما يحبه لنفسه", read), { hits: [2], whole: false });
  assert.deepEqual((await findHadith("قفا نبك من ذكرى حبيب ومنزل", read)).hits, []);
});
test("one word is not enough, and an index that does not answer is not «nothing found»", async () => {
  assert.deepEqual((await findHadith("الدين", read)).hits, []);
  await assert.rejects(findHadith("الدين النصيحة", async () => null));
});
test("the part shown holds the words asked for", () => {
  const long = Array.from({ length: 60 }, (_, i) => "كلمة" + "ابتثجحخدذر"[i % 10]).join(" ") + " اتق الله حيثما كنت وأتبع السيئة الحسنة", a = around(long, "اتق الله حيثما كنت");
  assert.match(a, /^… .*اتق الله حيثما كنت/); assert.equal(around(TEXTS[3], "على خمس"), TEXTS[3]);
});
