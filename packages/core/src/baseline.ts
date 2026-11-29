// The baseline for the citation map: a plain exact search that finds every quotation of four
// or more words whose text matches a reference word for word (after the matchKey folding).
// What it finds is recorded with no points; agents score on what it leaves.

import { matchKey } from "./normalize.ts";
import { MIN_WORDS, isFormula, halfLineWords, poemSpanOk, type CitationClaim } from "./citation.ts";

export interface RefText { id: string; text: string }
export interface Word { key: string; start: number; end: number }

const WORD = /[ء-يٱً-ٰٟۖ-ۭـ]+/g;

/** The Arabic words of a text, each with its folded key and its offsets in the text. */
export function words(text: string): Word[] {
  const out: Word[] = [];
  for (const m of text.matchAll(WORD)) {
    const key = matchKey(m[0]);
    if (key) out.push({ key, start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

export const kindOf = (refId: string): CitationClaim["kind"] =>
  refId.startsWith("quran/") ? "quran" : refId.startsWith("hadith/") ? "hadith" : "poem";

const containsWords = (hay: string, needle: string) => (" " + hay + " ").includes(" " + needle + " ");

/** Every reference split into folded words, with an index of its four-word runs. */
export class RefIndex {
  readonly ids: string[] = [];
  readonly keys: string[] = [];
  readonly words: string[][] = [];
  /**
   * The fewest words a match must run to count. A line of poetry is quoted at least a whole half-line: four
   * words inside a verse («رسول الله صلى الله») are a common phrase, not a quotation of it. The Quran keeps
   * MIN_WORDS, since it is quoted in short phrases.
   */
  readonly need: number[] = [];
  readonly texts: string[] = [];
  private grams = new Map<string, number[]>(); // gram -> [ref, pos, ref, pos, ...]

  constructor(refs: Iterable<RefText>) {
    for (const r of refs) {
      const key = matchKey(r.text), w = key.split(" ");
      const n = this.ids.length;
      const halves = r.text.split("…").map((h) => matchKey(h).split(" ").filter(Boolean).length).filter((x) => x > 0);
      this.need.push(kindOf(r.id) === "poem" && halves.length ? halfLineWords(r.text) : MIN_WORDS);
      this.ids.push(r.id); this.keys.push(key); this.words.push(w); this.texts.push(r.text);
      for (let p = 0; p + MIN_WORDS <= w.length; p++) {
        const g = w.slice(p, p + MIN_WORDS).join(" ");
        const list = this.grams.get(g);
        if (list) list.push(n, p); else this.grams.set(g, [n, p]);
      }
    }
  }

  get size() { return this.ids.length; }
  hits(gram: string): number[] { return this.grams.get(gram) ?? []; }
}


/**
 * Exact quotations in a text, left to right, never overlapping. Each is as long as the longest
 * reference it continues to match, and lists every reference that contains it, as the checker asks.
 */
export function findExact(text: string, index: RefIndex): CitationClaim[] {
  const ws = words(text), out: CitationClaim[] = [];
  for (let i = 0; i + MIN_WORDS <= ws.length; ) {
    const hits = index.hits(ws.slice(i, i + MIN_WORDS).map((w) => w.key).join(" "));
    let best = 0;
    for (let h = 0; h < hits.length; h += 2) {
      const rw = index.words[hits[h]], p = hits[h + 1];
      let k = MIN_WORDS;
      while (i + k < ws.length && p + k < rw.length && ws[i + k].key === rw[p + k]) k++;
      if (k >= index.need[hits[h]] && k > best) best = k;
    }
    if (!best) { i++; continue; }
    const spanKey = ws.slice(i, i + best).map((w) => w.key).join(" ");
    if (isFormula(spanKey)) { i += best; continue; }
    const refs = [...new Set(Array.from({ length: hits.length / 2 }, (_, j) => hits[2 * j])
      .filter((r) => best >= index.need[r] && containsWords(index.keys[r], spanKey) && (kindOf(index.ids[r]) !== "poem" || !index.texts[r].includes("…") || poemSpanOk(spanKey, index.texts[r]))).map((r) => index.ids[r]))].sort();
    if (!refs.length) { i += best; continue; }
    out.push({ start: ws[i].start, end: ws[i + best - 1].end, kind: refs.some((r) => kindOf(r) === "quran") ? "quran" : kindOf(refs[0]), refs });
    i += best;
  }
  return out;
}
