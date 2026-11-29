// Readers for diwans whose OpenITI file does not mark verses with "%~%". Each reader turns the file into the
// standard layout ("### |" poem headings, "# sadr %~% ajuz" lines), which tools/openiti-meter-tasks.ts cuts.
//
//   halves  — one half-line per paragraph (the Hindawi editions): "# | title", then "# sadr", "# ajuz", …
//   sep     — both halves in one verse with a separator ("...", "*", "**", "="), often run on across "~~"
//             lines and numbered ("12 -", ")12 ("), with commentary between verses (al-Shamela, Shia, Ibadiyya).
//
// Neither layout says for sure which half-lines belong together or where a poem ends, so the readers lean on
// the rhyme: in a poem every second half ends in the same letter. A run whose pairing the rhyme does not
// confirm is left out rather than guessed.
import { readFileSync } from "node:fs";
import { cleanHalf } from "./openiti-meter-tasks.ts";
import { loadQuran } from "./citation-tasks.ts";
import { matchKey } from "../packages/core/src/index.ts";

const ARABIC_ONLY = /^[ء-يً-ٰٟٱ ]+$/;
const words = (s: string) => (s ? s.split(" ").length : 0);
/**
 * The rhyme letter: the last letter, past a final alif (the long vowel of the rhyme) and the marks. With `echo`,
 * also past a final ي or و, the long vowel that often follows the rhyme letter («الأماني» rhymes in ن). A poem
 * rhymes in one of the two readings, so the readers try both.
 */
export function rhymeLetter(half: string, echo = false): string {
  // «برحائي» and «الضعفاء» rhyme in the hamza: a long vowel after it is the rhyme's echo, and its seat does not count.
  let s = half.replace(/[ً-ٰٟ]/g, "").replace(/\s+$/, "").replace(/ا+$/, "").replace(/([ءأإآئؤ])[يو]$/, "$1");
  if (echo && s.length > 2) s = s.replace(/[يوى]$/, "");
  s = s.replace(/[أإآئؤ]$/, "ء");
  const c = s.slice(-1);
  return c === "ى" ? "ي" : c === "ة" ? "ه" : c;
}
const share1 = (xs: string[]) => {
  if (!xs.length) return 0;
  const n = new Map<string, number>();
  for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
  return Math.max(...n.values()) / xs.length;
};
/** How many of the halves share their rhyme letter, in the better of the two readings. */
export const rhymeShare = (halves: string[]) => Math.max(share1(halves.map((h) => rhymeLetter(h))), share1(halves.map((h) => rhymeLetter(h, true))));
export const sameRhyme = (a: string, b: string) => rhymeLetter(a) === rhymeLetter(b) || rhymeLetter(a, true) === rhymeLetter(b, true);
const balanced = (a: string, b: string) => { const x = a.length, y = b.length; return Math.min(x, y) / Math.max(x, y) >= 0.55; };
const goodHalf = (h: string) => ARABIC_ONLY.test(h) && words(h) >= 2 && words(h) <= 10 && !quranic(h);

// A half-line made only of a Quran phrase is not taken as verse: an introduction's «بسم الله الرحمن الرحيم» or a
// quoted verse of the Quran must never go out as a line of poetry. (Tanzil text, matched, never changed.)
let QURAN: Set<string> | null = null;
const grams = (s: string) => { const w = matchKey(s).split(" ").filter(Boolean), g: string[] = []; for (let i = 0; i + 3 <= w.length; i++) g.push(w.slice(i, i + 3).join(" ")); return g; };
export function quranic(half: string): boolean {
  if (!QURAN) {
    QURAN = new Set();
    try { for (const v of loadQuran(new URL("../data/references/quran-simple-clean.txt", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))) for (const g of grams(v.text)) QURAN.add(g); } catch { /* no Quran file: nothing to compare */ }
  }
  const g = grams(half);
  return g.length > 0 && g.every((x) => QURAN!.has(x));
}

/**
 * Pair a run of half-lines. Tries the run from its first half-line and from its second (one stray line at the
 * start: a title, a note), and keeps the pairing whose second halves share a rhyme letter clearly more than the
 * first halves do. A run the rhyme does not confirm, or of a single verse, is left out.
 */
