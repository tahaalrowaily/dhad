import { test } from "node:test";
import assert from "node:assert/strict";
import { align } from "../print-vowels.ts";

const lines = [
  { poem: "meter/D/p0001", n: 1, sadr: "عذل العواذل حول قلبي التائه", ajuz: "وهوى الأحبة منه في سودائه" },
  { poem: "meter/D/p0001", n: 2, sadr: "يشكو الملام إلى اللوائم حره", ajuz: "ويصد حين يلمن عن برحائه" },
];

test("a printed verse finds its line by its letters, whatever its vowels and hamzas", () => {
  const r = align([
    { item: "I", page: "scan/I/n0001", sadr: "عَذْلُ الْعَوَاذِلِ حَوْلَ قَلْبِي التَّائِهِ", ajuz: "وَهَوَى الأَحِبَّةِ مِنْهُ فِي سَوْدَائِهِ" },
    // Only the first half matches, and it is unique and long enough: still the line.
    { item: "I", page: "scan/I/n0001", sadr: "يَشْكُو الْمَلاَمَ إِلَى اللَّوَائِمِ حَرَّهُ", ajuz: "وَيَصُدُّ حِينَ يَلُمْنَ عَنْ بُرَحَائِهِ" },
    { item: "I", page: "scan/I/n0002", sadr: "بيت ليس في الديوان", ajuz: "ولا عجزه" },
  ], lines);
  assert.deepEqual(Object.keys(r), ["meter/D/p0001#1", "meter/D/p0001#2"]);
  assert.equal(r["meter/D/p0001#1"][0].page, "scan/I/n0001");
});
