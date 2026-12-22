// Foreign books for the translated books section (docs/PLAN-more-books.md): from Project Gutenberg's plain text to
// passages of about 500 words, cut at paragraph ends, with the book's chapters and the names an agent fixes first.
//
//   node tools/shelf-books.ts fetch [--list data/translated/books.json]      → data/cache/gutenberg/<n>.txt (kept)
//   node tools/shelf-books.ts look <n>                                        how one book is cut, to read by eye
//   node tools/shelf-books.ts build --release texts-33 --first <pack> --out <dir>
//     → <dir>/texts-NNNN.jsonl, packs.sql, shelf.sql, and a line for each book
//
// A book's pictures come from Gutenberg's HTML copy of it: `fetch` keeps the page and puts the pictures themselves in
// apps/site/public/pics/pg-<n>/, and `build` says after which paragraph each one stands.
//
// data/translated/books.json says which books: { n, subject, title, author, lang, year?, people: [...] }, taken from
// Gutenberg's own catalogue. Everyone named (authors, translators, editors) died by 1955, the books are of no
// religious class, and the text is out of copyright in the United States as Gutenberg says. Gutenberg's header,
// licence and trademark text are cut off, as its terms ask of whoever spreads the text alone.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Packer, packsSql } from "./pack-texts.ts";
import { formatRef } from "../packages/core/src/texts.ts";
import type { Candidate } from "../packages/core/src/translate.ts";
import type { BookIndex } from "../apps/api/src/shelf.ts";

export interface Listed { /** a children's story: nothing before it or after it to trim */ short?: true; n: number; subject: string; title: string; author: string; lang: string; year?: number; people?: string[]; goal?: boolean; /** Text before this line is front matter. */ from?: string; /** Text from this line on is back matter. */ to?: string; /** Its title and author in Arabic. */ ar?: [string, string] }
export interface Para { t: string; k: "p" | "h" | "v"; top?: boolean }
/** A picture of the book: its file, its size, and the paragraph of the passage it follows (0: before the first). */
export interface Pic { at: number; f: string; w: number; h: number }
export interface Passage { paras: string[]; kinds: string; words: number; chapter: number; pics?: Pic[] }

export const PASSAGE_WORDS = 500;
const CACHE = "data/cache/gutenberg";
/** Words; in a script written without spaces, two characters stand for a word. */
const HAN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
export const wc = (s: string) => { const h = (s.match(HAN) ?? []).length; return h * 5 > s.length ? Math.ceil(h / 2) : s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length; };

