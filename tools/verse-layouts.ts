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
import { cleanHalf, parsePoems, type Poem, type PoemTrace } from "./openiti-meter-tasks.ts";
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

/**
 * A stretch of rows an edition garbled, paired again by hand (data/openiti/sources.json "repairs"): rows a to b of
 * the file (1-based, as grep -n counts them) and, in order, the verses they hold, with any text left out between
 * them as a plain string (a copy's spliced start, given elsewhere in the poem). Only the half boundaries and the
 * space inside a word the edition glued into a whole half may differ: every letter of the rows, in order, must be
 * in the verses and the text left out, or the repair is refused.
 */
export interface Repair { rows: [number, number]; verses: ([string, string] | string)[]; why: string }

export function applyRepairs(text: string, repairs: Repair[]): string {
  const rows = text.split(/\r?\n/);
  const key = (xs: string[]) => xs.map(cleanHalf).join("").replace(/\s+/g, "");
  for (const r of repairs) {
    const [a, b] = r.rows, src = rows.slice(a - 1, b);
    let meter: string | null = null; // a heading the next poem's page glued on after the last verse
    const halves = src.flatMap((row, k) => {
      let t = row.replace(/^(# |~~)/, "");
      const at = t.indexOf("البحر");
      if (at >= 0) {
        if (k !== src.length - 1) throw new Error(`repair ${a}-${b}: a meter heading inside the rows`);
        meter = t.slice(at); t = t.slice(0, at);
      }
      return t.split("%").map(cleanHalf).filter(Boolean);
    });
    if (key(halves) !== key(r.verses.flat())) throw new Error(`repair ${a}-${b}: its letters differ from the rows'`);
    const out = r.verses.filter((v): v is [string, string] => Array.isArray(v)).map(([s, z]) => `# % ${s} % % ${z} %`);
    if (meter) out.push(`# ${meter}`);
    if (out.length > src.length) throw new Error(`repair ${a}-${b}: more verses than rows`);
    // Rows stay where they were (empty rows are skipped), so row numbers elsewhere keep meaning the file's.
    rows.splice(a - 1, src.length, ...out, ...new Array(src.length - out.length).fill(""));
  }
  return rows.join("\n");
}

export function toStandard(text: string, layout: string): string {
  return layout === "halves" ? readHalves(text) : layout === "sep" ? readSeparated(text) : layout === "numbered" ? readNumbered(text) : text;
}

/**
 * Re-pairs the runs where an edition shifted its verse halves by one: each line holds the second half of one
 * verse and the first half of the next («% …يد بي % % ومن الجور… %», words split across lines: هيها|ت).
 * Such a run shows in the rhyme: its first halves share the poem's rhyme and its second halves do not. The verse
 * is then (second half of line k, first half of line k+1); every letter stays as the edition gives it.
 *
 * Opt-in per diwan (data/openiti/sources.json "reshift"), since it changes the poems of the diwans it is run on.
 * - Poems are read as before. A poem with a run is repaired whole: the pieces the parser cut it into at a bare
 *   page paragraph ("~~PageV01P157 11", where the edition's verse numbers run on) are one poem again, under the
 *   number of its first piece. Every poem without a run keeps its number and its lines, so its tasks stay as
 *   they were.
 * - A re-paired verse is left out when the rhyme does not confirm it (its second half off the rhyme), when a half
 *   is out of proportion (two halves glued into one), when the diwan pairs one of its halves otherwise at least
 *   as often (the splice where the edition starts a copy again), or when the verse is already in the diwan (the
 *   shifted stretches of Ibn al-Rumi's edition are mostly repeated copies of poems it also gives correctly).
 *   The first half of a run's first line and the second half of its last line have no partner and are left out,
 *   and so is a line beside a run with a half of the other side glued on. A repaired poem gives each verse once.
 */
export interface ShiftRun { from: number; to: number; lines: number; rows: [number, number]; kept: number; left: Record<string, number> }
export interface ShiftReport { runs: ShiftRun[]; joined: number[][]; changed: number[]; gone: number[]; left: { why: string; sadr: string; ajuz: string }[] }
export type NumberedPoem = Poem & { no: number };

const halfKey = (h: string) => matchKey(h).replace(/\s+/g, "");
const verseKey = (s: string, a: string) => halfKey(s + " " + a);
const letters = (h: string) => h.replace(/[\sً-ٰٟ]/g, "").length;

export function reshift(text: string, report?: ShiftReport): NumberedPoem[] {
  const trace: PoemTrace[] = [];
  const poems = parsePoems(text, trace);
  // The edition's poems: pieces the parser cut at a bare page paragraph ("~~PageV01P157 11") belong together
  // when the edition's verse numbers run on across it (…10, 11 on the page paragraph, 12 on the next line).
  const groups: number[][] = [];
  const runsOn = (a: PoemTrace, b: PoemTrace) => {
    const next = b.nums[0], last = a.nums.at(-1);
    return a.end === "page" && next != null && (a.mark != null ? next === a.mark + 1 : last != null && next === last + 1);
  };
  poems.forEach((_, i) => (i && runsOn(trace[i - 1], trace[i]) ? groups.at(-1)!.push(i) : groups.push([i])));
  type L = { sadr: string; ajuz: string; pi: number; row: number };
  type Cand = { sadr: string; ajuz: string; why?: string };
  const runs: { g: number; a: number; b: number; lines: L[]; cands: Cand[]; head: string; tail: string }[] = [];
  const flat = groups.map((g) => g.flatMap((pi) => poems[pi].lines.map((l, k) => ({ sadr: l.sadr, ajuz: l.ajuz, pi, row: trace[pi].rows[k] }))));
  const shiftedRow = new Set<number>(), glued = new Set<number>();
  // How long a half usually is in this diwan, in letters: a half far longer is two halves glued together.
  const all = flat.flat(), median = all.flatMap((l) => [letters(l.sadr), letters(l.ajuz)]).sort((x, y) => x - y)[all.length] ?? 0;
  flat.forEach((ls, g) => {
    const n = ls.length;
    if (n < 3) return;
    // The rhyme near each line: the letter most halves around it end in (in either reading). A first half
    // counts a little less, so where first halves happen to share a letter as often as the second halves share
    // theirs, the poem is read as the edition pairs it.
    const near = ls.map((_, i) => {
      const c = new Map<string, number>();
      for (const l of ls.slice(Math.max(0, i - 8), i + 9)) for (const [h, w] of [[l.sadr, 0.9], [l.ajuz, 1]] as const) for (const k of new Set([rhymeLetter(h), rhymeLetter(h, true)])) c.set(k, (c.get(k) ?? 0) + w);
      return [...c].sort((x, y) => y[1] - x[1])[0][0];
    });
    const on = (h: string, i: number) => rhymeLetter(h) === near[i] || rhymeLetter(h, true) === near[i];
    // Each line is "normal" (its second half rhymes) or "shifted" (its first half does); the likeliest sequence
    // of the two, where changing costs as much as 2.5 lines of evidence (a lone line off the rhyme is not a run).
    const ev = ls.map((l, i) => { const s = on(l.sadr, i), a = on(l.ajuz, i); return s && !a ? 1 : a && !s ? -1 : 0; });
    const SWITCH = 2.5, back: number[][] = [[0, 1]];
    let cur = [-ev[0], ev[0] - 0.5];
    for (let i = 1; i < n; i++) {
      back.push([cur[0] >= cur[1] - SWITCH ? 0 : 1, cur[1] >= cur[0] - SWITCH ? 1 : 0]);
      cur = [Math.max(cur[0], cur[1] - SWITCH) - ev[i], Math.max(cur[1], cur[0] - SWITCH) + ev[i]];
    }
    const st = new Array<number>(n);
    st[n - 1] = cur[1] > cur[0] ? 1 : 0;
    for (let i = n - 1; i > 0; i--) st[i - 1] = back[i][st[i]];
    for (let i = 0; i < n; ) {
      if (!st[i]) { i++; continue; }
      let j = i;
      while (j + 1 < n && st[j + 1]) j++;
      let sS = 0, sA = 0;
      for (let k = i; k <= j; k++) { sS += +on(ls[k].sadr, k); sA += +on(ls[k].ajuz, k); }
      sS /= j - i + 1; sA /= j - i + 1;
      // A run stands when its first halves clearly keep the rhyme and its second halves clearly do not, and the
      // second halves do not share a letter of their own: then they are the rhyme, and the first halves only
      // happen to end alike (in «ة» or a pronoun «ـه»). A pronoun «ـه» is all the second halves may share.
      const own = new Map<string, number>();
      for (let k = i; k <= j; k++) for (const c of new Set([rhymeLetter(ls[k].ajuz), rhymeLetter(ls[k].ajuz, true)])) own.set(c, (own.get(c) ?? 0) + 1);
      const theirs = [...own].filter(([c]) => c !== "ه").reduce((m, [, x]) => Math.max(m, x), 0) / (j - i + 1);
      if (j - i + 1 >= 3 && sS >= 0.7 && sA <= 0.4 && theirs <= 0.5) {
        // Where the edition shifts back, the line after the run still opens with the second half of the run's
        // last verse: it belongs to the run (its own second half then has no partner).
        if (j + 1 < n && on(ls[j + 1].sadr, j + 1)) j++;
        const run = ls.slice(i, j + 1);
        const cands = run.slice(0, -1).map((l, k) => ({ sadr: l.ajuz, ajuz: run[k + 1].sadr, why: on(run[k + 1].sadr, i + k + 1) ? undefined : "rhyme" }));
        runs.push({ g, a: i, b: j, lines: run, cands, head: run[0].sadr, tail: run.at(-1)!.ajuz });
        for (const l of run) shiftedRow.add(l.row);
        // The lines on either side of a run often carry a half of the other side glued on without a space
        // («…الغياهبدع اللوم…»): such a line, with a half out of proportion, is left out.
        for (const k of [i - 1, j + 1]) if (k >= 0 && k < n && Math.max(letters(ls[k].sadr), letters(ls[k].ajuz)) > 1.6 * median) glued.add(ls[k].row);
      }
      i = j + 1;
    }
  });
  // What the whole diwan says of each half: how often it stands with each partner, in the lines outside the
  // runs and in the re-paired ones (a poem the edition repeats gives the same pairing again). Where a copy starts
  // again the edition splices two verses; that pairing stands once, against the true one that every copy repeats.
  const partners = new Map<string, Map<string, number>>(), have = new Set<string>();
  const count = (h: string, p: string) => { const m = partners.get(h) ?? partners.set(h, new Map()).get(h)!; m.set(p, (m.get(p) ?? 0) + 1); };
  const pair = (s: string, a: string) => { const ks = "s:" + halfKey(s), ka = "a:" + halfKey(a); count(ks, ka); count(ka, ks); };
  /** Whether this pairing is the one the diwan gives most often for the half, and no other pairing ties with it. */
  const surest = (h: string, p: string) => { const m = partners.get(h)!, n = m.get(p)!; return [...m].every(([q, c]) => q === p || c < n); };
  for (const ls of flat) for (const l of ls) if (!shiftedRow.has(l.row)) { have.add(verseKey(l.sadr, l.ajuz)); pair(l.sadr, l.ajuz); }
  for (const r of runs) for (const c of r.cands) if (!c.why) pair(c.sadr, c.ajuz);
  for (const r of runs) for (const c of r.cands) {
    if (c.why) continue;
    const k = verseKey(c.sadr, c.ajuz), ks = "s:" + halfKey(c.sadr), ka = "a:" + halfKey(c.ajuz);
    if (words(c.sadr) < 2 || words(c.ajuz) < 2 || !balanced(c.sadr, c.ajuz) || Math.max(letters(c.sadr), letters(c.ajuz)) > 1.6 * median) c.why = "length";
    else if (!surest(ks, ka) || !surest(ka, ks)) c.why = "seam";
    else if (have.has(k)) c.why = "repeated";
    else have.add(k);
  }
  // The poems again: pieces a run crosses are joined; the run's lines are replaced by the verses kept.
  const out: NumberedPoem[] = [];
  const rep: ShiftReport = { runs: [], joined: [], changed: [], gone: [], left: [] };
  flat.forEach((ls, g) => {
    const gr = runs.filter((r) => r.g === g), pieces = groups[g];
    if (!gr.length) { for (const pi of pieces) out.push({ ...poems[pi], no: pi + 1 }); return; }
    // A poem with a run is repaired whole: its pieces are one poem again, under the first piece's number.
    const byLine = new Map<number, Cand[]>(); // a run's first line → its kept verses
    const inRun = new Set<number>();
    for (const r of gr) {
      byLine.set(r.a, r.cands.filter((c) => !c.why));
      for (let k = r.a; k <= r.b; k++) inRun.add(k);
      const left: Record<string, number> = { unpaired: 2 };
      for (const c of r.cands) if (c.why) { left[c.why] = (left[c.why] ?? 0) + 1; rep.left.push({ why: c.why, sadr: c.sadr, ajuz: c.ajuz }); }
      rep.runs.push({ from: ls[r.a].pi + 1, to: ls[r.b].pi + 1, lines: r.b - r.a + 1, rows: [ls[r.a].row + 1, ls[r.b].row + 1], kept: byLine.get(r.a)!.length, left });
    }
    const poem: NumberedPoem = { lines: [], meterHint: poems[pieces[0]].meterHint, no: pieces[0] + 1 };
    // The pieces may give a verse twice (the edition repeats stretches of a poem): it is kept once.
    const given = new Set<string>();
    const add = (s: string, a: string) => {
      const k = verseKey(s, a);
      if (given.has(k)) rep.left.push({ why: "repeated", sadr: s, ajuz: a });
      else { given.add(k); poem.lines.push({ n: 0, sadr: s, ajuz: a }); }
    };
    ls.forEach((l, k) => {
      if (inRun.has(k)) { for (const c of byLine.get(k) ?? []) add(c.sadr, c.ajuz); }
      else if (glued.has(l.row)) rep.left.push({ why: "glued", sadr: l.sadr, ajuz: l.ajuz });
      else add(l.sadr, l.ajuz);
    });
    poem.lines.forEach((l, k) => (l.n = k + 1));
    if (pieces.length > 1) rep.joined.push(pieces.map((p) => p + 1));
    (poem.lines.length ? rep.changed : rep.gone).push(poem.no);
    if (poem.lines.length) out.push(poem);
    for (const p of pieces.slice(1)) rep.gone.push(p + 1);
  });
  out.sort((x, y) => x.no - y.no);
  if (report) Object.assign(report, rep);
  return out;
}
