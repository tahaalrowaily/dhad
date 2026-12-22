// Project Gutenberg's books by the thousand for the translated shelf (docs/PLAN-more-books.md). tools/shelf-books.ts
// cuts a book; this tool says which books, gives each its Arabic title, and packs them.
//
//   node tools/shelf-many.ts pick --work <dir> --out <books.json> [--titles data/translated/titles/001-arabs.tsv …]
//   node tools/shelf-many.ts build --work <dir> --list <books.json> --release texts-34 --first <pack> --out <dir> [--skip <ids file>]
//     → <dir>/shelf-NNNN.bin (the packs), packs.sql, shelf-NN.sql (500 books each), and the counts
//
// <work> holds what was fetched once: list.csv (tools/shelf-list.ts), rdf.jsonl (Gutenberg's records, one JSON line a
// book), wd-people.json (Arabic names of authors from Wikidata, by Gutenberg's author number), txt/<n>.txt, and
// covers/<n>.jpg (the covers of old editions, 400 wide; not the ones Gutenberg's program draws, and not those a
// volunteer made).
//
// data/translated/titles/*.tsv: number, Arabic title, and a shelf where the catalogue's is wrong. A book comes in only
// with an Arabic title. data/translated/people-ar.tsv: an author's number and Arabic name, before Wikidata's.
// Everyone named in a book's record (author, translator, editor, artist) died by 1955, as the record or Wikidata says.
//
// Values are kept compressed (gzip) one by one, so a page still reads only its own bytes of a pack.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { findWords } from "../packages/core/src/find.ts";
import { PACK_BYTES } from "../packages/core/src/texts.ts";
import { csv } from "./shelf-list.ts";
import { REPO, packsSql } from "./pack-texts.ts";
import { makeBook, sizeOf, type Listed } from "./shelf-books.ts";

/** `src` and `file`: a book that is not Project Gutenberg's (tools/shelf-wikisource.ts), where its text is under <work>. */
export interface Book extends Listed { ar: [string, string]; pop: number; src?: Source; file?: string }
export interface Source { prefix: string; name: string; url: string }
interface Agent { r: string; id: number; n?: string; b?: string | null; d?: string | null }
interface Rec { n: number; t: string; ag: Agent[]; dl: number; marc260?: string | string[]; marc906?: string | string[] }

/** The catalogue's shelves (tools/shelf-list.ts) to the site's. */
const SHELF: Record<string, string> = { nature: "science", physics: "science", psychology: "philosophy", food: "home", customs: "society" };
/** «Carra de Vaux, Bernard» → «Bernard Carra de Vaux»; «Petrie, W. M. Flinders (William Matthew Flinders)» keeps the short form. */
export function personName(n: string): string {
  const s = n.replace(/\s*\([^)]*\)/g, "").replace(/\u200f/g, "").trim(), m = /^([^,]+), (.+)$/.exec(s);
  if (!m) return s;
  // A rank, not a first name: «Marcus Aurelius, Emperor of Rome», «Hammurabi, King of Babylonia».
  if (/^(?:King|Queen|Emperor|Empress|Prince|Princess|Pope|Saint|Bishop|Sultan|Pharaoh)\b/.test(m[2])) return m[1];
  const title = /,? ?(Sir|Lady|Mrs\.|Miss|Dr\.|Baron(?:ess)?|Freiherr von|Graf von|Earl of|Jr\.|graf|vicomte de|comte de|marquis de|duc de)$/i.exec(m[2]);
  const rest = title ? m[2].slice(0, title.index).replace(/,$/, "") : m[2];
  return `${rest.split(",")[0]} ${m[1]}`.replace(/\s+/g, " ").trim();
}
const NOBODY = /^(?:Various|Anonymous|Unknown|Multiple)\b/i;
const years = (a: Agent) => (a.b || a.d ? ` (${a.b ?? ""}–${a.d ?? ""})` : "");
const yearOf = (r: Rec): number | undefined => {
  for (const f of [r.marc906, r.marc260].flat()) { const m = /\b(1[4-9]\d\d)\b/.exec(f ?? ""); if (m && +m[1] <= 1955) return +m[1]; }
};
export const cleanTitle = (t: string) => t.replace(/\s*:?\s*\$[a-z]\s*/g, ": ").replace(/ De Aarde en haar Volken.*$/i, "").replace(/\s+/g, " ").replace(/ ?: ?: ?/g, ": ").replace(/[ :;,]+$/, "").slice(0, 300);

