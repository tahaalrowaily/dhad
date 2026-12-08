// Agreement between sources (docs/PLAN-sources.md): one text as two sources give it, lined up word by word, and for
// each unit (a narration, a verse, a passage) whether the other source gives the same letters, and where it differs.
// Units are lined up by their words, never by their numbers: editions cut and number narrations differently.

import { matchKey } from "./normalize.ts";

/** A word's letters after folding what printers vary on: matchKey (marks, alif forms, ى/ي, ة/ه, punctuation),
 *  the hamza on a seat (ؤ ئ, written either way: يتوضؤون / يتوضئون), and «ابن» written «بن» inside a name. */
export function foldWord(w: string): string {
  return matchKey(w).replace(/[ؤئ]/g, "ء").replace(/ /g, "").replace(/^([وف]?)ابن$/, "$1بن");
}

/** A text's words for comparing, each with the index of the whitespace token it came from (to show the original). */
export function foldedWords(text: string): { w: string[]; tok: number[]; tokens: string[] } {
  const tokens = text.split(/\s+/).filter(Boolean), w: string[] = [], tok: number[] = [];
  tokens.forEach((t, i) => { const f = foldWord(t); if (f) { w.push(f); tok.push(i); } });
  return { w, tok, tokens };
}

/** Word pairs that line up: runs of K words found once in each text, kept in order (longest increasing run). */
export function anchorPairs(a: string[], b: string[], K = 5): [number, number][] {
  // Words become numbers and each run of K words a 53-bit hash, so a whole dictionary (millions of words) fits in
  // memory; a run's position is kept only while it is found once on its side (-1 once it repeats).
  const ids = new Map<string, number>();
  const num = (w: string[]) => Int32Array.from(w, (x) => { let v = ids.get(x); if (v === undefined) { v = ids.size; ids.set(x, v); } return v; });
  const runs = (w: Int32Array) => {
    const m = new Map<number, number>();
    for (let i = 0; i + K <= w.length; i++) {
      let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
      for (let k = 0; k < K; k++) { h1 = Math.imul(h1 ^ w[i + k], 0x01000193); h2 = Math.imul(h2 ^ w[i + k], 0x85ebca6b) ^ (h2 >>> 13); }
      const g = (h1 >>> 0) * 2097152 + ((h2 >>> 0) & 0x1fffff);
      m.set(g, m.has(g) ? -1 : i);
    }
    return m;
  };
  const ma = runs(num(a)), mb = runs(num(b));
  const pairs: [number, number][] = [];
  for (const [g, pa] of ma) { if (pa < 0) continue; const pb = mb.get(g); if (pb !== undefined && pb >= 0) pairs.push([pa, pb]); }
  pairs.sort((x, y) => x[0] - y[0]);
  // Longest increasing subsequence on the B positions.
  const tails: number[] = [], prev = new Array(pairs.length).fill(-1);
  pairs.forEach(([, pb], i) => {
    let lo = 0, hi = tails.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (pairs[tails[mid]][1] < pb) lo = mid + 1; else hi = mid; }
    if (lo > 0) prev[i] = tails[lo - 1];
    tails[lo] = i;
  });
  const chain: [number, number][] = [];
  for (let i = tails.length ? tails[tails.length - 1] : -1; i >= 0; i = prev[i]) chain.push(pairs[i]);
  chain.reverse();
  // Every word of every anchor is a matched pair.
  const out: [number, number][] = [];
  let la = -1, lb = -1;
  for (const [pa, pb] of chain) for (let k = 0; k < K; k++) {
    if (pa + k > la && pb + k > lb) { out.push([pa + k, pb + k]); la = pa + k; lb = pb + k; }
  }
  return out;
}

/**
 * Anchors found in rounds: the run-of-K anchors of the whole texts, then again inside each gap between two anchors,
 * where a run repeated elsewhere in the book (a narration given twice) may be found once. Shorter runs (3 words) are
 * tried in small gaps. Returns matched word pairs in order.
 */
export function refinedPairs(a: string[], b: string[]): [number, number][] {
  const out: [number, number][] = [];
  const walk = (a0: number, a1: number, b0: number, b1: number, depth: number) => {
    if (a1 <= a0 || b1 <= b0 || depth > 12) return;
    const sa = a.slice(a0, a1), sb = b.slice(b0, b1);
    let ps = anchorPairs(sa, sb, 5);
    if (!ps.length && sa.length <= 400 && sb.length <= 400) ps = anchorPairs(sa, sb, 3);
    if (!ps.length) return;
    let pa = a0, pb = b0;
    for (const [x, y] of ps) {
      const ga = a0 + x, gb = b0 + y;
      // Gaps big enough to hold more anchors are searched again.
      if (ga - pa > 0 && gb - pb > 0) walk(pa, ga, pb, gb, depth + 1);
      out.push([ga, gb]); pa = ga + 1; pb = gb + 1;
    }
    walk(pa, a1, pb, b1, depth + 1);
  };
  walk(0, a.length, 0, b.length, 0);
  return out;
}

/** Two spellings of one word that differ only in a long alif some printers leave out (السماوات / السموات,
 *  إسحاق / إسحق). Short words are never folded this way: «قال» and «قل» are different words. */
export function alifSpelling(x: string, y: string): boolean {
  return x !== y && x.length >= 5 && y.length >= 5 && x.replace(/ا/g, "") === y.replace(/ا/g, "");
}

