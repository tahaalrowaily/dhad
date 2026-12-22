// A second source for a text (docs/PLAN-whole-project.md, part 2). An AI searches the open libraries for another copy
// of a text that rests on one, and brings back where it is. It is never taken at its word: the program opens the page
// it names, lines the two texts up, and says what each place of ours finds there. What a source is worth depends on
// what it is, never on who found it:
//
//   scan    a photographed print or manuscript: the page can be looked at, and two AIs type it without seeing our text
//   print   a typed text that names its edition (editor or press, and year)
//   copy    a typed text that names none: good for catching slips, but it may be a copy of ours, so it backs nothing
//
// A text is backed by a second source only by a scan or a print, and only if it is not our own print again.

import { foldedWords } from "./agreement.ts";

export type Worth = "scan" | "print" | "copy";
export interface Named { pages?: boolean; editor?: string; press?: string; year?: number | string }
export function worthOf(s: Named): Worth {
  if (s.pages) return "scan";
  return (s.editor || s.press) && /\d{3,4}/.test(String(s.year ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))) ? "print" : "copy";
}

export interface Placed { n: number; state: "same" | "differs" | "absent"; ours?: string; theirs?: string }
export interface Witness { lines: Placed[]; same: number; differs: number; absent: number; holds: boolean }

/**
 * What a found text says for each of our lines. `holds`: it has at least half of them, so it is the same text.
 * Every word counts, at the ends of a line too (tools/agreement.ts leaves those out, because editions cut narrations
 * at different places; a verse or a sentence is not cut).
 */
export function witness(ours: string[], theirs: string): Witness {
  // A page comes with its own signs (wiki marks, numbers, dashes) stuck to the words: only letters are compared.
  const words = (t: string) => foldedWords(t.replace(/[^\p{L}\p{M}\s]/gu, " ")).w, b = words(theirs), at = new Map<string, number[]>();
  b.forEach((w, i) => { const L = at.get(w); if (L) L.push(i); else at.set(w, [i]); });
  const lines = ours.map((l, i): Placed => {
    const a = words(l), start = place(a, at);
    if (!a.length || start === null) return { n: i + 1, state: "absent" };
    const from = Math.max(0, start - EDGE), { hits, diffs } = lineUp(a, b.slice(from, start + a.length + EDGE));
    if (hits < a.length * FOUND) return { n: i + 1, state: "absent" };
    return diffs.length ? { n: i + 1, state: "differs", ours: diffs[0][0], theirs: diffs[0][1] } : { n: i + 1, state: "same" };
  });
  const count = (s: string) => lines.filter((l) => l.state === s).length, same = count("same"), differs = count("differs"), absent = count("absent");
  return { lines, same, differs, absent, holds: ours.length > 0 && same + differs >= ours.length / 2 };
}
/** A line is found when at least this share of its words stand together there. */
const FOUND = 0.6;
/** Words looked at on either side of where a line should be. */
const EDGE = 4;
/** Where a line starts in the found text: the place most of its words point to. */
function place(a: string[], at: Map<string, number[]>): number | null {
  const votes = new Map<number, number>();
  a.forEach((w, i) => { for (const p of at.get(w) ?? []) votes.set(p - i, (votes.get(p - i) ?? 0) + 1); });
  let best: number | null = null, top = 1;
  for (const s of votes.keys()) { let n = 0; for (let d = -2; d <= 2; d++) n += (votes.get(s + d) ?? 0) * (d ? 0.9 : 1); if (n > top) { top = n; best = s; } }
  return best;
}
/** Lines `a` up inside `b` word by word; what stands before and after it in `b` is not part of it. */
function lineUp(a: string[], b: string[]): { hits: number; diffs: [string, string][] } {
  // «ما لك» and «مالك» are one word written two ways: two words on one side, one on the other.
  const two = (i: number, j: number) => i > 1 && j > 0 && a[i - 2] + a[i - 1] === b[j - 1], one = (i: number, j: number) => i > 0 && j > 1 && a[i - 1] === b[j - 2] + b[j - 1];
  const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, (_, i) => new Array<number>(m + 1).fill(i ? i : 0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1, two(i, j) ? D[i - 2][j - 1] : Infinity, one(i, j) ? D[i - 1][j - 2] : Infinity);
  let j = 0; for (let k = 1; k <= m; k++) if (D[n][k] <= D[n][j]) j = k;
  const runs: [string[], string[]][] = []; let i = n, hits = 0, open = false;
  while (i > 0) {
    if (j > 0 && a[i - 1] === b[j - 1] && D[i][j] === D[i - 1][j - 1]) { hits++; i--; j--; open = false; continue; }
    if (two(i, j) && D[i][j] === D[i - 2][j - 1]) { hits += 2; i -= 2; j--; open = false; continue; }
    if (one(i, j) && D[i][j] === D[i - 1][j - 2]) { hits++; i--; j -= 2; open = false; continue; }
    if (!open) { runs.unshift([[], []]); open = true; }
    if (j > 0 && D[i][j] === D[i - 1][j - 1] + 1) { runs[0][0].unshift(a[--i]); runs[0][1].unshift(b[--j]); }
    else if (D[i][j] === D[i - 1][j] + 1) runs[0][0].unshift(a[--i]);
    else runs[0][1].unshift(b[--j]);
  }
  return { hits, diffs: runs.map(([x, y]) => [x.join(" "), y.join(" ")]) };
}

/** How many independent sources stand behind a text: its own, and each found one that is a scan or a named print of
 *  another edition. `edition` is what makes two of them one: the same press and year, or the same editor. */
export interface Backing extends Named { holds: boolean; edition: string }
export function independent(own: string, found: Backing[]): number {
  return new Set([own, ...found.filter((f) => f.holds && worthOf(f) !== "copy").map((f) => f.edition)]).size;
}
