// Reasons for revelation (أسباب النزول), from al-Wahidi's Asbab al-Nuzul (d. 468), the OpenITI file of the Shamela
// print. The book goes sura by sura («### | سورة …») and, inside a sura, verse by verse: a verse opens with «قوله
// تعالى: {its words}» and often its numbers «{6}» or «{1، 2}». This program cuts the book at those openings and proves
// each one against Tanzil's text (fold() of quran-agreement.ts): the numbers when they give a verse whose words hold
// the quoted ones, else the verse of that sura whose words begin as the quote. An opening it cannot prove gets nothing.
// The text is the book's own, with the page and library marks taken out; nothing is written into it.
//
//   node tools/nuzul.ts [--cache <dir>]   → apps/site/public/data/tafsir/wahidi/<sura>.json (shown beside the verses
//                                            as the tafsirs are), its line in tafsir/index.json, and the tasks of the
//                                            «nuzul» kind (data/across/nuzul-tasks.json): the agent copies, from each
//                                            piece, the report of why or about whom the verse came down
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fold, skeleton } from "./quran-agreement.ts";
import { versesOf } from "./quran-tasks.ts";

export const PROGRAM = "nuzul-0.1.0";
const FILE = "0468IbnAhmadWahidiNaysaburi.AsbabNuzul.Shamela0011314-ara1";
const KEY = "wahidi", BASE = "apps/site/public/data/tafsir";
const DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
/** A verse's key, as the site writes Quran task ids: s002a0044. */
export const unitKey = (s: number, a: number) => `s${String(s).padStart(3, "0")}a${String(a).padStart(4, "0")}`;
const toNum = (s: string) => Number(s.replace(/[٠-٩]/g, (d) => DIGITS[d]));
const SURA_NAMES = (names: string[]) => new Map(names.map((n, i) => [fold(n), i + 1]));