/** Equal words of two short runs, in order (longest common subsequence). */
function lcsPairs(a: string[], b: string[]): [number, number][] {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) { out.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return out;
}

/** A place where the other source has different words: base words [from, to) (to = from for an addition), its
 *  words; other is null where the other source lacks the base words (they could not be placed in it). */
export interface Difference { from: number; to: number; other: string[] | null; ofrom?: number; oto?: number }
/** Longest gap between anchors that is still compared word by word; a longer one is text the other source lacks
 *  or places elsewhere, so its words stay unplaced. */
export const MAX_GAP = 40;

/**
 * Lines up a base stream of words with another source's stream. Returns, for every base word, whether it was placed
 * in the other source (matched, or inside a compared gap), and the differences found in compared gaps. Gaps whose
 * letters are equal once spaces are dropped («مالك» / «ما لك») are not differences.
 */
export function alignStreams(a: string[], b: string[]): { placed: boolean[]; diffs: Difference[]; pairs: [number, number][] } {
  const placed = new Array(a.length).fill(false), diffs: Difference[] = [];
  const pairs = refinedPairs(a, b);
  for (const [pa] of pairs) placed[pa] = true;
  for (let i = 1; i < pairs.length; i++) {
    const [a0, b0] = pairs[i - 1], [a1, b1] = pairs[i];
    const ga = a1 - a0 - 1, gb = b1 - b0 - 1;
    if (ga === 0 && gb === 0) continue;
    if (ga > MAX_GAP || gb > MAX_GAP) continue;
    const sa = a.slice(a0 + 1, a1), sb = b.slice(b0 + 1, b1);
    for (let k = a0 + 1; k < a1; k++) placed[k] = true;
    if (sa.join("") === sb.join("")) continue;
    // Equal words inside the gap line up; the stretches between them are the differences.
    const eq = lcsPairs(sa, sb);
    let pa = 0, pb = 0;
    for (const [x, y] of [...eq, [sa.length, sb.length] as [number, number]]) {
      if (x > pa || y > pb) {
        const ta = sa.slice(pa, x), tb = sb.slice(pb, y);
        const same = ta.join("") === tb.join("") || (ta.length === tb.length && ta.every((w, k) => alifSpelling(w, tb[k])));
        if (!same) diffs.push({ from: a0 + 1 + pa, to: a0 + 1 + x, other: tb.length ? tb : null, ofrom: b0 + 1 + pb, oto: b0 + 1 + y });
      }
      pa = x + 1; pb = y + 1;
    }
  }
  return { placed, diffs, pairs };
}

export type UnitState = "agree" | "differs" | "absent";
/** otherAt: where the unit starts in the other source's words (its first matched word), or -1. */
/** edge: words at the unit's start or end not found in the other source. Editions cut narrations at different
 *  places (one keeps the next chapter's heading inside a narration), so such words are left out of the comparison
 *  and only counted; words not found in the middle of a unit are differences. */
export interface UnitAgreement { state: UnitState; placed: number; words: number; edge: number; diffs: Difference[]; otherAt: number }
/** A unit is placed in the other source when at least this share of its compared words are, and at least MIN_PLACED. */
export const PLACED_SHARE = 0.8;
export const MIN_PLACED = 5;

/**
 * Agreement for every unit of a base text against one other source. Units are consecutive pieces of the base
 * stream (their word counts in order); differences are given in each unit's own word offsets.
 */
export function unitAgreement(unitWords: number[], a: string[], b: string[]): UnitAgreement[] {
  const { placed, diffs, pairs } = alignStreams(a, b), out: UnitAgreement[] = [];
  let at = 0, d = 0, q = 0;
  for (const n of unitWords) {
    const end = at + n;
    let p = 0; for (let k = at; k < end; k++) if (placed[k]) p++;
    const mine: Difference[] = [];
    // A difference belongs to the unit its first base word is in (an addition: the word after it).
    while (d < diffs.length && diffs[d].from < end) {
      const x = diffs[d++];
      if (x.from >= at) mine.push({ ...x, from: x.from - at, to: Math.min(x.to, end) - at });
    }
    // Base words the other source lacks, as differences of their own.
    // The compared stretch: from the first placed word to the last.
    let lo = at, hi = end;
    while (lo < end && !placed[lo]) lo++;
    while (hi > lo && !placed[hi - 1]) hi--;
    const edge = n - (hi - lo);
    for (let k = lo; k < hi;) {
      if (placed[k]) { k++; continue; }
      const s0 = k; while (k < hi && !placed[k]) k++;
      mine.push({ from: s0 - at, to: k - at, other: null });
    }
    mine.sort((x, y) => x.from - y.from);
    // Differences on edge words that were not compared are dropped with them.
    const kept = mine.filter((x) => x.from >= lo - at && x.from <= hi - at);
    const state: UnitState = p < MIN_PLACED || p / Math.max(1, hi - lo) < PLACED_SHARE ? "absent" : kept.length ? "differs" : "agree";
    while (q < pairs.length && pairs[q][0] < at) q++;
    const otherAt = q < pairs.length && pairs[q][0] < end ? pairs[q][1] : -1;
    out.push({ state, placed: p, words: n, edge: state === "absent" ? 0 : edge, diffs: state === "absent" ? [] : kept, otherAt });
    at = end;
  }
  return out;
}
