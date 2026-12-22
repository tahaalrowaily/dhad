import { test } from "node:test";
import assert from "node:assert/strict";
import { credit, licenceOf, storyOf } from "../shelf-kids.ts";
import { shelfBrief } from "../../apps/api/src/shelf.ts";

test("a story keeps its own words and leaves its title, its makers and the page of credits out", () => {
  const pages = [["The Red Kite", "Written by Anna Writer"], ["Mina had a red kite.", "It flew over the river."], ["The wind took it home."], ["You are free to share this book.", "Released under Creative Commons Attribution."], ["Published by A Press"]];
  assert.deepEqual(storyOf("The Red Kite", ["Anna Writer"], pages), ["Mina had a red kite.", "It flew over the river.", "The wind took it home."]);
});

test("a story comes in under an open licence only, and the book's own licence decides", () => {
  assert.equal(licenceOf(["CC BY 4.0"]), "CC BY 4.0"); assert.equal(licenceOf(["cc-by-sa-4.0"]), "CC BY-SA 4.0");
  for (const no of [["CC BY-NC 4.0"], ["CC BY-NC-SA 4.0"], ["CC BY-ND 4.0"], ["CC BY 4.0", "CC BY-NC 4.0"], []]) assert.equal(licenceOf(no), null);
});

test("the last words name the makers, the licence and the source", () => {
  const s = credit({ id: "gdl-1", title: "The Red Kite", words: ["Anna Writer"], pictures: ["Bo Painter"], press: "A Press", licence: "CC BY 4.0", url: "https://x.org/1", paras: [] });
  for (const w of ["The Red Kite", "Anna Writer", "Bo Painter", "A Press", "CC BY 4.0", "https://x.org/1"]) assert.ok(s.includes(w), w);
});

test("a small child's story is told with its vowels, and only such a story", () => {
  const t = (id: string, section = "translate"): any => ({ id, section, passage: 1, terms: [], errors: [], book: { title: "T", author: "A", lang: "en", passages: 1 } });
  assert.match(shelfBrief(t("translate/gdl-1/p0001")).join("\n"), /full vowel marks/); assert.match(shelfBrief(t("mend/asb-7/p0001", "mend")).join("\n"), /full vowel marks/);
  assert.doesNotMatch(shelfBrief(t("translate/pg-1/p0001")).join("\n"), /full vowel marks/);
});
