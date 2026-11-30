// Splits the hadith collections (data/citation/books.json, flagged hadith) into single narrations, each with
// its number, its book and chapter (كتاب، باب), its chain (isnad) and its text (matn), as the JK editions mark
// them: «# 35 …» opens a numbered hadith, «*» divides the chain from the text, «### || ( 24 باب … )» is a chapter,
// and al-Tirmidhi numbers his hadiths on their own line («### ||| 28»). The text is the edition's own; only the
// markup is taken out (page and manuscript marks, end numbers), and a Quran quotation keeps its place as
// @QB@…@QE@. Writes data/hadith/<collection>.json.
//   node tools/hadith-split.ts
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

export const COLLECTIONS: Record<string, { key: string; title: string }> = {
  "0256Bukhari": { key: "bukhari", title: "صحيح البخاري" },
  "0261Muslim": { key: "muslim", title: "صحيح مسلم" },
  "0275AbuDawudSijistani": { key: "abudawud", title: "سنن أبي داود" },
  "0279Tirmidhi": { key: "tirmidhi", title: "سنن الترمذي" },
  "0303Nasai": { key: "nasai", title: "سنن النسائي" },
  "0273IbnMaja": { key: "ibnmajah", title: "سنن ابن ماجه" },
  "0179MalikIbnAnas": { key: "malik", title: "الموطأ" },
  "0241IbnHanbal": { key: "ahmad", title: "مسند أحمد" },
};

/** The edition's text without its markup: page and manuscript marks, end numbers, the collation codes of al-Muwatta'. */
export function cleanText(s: string): string {
  return s.replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/\\\s*\d+\s*\\/g, " ")
    .replace(/(^|\s)(س|ت|خ|م|د|ن|جه|حم)\s\d+\s-\s\d+(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
}
/** A heading as words: «( 24 باب قيام ليلة القدر من الإيمان )» → «باب قيام ليلة القدر من الإيمان», number apart. */
export function headingOf(s: string): { n: number | null; title: string } {
  const t = cleanText(s.replace(/^#+\s*\|+\s*/, "")).replace(/^\d+\s*(?=\()/, "").replace(/^\(\s*|\s*\)$/g, "");
  const m = /^(\d+)\s+(.*)$/.exec(t);
  return m ? { n: Number(m[1]), title: m[2].trim() } : { n: null, title: t };
}

export interface Hadith { id: string; n: number; k: number; pos: number; ch: number; book: string; chapter: string; isnad: string; matn: string; comment?: string }
/** Where a collector's own comment begins after the text (his grade is in it): «قال أبو عيسى …». */
const COMMENT: Record<string, string> = { tirmidhi: "قال أبو عيسى", abudawud: "قال أبو داود", nasai: "قال أبو عبد الرحمن" };

export function splitHadith(text: string, key: string): Hadith[] {
  const body = text.includes("#META#Header#End#") ? text.split("#META#Header#End#")[1] : text;
  // Paragraphs: a «#» line with the «~~» lines that continue it.
  const paras: string[] = [];
  for (const raw of body.split(/\r?\n/)) {
    if (raw.startsWith("~~") && paras.length) paras[paras.length - 1] += " " + raw.slice(2);
    else if (raw.startsWith("#")) paras.push(raw);
  }
  const out: Hadith[] = [], seen = new Map<number, number>();
  let book = "", chapter = "", ch = 0, pending: number | null = null, cur: Hadith | null = null;
  const open = (n: number, rest: string) => {
    const k = (seen.get(n) ?? 0) + 1;
    seen.set(n, k);
    cur = { id: `${key}/${n}${k > 1 ? "-" + k : ""}`, n, k, pos: out.length + 1, ch, book, chapter, isnad: "", matn: "" };
    out.push(cur);
    add(rest);
  };
  const add = (rest: string) => {
    if (!cur) return;
    const t = cleanText(rest);
    if (!cur.matn && !cur.isnad.includes("*") && t.includes(" * ")) { const i = t.indexOf(" * "); cur.isnad = (cur.isnad + " " + t.slice(0, i)).trim(); cur.matn = t.slice(i + 3).trim(); }
    else if (!cur.matn && t.startsWith("* ")) cur.matn = t.slice(2).trim();
    else if (cur.matn) cur.matn = (cur.matn + " " + t).trim();
    else cur.isnad = (cur.isnad + " " + t).trim();
  };
  for (const p of paras) {
    const bars = /^#+\s*(\|+)/.exec(p);
    if (bars) {
      const level = bars[1].length, h = headingOf(p);
      if (level >= 3 && h.title === "" && h.n !== null) { pending = h.n; continue; }   // al-Tirmidhi: «### ||| 28»
      if (level >= 3 && /^\d+$/.test(h.title)) { pending = Number(h.title); continue; }
      if (/^(كتاب|أبواب|ابواب)\b/.test(h.title) || level === 1 && !/^باب/.test(h.title)) { book = h.title; chapter = ""; ch++; }
      else { chapter = h.title; ch++; }
      continue;
    }
    const line = p.replace(/^#+\s*/, "");
    const m = /^(\d+)\s+(.*)$/.exec(line);
    if (m) { open(Number(m[1]), m[2]); pending = null; continue; }
    if (pending !== null) { open(pending, line); pending = null; continue; }
    add(line); // an unnumbered paragraph continues the hadith before it (a comment, another chain)
  }
  const mark = COMMENT[key];
  if (mark) for (const h of out) { const i = h.matn.indexOf(mark); if (i > 0) { h.comment = h.matn.slice(i).trim(); h.matn = h.matn.slice(0, i).trim(); } }
  return out;
}

if (import.meta.main) {
  const books = JSON.parse(readFileSync("data/citation/books.json", "utf8")) as any[];
  mkdirSync("data/hadith", { recursive: true });
  for (const b of books.filter((b) => b.hadith)) {
    const file = b.path.split("/").pop(), author = file.split(".")[0], c = COLLECTIONS[author];
    if (!c) continue;
    const list = splitHadith(readFileSync(`data/cache/books/${file}`, "utf8"), c.key);
    writeFileSync(`data/hadith/${c.key}.json`, JSON.stringify({ collection: c.key, title: c.title, source: { repo: `OpenITI/${b.repo}`, path: b.path }, hadiths: list }) + "\n");
    const withMatn = list.filter((h) => h.matn).length, chapters = new Set(list.map((h) => h.book + "|" + h.chapter)).size;
    console.error(`${c.title}: ${list.length} narrations, ${withMatn} with a marked text, ${chapters} chapters`);
  }
}
