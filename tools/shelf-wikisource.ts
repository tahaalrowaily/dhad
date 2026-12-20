// Books of the Wikisource libraries for the translated books section (docs/PLAN-more-books.md, step 3): from a
// library's monthly dump to plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's books.
//
//   node tools/shelf-wikisource.ts works <lang> --work <dir> [--min 2500]   → <dir>/<lang>-works.json
//   node tools/shelf-wikisource.ts text <lang> --work <dir> --ids <file>    → <dir>/txt/<page id>.txt
//
// <dir>/<lang>.jsonl is the dump, a line a page: { ns, t, id, rev, r? (redirect), x (wikitext) }; <dir>/<lang>-authors.json
// the authors with a page there, from Wikidata: { name: { q, d, ar, en } }. A work is taken when every author its
// header names has a death year up to 1955 and it names no translator: a translation has its own rights, and the
// original is the better source. The text is CC BY-SA or in the public domain; the page at its revision is its source.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { wc } from "./shelf-books.ts";

interface Page { ns: number; t: string; id: number; rev: number; r?: string; x?: string }
interface Person { q: string; d: number | null; ar?: string; en?: string }
export interface Work { id: number; rev: number; lang: string; t: string; title: string; author: string[]; people: Person[]; chars: number; pages: number; year?: number; cats: string[] }

/** The first characters of a line of verse and of a heading: shelf-books.ts reads them as such in every script. */
export const VERSE = "\u2063", HEADING = "\u2064";

const AUTHOR = "автор|autor2?|szerző|yazar|müəllif|مؤلف|author|override_author|저자|지은이|作者|著者|著|συγγραφέας|ავტორი|tác giả|लेखक|লেখক|מחבר|ՀԵՂԻՆԱԿ";
const TRANSLATOR = "переводчик|перекладач|překladatel|přeložil|fordító|çevirmen|çeviren|tərcüməçi|مترجم|translator|역자|옮긴이|訳者|譯者|译者|翻譯|翻訳者|μεταφραστής|traducător|tłumacz|dịch giả|מתרגם|թարգմանիչ";
const TITLE = "название|назва|titulek|tytuł|titlu|cím|başlık|başlıq|عنوان|title|제목|題名|τίτλος|სათაური|tựa đề|शीर्षक|שם";
const YEAR = "датапубликации|датасоздания|рік|rok vydání|rok wydania|rok|an|év|yıl|il|سال|year|연도|年|έτος|წელი|năm|ТАРИ";
const uncomment = (s: string) => s.replace(/<!--[\s\S]*?-->/g, "");
/** One field of the page's header, as written. */
export function field(x: string, names: string): string {
  const m = new RegExp(`\\|\\s*(?:${names})\\s*=[ \\t]*([^\\n]*)`, "iu").exec(uncomment(x).slice(0, 4000));
  if (!m) return "";
  // Several fields on one line: the value ends at a bar outside brackets.
  let depth = 0, out = "";
  for (let i = 0; i < m[1].length; i++) { const two = m[1].slice(i, i + 2); if (two === "[[" || two === "{{") depth++; if (two === "]]" || two === "}}") { if (!depth) break; depth--; } if (m[1][i] === "|" && !depth) break; out += m[1][i]; }
  return out.trim();
}
const bare = (s: string) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\{\{[^{}]*\}\}/g, "").replace(/<[^>]+>/g, " ").replace(/'{2,}/g, "").replace(/\s+/g, " ").trim();
const key = (s: string) => s.normalize("NFKC").replace(/^[^:]{2,25}:/, "").replace(/\/$/, "").replace(/_/g, " ").replace(/[\u200c\u200d\u0301]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
/** Everyone an author field names, or null when one of them is not known to have died by 1955. */
export function people(value: string, by: Map<string, Person>): { names: string[]; found: Person[] } | null {
  const names: string[] = [], found: Person[] = [];
  const links = [...value.matchAll(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g)].map((m) => [m[1], m[2] ?? ""]);
  const rest = bare(value.replace(/\[\[[^\]]*\]\]/g, ";")).split(/[;,،、\/]|\s(?:и|і|i|a|és|ve|və|και|și|y|و)\s/u).map((s) => s.replace(/\([^)]*\)|[\d–—-]+/g, "").trim()).filter((s) => /\p{L}{2}/u.test(s));
  for (const alt of [...links, ...rest.map((s) => [s, ""])]) {
    const p = by.get(key(alt[0])) ?? by.get(key(alt[1]));
    if (!p || p.d === null || p.d > 1955) return null;
    if (!found.includes(p)) { names.push((alt[1] || alt[0]).replace(/^[^:]{2,25}:/, "").replace(/\/$/, "")); found.push(p); }
  }
  return found.length ? { names, found } : null;
}