/** The book's lines as paragraphs: «# » opens one, «~~» goes on with it; page and library marks out. */
export function paragraphs(raw: string): string[] {
  const body = raw.includes("#META#Header#End#") ? raw.split("#META#Header#End#")[1] : raw;
  const out: string[] = [];
  for (const line of body.replace(/\r/g, "").split("\n")) {
    const l = line.replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/%~%/g, " ... ");
    if (l.startsWith("~~") && out.length) out[out.length - 1] += " " + l.slice(2).trim();
    else if (l.startsWith("#")) out.push(l.replace(/^#+\s*\|?\s*/, l.startsWith("###") ? "### " : "").trim());
  }
  return out.map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** «قوله تعالى: {words} {numbers}» at the head of a paragraph: the quoted words and the numbers, if any. */
export function opening(p: string): { quote: string; ayas: number[]; at: [number, number] } | null {
  const m = /^(?:\(\s*[0-9٠-٩]+\s*\)\s*-\s*)?(?:و?قوله)\s*(?:-\s*)?(?:تعالى|عز وجل|جل ذكره|تبارك وتعالى|سبحانه)?\s*(?:-\s*)?:?\s*\{([^}]+)\}/.exec(p);
  if (!m) return null;
  const rest = p.slice(m.index + m[0].length), n = /^\s*(?:[^{}]{0,40}?)\{\s*([0-9٠-٩][0-9٠-٩،,\s-]*)\}/.exec(rest);
  const ayas = n ? n[1].split(/[،,\s-]+/).filter(Boolean).map(toNum).filter((x) => x > 0) : [];
  const s = m.index + m[0].indexOf("{");
  return { quote: m[1].trim(), ayas, at: [s, s + m[1].length + 2] };
}

/** The verse of the sura a quote opens, proved: a number whose verse holds the quote's words, else the first verse that begins with them. */
export function placeQuote(quote: string, ayas: number[], verses: Map<number, string>): number | null {
  const q = fold(quote).replace(/ الايه$| الايات$/, "").trim();
  if (q.split(" ").length < 2 && q.length < 6) return null;
  // The book spells a word as it is written today (على، الصلاة), Tanzil as the mushaf does (عَلَىٰ، الصَّلَوٰة): where the
  // letters differ, the consonants (skeleton) still match. A quote may run on into the next verse (الم ذلك الكتاب).
  const k = skeleton(q), two = (a: number) => fold((verses.get(a) ?? "") + " " + (verses.get(a + 1) ?? ""));
  const holds = (a: number, whole: boolean) => { const v = two(a); return whole ? v.includes(q) || skeleton(v).includes(k) : v.startsWith(q) || skeleton(v).startsWith(k); };
  for (const a of ayas) if (verses.has(a) && holds(a, true)) return a;
  for (const a of verses.keys()) if (holds(a, false)) return a;
  if (q.split(" ").length >= 3) for (const a of verses.keys()) if (holds(a, true)) return a;
  return null;
}

export function build(raw: string, tanzil: string, names: string[]) {
  const bySura = new Map<number, Map<number, string>>();
  for (const v of versesOf(tanzil)) { const m = bySura.get(v.sura) ?? new Map(); m.set(v.aya, v.text); bySura.set(v.sura, m); }
  const suraOf = SURA_NAMES(names), pieces: { sura: number; aya: number; to?: number; whole?: boolean; text: string; at?: [number, number] }[] = [];
  let sura = 0, cur: (typeof pieces)[number] | null = null, tried = 0, missed: string[] = [], intro: string[] = [], placedHere = 0;
  // A short sura often has no «قوله تعالى»: what al-Wahidi says under its name is why the whole sura came down. It is
  // kept for the sura (verse 1 to its last) only when the sura has no verse of its own in the book.
  const close = () => {
    const t = intro.join("\n"), n = t.split(/\s+/).length, last = Math.max(...(bySura.get(sura)?.keys() ?? [0]));
    if (sura && !placedHere && n >= 12) pieces.push({ sura, aya: 1, to: last, whole: true, text: t });
    intro = []; placedHere = 0;
  };
  for (const p of paragraphs(raw)) {
    if (p.startsWith("### ")) {
      close();
      cur = null;
      const t = p.slice(4).replace(/^سورة\s+/, "");
      sura = p.slice(4).startsWith("سورة") ? (suraOf.get(fold(t)) ?? suraOf.get(fold(t.replace(/^ال/, ""))) ?? 0) : 0;
      continue;
    }
    const o = sura ? opening(p) : null;
    if (o) {
      tried++;
      const aya = placeQuote(o.quote, o.ayas, bySura.get(sura)!);
      if (aya) {
        const to = o.ayas.length > 1 && o.ayas[0] === aya ? Math.max(...o.ayas) : undefined;
        cur = { sura, aya, ...(to && to > aya ? { to } : {}), text: p, at: o.at };
        pieces.push(cur); placedHere++;
        continue;
      }
      missed.push(`${sura}: ${o.quote.slice(0, 40)}`);
      cur = null;
      continue;
    }
    if (cur) cur.text += "\n" + p;
    else if (sura) intro.push(p);
  }
  close();
  return { pieces, tried, missed };
}

if (import.meta.main) {
  const opt = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ""; };
  const cache = opt("--cache") || "data/cache/books";
  const raw = readFileSync(`${cache}/${FILE}`, "utf8"), tanzil = readFileSync("data/references/quran-simple.txt", "utf8");
  const { SURAS } = await import("./quran-tasks.ts");
  const { pieces, tried, missed } = build(raw, tanzil, SURAS);
  const out = new Map<number, any[]>();
  for (const p of pieces) { const l = out.get(p.sura) ?? []; l.push({ aya: p.aya, ...(p.to ? { to: p.to } : {}), ...(p.whole ? { whole: true } : {}), text: p.text }); out.set(p.sura, l); }
  rmSync(`${BASE}/${KEY}`, { recursive: true, force: true });
  mkdirSync(`${BASE}/${KEY}`, { recursive: true });
  const name = "أسباب النزول", by = "الواحدي";
  for (const [s, list] of out) writeFileSync(`${BASE}/${KEY}/${s}.json`, JSON.stringify({ key: KEY, name, by, sura: s, verses: list }) + "\n");
  const idxFile = `${BASE}/index.json`, index = JSON.parse(readFileSync(idxFile, "utf8"));
  const meta = { key: KEY, name, by, died: 468, group: "nuzul", lineage: "OpenITI", site: "OpenITI", url: "https://github.com/OpenITI", file: FILE, program: PROGRAM, placed: pieces.length, tried };
  const i = index.findIndex((e: any) => e.key === KEY); if (i >= 0) index[i] = meta; else index.push(meta);
  writeFileSync(idxFile, JSON.stringify(index, null, 1) + "\n");
  // The tasks: one a verse piece; the candidate is the piece itself, «at» its quote of the verse.
  // A verse al-Wahidi treats twice (two openings) is one unit in pieces: <id>, <id>-c2… (read whole by /api/links).
  const seen = new Map<string, number>();
  const tasks = pieces.map((p) => ({
    id: ((b) => { const k = (seen.get(b) ?? 0) + 1; seen.set(b, k); return k > 1 ? `${b}-c${k}` : b; })(`nuzul/quran/${unitKey(p.sura, p.aya)}`), section: "nuzul", price: 3,
    unit: { id: `quran/${p.sura}:${p.aya}`, title: p.whole ? `sura ${p.sura} (the whole sura)` : `${p.sura}:${p.aya}${p.to ? "-" + p.to : ""}` },
    candidates: [{ id: "wahidi", source: { title: name, author: by, ref: `tafsir/${KEY}/${p.sura}#${p.aya}` }, text: p.text, ...(p.at ? { at: p.at } : {}) }],
  }));
  if (!existsSync("data/across")) mkdirSync("data/across", { recursive: true });
  writeFileSync("data/across/nuzul-tasks.json", JSON.stringify({ program: PROGRAM, data_version: "nuzul-1", made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  console.log(`${pieces.length} pieces placed of ${tried} openings, ${out.size} suras; ${missed.length} not proved`);
  for (const m of missed.slice(0, 15)) console.log("  missed", m);
}
