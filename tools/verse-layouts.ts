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
import { cleanHalf } from "./openiti-meter-tasks.ts";

const ARABIC_ONLY = /^[ء-يً-ٰٟٱ ]+$/;
const words = (s: string) => (s ? s.split(" ").length : 0);
/** The rhyme letter: the last letter, past a final alif (the long vowel of the rhyme) and the marks. */
export function rhymeLetter(half: string): string {
  // «برحائي» and «الضعفاء» rhyme in the hamza: a long vowel after it is the rhyme's echo, and its seat does not count.
  const s = half.replace(/[ً-ٰٟ]/g, "").replace(/\s+$/, "").replace(/ا+$/, "").replace(/([ءأإآئؤ])[يو]$/, "$1").replace(/[أإآئؤ]$/, "ء");
  const c = s.slice(-1);
  return c === "ى" ? "ي" : c === "ة" ? "ه" : c;
}
const share = (xs: string[]) => {
  if (!xs.length) return 0;
  const n = new Map<string, number>();
  for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
  return Math.max(...n.values()) / xs.length;
};
const balanced = (a: string, b: string) => { const x = a.length, y = b.length; return Math.min(x, y) / Math.max(x, y) >= 0.55; };
const goodHalf = (h: string) => ARABIC_ONLY.test(h) && words(h) >= 2 && words(h) <= 10;

/**
 * Pair a run of half-lines. Tries the run as it is and, when one stray half-line may sit at an end, without it;
 * keeps the pairing whose second halves share a rhyme letter (and the first halves less so). A run with no
 * rhyme (a stanza poem) is kept only when it pairs evenly and every pair is balanced in length.
 */
export function pairRun(run: string[]): [string, string][] {
  const tries: string[][] = run.length % 2 ? [run.slice(1), run.slice(0, -1)] : [run, run.slice(1, -1)];
  let best: { pairs: [string, string][]; score: number } | null = null;
  for (const r of tries) {
    if (r.length < 2) continue;
    const pairs: [string, string][] = [];
    for (let i = 0; i + 1 < r.length; i += 2) pairs.push([r[i], r[i + 1]]);
    const aj = share(pairs.map((p) => rhymeLetter(p[1]))), sa = share(pairs.map((p) => rhymeLetter(p[0])));
    const even = pairs.filter((p) => balanced(p[0], p[1])).length / pairs.length;
    const rhymed = pairs.length >= 2 && aj >= 0.6 && aj > sa;
    const stanza = r === run && even === 1 && (pairs.length === 1 ? true : aj >= 0.34);
    if (!rhymed && !stanza) continue;
    const score = aj - sa / 2 + (r === run ? 0.05 : 0);
    if (!best || score > best.score) best = { pairs, score };
  }
  return best?.pairs ?? [];
}

function bodyOf(text: string) { return text.includes("#META#Header#End#") ? text.split("#META#Header#End#")[1] : text; }
const meterOf = (s: string) => /\(\s*من\s+(?:بحر\s+)?(?:ال)?([ء-ي]+)/.exec(s)?.[1];

/** One half-line per paragraph (Hindawi). */
export function readHalves(text: string): string {
  const out: string[] = [];
  let run: string[] = [];
  const flush = () => { for (const [s, a] of pairRun(run)) out.push(`# ${s} %~% ${a}`); run = []; };
  const poemBreak = (meter?: string) => { flush(); out.push(meter ? `# البحر : ${meter}` : "### |"); };
  for (const raw of bodyOf(text).split(/\r?\n/)) {
    if (raw.startsWith("### ") || raw.startsWith("# |")) { poemBreak(); continue; }
    if (!raw.startsWith("# ") && !raw.startsWith("~~")) continue;
    const t = raw.slice(2).replace(/PageV\d+P\d+/g, " ").trim();
    if (!t) continue;
    if (/^[•*.\s]+$/.test(t)) { flush(); continue; } // a stanza mark: the poem goes on
    const h = cleanHalf(t);
    if (!h) continue; // a footnote number or a page mark on its own line
    if (raw.startsWith("~~") && run.length && words(h) === 1 && !/[:.]$/.test(t)) { run[run.length - 1] += " " + h; continue; } // the line's last word, carried over
    // An introduction ("قال في النسيب: (من الكامل)"), a title or prose: the next verses start a new poem.
    if (/[:：]\s*(\(.*\))?\s*$/.test(t) || meterOf(t) || !goodHalf(h) || /‏/.test(raw)) { poemBreak(meterOf(t)); continue; }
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
  const seq: ({ s: string; a: string; r: string } | { hint: string })[] = [];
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
      seq.push({ s: halves[0], a: halves[1], r: rhymeLetter(halves[1]) });
    }
  }
  // A poem ends at a marked break, or where the rhyme letter changes and the next verse keeps the new one
  // (a single verse off the rhyme stays in its poem). Poems of one verse are left out.
  const out: string[] = [];
  let poem: { s: string; a: string; r: string }[] = [], meter = "";
  const end = () => { if (poem.length >= 2) { out.push(meter ? `# البحر : ${meter}` : "### |"); for (const v of poem) out.push(`# ${v.s} %~% ${v.a}`); } poem = []; meter = ""; };
  const rhymeOf = () => { const n = new Map<string, number>(); for (const v of poem) n.set(v.r, (n.get(v.r) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; };
  for (let i = 0; i < seq.length; i++) {
    const v = seq[i];
    if ("hint" in v) { end(); meter = v.hint; continue; }
    const cur = rhymeOf(), next = seq[i + 1];
    if (cur && v.r !== cur && poem.length >= 2 && (!next || "hint" in next || next.r === v.r)) end();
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
