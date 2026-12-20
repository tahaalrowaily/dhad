// The free Arabic books of the Hindawi Foundation, from «The Arabic E-Book Corpus» (University of Gothenburg,
// doi.org/10.5878/7rbh-gy93, CC BY 4.0): corpus-html.zip, one page a book. Each book's own page states its rights:
// the old text is called public domain, and CC BY 4.0 covers Hindawi's design, its cover and, where the page says so, its
// translation. So the licence does not open a text whose author is still in copyright: data/openiti/hindawi.json says which
// are taken: the author, and an older translator, died by 1375 AH (1956); no work the site has.
//   node tools/hindawi.ts cut --html <dir of the pages>   → data/openiti/<id>.meter-tasks.json, data/citation/<id>.citation-tasks.json
//   node tools/hindawi.ts seed --out <dir>                → <dir>/hw-NNN.json, for tools/pack-texts.ts
//   node tools/hindawi.ts names                           → their names in the site's lists
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RefIndex, words } from "../packages/core/src/index.ts";
import { loadPoems, loadQuran, makeCitationTasks } from "./citation-tasks.ts";
import { makeTasks } from "./openiti-meter-tasks.ts";
import { bookTasks, names, poemTasks, fold } from "./wikisource-ar.ts";

export const LIST = "data/openiti/hindawi.json", LICENSE = "CC BY 4.0", NAME = "مؤسسة هنداوي", TAG = "HindawiCC", DATA = "arabic-ebook-corpus@1";
/** `out`: why a book is not taken. */
export interface Book { n: number; id: string; title: string; author: string; genre: string; out?: string }
const ENTITY: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", laquo: "«", raquo: "»" };
const plain = (s: string) => s.replace(/<[^>]*>/g, "").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&(\w+);/g, (m, e) => ENTITY[e] ?? m)
  .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u00ad]/g, "").replace(/ﻫ/g, "هـ").replace(/\s+/g, " ").trim();

/** Cuts whole <div class="…">…</div> blocks out, with what is nested in them; `put` gives what stands in their place. */
export function blocks(html: string, open: RegExp, put: (inner: string) => string): string {
  let out = "", at = 0;
  for (;;) {
    const m = open.exec(html.slice(at));
    if (!m) return out + html.slice(at);
    const from = at + m.index, body = from + m[0].length, tag = /<\/?div\b[^>]*>/g;
    let depth = 1, end = html.length, next = html.length;
    tag.lastIndex = body;
    for (let t; depth && (t = tag.exec(html)); ) if (t[0][1] === "/") { if (!--depth) { end = t.index; next = tag.lastIndex; } } else if (!t[0].endsWith("/>")) depth++;
    out += html.slice(at, from) + put(html.slice(body, end)); at = next;
  }
}

/** The verses of a poem's block: two halves to a row where the page sets them so, otherwise a line to a row. */
function poem(inner: string): string {
  const rows: string[] = [];
  for (const m of inner.matchAll(/<div[^>]*>\s*<div[^>]*>([\s\S]*?)<\/div>\s*<div[^>]*>([\s\S]*?)<\/div>\s*<\/div>|<div[^>]*>([^<]*(?:<(?!\/?div)[^<]*)*)<\/div>/g)) {
    const a = plain(m[1] ?? m[3] ?? ""), b = plain(m[2] ?? "");
    if (fold(a) && fold(b)) rows.push(`# ${a} %~% ${b}`); else if (fold(a + b)) rows.push(`# ${a || b}`);
  }
  return "\n\u0001" + rows.join("\n\u0001") + "\n";
}

/** A book's page as paragraphs («# …»), headings («### | …») and verses («# … %~% …»); its cover, rights page and notes left out. */
export function paragraphs(html: string): string[] {
  let x = html.slice(html.search(/<body[^>]*>/)).replace(/<header[\s\S]*?<\/header>/, "").replace(/<section class="title center fp">[\s\S]*?<\/section>/g, "");
  x = blocks(x, /<div class="copyright">/, () => "");
  x = blocks(x, /<div class="footnote(?:_line)?">/, () => "");
  x = blocks(x, /<div class="(?:mediaobject|caption-text|svg|logos|hindawilogo)[^"]*">/, () => "");
  x = blocks(x, /<div class="poetry_container[^"]*">/, poem);
  x = x.replace(/<h\d class="drafts">[\s\S]*?<\/h\d>/g, "").replace(/<sup>[\s\S]*?<\/sup>/g, "").replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, (m) => /^[\s\d٠-٩()*]*$/.test(plain(m)) ? "" : m)
    .replace(/<table[\s\S]*?<\/table>/g, (t) => t.replace(/<\/?(?:p|div)[^>]*>/g, " ").replace(/<\/t[dh]>/g, " ، ").replace(/<\/tr>/g, "\u0002"))
    .replace(/<p>\s*<span class="ordered_list_number">([\s\S]*?)<\/span>\s*<\/p>\s*<p>/g, "<p>$1 ")
    .replace(/<h\d[^>]*>([\s\S]*?)<\/h\d>/g, (_, h: string) => `\u0002### | ${plain(h)}\u0002`)
    .replace(/<\/(?:p|div|li|section|blockquote)>|<(?:p|div|li|ul|ol|section|blockquote)\b[^>]*>/g, "\u0002").replace(/<br\s*\/?>/g, "\u0002");
  const out: string[] = [];
  for (const part of x.split("\u0002")) for (const [i, row] of part.split(/\n\u0001/).entries()) {
    const verse = i > 0, cut = verse ? row.indexOf("\n") : -1;
    for (const [s, v] of cut < 0 ? [[row, verse] as const] : [[row.slice(0, cut), true] as const, [row.slice(cut), false] as const]) {
      const t = plain(s).replace(/(?: ،)+$/, "").replace(/( ،){2,}/g, " ،");
      if (!/[ء-ي]/.test(t) || t === "### | هوامش") continue;
      out.push(v || t.startsWith("### | ") ? t : `# ${t}`);
    }
  }
  return out.filter((t, i) => t !== out[i - 1]);
}
/** A book of verse: most of its words stand in verses of two halves. */
export function ofVerse(rows: string[]): boolean {
  const n = (r: string[]) => r.reduce((m, x) => m + words(x).length, 0);
  return n(rows.filter((r) => r.includes("%~%"))) > 0.6 * n(rows);
}
const url = (n: number) => `https://www.hindawi.org/books/${n}/`;

