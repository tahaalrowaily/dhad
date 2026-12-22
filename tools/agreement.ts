// The agreement program (docs/PLAN-sources.md): reads a text in every source we hold for it, lines each source up
// with the site's base text word by word, and writes for every unit which sources give the same letters and where
// they differ. Nothing is settled here: a difference is listed with the words each source has.
//
//   node tools/agreement.ts hadith bukhari          one hadith collection
//   node tools/agreement.ts poem <work>             one diwan (data/openiti/<work>.meter-tasks.json), unit = a poem
//   node tools/agreement.ts part <work>             one book (data/citation/<work>.citation-tasks.json), unit = a part
//   node tools/agreement.ts entry <work>            one dictionary (data/dictionaries/*), unit = an entry
//   node tools/agreement.ts text <taqrib|maydani|askari>   narrators and proverbs (data/heritage), unit = an item
//   node tools/agreement.ts all                     every work that has another source
//     → apps/site/public/data/agreement/<kind>-<key>/index.json (sources and counts) and <k>.json shards, each
//       holding the units numbered k×250 to k×250+249 (read by sources.js on the reading pages)
//
// The other sources: the editions listed below (the Sultaniyya) and the other OpenITI versions of each work
// (tools/sources-fetch.ts → data/sources/versions.json, files in data/cache/versions/). Units are lined up by their
// words, never by their numbers (editions cut and number differently). Each source names its lineage (the print it
// comes from); two files of one print count once.

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from "node:fs";
import { foldedWords, unitAgreement } from "../packages/core/src/index.ts";
import { readDir, readHist, step, writeHist } from "./trust-history.ts";
import { typedFor } from "./typed-sources.ts";

export const PROGRAM = "agreement-0.2.0";
/** Units per shard file. */
export const SHARD = 250;
/** Differences kept per unit and source (the rest are counted): a source far from ours would fill the files. */
export const MAX_DIFFS = 30;