export function pairRun(run: string[]): [string, string][] {
  const n = run.length;
  if (n < 4) return [];
  // The rhyme near each line: the letter most lines around it end in (second halves all share it, first halves
  // scatter), in either reading.
  const keys = run.map((l) => [rhymeLetter(l), rhymeLetter(l, true)]);
  const near = run.map((_, i) => {
    const c = new Map<string, number>();
    for (let j = Math.max(0, i - 8); j <= Math.min(n - 1, i + 8); j++) for (const k of new Set(keys[j])) c.set(k, (c.get(k) ?? 0) + 1);
    return [...c].sort((a, b) => b[1] - a[1])[0][0];
  });
  const rhymes = (i: number, at: number) => keys[i].includes(near[at]);
  // Best pairing from each line to the end: pair it with the next line (its second half should carry the rhyme,
  // the first half should not), or skip it as a stray line (a title, a note, a half the edition lost).
  const best = new Float64Array(n + 2), take = new Uint8Array(n + 1);
  for (let p = n - 1; p >= 0; p--) {
    const skip = best[p + 1] - (rhymes(p, p) ? 1.3 : 0.8); // a line that carries the rhyme is less likely a stray
    const pair = p + 1 < n ? best[p + 2] + (rhymes(p + 1, p) ? 1 : -1) - (rhymes(p, p) ? 0.3 : 0) : -Infinity;
    take[p] = pair > skip ? 1 : 0;
    best[p] = Math.max(pair, skip);
  }
  const pairs: [string, string][] = [];
  let skipped = 0;
  for (let p = 0; p < n; ) { if (take[p]) { pairs.push([run[p], run[p + 1]]); p += 2; } else { p++; skipped++; } }
  // The pairing stands only when the rhyme clearly confirms it. A run of two verses is too short to tell a
  // stray line from a half: it must pair exactly, with both second halves rhyming.
  if (pairs.length < 2) return [];
  const aj = pairs.filter((_, i) => rhymesNear(pairs, i)).length / pairs.length;
  const sa = rhymeShare(pairs.map((pr) => pr[0]));
  if (pairs.length === 2 && (skipped > 0 || aj < 1 || sa > 0.5)) return [];
  if (aj < 0.6 || aj - sa < 0.2) return [];
  // A pair at either edge whose second half breaks the rhyme is a stray: a title or a dedication taken for a
  // half-line, or a half whose partner the edition lost. It is dropped rather than shift the poem.
  while (pairs.length > 2 && !rhymesNear(pairs, 0)) pairs.shift();
  while (pairs.length > 2 && !rhymesNear(pairs, pairs.length - 1)) pairs.pop();
  return pairs;
}
/** Whether the second half of pair i rhymes with at least half of the second halves of the pairs around it. */
function rhymesNear(pairs: [string, string][], i: number): boolean {
  const around = pairs.slice(Math.max(0, i - 4), i + 5).filter((_, j) => j !== Math.min(i, 4));
  return around.length === 0 || around.filter((p) => sameRhyme(p[1], pairs[i][1])).length * 2 >= around.length;
}