function cut(dir: string) {
  const index = new RefIndex([...loadQuran("data/references/quran-simple-clean.txt"), ...loadPoems("data/openiti")]), chosen: any[] = [];
  let verses = 0;
  for (const b of JSON.parse(readFileSync(LIST, "utf8")) as Book[]) {
    if (b.out) continue;
    const rows = paragraphs(readFileSync(join(dir, `${String(b.n).padStart(8, "0")}.html`), "utf8")), base = `${b.id}.${TAG}`, n = words(rows.join("\n")).length, about = { name: NAME, url: url(b.n), license: LICENSE };
    if (n < 800) { console.error(`too short: ${b.title} (${n} words)`); continue; }
    if (b.genre === "poetry" && ofVerse(rows)) {
      const d = makeTasks(rows.join("\n") + "\n", { repo: NAME, commit: "", path: base, poet: b.author, title: b.title, license: LICENSE, chunk: 10 }) as { tasks: any[]; quotes: any[] };
      if (d.tasks.length > 3) {
        for (const t of d.tasks) t.source = about;
        for (const q of d.quotes) q.source = `${b.title}، ${b.author} (${NAME}، ${LICENSE})`;
        writeFileSync(join("data/openiti", `${base}.meter-tasks.json`), JSON.stringify({ data_version: DATA, tasks: d.tasks, quotes: d.quotes }, null, 1));
        chosen.push({ book: b.id, title: b.title, author: b.author, words: n, parts: d.tasks.length, genre: "poetry", url: about.url, kind: "diwan" }); verses += d.quotes.length;
        continue;
      }
    }
    const d = makeCitationTasks(rows.join("\n") + "\n", index, { repo: NAME, commit: "", path: base, title: b.title, author: b.author, license: LICENSE, words: 3000 });
    for (const t of d.tasks) t.source = { ...about, range: t.source.range } as any;
    writeFileSync(join("data/citation", `${base}.citation-tasks.json`), JSON.stringify({ data_version: DATA, tasks: d.tasks }));
    chosen.push({ book: b.id, title: b.title, author: b.author, words: n, parts: d.tasks.length, genre: b.genre, url: about.url });
  }
  writeFileSync("data/citation/hindawi.json", "[\n" + chosen.map((c) => " " + JSON.stringify(c)).join(",\n") + "\n]\n");
  const of = (k: boolean) => chosen.filter((c) => (c.kind === "diwan") === k), sum = (l: any[], k: string) => l.reduce((n, c) => n + c[k], 0);
  console.error(`${of(false).length} books, ${sum(of(false), "parts")} parts, ${sum(of(false), "words")} words; ${of(true).length} diwans, ${verses} lines, ${sum(of(true), "parts")} parts`);
}

if (import.meta.main) {
  const a = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; }, what = process.argv[2];
  if (what === "cut") cut(a("--html")!);
  else if (what === "seed") {
    const out = a("--out")!;
    mkdirSync(out, { recursive: true });
    let n = 0, file = 0, tasks: any[] = [], quotes: any[] = [];
    const flush = () => { if (tasks.length) writeFileSync(join(out, `hw-${String(file++).padStart(3, "0")}.json`), JSON.stringify({ data_version: DATA, tasks, quotes })); n += tasks.length; tasks = []; quotes = []; };
    for (const [d, make, most] of [["data/openiti", poemTasks, 8000], ["data/citation", bookTasks, 3000]] as const) {
      for (const f of existsSync(d) ? readdirSync(d).filter((f) => f.includes(`.${TAG}.`)).sort() : []) { const x = JSON.parse(readFileSync(join(d, f), "utf8")); for (const t of x.tasks) { tasks.push(...make(t)); if (tasks.length > most) flush(); } quotes.push(...(x.quotes ?? [])); }
      flush();
    }
    console.error(`${n} tasks in ${file} files`);
  } else if (what === "names") {
    const all = JSON.parse(readFileSync("data/citation/hindawi.json", "utf8")) as any[];
    names(TAG, all.filter((b) => b.kind !== "diwan"), all.filter((b) => b.kind === "diwan").map((b) => [b.book.split(".")[0], b.author]));
  } else { console.error("usage: see the top of tools/hindawi.ts"); process.exit(1); }
}