function pick(work: string, files: string[]): Book[] {
  const recs = new Map<number, Rec>(); for (const l of readFileSync(join(work, "rdf.jsonl"), "utf8").split("\n")) if (l) { const r = JSON.parse(l) as Rec; recs.set(r.n, r); }
  const wd = JSON.parse(readFileSync(join(work, "wd-people.json"), "utf8")) as Record<string, { ar?: string; wp?: string; d?: string }>;
  const tsv = (f: string) => readFileSync(f, "utf8").split(/\r?\n/).filter((l) => /^\d+\t/.test(l)).map((l) => l.split("\t"));
  const people = new Map(tsv("data/translated/people-ar.tsv").map((x) => [Number(x[0]), x[1]]));
  const oldPrint = new Map(existsSync("data/translated/old-prints.tsv") ? tsv("data/translated/old-prints.tsv").map((x) => [Number(x[0]), Number(x[1])]) : []);
  const listed = new Map(csv(readFileSync(join(work, "list.csv"), "utf8")).slice(1).filter((r) => r[0]).map((r) => [Number(r[0]), r]));
  const out: Book[] = [], why: Record<string, number> = {}, no = (w: string) => { why[w] = (why[w] ?? 0) + 1; }, seen = new Map<string, number>(), nameless = new Map<number, string>();
  // A person written in full once in a book's record, by number elsewhere.
  const agents = new Map<number, Agent>(); for (const r of recs.values()) for (const a of r.ag) if (a.n) agents.set(a.id, a);
  for (const f of files) for (const [id, title, shelf] of tsv(f)) {
    const n = Number(id), r = recs.get(n), l = listed.get(n);
    if (!r || !l) { no("not in the list of fitting books"); continue; }
    const ag = r.ag.map((a) => ({ ...agents.get(a.id), ...a, ...(a.n ? {} : agents.get(a.id)), r: a.r })).filter((a) => a.n && !NOBODY.test(a.n));
    const died = (a: Agent) => (a.d != null && a.d !== "" ? Number(a.d) : /BCE|cent(?:ury|\.)/.test(a.n ?? "") ? 0 : wd[a.id]?.d ? Number(wd[a.id].d) : a.b && Number(a.b) < 1850 ? 1954 : null);
    // Printed by 1900 (old-prints.tsv: its year, or 0 for a work known to be older) with a death year unknown: taken, as the old Arabic prints are (docs/PLAN-more-books.md, decision 2).
    const old = oldPrint.get(n);
    if (ag.some((a) => died(a) === null) && old === undefined) { no("a death year is not known"); continue; }
    if (ag.some((a) => (died(a) ?? 0) > 1955)) { no("someone died after 1955"); continue; }
    const cr = ag.filter((a) => a.r === "creator"), who = (cr.length ? cr : ag.filter((a) => /^(?:com|edt|aui|trl)$/.test(a.r))).slice(0, 3);
    const ar = who.map((a) => people.get(a.id) ?? wd[a.id]?.wp?.replace(/\s*\([^)]*\)$/, "") ?? wd[a.id]?.ar);
    if (ar.some((x) => !x)) { who.forEach((a, i) => { if (!ar[i]) nameless.set(a.id, a.n!); }); no("an author has no Arabic name yet"); continue; }
    const lang = l[3].split("; ")[0], subject = shelf || (SHELF[l[4]] ?? l[4]);
    // One title by one author in one language comes in once: the copy most people read.
    const key = [title, ar.join(), lang].join("|"), twin = seen.get(key);
    const book: Book = { n, subject, title: cleanTitle(r.t), author: who.map((a) => personName(a.n!) + years(a)).join(", ") || "Anonymous", lang, ar: [title, ar.join(" و") || (r.ag.some((a) => /^(?:Various|Multiple)\b/i.test(a.n ?? "")) ? "مؤلفون مختلفون" : "مجهول المؤلف")], pop: r.dl, ...(old || yearOf(r) ? { year: old || yearOf(r) } : {}) };
    const rest = ag.filter((a) => !who.includes(a)).slice(0, 6).map((a) => personName(a.n!) + years(a)); if (rest.length) book.people = rest;
    if (twin !== undefined) { no("a second copy"); if (out[twin].pop < book.pop) out[twin] = book; continue; }
    seen.set(key, out.length); out.push(book);
  }
  console.error(out.length, "books;", JSON.stringify(why));
  if (nameless.size) console.error("no Arabic name:\n" + [...nameless].map(([i, n]) => `${i}\t${n}`).join("\n"));
  return out;
}