function bodyOf(text: string) { return text.includes("#META#Header#End#") ? text.split("#META#Header#End#")[1] : text; }
const meterOf = (s: string) => /\(\s*من\s+(?:بحر\s+)?(?:ال)?([ء-ي]+)/.exec(s)?.[1];

/** One half-line per paragraph (Hindawi). */
export function readHalves(text: string): string {
  const out: string[] = [];
  let run: string[] = [];
  const flush = () => { for (const [s, a] of pairRun(run)) out.push(`# ${s} %~% ${a}`); run = []; };
  // After a heading, a title or prose, its "~~" lines are the rest of that paragraph, not half-lines.
  let inProse = false;
  const poemBreak = (meter?: string) => { flush(); out.push(meter ? `# البحر : ${meter}` : "### |"); inProse = true; };
  // A line's last word carried onto a "~~" line of its own goes back on its line first.
  const rows: string[] = [];
  for (const raw of bodyOf(text).split(/\r?\n/)) {
    const t = raw.slice(2).trim(), prev = rows.length - 1;
    if (raw.startsWith("~~") && prev >= 0 && rows[prev].startsWith("# ") && !rows[prev].startsWith("# |") && words(cleanHalf(t)) === 1 && !/[:.•*]/.test(t)) rows[prev] += " " + t;
    else rows.push(raw);
  }
  for (const raw of rows) {
    if (raw.startsWith("### ") || raw.startsWith("# |")) { poemBreak(); continue; }
    if (!raw.startsWith("# ") && !raw.startsWith("~~")) continue;
    if (raw.startsWith("~~") && inProse) continue;
    const t = raw.slice(2).replace(/PageV\d+P\d+/g, " ").trim();
    if (!t) continue;
    if (raw.startsWith("# ")) inProse = false;
    if (/^[•*.\s]+$/.test(t)) { flush(); continue; } // a stanza mark: the poem goes on
    const h = cleanHalf(t);
    if (!h) continue; // a footnote number or a page mark on its own line
    // An introduction ("قال في النسيب: (من الكامل)"), a title or prose: the next verses start a new poem.
    // Also prose: a paragraph that ends with a full stop, and two-word lines (titles, refrains) are not taken.
    // A line that opens with a bracketed number is a poem's numbered title («(27) شكر وزير زار حافظا»).
    if (/[:：]\s*(\(.*\))?\s*$/.test(t) || /^\(\s*[\d٠-٩]+\s*\)/.test(t) || meterOf(t) || !goodHalf(h) || words(h) < 3 || /[^.]\.$/.test(t) || /‏/.test(raw)) { poemBreak(meterOf(t)); continue; }
    run.push(h);
  }
  flush();
  return "#META#Header#End#\n" + out.join("\n") + "\n";
}

/** Both halves in one verse with a separator, numbered or not, commentary in between. */
export function readSeparated(text: string): string {
  // Join each paragraph with its "~~" lines, then cut the stream into numbered verses.
  const paras: string[] = [];
  for (const raw of bodyOf(text).split(/\r?\n/)) {
    if (raw.startsWith("~~") && paras.length) paras[paras.length - 1] += " " + raw.slice(2);
    else if (raw.trim()) paras.push(raw); // some files start their text without the "# " mark
  }
  // First every verse in order, with the breaks the edition marks; then poems, by breaks and by rhyme.
  const seq: ({ s: string; a: string } | { hint: string })[] = [];
  const flushPoem = () => seq.push({ hint: "" });
  for (const p of paras) {
    if (p.startsWith("### ") || p.startsWith("# |")) flushPoem();
    // "… ) البحر : كامل تام ( …": the edition's meter label opens a poem; it is cut out of the verse it touches.
    const body = p.replace(/^#+\s*\|?/, "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ")
      .replace(/\)?\s*البحر\s*:\s*([^()]*?)\s*\(/g, (_m, m: string) => `\u0001${m.trim()}\u0001`);
    // Verse numbers: "12 -" or ")12 (" (a number between the brackets that close one verse and open the next).
    const pieces = body.split(/(\u0001[^\u0001]*\u0001)|\)\s*[\d٠-٩]*\s*\(|(?:^|\s)[\d٠-٩]+\s*-\s/).filter((x) => x !== undefined);
    for (const piece of pieces) {
      if (piece.startsWith("\u0001")) { const h = piece.slice(1, -1).replace(/\s*تام$/, "").trim(); seq.push({ hint: h === "-" || /[A-Z0-9_]/.test(h) ? "" : h }); continue; }
      const halves = piece.split(/\s(?:\.\s*){3,}|\s\*{1,2}\s|\s?=|…/).map(cleanHalf).filter(Boolean);
      if (halves.length !== 2 || !goodHalf(halves[0]) || !goodHalf(halves[1]) || !balanced(halves[0], halves[1])) continue;
      seq.push({ s: halves[0], a: halves[1] });
    }
  }
  // A poem ends at a marked break, or where the rhyme letter changes and the next verse keeps the new one
  // (a single verse off the rhyme stays in its poem). Poems of one verse are left out.
  const out: string[] = [];
  let poem: { s: string; a: string }[] = [], meter = "";
  const end = () => { if (poem.length >= 2) { out.push(meter ? `# البحر : ${meter}` : "### |"); for (const v of poem) out.push(`# ${v.s} %~% ${v.a}`); } poem = []; meter = ""; };
  for (let i = 0; i < seq.length; i++) {
    const v = seq[i];
    if ("hint" in v) { end(); meter = v.hint; continue; }
    const next = seq[i + 1];
    // Off the rhyme of the poem's last verses, and the next verse keeps the new rhyme: a new poem.
    const off = poem.length >= 2 && !poem.slice(-3).some((p) => sameRhyme(p.a, v.a));
    if (off && (!next || "hint" in next || sameRhyme(next.a, v.a))) end();
    poem.push(v);
  }
  end();
  return "#META#Header#End#\n" + out.join("\n") + "\n";
}

/** Numbered verse lines without the "# " mark ("12 sadr %~% ajuz"); the numbering starts again with each poem. */
export function readNumbered(text: string): string {
  const out: string[] = [];
  let last = Infinity;
  for (const raw of bodyOf(text).split(/\r?\n/)) {
    const m = /^#?\s*([\d٠-٩]+)\s+(.*%~%.*)$/.exec(raw.trim());
    if (!m) continue;
    const n = Number(m[1].replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))));
    if (n <= last) out.push("### |");
    last = n;
    out.push(`# ${m[2]}`);
  }
  return "#META#Header#End#\n" + out.join("\n") + "\n";
}

export function toStandard(text: string, layout: string): string {
  return layout === "halves" ? readHalves(text) : layout === "sep" ? readSeparated(text) : layout === "numbered" ? readNumbered(text) : text;
}