/** The book's own text: without Gutenberg's header and licence, its producers' notes and its picture captions. */
export function bookText(raw: string): string {
  const s = raw.replace(/^[\uFEFF\s]+/, "").replace(/\r\n?/g, "\n");
  const a = /^\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG.*(?:\n(?!\n).*)*$/im.exec(s), b = /^\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG/im.exec(s);
  if (!a || !b) throw new Error("no Gutenberg start or end line");
  return s.slice(a.index + a[0].length, b.index)
    .replace(/^\s*(?:This (?:e-?text|e-?book|file) was )?(?:Produced|Prepared|Transcribed|Scanned) by [\s\S]*?\n\n/im, "\n")
    .replace(/\[Transcriber['’]s notes?:?[\s\S]*?\]\s*\n/gi, "\n")
    // A picture leaves its own space: what stood on both sides of it is one blank line apart, not a chapter apart.
    .replace(/\n*[ \t]*\[(?:Illustration|Frontispiece)[^\][]*(?:\[[^\]]*\][^\][]*)*\][ \t]*\n*/gi, "\n\n")
    .replace(/\n[\s|]*(?:Transcriber['’]s notes?|Nota del trascrittore|Notes? (?:du|de) transcript\w+)\b[\s\S]{0,6000}$/i, "\n")
    .replace(/\n\s*End of (?:the )?Project Gutenberg[\s\S]*$/i, "\n");
}

const HEAD = /^(?:chapter|part|book|act|scene|section|lecture|letter|canto|stave|epilogue|prologue|preface|introduction|conclusion|appendix|chapitre|livre|partie|préface|kapitel|erstes|zweites|buch|capítulo|capitolo|[ivxlc]+\.?$|\d+\.?$)\b/i;
/** Blocks of lines between blank lines: a heading, a paragraph (its lines joined), or verse (its lines kept). */
export function paragraphs(text: string): Para[] {
  const out: Para[] = [];
  for (const m of text.matchAll(/(\n*)((?:[^\n]*\S[^\n]*(?:\n|$))+)/g)) {
    const gap = (m[1].match(/\n/g) ?? []).length, lines = m[2].split("\n").map((l) => l.trimEnd()).filter(Boolean);
    const clean = (s: string) => s.replace(/(?<![\p{L}\p{N}])_([^_]+)_(?![\p{L}\p{N}])/gu, "$1").replace(/_/g, "").replace(/=([^=\n]+)=/g, "$1").replace(/--+/g, "—").replace(/[ \t]+/g, " ").trim();
    // tools/shelf-wikisource.ts marks verse and headings, which capitals do not show in every script. The line before has taken one of the four line ends.
    if (lines[0].startsWith("\u2064")) { out.push({ t: clean(lines.join(" ").replace(/[\u2063\u2064]/g, "")), k: "h", top: gap >= 3 }); continue; }
    if (lines.every((l) => l.startsWith("\u2063"))) { out.push({ t: lines.map((l) => clean(l.slice(1))).join("\n"), k: "v" }); continue; }
    for (let i = 0; i < lines.length; i++) lines[i] = lines[i].replace(/[\u2063\u2064]/g, "");
    const joined = clean(lines.join(" "));
    if (!/[\p{L}\p{N}]/u.test(joined)) continue; // a row of stars between scenes, the edge of a box
    const short = joined.length <= 110 && lines.length <= 3, upper = /\p{Lu}/u.test(joined) && !/\p{Ll}/u.test(joined.replace(/\b(?:and|of|the|to|in)\b/g, ""));
    if (short && (gap >= 4 && !/[.,;:!?…—-]["'”’)]*$/.test(joined) || HEAD.test(joined) && (upper || gap >= 3) || upper && gap >= 3 && wc(joined) <= 14)) { out.push({ t: joined, k: "h", top: gap >= 4 || HEAD.test(joined) }); continue; }
    // A table keeps its lines too, its columns marked.
    if (lines.length >= 3 && lines.filter((l) => /\S {3,}\S|\S\s*\|\s*\S/.test(l)).length >= lines.length * 0.6) { out.push({ t: lines.filter((l) => /[\p{L}\p{N}]/u.test(l)).map((l) => clean(l.trim().replace(/^\||\|$/g, "").replace(/ {3,}|\s*\|\s*/g, " | "))).join("\n"), k: "v" }); continue; }
    // Verse: several lines, set in from the margin or all well short of a full line.
    const indent = lines.every((l) => /^\s{2,}/.test(l)), longest = Math.max(...lines.map((l) => l.trim().length));
    const starts = lines.filter((l) => /^[\s"'“‘«(\[_—-]*\p{Lu}/u.test(l)).length; // a line of verse opens with a capital
    if (lines.length >= 2 && starts >= lines.length * 0.8 && (indent && longest <= 64 || longest <= 48 && lines.length >= 3)) { out.push({ t: lines.map(clean).join("\n"), k: "v" }); continue; }
    out.push({ t: joined, k: "p" });
  }
  return out;
}

/** A paragraph far longer than a passage is cut at sentence ends. */
function split(p: Para): Para[] {
  if (p.k !== "p" || wc(p.t) <= PASSAGE_WORDS * 1.3) return [p];
  const out: Para[] = [];
  let cur = "";
  for (const s of p.t.match(/[^.!?。！？]+(?:[.!?。！？]+["'”’」』)\]]*\s*|$)/g) ?? [p.t]) {
    if (cur && wc(cur) + wc(s) > PASSAGE_WORDS * 0.8) { out.push({ ...p, t: cur.trim() }); cur = ""; }
    cur += s;
  }
  if (cur.trim()) out.push({ ...p, t: cur.trim() });
  return out;
}

const HEADY = /^(?:\d+|[ivxlc]+)\b|chapter|kapitel|chapitre|cap[ií]tulo|hoofdstuk|luku|book|act|preface|introduction|foreword|prologue|pr[ée]face|vorwort|einleitung|prefazione|pr[óo]logo|voorrede|inleiding|canto|part\b/i;
/** Text a reader came for: a paragraph of sentences, or a stanza. Not a line of contents, a title page or an index. */
function real(p: Para): boolean {
  if (p.k === "h") return false;
  if (p.k === "v") { const l = p.t.split("\n"); return l.length >= 4 && l.filter((x) => /\d\s*$|^\s*(?:chapter|chap\.|[ivxlc]+\.)\s/i.test(x)).length < l.length * 0.4; }
  return wc(p.t) >= 25 && (p.t.match(/\bchap(?:ter|itre|\.)/gi) ?? []).length < 4 && !/\.{4}|(?:\. ){4}|[\s,]\d{1,3}$/.test(p.t) && (p.t.match(/—/g) ?? []).length < Math.max(4, wc(p.t) / 12) && /\p{Ll}/u.test(p.t);
}
/** Cuts what stands before the text (title page, list of chapters) and after it (index, publisher's lists). */
export function trim(paras: Para[]): Para[] {
  // An open-licence book opens with its licence notice (tools/shelf-open.ts), which always stays.
  if (paras[0]?.t === "About this text") return [...paras.slice(0, 2), ...trim(paras.slice(2))];
  // The volunteers' own notes about their copy, first or last.
  const NOTE = /^\W*(?:e?text )?(?:transcriber|transcription|anmerkungen? zur transkription|notes? (?:du|de la|sur la|de) transcri|note al testo|nota d\w* (?:trascri|transcri)|opmerkingen van de bewerker|etext editor|(?:the following )?typographical errors|list of corrections)/i;
  const n0 = paras.slice(0, 12).findIndex((p) => NOTE.test(p.t));
  if (n0 >= 0) { const next = paras.slice(n0 + 1, n0 + 40).findIndex((p) => p.k === "h"); if (next >= 0) paras = paras.slice(n0 + 1 + next); }
  const n1 = paras.findIndex((p, i) => i > paras.length * 0.93 && NOTE.test(p.t));
  if (n1 > 0) paras = paras.slice(0, n1);
  let a = -1;
  for (let i = 0; i < paras.length * 0.5 && a < 0; i++) if (real(paras[i]) && paras.slice(i, i + 7).filter(real).length >= Math.min(3, paras.length - i)) a = i;
  if (a < 0) a = 0;
  // Its heading stands just before it.
  for (let k = 0; k < 5 && a > 0; k++) { const p = paras[a - 1]; if (p.k !== "h" && (wc(p.t) > 14 || paras[a - 2]?.k !== "h") || /^(?:contents|table des mati[èe]res|inhalt|[íi]ndice|inhoud|illustrations|sis[äa]llys)/i.test(p.t)) break; a--; if (p.k === "h" && HEADY.test(p.t)) { if (a > 0 && paras[a - 1].k === "h" && HEADY.test(paras[a - 1].t)) a--; break; } }
  let z = paras.length;
  for (let i = Math.floor(paras.length * 0.6); i < z; i++) {
    const t = paras[i].t;
    if (wc(t) > 8) continue;
    const rest = paras.slice(i + 1), lines = rest.flatMap((p) => p.t.split("\n")), listed = lines.filter((l) => l.length < 200 && /\d[\d,;.\s–—-]*$|, \d+/.test(l)).length;
    if (/^(?:general |alphabetical |analytical )?index\b|^(?:register|sachregister|namenregister|table des mati[èe]res|table alphab[ée]tique|inhalt(?:sverzeichnis)?|[íi]ndice|contents)\b/i.test(t) && rest.length && listed >= lines.length * 0.4) { z = i; break; }
    if (i > paras.length * 0.9 && /^(?:the end|end|finis|fin|ende|fine|einde|loppu|fim|slut)[\s.!]*$/i.test(t)) { z = rest.some((p) => /^(?:foot)?notes?\b|anmerkungen|noten/i.test(p.t)) ? z : i; break; }
  }
  // Too little left: the book is not of the usual shape, and is kept whole.
  const out = paras.slice(a, z), all = paras.reduce((n, p) => n + wc(p.t), 0), kept = out.reduce((n, p) => n + wc(p.t), 0);
  return kept < all * 0.6 ? paras : out;
}

export function cut(paras: Para[], title: string): { passages: Passage[]; chapters: { title: string; from: number }[] } {
  const passages: Passage[] = [], chapters: { title: string; from: number }[] = [];
  let cur: Para[] = [], words = 0;
  const flush = () => {
    if (!cur.length) return;
    // A scrap left at the end of a chapter joins the passage before it.
    const last = passages.at(-1);
    if (words < 120 && last && last.chapter === chapters.length - 1 && cur[0].k !== "h") { last.paras.push(...cur.map((p) => p.t)); last.kinds += cur.map((p) => p.k).join(""); last.words += words; }
    else passages.push({ paras: cur.map((p) => p.t), kinds: cur.map((p) => p.k).join(""), words, chapter: chapters.length - 1 });
    cur = []; words = 0;
  };
  let prevHead = false;
  for (const p of paras.flatMap(split)) {
    const w = wc(p.t), capitals = w <= 8 && !/\p{Ll}/u.test(p.t) && /\p{Lu}/u.test(p.t);
    if (prevHead && p.k !== "v" && capitals && !/,$/.test(p.t)) { p.k = "h"; p.top = true; }
    const opens = p.k === "h" && p.top;
    // «CHAPTER I» and the chapter's name under it, or a title page of a few words before the first chapter.
    if (opens && (prevHead || chapters.length && words < 50 && passages.length + 1 === chapters.at(-1)!.from)) { if (!chapters.at(-1)!.title.includes(p.t)) chapters.at(-1)!.title += /^(?:the|la|le|il)$/i.test(chapters.at(-1)!.title) ? " " + p.t : ": " + p.t; }
    else if (opens || !chapters.length) { flush(); chapters.push({ title: opens ? p.t : title, from: passages.length + 1 }); }
    else if (words >= 60 && words + w > PASSAGE_WORDS * 1.2 || words >= PASSAGE_WORDS * (p.k === "v" ? 1.4 : 1)) flush();
    prevHead = !!opens;
    cur.push(p); words += w;
  }
  flush();
  return { passages, chapters: chapters.map((c, i) => ({ ...c, title: c.title.replace(/[.,;](?=: |$)/g, "").slice(0, 160), from: Math.min(c.from, passages.length) })).filter((c, i, a) => i === a.length - 1 || a[i + 1].from > c.from) };
}

const STOP = new Set("I,The,A,An,And,But,He,She,It,They,We,You,In,On,At,Of,To,For,From,With,That,This,There,Then,When,What,Who,Why,How,If,As,So,No,Not,Yes,Oh,Ah,Well,Now,My,His,Her,Our,Your,Their,God,Lord,Sir,Mr,Mrs,Miss,Dr,St,Chapter,Part,Book,Act,Scene,Le,La,Les,Un,Une,Il,Elle,Ils,Et,Mais,Je,Vous,Nous,Dieu,Monsieur,Madame,January,February,March,April,May,June,July,August,September,October,November,December,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday,Did,Give,Where,Let,Is,Are,Was,Will,Would,Could,Shall,Should,Can,Do,Does,Have,Has,One,Two,Three,Come,Go,Look,See,Tell,All,After,Before,Page,Fig,Hist,Cap,Vol,Ibid".split(","));
/** Names the book uses more than once: capitals inside a sentence, joined when they stand together. */
export function names(paras: Para[], lang: string): Candidate[] {
  const found = new Map<string, { count: number; example: string }>();
  if (lang === "de") return []; // every German noun has a capital: the agent lists the names itself
  for (const p of paras) {
    if (p.k === "h") continue;
    const lower = new Set((p.t.match(/(?<![\p{L}])\p{Ll}[\p{L}'’-]*/gu) ?? []).map((w) => w.toLowerCase()));
    for (const m of p.t.matchAll(/(?<=[\p{L},;:] ["“'‘(]?|[—(])\p{Lu}[\p{L}’'-]*\p{Ll}[\p{L}]*(?: (?:of |the |de |du |van |von |al-)?\p{Lu}[\p{L}’'-]*\p{Ll}[\p{L}]*)*/gu)) {
      const s = m[0].replace(/['’]s?$/, "").replace(/^(?:The|A|An|Le|La|Les) /, "");
      if (s.length < 3 || STOP.has(s) || /^\p{L}+['’](?:ll|m|ve|d|re|t|s)$/u.test(s) || lower.has(s.toLowerCase())) continue;
      const f = found.get(s) ?? { count: 0, example: "" };
      f.count++;
      if (!f.example) { const at = m.index!; f.example = p.t.slice(Math.max(0, at - 80), at + s.length + 80).trim(); }
      found.set(s, f);
    }
  }
  return [...found].filter(([, f]) => f.count >= 2).sort((a, b) => b[1].count - a[1].count).slice(0, 80).map(([src, f]) => ({ src, ...f }));
}

const PICS = "apps/site/public/pics";
const letters = (s: string) => s.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
const plain = (html: string) => html.replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&(?:amp|lt|gt|quot|nbsp|[lr][sd]quo|[mn]dash);/g, " ").replace(/&(\p{L})(?:acute|grave|circ|uml|cedil|tilde);/gu, "$1");

/** Width and height of a PNG, GIF or JPEG, read from the file itself. */
export function sizeOf(b: Uint8Array): { w: number; h: number } | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] === 0x89 && b[1] === 0x50) return { w: v.getUint32(16), h: v.getUint32(20) };
  if (b[0] === 0x47 && b[1] === 0x49) return { w: v.getUint16(6, true), h: v.getUint16(8, true) };
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: v.getUint16(i + 5), w: v.getUint16(i + 7) };
    i += 2 + v.getUint16(i + 2);
  }
  return null;
}

/** Where the pictures of the HTML copy stand among the paragraphs: by the words just after each, or just before it. */
export function placePictures(html: string, paras: string[]): { src: string; after: number }[] {
  const ends: number[] = []; let all = "";
  for (const p of paras) { all += letters(p); ends.push(all.length); }
  const parts = html.split(/(<img\b[^>]*>)/i), out: { src: string; after: number }[] = [];
  let from = 0;
  for (let i = 1; i < parts.length; i += 2) {
    const src = /\bsrc="([^"]+)"/i.exec(parts[i])?.[1];
    if (!src) continue;
    const text = (a: number, z: number) => letters(plain(parts.slice(a, z).filter((x) => !/^<img/i.test(x)).join(" ")));
    const next = text(i + 1, i + 8).slice(0, 48), prev = text(Math.max(0, i - 8), i).slice(-48);
    let at = next.length >= 24 ? all.indexOf(next, from) : -1;
    if (at < 0 && prev.length >= 24) { const j = all.indexOf(prev, Math.max(0, from - 48)); if (j >= 0) at = j + prev.length; }
    if (at < 0) continue; // a cover or an ornament outside the text kept
    from = at;
    // In the middle of a paragraph the picture waits for its end.
    out.push({ src, after: at === 0 ? 0 : ends.findIndex((e) => e >= at) + 1 });
  }
  return out;
}

/** The book's pictures, given to its passages. Capitals drawn as pictures and small ornaments are left out. */
export function withPictures(n: number, passages: Passage[]): number {
  const page = join(CACHE, `${n}.html`);
  if (!existsSync(page)) return 0;
  const starts: number[] = []; let k = 0, count = 0;
  for (const p of passages) { starts.push(k); k += p.paras.length; }
  for (const { src, after } of placePictures(readFileSync(page, "utf8"), passages.flatMap((p) => p.paras))) {
    const f = src.replace(/^.*\//, ""), file = join(PICS, `pg-${n}`, f);
    const s = existsSync(file) ? sizeOf(readFileSync(file)) : null;
    if (!s || Math.max(s.w, s.h) < 170) continue;
    let i = starts.findLastIndex((x) => x < after); if (i < 0) i = 0;
    (passages[i].pics ??= []).push({ at: after - starts[i], f, ...s }); count++;
  }
  return count;
}

export function makeBook(b: Listed, raw: string) {
  let text = bookText(raw);
  if (b.from) { const i = text.indexOf("\n" + b.from); if (i < 0) throw new Error(`${b.n}: no line «${b.from}»`); text = "\n\n\n\n" + text.slice(i + 1); }
  if (b.to) { const i = text.indexOf("\n" + b.to); if (i < 0) throw new Error(`${b.n}: no line «${b.to}»`); text = text.slice(0, i + 1); }
  const whole = paragraphs(text), paras = b.from || b.to || b.short ? whole : trim(whole), { passages, chapters } = cut(paras, b.title);
  return { paras, passages, chapters: chapters.length > 1 ? chapters : [{ title: b.title, from: 1 }], names: names(paras, b.lang), words: passages.reduce((a, p) => a + p.words, 0) };
}

const load = (args: string[]) => JSON.parse(readFileSync(args.includes("--list") ? args[args.indexOf("--list") + 1] : "data/translated/books.json", "utf8")).books as Listed[];
const sql = (v: unknown) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
/** The same book gets the same place in the random order every time. */
const place = (n: number) => ((Math.imul(n, 2654435761) >>> 0) % 1e9) / 1e9;

async function main() {
  const [cmd, ...args] = process.argv.slice(2), arg = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  const file = (n: number) => join(CACHE, `${n}.txt`);
  if (cmd === "fetch") {
    mkdirSync(CACHE, { recursive: true });
    for (const b of load(args)) {
      if (existsSync(file(b.n))) continue;
      // One at a time with a pause, as Gutenberg asks; a long list goes through one of its mirrors (--from <base>).
      const url = `${arg("--from") ?? "https://www.gutenberg.org/cache/epub"}/${b.n}/pg${b.n}.txt`, res = await fetch(url, { headers: { "user-agent": "dhad-books" } });
      if (!res.ok) { console.error(`${b.n}: ${res.status}`); continue; }
      writeFileSync(file(b.n), await res.text());
      console.log(`${b.n} ${b.title}`);
      await new Promise((r) => setTimeout(r, 2500));
    }
    for (const b of load(args)) {
      const base = `${arg("--from") ?? "https://www.gutenberg.org/cache/epub"}/${b.n}/`, page = join(CACHE, `${b.n}.html`), dir = join(PICS, `pg-${b.n}`);
      if (!existsSync(page)) { const r = await fetch(`${base}pg${b.n}-images.html`, { headers: { "user-agent": "dhad-books" } }); if (!r.ok) continue; writeFileSync(page, await r.text()); await new Promise((r) => setTimeout(r, 2500)); }
      const m = makeBook(b, readFileSync(file(b.n), "utf8"));
      for (const { src } of placePictures(readFileSync(page, "utf8"), m.passages.flatMap((p) => p.paras))) {
        const f = src.replace(/^.*\//, "");
        if (!/^images\/[\w.-]+\.(?:png|jpe?g|gif)$/i.test(src) || existsSync(join(dir, f))) continue;
        const r = await fetch(base + src, { headers: { "user-agent": "dhad-books" } });
        if (r.ok) { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, f), new Uint8Array(await r.arrayBuffer())); }
        await new Promise((r) => setTimeout(r, 700));
      }
    }
    return;
  }
  if (cmd === "look") {
    const b = load(args).find((x) => x.n === Number(args[0]))!, m = makeBook(b, readFileSync(file(b.n), "utf8"));
    console.log(`${b.title}: ${m.words} words, ${m.passages.length} passages of ${m.passages.map((p) => p.words).join(" ")}`);
    console.log("chapters:", m.chapters.map((c) => `${c.from} ${c.title}`).join(" | "));
    console.log("names:", m.names.map((n) => `${n.src} ${n.count}`).join(", "));
    const show = args.includes("--all") ? m.passages : [m.passages[0], m.passages.at(-1)!];
    for (const p of show) console.log("\n— " + p.kinds + "\n" + p.paras.map((t) => (args.includes("--all") ? t : t.slice(0, 220))).join("\n¶ "));
    return;
  }
  if (cmd === "build") {
    const out = arg("--out")!, tag = arg("--release")!;
    mkdirSync(out, { recursive: true });
    const packer = new Packer(out, Number(arg("--first"))), put = (v: unknown) => formatRef(packer.put(JSON.stringify(v))), rows: string[] = [];
    for (const b of load(args)) {
      const m = makeBook(b, readFileSync(file(b.n), "utf8")), pics = withPictures(b.n, m.passages);
      const idx: BookIndex = {
        at: m.passages.map((p) => put({ paras: p.paras, kinds: p.kinds, ...(p.pics ? { pics: p.pics } : {}) })), words: m.passages.map((p) => p.words),
        chapters: m.chapters, names: put({ names: m.names, opening: m.passages.slice(0, 3).flatMap((p) => p.paras) }),
      };
      // The cover or title page of an old edition, kept by hand: apps/site/public/pics/pg-<n>/cover.jpg. Not the one
      // Project Gutenberg's program draws for a book that has none: the page draws its own card for those.
      const cf = `apps/site/public/pics/pg-${b.n}/cover.jpg`, cs = existsSync(cf) ? sizeOf(readFileSync(cf)) : null;
      const meta = { ...(b.ar ? { ar: b.ar } : {}), ...(cs ? { cover: [cs.w, cs.h] } : {}), source: "Project Gutenberg", url: `https://www.gutenberg.org/ebooks/${b.n}`, ...(b.year ? { year: b.year } : {}), ...(b.people?.length ? { people: b.people } : {}) };
      rows.push(`INSERT OR IGNORE INTO shelf (id, kind, title, author, lang, subject, meta, idx, passages, words, goal, rnd) VALUES (${[`pg-${b.n}`, "translated", b.title, b.author, b.lang, b.subject, JSON.stringify(meta), put(idx), m.passages.length, m.words, b.goal ? 1 : 0, place(b.n)].map(sql).join(", ")});`);
      console.log(`pg-${b.n} ${b.title}: ${m.words} words, ${m.passages.length} passages, ${m.chapters.length} chapters, ${m.names.length} names, ${pics} pictures`);
    }
    const packs = packer.manifest(tag);
    writeFileSync(join(out, "packs.sql"), packsSql(packs) + "\n");
    writeFileSync(join(out, "shelf.sql"), rows.join("\n") + "\n");
    console.log(`${rows.length} books, ${packs.length} packs`);
    return;
  }
  console.error("fetch | look <n> | build: see the top of tools/shelf-books.ts");
}
if (import.meta.main) main().catch((e) => { console.error(e); process.exit(1); });
