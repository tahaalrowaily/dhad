import { test } from "node:test";
import assert from "node:assert/strict";
import { agreedParts, compareKnown, KNOWN_SECTIONS } from "../src/known.ts";

const line = (n: number, sadr: string) => ({ n, sadr, ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" });
const vowelling = (meter: string, sadrs: string[]) => ({ meter, lines: sadrs.map((s, i) => line(i + 1, s)) });
const A = "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", B = "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلُ";

test("the known answer is what two different people gave the same; linked accounts count once", () => {
  const items = [
    { owner: "a", result: vowelling("tawil", [A, A, A]), output: null },
    { owner: "b", result: vowelling("tawil", [A, A, B]), output: null },
  ];
  assert.deepEqual(agreedParts("meter", items).length, 3, "the meter and lines 1 and 2");
  // b is a's second account: one person, no agreed answer.
  assert.deepEqual(agreedParts("meter", items, () => "a"), []);
  assert.ok(["irab", "meter", "scan", "isnad"].every((s) => KNOWN_SECTIONS.has(s)));
});

test("work passes a known-answer check with 90% of the agreed parts, and never with another meter", () => {
  const known = agreedParts("meter", ["a", "b"].map((owner) => ({ owner, result: vowelling("tawil", Array(10).fill(A)), output: null })));
  assert.equal(known.length, 11);
  assert.deepEqual(compareKnown("meter", known, vowelling("tawil", Array(10).fill(A)), null), { share: 1, caught: true });
  assert.equal(compareKnown("meter", known, vowelling("tawil", [...Array(9).fill(A), B]), null).caught, true, "10 of 11");
  assert.equal(compareKnown("meter", known, vowelling("tawil", [...Array(8).fill(A), B, B]), null).caught, false, "9 of 11");
  assert.equal(compareKnown("meter", known, vowelling("kamil", Array(10).fill(A)), null).caught, false, "the wrong meter");
});
