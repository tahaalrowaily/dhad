// Books of the Wikisource libraries for the translated books section (docs/PLAN-more-books.md, step 3): from a
// library's monthly dump to plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's books.
//
//   node tools/shelf-wikisource.ts works <lang> --work <dir> [--min 2500]   → <dir>/<lang>-works.json
//   node tools/shelf-wikisource.ts text <lang> --work <dir> --ids <file>    → <dir>/txt-<lang>/<page id>.txt
//   node tools/shelf-wikisource.ts list --work <dir> --out <books.json>    → the titled works whose text is there, for tools/shelf-many.ts build
//
// <dir>/<lang>.jsonl is the dump, a line a page: { ns, t, id, rev, r? (redirect), x (wikitext) }; <dir>/<lang>-authors.json
// the authors with a page there, from Wikidata: { name: { q, d, ar, en } }. A work is taken when every author its
// header names has a death year up to 1955 and it names no translator: a translation has its own rights, and the
// original is the better source. The text is CC BY-SA or in the public domain; the page at its revision is its source.
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { wc } from "./shelf-books.ts";
import type { Book } from "./shelf-many.ts";
import { said, tidy } from "./wiki-said.ts";

export interface Page { ns: number; t: string; id: number; rev: number; r?: string; x?: string }
export interface Person { q: string; b?: number | null; d: number; ar?: string; en?: string }
export interface Work { id: number; rev: number; lang: string; t: string; title: string; author: string[]; people: Person[]; chars: number; pages: number; year?: number; cats: string[]; from?: string }

/** The first characters of a line of verse and of a heading: shelf-books.ts reads them as such in every script. */
export const VERSE = "\u2063", HEADING = "\u2064";