async function* pages(file: string): AsyncGenerator<Page> {
  // Lines end at \n alone: readline also cuts at U+2028, which some pages hold.
  let rest = "";
  for await (const c of createReadStream(file, { highWaterMark: 1 << 22, encoding: "utf8" })) {
    const ls = (rest + c).split("\n"); rest = ls.pop()!;
    for (const l of ls) if (l) yield JSON.parse(l);
  }
  if (rest) yield JSON.parse(rest);
}
const authorsOf = (work: string, lang: string) => {
  const by = new Map<string, Person>();
  for (const [n, p] of Object.entries(JSON.parse(readFileSync(join(work, lang + "-authors.json"), "utf8")) as Record<string, Person>)) by.set(key(n), p);
  return by;
};

/* ---------------- wikitext to text ---------------- */
const DROP = /^(?:header|head|nop|toc|notoc|ref|reflist|references|примечани|приміт|pd|лиценз|licen|навигац|категор|category|default|отексте|заголовок|textinfo|navigac|fej$|titlu$|eser|dane tekstu|nagłówek|κεφαλ|머리말|başlıq|سرصفحه|پانویس|مالکیت|ანონსი|đầu đề|page ?break|anchor|якорь|img|image|файл|rule|черта|сноск|скан|source|източ|wikipedia|вики|other|неоднознач|copyright|autorsk|przypis|epub|javascript|float|clear|-$|—)/i;
/** The text of a page: markup gone, headings and verse marked, each paragraph between blank lines. */
export function clean(x: string): string {
  let s = uncomment(x).replace(/\r/g, "").replace(/<noinclude>[\s\S]*?<\/noinclude>/gi, "").replace(/<\/?(?:onlyinclude|includeonly)>/gi, "")
    .replace(/<ref\b[^>]*\/>/gi, "").replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "").replace(/<(gallery|math|timeline|score|style|templatestyles)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<templatestyles[^>]*>/gi, "")
    .replace(/__[A-Z]+__/g, "").replace(/<br\s*\/?>/gi, "\n").replace(/<(?:hr|references)[^>]*>/gi, "\n\n");
  const poem = (b: string) => "\n\n" + b.split("\n").map((l) => (/\p{L}/u.test(l) ? VERSE + l.replace(/^[:\s]+/, "") : "")).join("\n").replace(/\n{3,}/g, "\n\n") + "\n\n";
  // A template inside another first; a formatting template leaves its text, the rest leave nothing.
  for (let i = 0; i < 12; i++) {
    const before = s;
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_, b: string) => {
      // A bar inside a link is not a separator.
      const parts = b.replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, "[[$1\u0001$2]]").split("|").map((p) => p.replace(/\u0001/g, "|")), name = parts[0].trim();
      const args = parts.slice(1), named = args.filter((a) => /^\s*[\p{L}\d _-]{2,30}\s*=/u.test(a)), plain = args.filter((a) => !named.includes(a)).map((a) => a.replace(/^\s*[12]\s*=/, ""));
      const tagged = args.map((a) => /^\s*(?:1|2|text|текст|متن|szöveg)\s*=([\s\S]*)$/i.exec(a)?.[1]).filter(Boolean) as string[];
      // A verse of two halves: {{ب|صدر|عجز}}, {{شعر|…}}.
      if (/^(?:ب|م|بیت|بيت|beyit)$/i.test(name)) return "\n" + VERSE + [...plain, ...tagged].map((a) => a.trim()).filter(Boolean).join(" … ") + "\n";
      if (/^(?:poem|poemx?|стихи|poezja|f|شعر|قصيدة|verse)$/i.test(name) && plain.some((a) => a.includes("\n"))) return poem(plain.sort((a, c) => c.length - a.length)[0]);
      if (DROP.test(name) || named.length >= 3) return "";
      const t = [...plain, ...tagged].filter((a) => /\p{L}/u.test(a)).sort((a, c) => c.length - a.length)[0] ?? "";
      return /^[\w#;:%.,\s-]{1,14}$/.test(t) && /(?:px|em|%|^#|^(?:left|right|center)$)/.test(t) ? "" : t;
    });
    if (s === before) break;
  }
  s = s.replace(/<poem[^>]*>([\s\S]*?)<\/poem>/gi, (_, b: string) => poem(b));
  // Tables: a row a line, its cells between bars.
  s = s.replace(/\{\|[\s\S]*?\n\|\}/g, (t) => "\n\n" + t.split(/\n\|-[^\n]*/).map((r) => r.split(/\n[|!]|\|\||!!/).slice(/^\{\|/.test(r) ? 1 : 0).map((c) => c.replace(/^[^|\[\]]*\|(?!\|)/, "").trim()).filter((c) => /\S/.test(c)).join("\n")).filter(Boolean).join("\n\n") + "\n\n");
  s = s.replace(/\[\[(?:[^\]|:]{2,20}):[^\]|]*\.(?:jpe?g|png|svg|gif|tiff?|djvu|pdf|ogg|webp)[^\[\]]*(?:\[\[[^\]]*\]\][^\[\]]*)*\]\]/gi, "")
    .replace(/\[\[\s*(?:category|категория|категорія|kategori[ea]?|kategória|רשות|קטגוריה|رده|تصنيف|분류|カテゴリ|thể loại|κατηγορία|კატეგორია|categorie|श्रेणी|वर्गः|বিষয়শ্রেণী|կատեգորիա|kateqoriya|분류|[a-z]{2,3}(?:-[a-z]+)?)\s*:[^\]]*\]\]/gi, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\[https?:\/\/\S+\s+([^\]]*)\]/g, "$1").replace(/\[?https?:\/\/[^\s\]]+\]?/g, "")
    .replace(/^[ \t]*(={1,6})\s*(.*?)\s*\1[ \t]*$/gm, (_, _n, h: string) => (/\p{L}|\p{N}/u.test(h) ? `\n\n\n\n${HEADING}${h}\n\n` : "\n\n"))
    .replace(/<[^>]+>/g, "").replace(/'{2,}/g, "").replace(/^[ \t]*[*#:;]+[ \t]*(.*)$/gm, "\n\n$1\n\n")
    .replace(/&nbsp;/g, " ").replace(/&#(x?)([0-9a-f]+);/gi, (_, h, n) => { try { return String.fromCodePoint(parseInt(n, h ? 16 : 10)); } catch { return ""; } }).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&(?:shy|zwnj);/g, "").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&amp;/g, "&").replace(/&[a-z]+;/gi, " ")
    .replace(/[{}]{2,}|\[\[|\]\]/g, "");
  return s.replace(/[ \t\u3000]+$/gm, "").replace(/^[ \t\u3000]+(?=\S)/gm, "").replace(/\n{6,}/g, "\n\n\n\n\n").trim();
}

const ROMAN = /^(?=[ivxlcdm])m*(?:c[md]|d?c{0,3})(?:x[cl]|l?x{0,3})(?:i[xv]|v?i{0,3})\.?$/i, RV: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
const roman = (s: string) => { const v = [...s.toLowerCase().replace(".", "")].map((c) => RV[c]); return v.reduce((n, x, i) => n + (x < (v[i + 1] ?? 0) ? -x : x), 0); };
const natural = (s: string) => s.split(/\s+/).map((w) => (ROMAN.test(w) ? String(roman(w)) : w)).join(" ");
const cmp = new Intl.Collator("und", { numeric: true }).compare;
/** The subpages of a work in reading order: as the page above lists them, else by their numbers (Roman ones too). */
export function order(titles: string[], text: Map<string, string>): string[] {
  const rank = new Map<string, number>(), all = new Set(titles);
  for (const p of titles) {
    const x = text.get(p) ?? ""; let n = 0;
    for (const m of x.matchAll(/\[\[([^\]|#]*)/g)) { const to = (m[1].startsWith("/") ? p + m[1] : m[1]).replace(/\/$/, "").replace(/_/g, " ").trim(); if (all.has(to) && to.startsWith(p + "/") && !rank.has(to)) rank.set(to, n++); }
  }
  return [...titles].sort((a, b) => {
    const p = a.split("/"), q = b.split("/");
    for (let i = 0; i < Math.max(p.length, q.length); i++) {
      if (p[i] === q[i]) continue;
      if (p[i] === undefined) return -1; if (q[i] === undefined) return 1;
      const r = rank.get(p.slice(0, i + 1).join("/")), s = rank.get(q.slice(0, i + 1).join("/"));
      if (r !== undefined && s !== undefined && r !== s) return r - s;
      return cmp(natural(p[i]), natural(q[i]));
    }
    return 0;
  });
}
/** The same work again beside its main text: the old spelling, the whole on one page, notes of the library. */
const TWICE = /^(?:ДО|ВТ|ВТ:.*|Полный текст|Дореформенная.*|Весь текст|całość|Całość|Cały tekst|全文|全覽|.*\(дореформенная орфография\))$/i;
const PAGES = /<pages\b([^>]*)\/?>/gi, attr = (s: string, n: string) => new RegExp(`\\b${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s/>]+))`, "i").exec(s)?.slice(1).find((v) => v !== undefined)?.trim();
/** The scanned pages a page shows: «<pages index="X.djvu" from=5 to=9>» → X.djvu/5 … X.djvu/9. */
export function shown(x: string): string[] {
  const out: string[] = [];
  for (const m of uncomment(x).matchAll(PAGES)) { const f = attr(m[1], "index"), a = Number(attr(m[1], "from")), b = Number(attr(m[1], "to") ?? a); if (f && a > 0 && b >= a && b - a < 2000) for (let i = a; i <= b; i++) out.push(`${f.replace(/_/g, " ")}/${i}`); }
  return out;
}

async function works(lang: string, work: string, min: number) {
  const by = authorsOf(work, lang), W = new Map<string, { id: number; rev: number; head: string; chars: number; pages: number; shown: number; cats: string[] }>();
  for await (const p of pages(join(work, lang + ".jsonl"))) {
    if (p.ns || p.r !== undefined || !p.x) continue;
    const root = p.t.split("/")[0]; let w = W.get(root);
    if (!w) W.set(root, (w = { id: 0, rev: 0, head: "", chars: 0, pages: 0, shown: 0, cats: [] }));
    w.pages++; w.chars += p.x.length; w.shown += shown(p.x).length;
    if (p.t === root) { w.id = p.id; w.rev = p.rev; w.head = p.x.slice(0, 4000); w.cats = [...p.x.matchAll(/\[\[[^\]|:]{3,14}:([^\]|]*)(?:\|[^\]]*)?\]\]\s*(?=\n|$)/g)].map((m) => m[1].trim()).filter((c) => !/\.\w{3,4}$/.test(c)).slice(0, 8); }
    else if (!w.head && field(p.x, AUTHOR)) w.head = p.x.slice(0, 4000);
  }
  const why: Record<string, number> = {}, no = (k: string) => { why[k] = (why[k] ?? 0) + 1; }, out: Work[] = [];
  for (const [t, w] of W) {
    // A proofread page holds about 1,500 characters.
    const chars = w.chars + w.shown * 1500;
    if (chars < min * 4 || !w.id) { no("short"); continue; }
    const a = field(w.head, AUTHOR); if (!bare(a) && !a) { no("no author named"); continue; }
    if (/\p{L}/u.test(bare(field(w.head, TRANSLATOR)))) { no("a translation"); continue; }
    const who = people(a, by); if (!who) { no("an author with no death year by 1955"); continue; }
    const y = /(1[0-9]\d\d)/.exec(field(w.head, YEAR))?.[1];
    out.push({ id: w.id, rev: w.rev, lang, t, title: bare(field(w.head, TITLE)) || t, author: who.names, people: who.found, chars, pages: w.pages, ...(y ? { year: Number(y) } : {}), cats: w.cats });
  }
  out.sort((a, b) => b.chars - a.chars);
  writeFileSync(join(work, lang + "-works.json"), JSON.stringify(out));
  console.log(lang, out.length, "works,", Math.round(out.reduce((n, w) => n + w.chars, 0) / 1e6), "M characters;", JSON.stringify(why));
}

async function text(lang: string, work: string, ids: Set<number>) {
  const list = (JSON.parse(readFileSync(join(work, lang + "-works.json"), "utf8")) as Work[]).filter((w) => ids.has(w.id)), roots = new Map(list.map((w) => [w.t, w]));
  const got = new Map<string, Map<string, string>>(), need = new Set<string>(), page = new Map<string, string>(), file = join(work, lang + ".jsonl");
  for await (const p of pages(file)) {
    if (p.ns || p.r !== undefined || !p.x) continue;
    const root = p.t.split("/")[0]; if (!roots.has(root) || p.t.split("/").slice(1).some((s) => TWICE.test(s))) continue;
    if (!got.has(root)) got.set(root, new Map()); got.get(root)!.set(p.t, p.x);
    for (const k of shown(p.x)) need.add(k);
  }
  if (need.size) for await (const p of pages(file)) if (p.ns && p.x) { const k = p.t.replace(/^[^:]+:/, ""); if (need.has(k)) page.set(k, p.x); }
  mkdirSync(join(work, "txt"), { recursive: true });
  const short: string[] = []; let n = 0;
  for (const [root, w] of roots) {
    const all = got.get(root) ?? new Map<string, string>(); let out = "";
    for (const t of order([...all.keys()], all)) {
      const x = all.get(t)!.replace(PAGES, (m) => shown(m).map((k) => (page.get(k) ?? "").replace(/<noinclude>[\s\S]*?<\/noinclude>/gi, "").trim()).join("\n"));
      const c = clean(x);
      // A page that only lists the pages under it.
      const links = (x.match(/\[\[/g) ?? []).length;
      if (wc(c) < 30 || all.size > 1 && links * 6 > wc(c) && wc(c) < 1500) continue;
      const name = t.split("/").slice(1).at(-1);
      out += (name && !c.startsWith(HEADING) ? `\n\n\n\n\n${HEADING}${t.split("/").slice(1).join("، ".trim() === "،" ? " — " : " ")}\n\n\n` : "\n\n\n\n\n") + c;
    }
    const words = wc(out);
    if (words < 1500) { short.push(`${w.id}\t${words}`); continue; }
    writeFileSync(join(work, "txt", `${w.id}.txt`), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${out}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`); n++;
  }
  writeFileSync(join(work, lang + "-short.tsv"), short.join("\n"));
  console.log(lang, n, "texts;", short.length, "too short;", need.size, "scanned pages,", need.size - page.size, "missing");
}

if (import.meta.main) {
  const [cmd, lang, ...args] = process.argv.slice(2), arg = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; }, work = arg("--work")!;
  if (cmd === "works") await works(lang, work, Number(arg("--min") ?? 2500));
  else if (cmd === "text" && existsSync(arg("--ids")!)) await text(lang, work, new Set(readFileSync(arg("--ids")!, "utf8").split(/\s+/).map(Number)));
  else console.error("works | text: see the top of tools/shelf-wikisource.ts");
}
