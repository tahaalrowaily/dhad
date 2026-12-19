import { test } from "node:test";
import assert from "node:assert/strict";
import { findWords, askWords } from "../src/find.ts";

test("a title's words, in both scripts, without accents, marks or small words", () => {
  assert.deepEqual(findWords("L'Égypte d'hier et d'aujourd'hui"), ["egypte", "hier", "aujourdhui"]);
  assert.deepEqual(findWords("رحلة إلى القاهرة"), ["رحله", "القاهره", "قاهره"]);
  assert.deepEqual(findWords("紅樓夢"), ["紅樓", "樓夢"]);
});
test("what is typed is the beginning of words, with or without «ال»", () => {
  assert.deepEqual(askWords("القاهرة في"), ["قاهره"]);
  assert.deepEqual(askWords("cairo the Ca"), ["cairo", "ca"]);
});