/* ---------------- packing ---------------- */
interface Cut { n: number; error?: string; parts?: Buffer[]; words?: number[]; chapters?: { title: string; from: number }[]; names?: Buffer; cover?: Buffer | null; size?: { w: number; h: number } | null; total?: number; year?: number }
const gz = (v: unknown) => gzipSync(Buffer.from(JSON.stringify(v)), { level: 9 });
/** The year printed on the title page, where the catalogue gives none. */
function printed(raw: string): number | undefined {
  const a = raw.search(/\*\*\* ?START OF/), ls = raw.slice(a, a + 6000).split(/\r?\n/).slice(1, 90);
  for (const l of ls) { const m = /^\s*(?:[A-Za-z.,&:’' -]{0,40}[,. ]\s*)?(1[5-9]\d\d)\.?\s*$/.exec(l); if (m && +m[1] <= 1955) return +m[1]; }
}
function cutBook(work: string, b: Book): Cut {
  try {
    const raw = readFileSync(join(work, b.file ?? join("txt", b.n + ".txt")), "utf8"), m = makeBook(b, raw);
    if (m.words < (b.short ? 60 : 300)) return { n: b.n, error: `under ${b.short ? 60 : 300} words` };
    const cf = join(work, "covers", (b.src ? b.src.prefix + "-" : "") + b.n + ".jpg"), cover = existsSync(cf) && !/cover[^.\n]{0,80}\n?[^.\n]{0,80}(?:created|generated|made|produced|prepared|designed|modified)\s+by\s+(?:the\s+)?(?:transcriber|thiers)/i.test(raw) && !/(?:created|made)\s+(?:a|the)\s+(?:new\s+)?cover/i.test(raw) ? readFileSync(cf) : null;
    return { n: b.n, parts: m.passages.map((p) => gz({ paras: p.paras, kinds: p.kinds })), words: m.passages.map((p) => p.words), chapters: m.chapters, names: gz({ names: m.names, opening: m.passages.slice(0, 3).flatMap((p) => p.paras) }), cover, size: cover ? sizeOf(cover) : null, total: m.words, ...(b.year ? {} : { year: printed(raw) }) };
  } catch (e) { return { n: b.n, error: String((e as Error).message) }; }
}
if (!isMainThread) parentPort!.on("message", (b: Book) => parentPort!.postMessage(cutBook(workerData.work, b)));

const sql = (v: unknown) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const place = (n: number) => ((Math.imul(n, 2654435761) >>> 0) % 1e9) / 1e9;

/** Pack files of bytes: values one after another, each read by its own range. */
export class Bytes {
  packs: { id: number; url: string; bytes: number; sha256: string }[] = []; cur: Buffer[] = []; size = 0;
  dir: string; next: number; tag: string; perRelease: number; made = 0;
  constructor(dir: string, next: number, tag: string, perRelease = 900) { this.dir = dir; this.next = next; this.tag = tag; this.perRelease = perRelease; }
  put(b: Buffer): string {
    if (this.size && this.size + b.length > PACK_BYTES) this.flush();
    const ref = `${this.next}:${this.size}:${b.length}`; this.cur.push(b); this.size += b.length; return ref;
  }
  /** A release holds up to a thousand files: the packs after `perRelease` go to the next one. */
  flush() {
    if (!this.size) return;
    const all = Buffer.concat(this.cur), rel = this.tag.replace(/\d+$/, (d) => String(Number(d) + Math.floor(this.made / this.perRelease))), name = `shelf-${String(this.next).padStart(4, "0")}.bin`;
    mkdirSync(join(this.dir, rel), { recursive: true }); writeFileSync(join(this.dir, rel, name), all);
    this.packs.push({ id: this.next, url: `https://github.com/${REPO}/releases/download/${rel}/${name}`, bytes: all.length, sha256: createHash("sha256").update(all).digest("hex") });
    this.next++; this.made++; this.cur = []; this.size = 0;
  }
}

/** One book's row and its search words. */
export function rowSql(b: Book, source: Source, idx: string, passages: number, words: number, meta: object): string {
  const id = `${source.prefix}-${b.n}`, find = findWords([b.title, b.author.replace(/\([^)]*\)/g, ""), ...b.ar].join(" "));
  const m = { ar: b.ar, ...meta, source: source.name, url: source.url, ...(b.year ? { year: b.year } : {}), ...(b.people?.length ? { people: b.people } : {}) };
  return `INSERT OR IGNORE INTO shelf (id, kind, title, author, lang, subject, meta, idx, passages, words, goal, rnd, pop, find) VALUES (${[id, "translated", b.title, b.author, b.lang, b.subject, JSON.stringify(m), idx, passages, words, 0, place(b.n), b.pop, find.join(" ")].map(sql).join(", ")});\nINSERT OR IGNORE INTO shelf_words (word, book) SELECT value, ${sql(id)} FROM json_each(${sql(JSON.stringify(find))});`;
}

async function build(work: string, list: Book[], out: string, tag: string, first: number) {
  mkdirSync(out, { recursive: true });
  const bytes = new Bytes(out, first, tag), rows: string[] = [], bad: string[] = [], n = Math.max(2, Math.min(10, availableParallelism() - 2));
  let at = 0, passages = 0, words = 0, covers = 0;
  const add = (b: Book, c: Cut) => {
    if (c.error) { bad.push(`${b.src ? b.src.prefix + "-" : ""}${b.n}\t${c.error}`); return; }
    if (c.year) b.year = c.year;
    // No one is named, so there is no death year to count from: only what was printed by 1900.
    if (b.author === "Anonymous" && b.year && b.year > 1900) { bad.push(`${b.src ? b.src.prefix + "-" : ""}${b.n}\tunsigned, printed in ${b.year}`); return; }
    const idx = { at: c.parts!.map((p) => bytes.put(Buffer.from(p))), words: c.words!, chapters: c.chapters!, names: bytes.put(Buffer.from(c.names!)) };
    const cv = c.cover && c.size ? { cover: [c.size.w, c.size.h], cv: bytes.put(Buffer.from(c.cover)) } : {};
    if (c.cover) covers++;
    rows.push(rowSql(b, b.src ?? { prefix: "pg", name: "Project Gutenberg", url: `https://www.gutenberg.org/ebooks/${b.n}` }, bytes.put(gz(idx)), c.parts!.length, c.total!, cv));
    passages += c.parts!.length; words += c.total!;
  };
  // Workers cut; the books are packed in the list's order, so the same list gives the same packs.
  const done = new Map<number, Cut>(); let put = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((ok, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { work } }); let mine = -1;
    const next = () => { if (at >= list.length) { w.terminate().then(() => ok()); return; } mine = at++; w.postMessage(list[mine]); };
    w.on("message", (c: Cut) => { done.set(mine, c); while (done.has(put)) { add(list[put], done.get(put)!); done.delete(put); put++; if (put % 2000 === 0) console.error(put); } next(); });
    w.on("error", fail); next();
  })));
  bytes.flush();
  writeFileSync(join(out, "packs.sql"), packsSql(bytes.packs) + "\n");
  const PER = 500; for (let i = 0; i < rows.length; i += PER) writeFileSync(join(out, `shelf-${String(i / PER + 1).padStart(3, "0")}.sql`), rows.slice(i, i + PER).join("\n") + "\n");
  writeFileSync(join(out, "left-out.tsv"), bad.join("\n") + "\n");
  console.log(`${rows.length} books, ${passages} passages, ${words} words, ${covers} covers, ${bytes.packs.length} packs (${first}–${bytes.next - 1}), ${(bytes.packs.reduce((a, p) => a + p.bytes, 0) / 1e6).toFixed(0)} MB; ${bad.length} left out`);
}

if (import.meta.main && isMainThread) {
  const [cmd, ...args] = process.argv.slice(2), arg = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const work = arg("--work")!;
  if (cmd === "pick") {
    const i = args.indexOf("--titles"), T = "data/translated/titles/", files = i >= 0 ? args.slice(i + 1).filter((x) => x.endsWith(".tsv")) : readdirSync(T).sort().map((f) => T + f);
    writeFileSync(arg("--out")!, JSON.stringify({ books: pick(work, files) }));
  } else if (cmd === "build") {
    const skip = new Set(arg("--skip") ? readFileSync(arg("--skip")!, "utf8").split(/\s+/) : []);
    await build(work, (JSON.parse(readFileSync(arg("--list")!, "utf8")).books as Book[]).filter((b) => !skip.has(String(b.n))), arg("--out")!, arg("--release")!, Number(arg("--first")));
  } else console.error("pick | build: see the top of tools/shelf-many.ts");
}
