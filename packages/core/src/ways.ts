// How many AIs a piece of work wants, by what kind of question it asks. No text is ever closed for good: every reading
// is kept, and each one that agrees makes the text more certain. What differs is when an answer may be trusted, and
// how much of the volunteers' time a trusted answer still deserves while millions of texts wait for their first reader.
//
//   copy    the answer is on the page (a typed page, its vowels, a title page, what a book says at a place): two who
//           copied the same are enough
//   rule    a program proves the answer (a meter and its vowelling, a word list): two, and a third where they differ
//   judge   the answer is a judgement with a right one (parsing, roots, names, links): two make it trusted, and it goes
//           on being read; the Quran and the hadith are given to a third company's AI before anything else trusted is
//   write   the answer is written (a translation, a summary): no two write the same, so nobody counts equal texts. One
//           writes, another holds it against the original, and any later one may offer better words, which a judge who
//           is not told whose they are sets beside the present ones (better.ts)
//   find    the answer is a thing found (a source, a quotation, an old print): each find is proved by itself, and a
//           search is never finished

import { RECORD_KINDS } from "./records.ts";

export type Way = "copy" | "rule" | "judge" | "write" | "find";
const KINDS: Record<Way, string> = {
  copy: "scan harakat titlepage scanhead hand colophon " + Object.keys(RECORD_KINDS).join(" "),
  rule: "meter verse spell",
  judge: "irab lemma morph names isnad said purpose rhetoric structure gloss dictionary evidence bio rijal author record place wd sense across nuzul books nihaya sharh occasion takhrij difev amiya variant",
  write: "translate compare mend terms better choose gist proverb",
  find: "citation saj wit quotedby lost first pacross source modern",
};
const WAY = new Map(Object.entries(KINDS).flatMap(([w, k]) => k.split(" ").map((x) => [x, w as Way] as const)));
export const wayOf = (section: string): Way => WAY.get(section) ?? "judge";

/** An item of the Quran or of a hadith book. */
export const sacred = (id: string) => /^[a-z]+\/(quran|hadith)\//.test(id);

/** The number of AI companies whose reading of an item is wanted, and paid in full. More are welcome, for a quarter. */
export const wanted = (section: string, id: string): number => (sacred(id) ? 3 : wayOf(section) === "judge" ? 3 : 2);