export const AUTHOR = "auteur|autore|autor|auctor|författare|upphovsman|forfatter|tekijä|egilea|avtor|аутор|schrijver|автор|autor2?|szerző|yazar|müəllif|مؤلف|author|override_author|저자|지은이|作者|著者|著|συγγραφέας|ავტორი|tác giả|लेखक|লেখক|מחבר|ՀԵՂԻՆԱԿ";
export const TRANSLATOR = "oversattare|traducteur|traductor|traduttore|tradutor|übersetzer|översättare|oversætter|oversetter|vertaler|kääntäjä|itzultzailea|prevajalec|prevoditelj|преводилац|переводчик|перекладач|překladatel|přeložil|fordító|çevirmen|çeviren|tərcüməçi|مترجم|translator|역자|옮긴이|訳者|譯者|译者|翻譯|翻訳者|μεταφραστής|traducător|tłumacz|dịch giả|מתרגם|թարգմանիչ";
export const TITLE = "titre|título|titulo|titolo|titel|titulus|tittel|títol|nimeke|otsikko|izenburua|naslov|наслов|название|назва|titulek|tytuł|titlu|cím|başlık|başlıq|عنوان|title|제목|題名|τίτλος|სათაური|tựa đề|शीर्षक|שם";
export const YEAR = "ann[ée]e|année|anno|annus|ano|año|any|jahr|år|jaar|vuosi|urtea|leto|godina|година|датапубликации|датасоздания|рік|rok vydání|rok wydania|rok|an|év|yıl|il|سال|year|연도|年|έτος|წელი|năm|ТАРИ";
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
export const bare = (s: string) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\{\{[^{}]*\}\}/g, "").replace(/<[^>]+>/g, " ").replace(/'{2,}/g, "")
  .replace(/&amp;/g, "&").replace(/&(?:nbsp|thinsp|ensp|emsp);/g, " ").replace(/&(?:shy|zwnj|zwj|lrm|rlm);/g, "").replace(/&#(x?)([0-9a-f]+);/gi, (m, h, n) => { try { return String.fromCodePoint(parseInt(n, h ? 16 : 10)); } catch { return m; } }).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—")
  .replace(/&([bl]dquo|rdquo|[ls]?[lr]squo|sbquo|laquo|raquo|hellip|middot);/g, (m, k) => (({ bdquo: "„", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", sbquo: "‚", laquo: "«", raquo: "»", hellip: "…", middot: "·" }) as Record<string, string>)[k] ?? m).replace(/\s+/g, " ").trim();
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

export async function* pages(file: string): AsyncGenerator<Page> {
  // Lines end at \n alone: readline also cuts at U+2028, which some pages hold.
  let rest = "";
  for await (const c of createReadStream(file, { highWaterMark: 1 << 22, encoding: "utf8" })) {
    const ls = (rest + c).split("\n"); rest = ls.pop()!;
    for (const l of ls) if (l) yield JSON.parse(l);
  }
  if (rest) yield JSON.parse(rest);
}
export const authorsOf = (work: string, lang: string) => {
  const by = new Map<string, Person>();
  for (const [n, p] of Object.entries(JSON.parse(readFileSync(join(work, lang + "-authors.json"), "utf8")) as Record<string, Person>)) by.set(key(n), p);
  return by;
};

/* ---------------- wikitext to text ---------------- */
const DROP = /^(?:header|head|nop|toc|notoc|ref|reflist|references|примечани|приміт|pd|лиценз|licen|навигац|категор|category|default|отексте|заголовок|textinfo|navigac|fej$|titlu$|eser|dane tekstu|nagłówek|κεφαλ|머리말|başlıq|سرصفحه|پانویس|مالکیت|ანონსი|đầu đề|page ?break|anchor|якорь|img|image|файл|rule|черта|сноск|скан|source|източ|wikipedia|вики|other|неоднознач|copyright|autorsk|przypis|epub|forma$|redakční pozn|kramerius|javascript|float|clear|-$|—)/i;
/** The text of a page: markup gone, headings and verse marked, each paragraph between blank lines. */
export function clean(x: string, lang = ""): string {
  let s = uncomment(x).replace(/\r/g, "").replace(/<noinclude>[\s\S]*?<\/noinclude>/gi, "").replace(/<\/?(?:onlyinclude|includeonly)>/gi, "")
    .replace(/<ref\b[^>]*\/>/gi, "").replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "").replace(/<(gallery|math|timeline|score|style|templatestyles)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<templatestyles[^>]*>/gi, "")
    .replace(/__[A-Z]+__/g, "").replace(/<br\s*\/?>/gi, "\n").replace(/<(?:hr|references)[^>]*>/gi, "\n\n");
  // Some libraries keep a whole novel in <poem>: long lines are paragraphs.
  const prose = (b: string) => { const ls = b.split("\n").filter((l) => /\p{L}/u.test(l)); return ls.length > 3 && ls.filter((l) => l.length > 110).length > ls.length * 0.1; };
  const asIs = (b: string) => "\n\n" + b.replace(/\n+/g, "\n\n") + "\n\n", poemOf = (b: string) => prose(b) ? asIs(b) : "\n\n" + b.split("\n").map((l) => (/\p{L}/u.test(l) ? VERSE + l.replace(/^[:\s]+/, "") : "")).join("\n").replace(/\n{3,}/g, "\n\n") + "\n\n";
  // A template inside another first; a formatting template leaves its text, the rest leave nothing.
  for (let i = 0; i < 12; i++) {
    const before = s;
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_, b: string) => {
      // A bar inside a link is not a separator.
      const parts = b.replace(/\[\[[^\[\]]*\]\]/g, (l) => l.replace(/\|/g, "\u0001")).split("|").map((p) => p.replace(/\u0001/g, "|")), name = parts[0].trim();
      const own = lang ? said(lang, name, parts.slice(1)) : undefined;
      if (own !== undefined) return own;
      // «w=200%», «h=normal»: a size, never the text.
      const sized = parts.slice(1).filter((a) => !/^\s*\p{L}\s*=\s*[^\s=]{0,12}\s*$/u.test(a)), args = sized.length ? sized : parts.slice(1), named = args.filter((a) => /^\s*[\p{L}\d _-]{2,30}\s*=/u.test(a)), plain = args.filter((a) => !named.includes(a)).map((a) => a.replace(/^\s*[12]\s*=/, ""));
      const tagged = args.map((a) => /^\s*(?:1|2|text|текст|متن|szöveg)\s*=([\s\S]*)$/i.exec(a)?.[1]).filter(Boolean) as string[];
      // A verse of two halves: {{ب|صدر|عجز}}, {{شعر|…}}.
      if (/^(?:ب|م|بیت|بيت|beyit)$/i.test(name)) return "\n" + VERSE + [...plain, ...tagged].map((a) => a.trim()).filter(Boolean).join(" … ") + "\n";
      if (/^(?:poem|poemx?|стихи|poezja|f|شعر|قصيدة|verse)$/i.test(name) && plain.some((a) => a.includes("\n"))) return poemOf(plain.sort((a, c) => c.length - a.length)[0]);
      if (DROP.test(name) || named.length >= 3) return "";
      const t = [...plain, ...tagged].filter((a) => /\p{L}/u.test(a)).sort((a, c) => c.length - a.length)[0] ?? "";
      return /^[\w#;:%.,\s-]{1,14}$/.test(t) && /(?:px|em|%|^#|^(?:left|right|center)$)/.test(t) ? "" : t;
    });
    if (s === before) break;
  }
  // Tables, the inner ones first: a row a line, its cells between bars.
  const CELL = /^(?:\s*(?:rowspan|colspan|style|align|valign|width|height|class|border|cellpadding|cellspacing|bgcolor|scope|nowrap|id|lang|dir)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s|]+)\s*;?)+\s*(?:\||$)/i;
  for (let i = 0; i < 4 && s.includes("{|"); i++) s = s.replace(/\{\|(?:(?!\{\|)[\s\S])*?\n[ \t]*\|\}/g, (t) => "\n\n" + t.replace(/\n[ \t]*\|\}$/, "").replace(/^\{\|[^\n]*/, "").split(/\n[ \t]*\|-[^\n]*/).map((r) => r.split(/\n[ \t]*[|!]\+?|\|\||!!/).map((c) => c.replace(CELL, "").replace(/^\s*\|/, "").trim()).filter((c) => /\S/.test(c)).join("\n")).filter(Boolean).join("\n\n") + "\n\n");
  // What is left of a table or a template that was never closed.
  s = s.replace(/^[ \t]*(?:\{\||\|-|\|\}|\}\}?[ \t]*$)[^\n]*$/gm, "").replace(/^[ \t]*[|!][ \t]*(?=(?:style|align|width|class|colspan|rowspan)\s*=)[^|\n]*\|?/gm, "").replace(/\{\{\s*[\p{L}\d]{1,12}\s*\|(?:[a-z ]+=[^|{}\n]*\|)*/gu, "");
  s = s.replace(/<poem[^>]*>([\s\S]*?)<\/poem>/gi, (_, b: string) => poemOf(b));
  s = s.replace(/\[\[(?:[^\]|:]{2,20}):[^\]|]*\.(?:jpe?g|png|svg|gif|tiff?|djvu|pdf|ogg|webp)[^\[\]]*(?:\[\[[^\]]*\]\][^\[\]]*)*\]\]/gi, "")
    .replace(/\[\[\s*(?:category|категория|категорія|kategori[ea]?|kategória|רשות|קטגוריה|رده|تصنيف|분류|カテゴリ|thể loại|κατηγορία|კატეგორია|categorie|श्रेणी|वर्गः|বিষয়শ্রেণী|կատեգորիա|kateqoriya|분류|[a-z]{2,3}(?:-[a-z]+)?)\s*:[^\]]*\]\]/gi, "")
    .replace(/\[\[[^\[\]|]{0,400}\|((?:[^\[\]]|\[[^\[\]]{0,400}\]){0,2000})\]\]/g, "$1").replace(/\[\[(?:[^\[\]|\n]{0,400}\|)?([^\[\]\n]{0,2000})\]\]/g, "$1").replace(/\[https?:\/\/\S+\s+([^\]]*)\]/g, "$1").replace(/\[?https?:\/\/[^\s\]]+\]?/g, "")
    // A heading written over several lines.
    .replace(/^[ \t]*(={2,6})[ \t]*([^\n=]*(?:\n[^\n=]*){1,5}?)\1[ \t]*$/gm, (_, n: string, h: string) => (/\p{L}/u.test(h) && h.length < 300 && !/\n\s*\n/.test(h) ? `${n} ${h.replace(/\s+/g, " ").trim()} ${n}` : _))
    .replace(/^[ \t]*(={1,6})\s*(.*?)\s*\1[ \t]*$/gm, (_, _n, h: string) => (/\p{L}|\p{N}/u.test(h) ? `\n\n\n\n${HEADING}${h}\n\n` : "\n\n"))
    .replace(/<[^>]+>/g, "").replace(/'{2,}/g, "").replace(/^[ \t]*[*#:;]+[ \t]*(.*)$/gm, "\n\n$1\n\n")
    .replace(/&nbsp;/g, " ").replace(/&#(x?)([0-9a-f]+);/gi, (_, h, n) => { try { return String.fromCodePoint(parseInt(n, h ? 16 : 10)); } catch { return ""; } }).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&(?:shy|zwnj);/g, "").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&amp;/g, "&").replace(/&[a-z]+;/gi, " ")
    .replace(/[{}]{2,}|\[\[|\]\]|<>|>{2,}/g, "").replace(/^[^\n]{0,120}\.(?:png|jpe?g|svg|gif|tiff?)\|[^\n]*$/gim, "").replace(/([ა-ჿ])\{([^{}\n]{1,40})\}|\{([^{}\n]{1,40})\}(?=[ა-ჿ])/g, "$1$2$3");
  // Cells of a table cut by the end of its page: their styling and their bars.
  if (lang) s = s.replace(/^[ \t]*(?:(?:rowspan|colspan|width|align|valign|nowrap)\s*=\s*"?[\w%]+"?[ \t]*|(?:[a-z-]+:[^|\n;]{1,40};?[ \t]*)){1,6}\|/gm, "").replace(/^([\u2063\u2064]?)[ \t]*\|{1,2}[ \t]*(?=\S)/gm, "$1").replace(/[ \t]*\|[ \t]*-?[\d.]*(?:em|px|%)?[ \t]*$/gm, "").replace(/^[^|\n]{2,160}\/([^|\/\n]{2,120})\|(?=\S)/gm, "");
  return s.replace(/[ \t\u3000]+$/gm, "").replace(/^[ \t\u3000]+(?=\S)/gm, "").replace(/\n{6,}/g, "\n\n\n\n\n").trim();
}

const ROMAN = /^(?=[ivxlcdm])m*(?:c[md]|d?c{0,3})(?:x[cl]|l?x{0,3})(?:i[xv]|v?i{0,3})\.?$/i, RV: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
const roman = (s: string) => { const v = [...s.toLowerCase().replace(".", "")].map((c) => RV[c]); return v.reduce((n, x, i) => n + (x < (v[i + 1] ?? 0) ? -x : x), 0); };
const natural = (s: string) => s.split(/\s+/).map((w) => (ROMAN.test(w) ? String(roman(w)) : w)).join(" ");
const cmp = new Intl.Collator("und", { numeric: true }).compare;
/** Where a page begins in the scanned book it shows: the book, and the first scanned page. */
const begins = (x: string): [string, number] | null => { const m = /<pages\b[^>]*>/i.exec(x)?.[0] ?? "", i = /index\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s">]+))/i.exec(m), f = /\bfrom\s*=\s*["']?(\d+)/i.exec(m); return i && f ? [(i[1] ?? i[2] ?? i[3]).replace(/_/g, " ").trim(), Number(f[1])] : null; };
/** The subpages of a work in reading order: as the page above lists them, else as the scanned book has them, else by their
 * numbers (Roman ones too). */
export function order(titles: string[], text: Map<string, string>): string[] {
  const rank = new Map<string, number>(), all = new Set(titles);
  for (const p of titles) {
    const x = text.get(p) ?? ""; let n = 0;
    for (const m of x.matchAll(/\[\[([^\]|#]*)/g)) { const to = (m[1].startsWith("/") ? p + m[1] : m[1]).replace(/\/$/, "").replace(/_/g, " ").trim(); if (all.has(to) && to.startsWith(p + "/") && !rank.has(to)) rank.set(to, n++); }
  }
  // The first scanned page of each part, from its own text or from its parts; only where every part of a page shows the same scan.
  const first = new Map<string, [string, number]>(), under = new Map<string, Set<string>>();
  for (const t of titles) {
    const at = begins(text.get(t) ?? ""), w = t.split("/");
    for (let i = 1; i <= w.length; i++) {
      const k = w.slice(0, i).join("/"), had = first.get(k);
      if (at && (!had || (had[0] === at[0] && at[1] < had[1]))) first.set(k, at);
      if (i > 1) { const up = w.slice(0, i - 1).join("/"); (under.get(up) ?? under.set(up, new Set()).get(up)!).add(k); }
    }
  }
  const scanned = new Set([...under].filter(([, l]) => { const k = [...l], b = first.get(k[0])?.[0]; return k.some((x) => !rank.has(x)) && b && k.every((x) => first.get(x)?.[0] === b) && new Set(k.map((x) => first.get(x)![1])).size === k.length; }).map(([k]) => k));
  return [...titles].sort((a, b) => {
    const p = a.split("/"), q = b.split("/");
    for (let i = 0; i < Math.max(p.length, q.length); i++) {
      if (p[i] === q[i]) continue;
      if (p[i] === undefined) return -1; if (q[i] === undefined) return 1;
      if (scanned.has(p.slice(0, i).join("/"))) return first.get(p.slice(0, i + 1).join("/"))![1] - first.get(q.slice(0, i + 1).join("/"))![1];
      const r = rank.get(p.slice(0, i + 1).join("/")), s = rank.get(q.slice(0, i + 1).join("/"));
      if (r !== undefined && s !== undefined && r !== s) return r - s;
      return cmp(natural(p[i]), natural(q[i]));
    }
    return 0;
  });
}
/** The same work again beside its main text: the old spelling, the whole on one page, notes of the library. */
const TWICE = /^(?:ДО|ВТ|ВТ:.*|Полный текст|Дореформенная.*|Весь текст|całość|Całość|Cały tekst|全文|全覽|.*\(дореформенная орфография\)|.*\((?:ДО|ВТ)\)|Версия \d+)$/i;
const PAGES = /<pages\b([^>]*)\/?>/gi, attr = (s: string, n: string) => new RegExp(`\\b${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s/>]+))`, "i").exec(s)?.slice(1).find((v) => v !== undefined)?.trim();
/** Digits as 0–9: the Persian and Hindi libraries number their scanned pages in their own. */
export const digits = (t: string) => t.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6));
/** «Strona:X.djvu/0021» → «X.djvu/21». */
export const pageKey = (t: string) => { const k = digits(t.replace(/^[^:]+:/, "").replace(/_/g, " ")), i = k.lastIndexOf("/"), n = k.slice(i + 1); return i > 0 && /^\d+$/.test(n) ? k.slice(0, i + 1) + Number(n) : k; };
/** The scanned pages a page shows: «<pages index="X.djvu" from=5 to=9>» → X.djvu/5 … X.djvu/9; also include="5-9,12", step, exclude, and from="X.djvu/0005". */
export function shown(x: string): string[] {
  const out: string[] = [];
  for (const m of uncomment(x).matchAll(PAGES)) {
    const get = (n: string) => digits(attr(m[1], n) ?? ""), from = get("from"), to = get("to") || from, inc = get("include");
    const f = (from.includes("/") ? from.slice(0, from.lastIndexOf("/")) : get("index")).replace(/_/g, " "); if (!f) continue;
    const num = (v: string) => Number(v.slice(v.lastIndexOf("/") + 1)), a = num(from), b = num(to), not = new Set<number>(), set = (v: string, put: (n: number) => void) => { for (const p of v.split(",")) { const r = p.trim().split("-").map(Number); if (r[0] > 0 && (r[1] ?? r[0]) - r[0] < 2000) for (let i = r[0]; i <= (r[1] ?? r[0]); i++) put(i); } };
    set(get("exclude"), (i) => not.add(i));
    if (from && a > 0 && b >= a && b - a < 2000) for (let i = a; i <= b; i += Math.max(1, Number(get("step")) || 1)) if (!not.has(i)) out.push(`${f}/${i}`);
    if (inc) set(inc, (i) => { if (!not.has(i)) out.push(`${f}/${i}`); });
  }
  return out;
}

async function works(lang: string, work: string, min: number) {
  const by = authorsOf(work, lang), W = new Map<string, { id: number; rev: number; head: string; chars: number; pages: number; shown: number; cats: string[]; from?: string }>();
  // Where the chapters leave the author to the page of the scan they show (tools/shelf-wikiscans.ts index).
  const sf = join(work, lang + "-scans.json"), scans = new Map((existsSync(sf) ? JSON.parse(readFileSync(sf, "utf8")) as { t: string; title: string; author: string; translator: string; translated?: boolean; year: string; who?: string[] }[] : []).map((s) => [s.t, s]));
  for await (const p of pages(join(work, lang + ".jsonl"))) {
    if (p.ns || p.r !== undefined || !p.x) continue;
    const root = p.t.split("/")[0]; let w = W.get(root);
    if (!w) W.set(root, (w = { id: 0, rev: 0, head: "", chars: 0, pages: 0, shown: 0, cats: [] }));
    const pp = shown(p.x); w.pages++; w.chars += p.x.length; w.shown += pp.length; if (pp.length) w.from ??= pp[0].slice(0, pp[0].lastIndexOf("/"));
    if (p.t === root) { w.id = p.id; w.rev = p.rev; w.head = p.x.slice(0, 4000); w.cats = [...p.x.matchAll(/\[\[[^\]|:]{3,14}:([^\]|]*)(?:\|[^\]]*)?\]\]\s*(?=\n|$)/g)].map((m) => m[1].trim()).filter((c) => !/\.\w{3,4}$/.test(c)).slice(0, 8); }
    else if (!w.head && field(p.x, AUTHOR)) w.head = p.x.slice(0, 4000);
  }
  const why: Record<string, number> = {}, no = (k: string) => { why[k] = (why[k] ?? 0) + 1; }, out: Work[] = [];
  for (const [t, w] of W) {
    // A proofread page holds about 1,500 characters.
    const chars = w.chars + w.shown * 1500;
    if (chars < min * 4 || !w.id) { no("short"); continue; }
    const sc = w.from ? scans.get(w.from) : undefined; let a = field(w.head, AUTHOR); if (!bare(a) && !a && sc) a = sc.author || (sc.who ?? []).map((q) => `[[wd:${q}]]`).join(", ");
    if (!bare(a) && !a) { no("no author named"); continue; }
    if (/\p{L}/u.test(bare(field(w.head, TRANSLATOR)) + (sc?.translator ?? "")) || sc?.translated) { no("a translation"); continue; }
    const who = people(a, by); if (!who) { no("an author with no death year by 1955"); continue; }
    const y = /(1[0-9]\d\d)/.exec(field(w.head, YEAR) || (sc?.year ?? ""))?.[1];
    out.push({ id: w.id, rev: w.rev, lang, t, title: bare(field(w.head, TITLE)) || t, author: who.names.map((n, i) => (/^Q\d+$/.test(n) ? who.found[i].en ?? n : n)), people: who.found, chars, pages: w.pages, ...(y ? { year: Number(y) } : {}), cats: w.cats, ...(w.from ? { from: w.from } : {}) });
  }
  out.sort((a, b) => b.chars - a.chars);
  writeFileSync(join(work, lang + "-works.json"), JSON.stringify(out));
  console.log(lang, out.length, "works,", Math.round(out.reduce((n, w) => n + w.chars, 0) / 1e6), "M characters;", JSON.stringify(why));
}

/** Sections that are not the book: its licence, the library's notes, lists of editions and of contents. */
const ASIDE = /^(?:라이선스|라이센스|저작권|주석|註|각주|같이 보기|外部リンク|関連項目|脚注|底本|ライセンス|著作権|Megjegyzés(?:ek)?|Jegyzetek|Források|Mündəricat|Qeydlər|İstinadlar|Mənbə|Notlar|Kaynaklar|Referințe|Referinţe|Note de subsol|Vezi și|Poznámky|Reference|Obsah|Spis treści|Przypisy|Примечания|Комментарии|Источники?|Ссылки|См\. также|Литература|Оглавление|Содержание|Примітки|Зміст|Джерела|Ծանոթագրություններ|პუბლიკაციები|შენიშვნები|სქოლიო|Σημειώσεις|Παραπομπές|Περιεχόμενα|Chú thích|Tham khảo|Mục lục|Catatan|Referensi|पाद टिप्पणी|منابع|پانویس|یادداشت‌ها)\s*[:.]?$/i, LINE = /^(?:本文|본문|ტექსტი|Текст|Text|Содержание)$/i;
export function trim(c: string): string {
  let off = false; const out: string[] = [];
  for (const p of c.split(/\n\s*\n/)) { const h = p.trim().startsWith(HEADING) ? p.trim().slice(1).trim() : null; if (h !== null) { off = ASIDE.test(h); if (LINE.test(h)) continue; } if (!off) out.push(p); }
  return out.join("\n\n");
}

/** A paragraph far longer than a task holds, cut where a line or a sentence ends: a poem typed without its breaks, a chapter typed as one block. */
export function parts(c: string, most = 600, each = 400): string {
  return c.split(/(\n\s*\n)/).map((p) => {
    if (p.length < most * 2 || wc(p) <= most) return p;
    const verse = p.split("\n").filter((l) => l.trim()).every((l) => l.startsWith(VERSE)), out: string[] = []; let cur: string[] = [], n = 0;
    const put = () => { if (cur.length) out.push(cur.join("\n")); cur = []; n = 0; };
    for (const l of p.split("\n")) {
      for (const x of !verse && wc(l) > most ? sentences(l, each) : [l]) { const k = wc(x); if (n && n + k > (verse ? 200 : each)) put(); cur.push(x); n += k; }
    }
    put(); return out.join("\n\n");
  }).join("");
}
function sentences(l: string, each: number): string[] {
  const out: string[] = []; let cur = "", n = 0;
  for (const x of l.split(/(?<=[.!?…։。！？؟۔·;][»”"’」』)]*)(?=\s|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}「『])/u)) { const k = wc(x); if (n && n + k > each) { out.push(cur.trim()); cur = ""; n = 0; } cur += x; n += k; }
  // No sentence ends at all: by words.
  if (cur.trim()) out.push(cur.trim());
  return out.flatMap((x) => { if (wc(x) <= each * 2) return [x]; const w = x.split(/(?<=\s)/), r: string[] = []; if (w.length < 50) { for (let i = 0; i < x.length; i += each * 2) r.push(x.slice(i, i + each * 2)); return r; } for (let i = 0; i < w.length; i += each) r.push(w.slice(i, i + each).join("").trim()); return r; });
}

/** The text's runs of six words, spelling before 1918 read as the one after it: how a second version of the same text is known. */
function runs(s: string): string[] {
  const w = s.toLowerCase().replace(/ѣ/g, "е").replace(/[іѵ]/g, "и").replace(/ѳ/g, "ф").replace(/ъ(?=\P{L}|$)/gu, "").match(/\p{L}+/gu) ?? [], out: string[] = [];
  for (let i = 0; i + 6 <= w.length; i++) out.push(w.slice(i, i + 6).join(" "));
  return out;
}

async function text(lang: string, work: string, ids: Set<number>) {
  const list = (JSON.parse(readFileSync(join(work, lang + "-works.json"), "utf8")) as Work[]).filter((w) => ids.has(w.id)), roots = new Map(list.map((w) => [w.t, w]));
  const got = new Map<string, Map<string, string>>(), whole = new Map<string, Map<string, string>>(), need = new Set<string>(), page = new Map<string, string>(), file = join(work, lang + ".jsonl");
  for await (const p of pages(file)) {
    if (p.ns || p.r !== undefined || !p.x) continue;
    const root = p.t.split("/")[0]; if (!roots.has(root)) continue;
    const to = p.t.split("/").slice(1).some((s) => TWICE.test(s)) ? whole : got;
    if (!to.has(root)) to.set(root, new Map()); to.get(root)!.set(p.t, p.x);
    for (const k of shown(p.x)) need.add(k);
  }
  if (need.size) for await (const p of pages(file)) if (p.ns && p.x) { const k = pageKey(p.t); if (need.has(k)) page.set(k, p.x); }
  mkdirSync(join(work, "txt-" + lang), { recursive: true });
  const short: string[] = []; let n = 0;
  for (const [root, w] of roots) {
    const read = (all: Map<string, string>) => {
      const used = new Set<string>(), seen = new Set<string>(); let out = "", asked = 0, gone = 0;
      for (const t of order([...all.keys()], all)) {
        const x = all.get(t)!.replace(/\{\{(?:ROOT|BASE|FULL)?PAGENAME\}\}/g, root).replace(PAGES, (m) => shown(m).filter((k) => { if (used.has(k)) return false; used.add(k); asked++; if (!page.has(k)) gone++; return true; }).map((k) => (page.get(k) ?? "").replace(/<noinclude>[\s\S]*?<\/noinclude>/gi, "").trim()).join("\n"));
        const c = parts(trim(clean(x, lang)));
        // The same text again on another page of the work (the whole on one page, a second listing).
        const run = runs(c);
        if (run.length > 60 && run.filter((r) => seen.has(r)).length > run.length * 0.35) continue;
        for (const r of run) seen.add(r);
        // A page that only lists the pages under it.
        const links = (x.match(/\[\[/g) ?? []).length;
        if (wc(c) < 30 || all.size > 1 && links * 6 > wc(c) && wc(c) < 1500) continue;
        const name = t.split("/").slice(1).at(-1);
        out += (name && !c.startsWith(HEADING) ? `\n\n\n\n\n${HEADING}${t.split("/").slice(1).join("، ".trim() === "،" ? " — " : " ")}\n\n\n` : "\n\n\n\n\n") + c;
      }
      return { out, asked, gone, words: wc(out) };
    };
    // Its parts in order; the whole on one page when the parts are not there (a collection whose pieces have pages of their own).
    let t = read(got.get(root) ?? new Map<string, string>()); const w2 = whole.get(root);
    if (w2 && (t.words < 1500 || t.words < w.chars / 20)) { const u = read(w2); if (u.words > t.words * 1.3) t = u; }
    const { out, asked, gone, words } = t;
    // Not typed to its end: pages of the scan that nobody has made yet.
    if (gone > 3 && gone > asked * 0.05 && lang !== "el") { short.push(`${w.id}\t${words}\t${gone} of ${asked} pages are not typed`); continue; }
    if (words < 1500) { short.push(`${w.id}\t${words}`); continue; }
    writeFileSync(join(work, "txt-" + lang, `${w.id}.txt`), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${tidy(out)}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`); n++;
  }
  writeFileSync(join(work, lang + "-short.tsv"), short.join("\n"));
  console.log(lang, n, "texts;", short.length, "too short;", need.size, "scanned pages,", need.size - page.size, "missing");
}

const TITLES = "data/translated/wikisource/", tsv = (f: string) => readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
/** The titled works (data/translated/wikisource/<lang>.tsv) as books, longest first in each language. One title by one author in one language comes in once. */
function list(work: string): Book[] {
  const names = new Map(tsv(TITLES + "people.tsv").map((x) => [x[0], x[1]])), out: Book[] = [], no: Record<string, number> = {}, seen = new Set<string>();
  for (const f of readdirSync(TITLES).filter((x) => x !== "people.tsv" && existsSync(join(work, x.replace(".tsv", "-works.json")))).sort()) {
    const lang = f.replace(".tsv", ""), ar = new Map(tsv(TITLES + f).map((x) => [Number(x[0]), x]));
    for (const w of JSON.parse(readFileSync(join(work, lang + "-works.json"), "utf8")) as Work[]) {
      const t = ar.get(w.id); if (!t) continue;
      const file = join("txt-" + lang, w.id + ".txt"), who = w.people.map((p) => names.get(p.q) ?? p.ar ?? "-");
      if (!existsSync(join(work, file))) { no["no text"] = (no["no text"] ?? 0) + 1; continue; }
      if (who.some((x) => x === "-" || !/[ء-ي]/.test(x))) { no["author without a name"] = (no["author without a name"] ?? 0) + 1; continue; }
      const key = [lang, t[1], who.join()].join("|"); if (seen.has(key)) { no["a second copy"] = (no["a second copy"] ?? 0) + 1; continue; } seen.add(key);
      // Greek by writers who died before 1453 is Ancient or Byzantine Greek, as Gutenberg's own list has it.
      const old = lang === "el" && w.people.every((p) => p.d < 1453), y = (n?: number) => (n == null ? "" : n < 0 ? -n + " BCE" : String(n));
      out.push({ n: w.id, subject: t[2], title: w.title.slice(0, 300), author: w.people.map((p, i) => `${p.en ?? w.author[i]?.trim()} (${y(p.b)}–${y(p.d)})`).join(", "), lang: old ? "grc" : lang, ar: [t[1], who.join(" و")],
        pop: Math.min(60, Math.round(Math.sqrt(w.chars) / 20)), ...(w.year && w.year <= 1955 ? { year: w.year } : {}), file, src: { prefix: "ws-" + lang, name: "Wikisource", url: `https://${lang}.wikisource.org/w/index.php?oldid=${w.rev}` } });
    }
  }
  console.error(out.length, "books", JSON.stringify(no)); return out;
}

if (import.meta.main) {
  const [cmd, lang, ...args] = process.argv.slice(2), arg = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; }, work = arg("--work")!;
  if (cmd === "works") await works(lang, work, Number(arg("--min") ?? 2500));
  else if (cmd === "text" && existsSync(arg("--ids")!)) await text(lang, work, new Set(readFileSync(arg("--ids")!, "utf8").split(/\s+/).map(Number)));
  else if (cmd === "list") { const i = process.argv.indexOf("--work"); writeFileSync(process.argv[process.argv.indexOf("--out") + 1], JSON.stringify({ books: list(process.argv[i + 1]) })); }
  else console.error("works | text | list: see the top of tools/shelf-wikisource.ts");
}
