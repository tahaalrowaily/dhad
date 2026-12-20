// The lemmatized library: every word of a text tagged with its kind and, for verbs and nouns, its root,
// so the corpus can be searched by root. The checker proves what a program can: the tags follow the
// text word for word; a function word is one of a fixed list; a root is a root the dictionaries have,
// and the word carries its letters; a claimed form fits its pattern. Which root a word has in context
// is partly a judgement: two owners tag each text blind, and the site shows how far they agree.

import { carriesRoot } from "./dictionary.ts";
import { morphFold, fitsSlot, FORMS, SLOTS, type Form, type Slot } from "./morph.ts";

export const LEMMA_CHECKER_VERSION = "lemma-0.1.2";
export const LEMMA_KINDS = ["verb", "noun", "function", "name"] as const;
export type LemmaKind = (typeof LEMMA_KINDS)[number];

/**
 * Function words (particles, pronouns, demonstratives, relatives), unvowelled and folded. A word is a
 * function word when it is one of these, with or without و ف ب ل ك before it.
 */
export const FUNCTION_WORDS = new Set([
  "من", "الي", "عن", "علي", "في", "ب", "ل", "ك", "و", "ف", "ثم", "او", "ام", "بل", "لكن", "لا", "لم", "لن", "لما", "ما", "ان", "اذا", "اذ", "لو", "لولا",
  "قد", "هل", "يا", "ايا", "كي", "لكي", "حتي", "مع", "عند", "لدي", "لدن", "منذ", "مذ", "ليت", "لعل", "كان", "انما", "اما", "الا", "غير", "سوي", "كلا", "نعم", "بلي",
  "هو", "هي", "هم", "هما", "هن", "انا", "انت", "نحن", "انتم", "انتما", "انتن", "اياك", "اياه", "اياي", "ايانا", "هذا", "هذه", "هذي", "ذا", "ذي", "ذلك", "تلك", "ذاك",
  "هؤلاء", "اولئك", "اولاء", "هنا", "هناك", "ثم", "الذي", "التي", "الذين", "اللذان", "اللتان", "اللواتي", "اللاتي", "اللائي", "كم", "كيف", "اين", "متي", "ايان", "اني", "لدي",
  "ليس", "لست", "اذن", "كذا", "كذلك", "هكذا", "بين", "فوق", "تحت", "امام", "وراء", "خلف", "دون", "حيث", "لدن", "قبل", "بعد", "عسي", "حبذا", "نعم", "بئس", "كل", "بعض", "اي",
  "له", "لها", "لهم", "لك", "لي", "لنا", "به", "بها", "بهم", "بك", "بي", "منه", "منها", "منهم", "منك", "مني", "عنه", "عنها", "عنك", "عني", "فيه", "فيها", "فيهم", "فيك", "في",
  "عليه", "عليها", "عليهم", "عليك", "علي", "اليه", "اليها", "اليك", "الي", "انه", "انها", "انهم", "انك", "اني", "انا", "لانه", "كانه", "كانها", "كانك", "كاني", "ليته", "لعله",
  // من، عن، في joined to ما or من (عمّا، ممّن، فيما); أنّ and its sisters with nun al-wiqaya (أنّني); the plural relative الأُلى (= الذين).
  "ماذا", "عما", "مما", "عمن", "ممن", "فيما", "فيمن", "انني", "لكنني", "كانني", "ليتني", "لعلني", "الالي",
]);
const fold = (s: string) => morphFold(s).replace(/ء/g, "ا").replace(/ي$/, "ي");

/** Is the word a function word, with or without the letters that attach before it? */
export function isFunctionWord(word: string): boolean {
  const w = fold(word);
  if (FUNCTION_WORDS.has(w)) return true;
  for (const p of ["و", "ف", "ب", "ل", "ك", "وب", "ول", "فب", "فل", "وك"]) if (w.startsWith(p) && FUNCTION_WORDS.has(w.slice(p.length))) return true;
  return false;
}

export interface LemmaTag { w: string; kind: LemmaKind; root?: string; form?: Form; slot?: Slot }
export interface LemmaTask { id: string; words: string[] }
export interface LemmaSubmission { task: string; words: LemmaTag[] }

/**
 * Checks a tagged text. `isRoot` says whether a root is one the dictionaries have (the server asks its
 * index; a local check may pass a set from the repository).
 */
export function checkLemmaSubmission(task: LemmaTask, sub: LemmaSubmission, isRoot: (root: string) => boolean) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: LEMMA_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}`);
  if (!Array.isArray(sub.words)) return no("words must be a list");
  if (sub.words.length !== task.words.length) return no(`the text has ${task.words.length} words; you tagged ${sub.words.length}`);
  const counts: Record<string, number> = {};
  for (const [i, t] of sub.words.entries()) {
    const at = `word ${i + 1} («${task.words[i]}»)`;
    if (morphFold(t?.w ?? "") !== morphFold(task.words[i])) return no(`${at}: the tags must follow the text word for word; got «${t?.w}»`);
    if (!LEMMA_KINDS.includes(t.kind)) return no(`${at}: kind must be one of ${LEMMA_KINDS.join(", ")}`);
    if (t.kind === "function" && !isFunctionWord(t.w)) return no(`${at}: not in the list of function words; tag it verb, noun or name`);
    if (t.kind === "verb" || t.kind === "noun") {
      if (!t.root) return no(`${at}: give its root`);
      if (!isRoot(t.root)) return no(`${at}: «${t.root}» is not a root in the dictionaries`);
      if (!carriesRoot(t.w, t.root)) return no(`${at}: does not carry the letters of ${t.root}`);
      if (t.form || t.slot) {
        if (!FORMS.includes(t.form!) || !SLOTS.includes(t.slot!)) return no(`${at}: form needs a slot, and slot a form`);
        if (morphFold(t.root).length === 3 && !fitsSlot(t.w, t.root, t.form!, t.slot!)) return no(`${at}: does not fit Form ${t.form} ${t.slot} of ${t.root}`);
      }
    }
    counts[t.kind] = (counts[t.kind] ?? 0) + 1;
  }
  return { verdict: "ACCEPTED" as const, checker: LEMMA_CHECKER_VERSION, output: { counts, roots: sub.words.map((t) => (t.kind === "verb" || t.kind === "noun" ? morphFold(t.root!) : null)) } };
}

/** How far two taggings agree: the share of words given the same kind and root. */
export function lemmaAgreement(a: (string | null)[], b: (string | null)[]): number {
  if (!a.length || a.length !== b.length) return 0;
  return a.filter((x, i) => x === b[i]).length / a.length;
}