/** The text the site shows for a narration, cleaned the way the hadith page cleans it. */
export const plain = (s: string) => String(s || "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/@Q[BE]@/g, "").replace(/\s+/g, " ").trim();
// The narration with the compiler's own remark after it (قال أبو عيسى…), which every print of the book carries too.
const narration = (h: any) => plain((h.isnad ?? "") + " " + (h.matn ?? "") + " " + (h.comment ?? ""));

/** Editions read by their own program (not plain OpenITI versions), per hadith collection. */
const HADITH_EDITIONS: Record<string, { id: string; file: string; label: string; lineage: string }[]> = {
  bukhari: [{ id: "sultaniyya", file: "data/hadith/editions/bukhari-sultaniyya.json", label: "الطبعة السلطانية", lineage: "بولاق، ١٣١١–١٣١٣ هـ، عن نسخة اليونيني" }],
};

/** Words shown in a difference: the source's own letters and marks, without the punctuation around them. */
export const bare = (s: string) => s.replace(/[«»"“”(){}\[\]﴿﴾،,؛;:.!؟?]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);

export interface UnitOut {
  /** per source: "a" agrees, "d" differs, "x" not found in it */
  s: Record<string, "a" | "d" | "x">;
  /** per source that differs: [base words, its words or null where it lacks them] (at most MAX_DIFFS) */
  d?: Record<string, [string, string | null][]>;
  /** per source: how many differences there are when more than MAX_DIFFS */
  dn?: Record<string, number>;
  /** per source: words at the unit's start or end not found in it (cut elsewhere there), left out of the comparison */
  e?: Record<string, number>;
  /** per source: where the unit is in it (its own id when it has one, and the print's volume and page when known) */
  at?: Record<string, { id?: string; v?: number; p?: number }>;
}

/**
 * How a kind of text is written, apart from its words. Hadith: the chain's abbreviations (ثنا and نا for حدثنا) and
 * the «قال» before a transmission word, which some prints write and others leave to the reader (حذف قال خطاً),
 * are the same text. Applied to the base and to every source alike.
 */
const TRANSMIT = new Set(["حدثنا", "حدثني", "اخبرنا", "اخبرني", "انبانا", "انباني", "سمعت", "ثنا", "نا", "انا"]);
let NORM: ((f: { w: string[]; tok: number[]; tokens: string[] }) => { w: string[]; tok: number[]; tokens: string[] }) | null = null;
export function hadithNorm(f: { w: string[]; tok: number[]; tokens: string[] }) {
  const w: string[] = [], tok: number[] = [];
  for (let i = 0; i < f.w.length; i++) {
    const x = f.w[i];
    if ((x === "قال" || x === "قالا" || x === "قالوا") && TRANSMIT.has(f.w[i + 1] ?? "")) continue;
    // «قال أبو عيسى» before al-Tirmidhi's remark: some prints write it, others start at «هذا حديث».
    if (x === "قال" && f.w[i + 1] === "ابو" && /^عيس[يى]$/.test(f.w[i + 2] ?? "")) { i += 2; continue; }
    // and the bare «قال» before his «وفي الباب» and «هذا حديث», which the prints leave out the same way.
    if (x === "قال" && ((f.w[i + 1] === "وفي" && f.w[i + 2] === "الباب") || (f.w[i + 1] === "هذا" && f.w[i + 2] === "حديث"))) continue;
    w.push(x === "ثنا" || x === "نا" ? "حدثنا" : x === "انا" ? "اخبرنا" : x); tok.push(f.tok[i]);
  }
  return { w, tok, tokens: f.tokens };
}
/** Spellings every print may write either way, and the editors' own marks (a Quran reference «[البقرة: 222]», a footnote number «(1)»). */
const SPELL: Record<string, string> = { "ماءه": "مءه", "ماءتين": "مءتين", "ماءتي": "مءتي", "طاووس": "طاوس", "داوود": "داود", "باسم": "بسم", "ههنا": "هاهنا", "اسحق": "اسحاق", "الحرث": "الحارث", "اسمعيل": "اسماعيل" };
export function spellNorm(f: { w: string[]; tok: number[]; tokens: string[] }) {
  const w: string[] = [], tok: number[] = [];
  for (let i = 0; i < f.w.length; i++) {
    const x = f.w[i];
    if (x === "يا" && /^ا(ي|يت)ها$/.test(f.w[i + 1] ?? "")) { w.push("ي" + f.w[i + 1]); tok.push(f.tok[i]); i++; continue; }
    // «هذا باب» and «باب» open the same chapter; the old hamza on a yaa (شيء شئ، يجيء يجئ، تبتدىء تبتدئ) is one word.
    if (x === "هذا" && f.w[i + 1] === "باب") continue;
    w.push(SPELL[x] ?? x.replace(/يي?ء$/, "ء")); tok.push(f.tok[i]);
  }
  return { w, tok, tokens: f.tokens };
}
const EDITOR = /\[[^\]\n]{2,40}:\s*[\d٠-٩][\d٠-٩\s،,-]*\]|\(\s*[\d٠-٩]+\s*\)/g;

/**
 * Tafsir: the verse words a print quotes in the mushaf's spelling (الصلوة، الزكوة، السموت، ابرهيم) and in the
 * common spelling are the same text. Applied to the base and to every source alike.
 */
const RASM: Record<string, string> = { "السموت": "السماوات", "سموت": "سماوات", "ابرهيم": "ابراهيم", "ابرهم": "ابراهيم", "اسمعيل": "اسماعيل", "الربوا": "الربا", "الرحمان": "الرحمن", "اليل": "الليل", "واليل": "والليل", "باليل": "بالليل",
  // the small alif of the mushaf written out in full (ذالك، هاذا، لاكن، أولائك)
  "ذالك": "ذلك", "ذالكم": "ذلكم", "هاذا": "هذا", "هاذه": "هذه", "هاذان": "هذان", "لاكن": "لكن", "ولاكن": "ولكن", "اولائك": "اولئك" };
export function tafsirNorm(f: { w: string[]; tok: number[]; tokens: string[] }) {
  // and the hamza on the line before an alif (ءايات، القرءان) is the madda (آيات، القرآن)
  const w: string[] = [], tok: number[] = [];
  for (let i = 0; i < f.w.length; i++) {
    // «ص» after the Prophet's name is the salutation written short
    if (f.w[i] === "ص" && (w.at(-1) === "النبي" || w.at(-1) === "محمد" || (w.at(-1) === "الله" && w.at(-2) === "رسول"))) { for (const x of ["صلي", "الله", "عليه", "وسلم"]) { w.push(x); tok.push(f.tok[i]); } continue; }
    const y = f.w[i].replace(/ءا/g, "ا");
    w.push((RASM[y] ?? y.replace(/(صل|زك|حي|نج|مشك|من)و(ه|ت)/, "$1ا$2")).replace(/ء$/, "ي")); tok.push(f.tok[i]);
  }
  return { w, tok, tokens: f.tokens };
}
/** A word's letters without its long vowels: the Uthmani and the common spelling of a verse word meet there. */
const skeleton = (x: string) => x.replace(/[اويء]/g, "");
let VERSES: Map<number, Set<string>> | null = null;
/**
 * A tafsir print that sets each verse (and the sura's name) over its commentary has words at a piece's edge that
 * ours keeps on the sura page above it: no difference in the commentary. Those words are the verse's own (this one
 * or a neighbour), after at most two others (the sura's name).
 */
export function tafsirHeading(unitId: string, words: string[], edge: boolean) {
  if (!SURAS) SURAS = (JSON.parse(readFileSync("apps/site/public/data/suras.json", "utf8")) as any[]).map((x) => tafsirNorm(spellNorm(foldedWords(x.name))).w);
  const near = nearVerses(unitId), sura = SURAS[Math.floor(unitNo(unitId) / 1000) - 1] ?? [];
  const inVerse = (x: string) => near.some((v) => v.has(skeleton(x)));
  let ws = words;
  if (ws.join(" ").startsWith("بسم الله الرحمن الرحيم")) { ws = ws.slice(4); edge = true; }
  if (ws[0] === "سوره") ws = ws.slice(1);
  if (!ws.length) return true;
  // The sura's own name opens each of the print's verse lines: one may stand inside a piece that holds two verses.
  if (sura.length && sura.every((x, i) => ws[i] === x)) return ws.slice(sura.length).every(inVerse);
  return edge && ws.length > 0 && ws.every(inVerse);
}
let SURAS: string[][] | null = null;
const nearVerses = (unitId: string) => {
  if (!VERSES) {
    VERSES = new Map();
    for (const v of JSON.parse(readFileSync("data/quran/quranenc-quran.json", "utf8")).verses)
      VERSES.set(v.sura * 1000 + v.aya, new Set(foldedWords(v.text).w.map(skeleton)));
  }
  const n = unitNo(unitId);
  return [n - 1, n, n + 1].map((k) => VERSES!.get(k)).filter(Boolean) as Set<string>[]; };
/**
 * Tafsir: a verse word our copy writes in the common spelling and a print in the mushaf's (آمنوا ءامنوا، جنات جنت،
 * يا قوم يقوم) is the same word. Judged after the lining up, and only for the words of the verse explained there,
 * so a difference in the commentary's own words (قال، قل) is never read away.
 */
const EDITORIAL = new Set(["الايه", "الايات", "الايتين", "ايه", "سوره", "الطويل", "البسيط", "الوافر", "الكامل", "الرجز", "الرمل", "الخفيف", "السريع", "المتقارب", "المنسرح", "المجتث", "المديد", "الهزج", "المضارع", "المقتضب", "المتدارك"]);
const EDITOR_HEADS = new Set(["الاثار الوارده في تفسير الايات", "الاثار الوارده في تفسير الايات وسبب النزول", "الاثار الوارده في تفسير الايه", "الاثار الوارده في تفسير الايه وسبب النزول"]);
export function tafsirSpelling(unitId: string, ours: string[], theirs: string[]) {
  // Words only one print has, all of them the editors' (a «الآية» after a quoted verse, a «سورة» or a poem's metre
  // they set in brackets, a heading of theirs): no difference in the commentary.
  if (!ours.length || !theirs.length) { const w = ours.length ? ours : theirs; return w.length > 0 && (w.every((x) => EDITORIAL.has(x)) || EDITOR_HEADS.has(w.join(" "))); }
  // the mushaf's open ta (نعمت) is the common round one (نعمة)
  const k = (ws: string[]) => skeleton(ws.map((x) => x.replace(/ت$/, "ه")).join("").replace(/[ئؤآ]/g, ""));
  const near = nearVerses(unitId);
  return k(ours) === k(theirs) && ours.every((x) => !skeleton(x) || near.some((s) => s.has(skeleton(x)) || s.has(skeleton(x).replace(/ه$/, "ت"))));
}
let HEADING: ((unitId: string, words: string[], edge: boolean) => boolean) | null = null;
let SPELLING: ((unitId: string, ours: string[], theirs: string[]) => boolean) | null = null;
let PRE: ((text: string) => string) | null = null;
let REFS: RegExp | null = null;
/**
 * Tafsir, before the words are read: a verse reference however a print writes it (البقرة 196، [البقرة: 196]،
 * the running head «البقرة (٣ _ ٤)» a print sets over its pages) and the «الآية» a print adds after a verse it
 * quotes in part are the editors', not the commentary.
 */
export function tafsirPre(text: string) {
  if (!REFS) {
    const names = (JSON.parse(readFileSync("apps/site/public/data/suras.json", "utf8")) as any[]).map((x) => String(x.name).replace(/[أإآا]/g, "[أإآا]"));
    // a reference's number, with the «الآية» (and so on) a print may put after it
    const name = "(?:سورة\\s*)?(?:" + names.join("|") + ")", num = "[\\d٠-٩]+(?:\\s*[-–_،,/]\\s*[\\d٠-٩]+)*(?:\\s*ا" + H + "ل" + H + "[آا]" + H + "ي" + H + "(?:ة|ات|تين)" + H + "(?![ء-ي]))?";
    // after the quoted verse (﴿…﴾ البقرة 196), with a colon (البقرة: 196), opening a line under a verse quoted on
    // its own line (a print that lost the brackets), or a running head alone on its line
    REFS = new RegExp("(?<=[﴾}]\\s*)" + name + "\\s*:?\\s*" + num + "|" + name + "\\s*:\\s*" + num + "|^[\\s#]*" + name + "\\s+" + num + "|^\\s*" + name + "\\s*\\(\\s*" + num + "\\s*\\)\\s*$", "gm");
  }
  return text.replace(REFS, " ").replace(AYA_AFTER, "$1 ");
}
const H = "[\\u064B-\\u0652\\u0670]*";
const AYA_AFTER = new RegExp("([﴾}\\]])\\s*ا" + H + "ل" + H + "[آا]" + H + "ي" + H + "(?:ة|ات|تين)" + H + "(?![ء-ي])", "g");
// «ﷺ» is the words it stands for: one print writes the sign, another the words.
export const fw = (text: string) => { const f = spellNorm(foldedWords((PRE ? PRE(text) : text).replace(EDITOR, " ").replace(/ﷺ/g, " صلى الله عليه وسلم "))); return NORM ? NORM(f) : f; };

/** One source as a stream of folded words, with the token each came from and where it is. */
export interface Stream { w: string[]; shown: string[]; place: (i: number) => { id?: string; v?: number; p?: number } | null }
export interface Source { id: string; label: string; lineage: string; source?: unknown; stream: () => Stream }
interface Unit { id: string; w: string[]; tok: number[]; tokens: string[] }

/** An OpenITI file read as one stream: its header and markup out, its page marks kept as the place of each word. */
export function openitiStream(raw: string): Stream {
  const body = raw.includes("#META#Header#End#") ? raw.split("#META#Header#End#")[1] : raw;
  const w: string[] = [], shown: string[] = [], pages: number[] = [], vols: number[] = [];
  let v = 0, p = 0;
  for (const seg of body.split(/(PageV\d+P\d+)/)) {
    const m = /^PageV(\d+)P(\d+)$/.exec(seg);
    if (m) {
      // A mark closes the page it follows; the words after it are on the next page.
      // PageV00P000 is a file with no page numbers of its print: no place is given then.
      v = Number(m[1]); p = v ? Number(m[2]) + 1 : 0; continue;
    }
    // A diwan's library lines (the poem's metre and title as the digital library writes them) are not the poem.
    const clean = seg.replace(/جزء\s*:\s*\d+\s*رقم الصفحة\s*:\s*\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/^#META#.*$/gm, " ").replace(/^[#\s|]*(AUTO\s*)?(البحر|عنوان القصيدة|القافية)\s*:.*$/gm, " ").replace(/^#+\s*\|*\s*/gm, " ").replace(/~~/g, " ")
      .replace(/%~%/g, " ").replace(/@[A-Z0-9]{2,4}@/g, " ").replace(/\[ص:\s*\d+\]/g, " ").replace(/[|$]/g, " ").replace(/_\S*/g, " ");
    const f = fw(clean);
    f.w.forEach((x, k) => { w.push(x); shown.push(f.tokens[f.tok[k]]); vols.push(v); pages.push(p); });
  }
  return { w, shown, place: (i) => (pages[i] ? { v: vols[i] || 1, p: pages[i] } : null) };
}

/** Lines every unit of a base text up with each source. */
export function compare(baseUnits: { id: string; text: string }[], sources: Source[]) {
  const units: Unit[] = baseUnits.map((u) => ({ id: u.id, ...fw(u.text) }));
  const a = units.flatMap((u) => u.w), out: Record<string, UnitOut> = {};
  for (const u of units) out[u.id] = { s: {} };
  const used = [];
  for (const src of sources) {
    const st = src.stream();
    if (!st.w.length) continue;
    const r = unitAgreement(units.map((u) => u.w.length), a, st.w);
    r.forEach((x, i) => {
      const u = units[i], o = out[u.id];
      o.s[src.id] = x.state === "agree" ? "a" : x.state === "differs" ? "d" : "x";
      if (x.edge) (o.e ??= {})[src.id] = x.edge;
      if (x.state === "differs") {
        // Base words shown as the site writes them (the whitespace tokens they came from).
        const words = (from: number, to: number) => to > from ? bare(u.tokens.slice(u.tok[from], u.tok[to - 1] + 1).join(" ")) : "";
        // A heading the source has between units is no difference in the unit's text.
        const real = x.diffs.filter((d) => !(d.other && /^(باب|كتاب|سوره|فصل)$/.test(d.other[0]))
          && !(HEADING && d.other && d.from === d.to && HEADING(u.id, d.other, d.from <= 3 || d.to === u.w.length))
          && !(SPELLING && SPELLING(u.id, u.w.slice(d.from, d.to), d.other ?? [])));
        const theirs = (d: (typeof real)[number]) => bare(d.ofrom != null && d.oto != null ? st.shown.slice(d.ofrom, d.oto).join(" ") : d.other!.join(" "));
        if (real.length) {
          (o.d ??= {})[src.id] = real.slice(0, MAX_DIFFS).map((d) => [words(d.from, d.to), d.other ? theirs(d) : null]);
          if (real.length > MAX_DIFFS) (o.dn ??= {})[src.id] = real.length;
        } else o.s[src.id] = "a";
      }
      if (x.otherAt >= 0) { const at = st.place(x.otherAt); if (at) (o.at ??= {})[src.id] = at; }
    });
    const n = { agree: 0, differs: 0, absent: 0 };
    for (const o of Object.values(out)) { const v = o.s[src.id]; if (v === "a") n.agree++; else if (v === "d") n.differs++; else if (v === "x") n.absent++; }
    used.push({ id: src.id, label: src.label, lineage: src.lineage, counts: n, ...(src.source ? { source: src.source } : {}) });
  }
  const count = (s: string) => Object.values(out).filter((o) => Object.values(o.s).includes(s as any)).length;
  // Units every source agrees with, letter for letter.
  const all = Object.values(out).filter((o) => { const v = Object.values(o.s); return v.length > 0 && v.every((x) => x === "a"); }).length;
  return { sources: used, counts: { units: units.length, agree: count("a"), differs: count("d"), absent: count("x"), all }, units: out };
}

// ---------------------------------------------------------------- the other OpenITI versions

const VERSIONS: Record<string, any[]> = existsSync("data/sources/versions.json") ? JSON.parse(readFileSync("data/sources/versions.json", "utf8")) : {};
const LIB: Record<string, string> = { Tafsir: "موقع التفاسير (altafsir.com)", Shamela: "المكتبة الشاملة", ShamAY: "الشاملة", JK: "جامع الكتب الإسلامية", Masaha: "المساحة", Zaydiyya: "مكتبة زيدية", ShamIbadiyya: "مكتبة إباضية", Kraken: "OpenITI", Hindawi: "هنداوي", Sham19Y: "الشاملة", ShamAH: "الشاملة", GRAR: "OpenITI" };
const libOf = (version: string) => { const code = version.split(".").pop()!; const k = Object.keys(LIB).find((x) => code.startsWith(x)); return k ? LIB[k] : "OpenITI"; };

/** A version's name from its edition line: the editor and the publisher where the line gives them, or its library. */
export function versionLabel(v: { version: string; edition: string }): { label: string; lineage: string } {
  const parts = String(v.edition || "").split("::").map((x) => x.trim()).filter((x) => x && !/^https?:/.test(x) && !/[a-z]{3}/i.test(x) && x !== "بدون");
  const dated = (x: string) => /\d/.test(x) || /^(الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الطبعة)/.test(x);
  const place = (x: string) => /^(بيروت|القاهرة|دمشق|لبنان|بيروت\s*\/?\s*لبنان|بيروت\/لبنان|لبنان\/ بيروت)$/.test(x.replace(/\s+/g, " "));
  const pub = parts.find((x) => /(دار|مكتبة|مؤسسة|مطبعة|المجمع|وزارة|منشورات|المكتب|جمعية|مركز)/.test(x));
  const who = parts.find((x) => x !== pub && !dated(x) && !place(x));
  const name = [who, pub].filter(Boolean).join("، ");
  const code = v.version.split(".").pop()!;
  const no = (/\d+/.exec(code) ?? [""])[0].replace(/^0+/, "");
  return { label: name ? name : "نسخة " + libOf(v.version) + (no ? " رقم " + no : ""), lineage: name ? name.replace(/[^ء-ي ]/g, "").replace(/\s+/g, " ").trim() : code };
}

/** The other versions of one work as sources. `skip`: versions read some other way (an edition of its own). */
export function versionSources(work: string, skip: string[] = []): Source[] {
  const digital = (VERSIONS[work] ?? []).filter((v) => !skip.some((s) => v.version.endsWith(s)) && existsSync(`data/cache/versions/${v.file}`)).map((v) => {
    const { label, lineage } = versionLabel(v);
    return {
      id: v.version.split(".").pop()!.replace(/[^A-Za-z0-9]/g, ""), label, lineage,
      source: { repo: v.repo, commit: v.commit, path: v.path, library: libOf(v.version) },
      stream: () => openitiStream(readFileSync(`data/cache/versions/${v.file}`, "utf8")),
    };
  });
  // Scanned prints and manuscripts the owners typed (tools/typed-sources.ts), once most of their pages are settled.
  const typed = typedFor(work).map((t) => ({
    id: t.item.replace(/[^A-Za-z0-9]/g, ""), label: t.label, lineage: t.lineage,
    source: { typed: t.item, kind: t.kind, pages: t.pages, settled: t.settled, url: `https://dhadproject.org/scan.html?item=${t.item}` },
    stream: () => openitiStream(readFileSync(t.file, "utf8")),
  }));
  return [...digital, ...typed];
}

// ---------------------------------------------------------------- the base text of each kind

const workOf = (path: string) => path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");

export function hadithUnits(collection: string) {
  const base = JSON.parse(readFileSync(`data/hadith/${collection}.json`, "utf8"));
  const sources: Source[] = (HADITH_EDITIONS[collection] ?? []).map((ed) => ({
    id: ed.id, label: ed.label, lineage: ed.lineage,
    source: JSON.parse(readFileSync(ed.file, "utf8")).source,
    stream: () => {
      const e = JSON.parse(readFileSync(ed.file, "utf8"));
      // The other source as one stream, remembering which of its narrations each word is in. Its book and chapter
      // headings go into the stream where they change: some base texts carry a heading inside a narration's text.
      const owner: number[] = [], w: string[] = [], shown: string[] = [];
      let book = "", chapter = "";
      (e.hadiths as any[]).forEach((h, i) => {
        const head = (h.book && h.book !== book ? h.book + " " : "") + (h.chapter && h.chapter !== chapter ? h.chapter + " " : "");
        book = h.book ?? book; chapter = h.chapter ?? chapter;
        const f = fw(plain(head) + " " + narration(h));
        f.w.forEach((x, k) => { w.push(x); owner.push(i); shown.push(f.tokens[f.tok[k]]); });
      });
      return { w, shown, place: (i: number) => { const h = e.hadiths[owner[i]]; return { id: h.id, ...(h.page ? { v: h.page.v, p: h.page.p } : {}) }; } };
    },
  }));
  const work = workOf(base.source.path);
  // The Sultaniyya's own file is an OpenITI version too: read once, as the edition.
  const skip = (HADITH_EDITIONS[collection] ?? []).map((ed) => workOf(JSON.parse(readFileSync(ed.file, "utf8")).source?.path ?? "x"));
  return { work, base: base.source, units: (base.hadiths as any[]).map((h) => ({ id: h.id as string, text: narration(h) })), sources: [...sources, ...versionSources(work, skip)] };
}

export function poemUnits(work: string) {
  const f = JSON.parse(readFileSync(`data/openiti/${work}.meter-tasks.json`, "utf8"));
  const poems = new Map<string, string[]>();
  for (const t of f.tasks) {
    const id = t.id.replace(/-c\d+$/, "");
    if (!poems.has(id)) poems.set(id, []);
    for (const l of t.lines) poems.get(id)!.push(l.sadr + " " + l.ajuz);
  }
  return { work, base: f.tasks[0]?.source, units: [...poems].map(([id, ls]) => ({ id, text: ls.join(" ") })), sources: versionSources(work) };
}

export function partUnits(work: string) {
  const f = JSON.parse(readFileSync(`data/citation/${work}.citation-tasks.json`, "utf8"));
  return { work, base: f.tasks[0]?.source, units: (f.tasks as any[]).map((t) => ({ id: t.id, text: t.text })), sources: versionSources(work) };
}

let DICTS: Map<string, any[]> | null = null;
export function entryUnits(work: string) {
  if (!DICTS) {
    DICTS = new Map();
    for (const d of readdirSync("data/dictionaries", { withFileTypes: true }).filter((x) => x.isDirectory()))
      for (const f of readdirSync(`data/dictionaries/${d.name}`).filter((x) => /^tasks-\d+\.json$/.test(x)).sort())
        for (const t of JSON.parse(readFileSync(`data/dictionaries/${d.name}/${f}`, "utf8")).tasks) {
          const w = t.id.split("/")[1];
          if (!DICTS.has(w)) DICTS.set(w, []);
          DICTS.get(w)!.push(t);
        }
  }
  const ts = DICTS.get(work) ?? [];
  return { work, base: ts[0]?.source, units: ts.map((t) => ({ id: t.id, text: t.text })), sources: versionSources(work) };
}

const TEXTS: Record<string, { file: string; work: string }> = {
  taqrib: { file: "data/heritage/bio-tasks.json", work: "0852IbnHajarCasqalani.TaqribTahdhib.JK000121" },
  maydani: { file: "data/heritage/proverb-tasks.json", work: "0518IbnMuhammadMaydaniNaysaburi.MajmacAmthal.JK000882" },
  askari: { file: "data/heritage/askari-tasks.json", work: "0395AbuHilalCaskari.JamharatAmthal.Shamela0006897" },
};
export function textUnits(key: string) {
  const t = TEXTS[key], j = JSON.parse(readFileSync(t.file, "utf8")), ts = (j.tasks ?? j) as any[];
  return { work: t.work, base: ts[0]?.source, units: ts.filter((x) => x.id.split("/")[1] === key).map((x) => ({ id: x.id, text: x.text })), sources: versionSources(t.work) };
}

/**
 * A classical tafsir as the sura pages show it (Quranpedia's dump cut at each verse, tools/tafsir-classical.ts →
 * apps/site/public/data/tafsir/<key>/), one unit per verse: tafsir/<key>/<sura×1000+verse>. Its other sources are
 * the book's OpenITI versions (data/sources/inventory.json, kind tafsir, id tafsir-<key>).
 */
export function tafsirUnits(key: string) {
  const dir = `apps/site/public/data/tafsir/${key}`, units: { id: string; text: string }[] = [];
  const parts = new Map<string, any>();
  const part = (s: number, p: number) => { const f = `${dir}/${s}-${p}.json`; if (!parts.has(f)) parts.set(f, existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : { verses: [] }); return parts.get(f); };
  for (let s = 1; s <= 114; s++) {
    if (!existsSync(`${dir}/${s}.json`)) continue;
    parts.clear();
    for (const v of JSON.parse(readFileSync(`${dir}/${s}.json`, "utf8")).verses as any[]) {
      const text = v.text ?? (v.p ? part(s, v.p).verses.find((x: any) => x.aya === v.aya)?.text : null);
      if (text) units.push({ id: `tafsir/${key}/${s * 1000 + v.aya}`, text: String(text).replace(/\t/g, " ") });
    }
  }
  const pin = JSON.parse(readFileSync("data/sources/quranpedia.json", "utf8"));
  return { work: `tafsir-${key}`, base: { repo: "Quranpedia", site: pin.site, version: pin.manifest?.version, book: key }, units, sources: versionSources(`tafsir-${key}`) };
}

// ---------------------------------------------------------------- writing

/** The number a unit's id ends with (its place in the work), for the shard it goes in. */
export const unitNo = (id: string) => Number((/\d+/.exec(id.split("/").pop()!) ?? ["0"])[0]);

export function write(kind: string, key: string, r: ReturnType<typeof hadithUnits>) {
  const dir = `apps/site/public/data/agreement/${kind}-${key}`;
  if (!r.sources.length) { console.log(kind, key, "no other source"); return null; }
  if (!r.units.length) { console.log(kind, key, "no units here"); return null; }
  const { units, ...head } = compare(r.units, r.sources);
  // «سجل الثقة» (tools/trust-history.ts): the folder as it stood, and its history, kept across the rewrite.
  const prev = readDir(dir), past = readHist(dir);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const shards = new Map<number, Record<string, UnitOut>>();
  for (const [id, u] of Object.entries(units)) {
    const k = Math.floor(unitNo(id) / SHARD);
    if (!shards.has(k)) shards.set(k, {});
    shards.get(k)![id] = u;
  }
  for (const [k, part] of shards) writeFileSync(`${dir}/${k}.json`, JSON.stringify(part) + "\n");
  const index = { program: PROGRAM, kind, key, work: r.work, base: { label: "النص المعتمد في الموقع", source: r.base }, ...head, shard: SHARD, made: new Date().toISOString().slice(0, 10) };
  writeFileSync(`${dir}/index.json`, JSON.stringify(index, null, 1) + "\n");
  const h = step(prev, { index, shards: Object.fromEntries([...shards].map(([k, p]) => [String(k), p])) } as any, past.hist, past.work);
  writeHist(dir, h.hist, h.work);
  console.log(dir, shards.size, "shards", head.sources.length, "sources", JSON.stringify(head.counts));
  return { kind, key, work: r.work, sources: head.sources.map((s) => s.label), counts: head.counts };
}

const COLLECTIONS = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"];
export function run(kind: string, key: string) {
  NORM = kind === "hadith" ? hadithNorm : kind === "tafsir" ? tafsirNorm : null;
  HEADING = kind === "tafsir" ? tafsirHeading : null;
  SPELLING = kind === "tafsir" ? tafsirSpelling : null;
  PRE = kind === "tafsir" ? tafsirPre : null;
  if (kind === "hadith") return write("hadith", key, hadithUnits(key));
  if (kind === "poem") return write("poem", key, poemUnits(key));
  if (kind === "part") return write("part", key, partUnits(key));
  if (kind === "entry") return write("entry", key, entryUnits(key));
  if (kind === "text") return write("text", key, textUnits(key));
  if (kind === "tafsir") return write("tafsir", key, tafsirUnits(key));
  throw new Error("unknown kind " + kind);
}

if (import.meta.main) {
  const [kind, key] = process.argv.slice(2);
  if (kind === "all") {
    // Every work with another source; a summary for the site (data/agreement/works.json).
    const done: any[] = [];
    const tryRun = (k: string, x: string) => { try { const r = run(k, x); if (r) done.push(r); } catch (e: any) { console.error("fail", k, x, String(e.message).slice(0, 200)); } };
    for (const c of COLLECTIONS) tryRun("hadith", c);
    const hadithPaths = COLLECTIONS.map((c) => String(JSON.parse(readFileSync(`data/hadith/${c}.json`, "utf8")).source.path));
    for (const t of Object.keys(TEXTS)) tryRun("text", t);
    for (const w of Object.keys(VERSIONS)) {
      if (existsSync(`data/openiti/${w}.meter-tasks.json`)) tryRun("poem", w);
      else if (existsSync(`data/citation/${w}.citation-tasks.json`) && !hadithPaths.some((p) => p.includes(w))) tryRun("part", w);
      else if (/\.(Lisan|Mucjam|Qamus|Mukhtar|Sihah|Asas|Misbah|Taj|Jamhara|Muhkam|Muhit)/.test(w)) tryRun("entry", w);
    }
    writeFileSync("apps/site/public/data/agreement/works.json", JSON.stringify(done) + "\n");
    console.log(done.length, "works");
  } else if (!kind || !key) {
    console.error("usage: node tools/agreement.ts <hadith|poem|part|entry|text|tafsir> <key> | all"); process.exit(1);
  } else {
    // One work: its line in the summary is replaced, the others kept.
    const r = run(kind, key), file = "apps/site/public/data/agreement/works.json";
    if (r && existsSync(file)) {
      const all = JSON.parse(readFileSync(file, "utf8")).filter((x: any) => !(x.kind === kind && x.key === key));
      writeFileSync(file, JSON.stringify([...all, r]) + "\n");
    }
  }
}
