// Possible slips in a digitized book, read off near-match quotations: where a quoted span differs
// from its reference, word by word. A slip is a suggestion with its evidence, never an edit.

import { editDistance } from "./normalize.ts";
import { words } from "./baseline.ts";

// The kinds a copyist's or typesetter's difference falls into, as the editors of old books name them:
// spelling (فرق في الرسم), dots (تصحيف: the same letter shapes, other dots), letters (تحريف: a letter or two
// changed), missing (سقط: the book leaves words out), added (زيادة: the book has words the other lacks),
// word (another word).
export type SlipClass = "spelling" | "dots" | "letters" | "missing" | "added" | "word";

/** The letters without their dots (الرسم): letters that differ only in dots fall together. */
export function rasm(s: string): string {
  return s.replace(/[بتثنيى]/g, "ٮ").replace(/[جحخ]/g, "ح").replace(/[ذ]/g, "د").replace(/[ز]/g, "ر").replace(/[ش]/g, "س")
    .replace(/[ض]/g, "ص").replace(/[ظ]/g, "ط").replace(/[غ]/g, "ع").replace(/[ق]/g, "ف").replace(/[ة]/g, "ه").replace(/[أإآ]/g, "ا").replace(/[ؤ]/g, "و").replace(/[ئ]/g, "ٮ");
}

export interface Slip {
  start: number; end: number;   // offsets of the differing book words in the book text (start = end when a word is missing)
  book: string;                 // the book's words there, as written ("" when the book leaves a word out)
  ref: string;                  // the reference's words, as written in the reference
  class: SlipClass;
}

/** Only alif or a doubled ya/waw apart (old and new spelling): السموات / السماوات, يستحى / يستحيي. */
function spellingOnly(a: string, b: string): boolean {
  const f = (s: string) => s.replace(/ا/g, "").replace(/([يو])\1+/g, "$1").replace(/ /g, "");
  return a !== b && f(a) === f(b);
}

export function classify(bookKey: string, refKey: string): SlipClass {
  if (!bookKey && refKey) return "missing";
  if (bookKey && !refKey) return "added";
  if (spellingOnly(bookKey, refKey)) return "spelling";
  if (rasm(bookKey) === rasm(refKey)) return "dots";
  if (bookKey && refKey && editDistance(bookKey.replace(/ /g, ""), refKey.replace(/ /g, "")) <= 2) return "letters";
  return "word";
}

/**
 * The word differences between a quoted span of `book` and the reference text it quotes.
 * The reference window is chosen as the checker chooses it (same, one less or one more word);
 * words are then aligned, and each run of differing words is one slip.
 */
export function slipsIn(book: string, span: { start: number; end: number }, refText: string): Slip[] {
  const bw = words(book.slice(span.start, span.end)).map((w) => ({ ...w, start: w.start + span.start, end: w.end + span.start }));
  const rAll = words(refText);
  const n = bw.length, bk = bw.map((w) => w.key).join(" ");
  let best = { d: Infinity, i: 0, len: n };
  for (const len of [n - 1, n, n + 1]) {
    if (len < 1) continue;
    for (let i = 0; i + len <= rAll.length; i++) {
      const d = editDistance(rAll.slice(i, i + len).map((w) => w.key).join(" "), bk);
      if (d < best.d) best = { d, i, len };
    }
  }
  if (!best.d) return [];
  const rw = rAll.slice(best.i, best.i + best.len);

  // Word alignment: substitution costs the letters changed, a missing or extra word its length + 1.
  const m = rw.length, D: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let a = 1; a <= n; a++) D[a][0] = D[a - 1][0] + bw[a - 1].key.length + 1;
  for (let b = 1; b <= m; b++) D[0][b] = D[0][b - 1] + rw[b - 1].key.length + 1;
  for (let a = 1; a <= n; a++) for (let b = 1; b <= m; b++) {
    const sub = bw[a - 1].key === rw[b - 1].key ? 0 : editDistance(bw[a - 1].key, rw[b - 1].key);
    D[a][b] = Math.min(D[a - 1][b - 1] + sub, D[a - 1][b] + bw[a - 1].key.length + 1, D[a][b - 1] + rw[b - 1].key.length + 1);
  }
  type Op = { a: number | null; b: number | null; same: boolean };
  const ops: Op[] = [];
  for (let a = n, b = m; a > 0 || b > 0; ) {
    if (a > 0 && b > 0) {
      const same = bw[a - 1].key === rw[b - 1].key;
      if (D[a][b] === D[a - 1][b - 1] + (same ? 0 : editDistance(bw[a - 1].key, rw[b - 1].key))) { ops.push({ a: a - 1, b: b - 1, same }); a--; b--; continue; }
    }
    if (a > 0 && D[a][b] === D[a - 1][b] + bw[a - 1].key.length + 1) { ops.push({ a: a - 1, b: null, same: false }); a--; continue; }
    ops.push({ a: null, b: b - 1, same: false }); b--;
  }
  ops.reverse();

  const slips: Slip[] = [];
  let run: Op[] = [];
  const flush = (nextBookStart: number) => {
    if (!run.length) return;
    // Word-for-word changes are listed one by one; a run with an added or missing word stays together.
    if (run.length > 1 && run.every((o) => o.a !== null && o.b !== null)) {
      const all = run;
      for (const o of all) { run = [o]; flush(nextBookStart); }
      return;
    }
    const as = run.filter((o) => o.a !== null).map((o) => bw[o.a!]), bs = run.filter((o) => o.b !== null).map((o) => rw[o.b!]);
    const bookKey = as.map((w) => w.key).join(" "), refKey = bs.map((w) => w.key).join(" ");
    slips.push({
      start: as.length ? as[0].start : nextBookStart, end: as.length ? as[as.length - 1].end : nextBookStart,
      book: as.map((w) => book.slice(w.start, w.end)).join(" "),
      ref: bs.map((w) => refText.slice(w.start, w.end)).join(" "),
      class: classify(bookKey, refKey),
    });
    run = [];
  };
  for (const o of ops) {
    if (o.same) flush(bw[o.a!].start); else run.push(o);
  }
  flush(span.end);
  return slips;
}
