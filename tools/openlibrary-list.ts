// Open Library's monthly lists as one searchable file: the books printed to 1930 that archive.org has scans of.
// Their service is not asked in bulk; they publish the whole list each month for this (openlibrary.org/developers/dumps).
//   node tools/openlibrary-list.ts make --editions ol_dump_editions.txt.gz --authors ol_dump_authors.txt.gz --out <dir>
//     → <dir>/openlibrary-<language>.tsv.gz: archive item, title, author, died, year, language, subjects
//   node tools/openlibrary-list.ts find --in <dir> [--lang fre] <words…>
// Religious works are left out here: the library takes one only when its Sunni author is known.
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip, createGzip } from "node:zlib";
import { join } from "node:path";

export const LAST = 1930;
export interface Edition { item: string; title: string; authors: string[]; by: string; year: number; lang: string; subjects: string }

/** The year a book was printed: the first year in its date that can be one («[c1887]», «1901-05»); 0 when there is none. */
export const yearOf = (s: unknown) => Number(/(?:^|\D)(1[4-9]\d\d|20\d\d)(?!\d)/.exec(String(s ?? ""))?.[1] ?? 0);

const FAITH = /\b(bible|biblical|testament|gospels?|christian\w*|jesus|church(?:es)?|catholic|protestant\w*|sermons?|theolog\w*|missions?|missionar\w*|hymns?|prayers?|prayer-books?|devotional|liturg\w*|catechisms?|clergy|bishops?|popes?|saints?|monastic\w*|jesuits?|judaism|talmud|hindu\w*|buddh\w*|islam\w*|koran|qur'?an|muhammadan\w*|mormon\w*|quakers?|baptists?|methodist\w*|presbyterian\w*|lutheran\w*|calvin\w*|religio\w*|god|spiritualism|theosoph\w*|occult\w*|witchcraft|magic|astrology|freemason\w*)\b/i;
/** Told by its Library of Congress class (BL–BX), its Dewey class (2xx), or its subjects and title. */
export function ofFaith(e: { lc_classifications?: string[]; dewey_decimal_class?: string[]; subjects?: string[]; title?: string; subtitle?: string }): boolean {
  if ((e.lc_classifications ?? []).some((c) => /^\s*B[LMPQRSTVX]\s*\d/.test(String(c)))) return true;
  if ((e.dewey_decimal_class ?? []).some((c) => /^\s*2\d\d(?!\d)/.test(String(c)))) return true;
  return FAITH.test([...(e.subjects ?? []), e.title, e.subtitle].join(" ; "));
}
const flat = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

/** One line of the editions list, or null when the book is not for this list. */
export function edition(line: string): Edition | null {
  if (!line.includes('"ocaid"') || !line.includes('"publish_date"')) return null;
  const e = JSON.parse(line.slice(line.indexOf("{"))), year = yearOf(e.publish_date), title = flat([e.title_prefix, e.title].filter(Boolean).join(" "));
  if (!e.ocaid || !title || !year || year > LAST || ofFaith(e)) return null;
  return {
    item: flat(e.ocaid), title: flat(e.subtitle ? `${title}: ${e.subtitle}` : title), authors: (e.authors ?? []).map((a: any) => a?.key).filter(Boolean), by: flat(e.by_statement), year,
    lang: /\/languages\/([a-z]{3})$/.exec(e.languages?.[0]?.key ?? "")?.[1] ?? "und", subjects: [...new Set((e.subjects ?? []).map(flat))].slice(0, 4).join("; "),
  };
}
export const row = (e: Edition, names: Map<string, [string, number]>) => {
  const a = e.authors.map((k) => names.get(k)).filter(Boolean) as [string, number][];
  return [e.item, e.title, a.map((x) => x[0]).join("; ") || e.by, a[0]?.[1] || "", e.year, e.lang, e.subjects].join("\t");
};
/** Letters and numbers alone, marks off, to compare what is asked with what is listed. */
export const plain = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const lines = (f: string) => createInterface({ input: createReadStream(f, { highWaterMark: 1 << 20 }).pipe(createGunzip({ chunkSize: 1 << 18 })), crlfDelay: Infinity });

async function make(editions: string, authors: string, out: string) {
  // A kept piece of a line would keep the whole line in memory: own copies, as bytes.
  const own = (x: string) => Buffer.from(x).toString();
  const all: string[] = [], want = new Set<string>(), names = new Map<string, [string, number]>(), items = new Set<string>();
  let n = 0;
  for await (const l of lines(editions)) {
    if (++n % 5e6 === 0) console.error(`${n / 1e6}M editions read, ${all.length} kept`);
    const e = edition(l);
    if (!e || items.has(e.item)) continue;
    items.add(own(e.item)); all.push(own(JSON.stringify(e))); for (const a of e.authors) if (!want.has(a)) want.add(own(a));
  }
  for await (const l of lines(authors)) {
    const k = /\t(\/authors\/OL\d+A)\t/.exec(l)?.[1];
    if (!k || !want.has(k)) continue;
    const a = JSON.parse(l.slice(l.indexOf("{")));
    names.set(own(k), [own(flat(a.name ?? a.personal_name)), yearOf(a.death_date)]);
  }
  mkdirSync(out, { recursive: true });
  const by = new Map<string, Edition[]>();
  for (const x of all) { const e: Edition = JSON.parse(x); (by.get(e.lang) ?? by.set(e.lang, []).get(e.lang)!).push(e); }
  for (const [lang, l] of [...by].sort((a, b) => b[1].length - a[1].length)) {
    l.sort((a, b) => a.year - b.year || (a.item < b.item ? -1 : 1));
    const z = createGzip({ level: 9 }), f = createWriteStream(join(out, `openlibrary-${lang}.tsv.gz`));
    z.pipe(f);
    z.write("item\ttitle\tauthor\tdied\tyear\tlanguage\tsubjects\n");
    for (const e of l) if (!z.write(row(e, names) + "\n")) await new Promise((ok) => z.once("drain", ok));
    z.end(); await new Promise((ok) => f.on("close", ok));
    console.error(`${lang}: ${l.length}`);
  }
  console.error(`${all.length} books printed to ${LAST}, in ${by.size} languages, of ${n} editions`);
}
async function find(dir: string, lang: string | undefined, asked: string[]) {
  const q = plain(asked.join(" ")).split(" ");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".tsv.gz") && (!lang || f === `openlibrary-${lang}.tsv.gz`))) for await (const l of lines(join(dir, f))) { const p = ` ${plain(l)}`; if (q.every((w) => p.includes(" " + w))) console.log(l); }
}

if (import.meta.main) {
  const argv = process.argv.slice(3), a = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv.splice(i, 2)[1] : undefined; }, what = process.argv[2];
  if (what === "make") { const e = a("--editions"), u = a("--authors"), o = a("--out"); if (!e || !u || !o || !existsSync(e) || !existsSync(u)) throw new Error("usage: see the top of tools/openlibrary-list.ts"); await make(e, u, o); }
  else if (what === "find") { const d = a("--in"), l = a("--lang"); if (!d || !argv.length) throw new Error("usage: see the top of tools/openlibrary-list.ts"); await find(d, l, argv); }
  else { console.error("usage: see the top of tools/openlibrary-list.ts"); process.exit(1); }
}
