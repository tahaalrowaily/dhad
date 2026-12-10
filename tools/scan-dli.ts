// The Digital Library of India's Arabic scans on archive.org (collection `digitallibraryindia`): public domain prints,
// mostly from Hyderabad (Osmania University, the State Central Library), but catalogued in a loose Latin spelling
// («Tazkiratul Hifaz», «Shams Ud Din Abi Abdullah Zahbi»), with no dates for the author, and OCR that reads little.
// So a scan is taken only when its title and its author both match one work of OpenITI's catalogue: the work then
// gives the author's death year, the Arabic title and author, the shelf, and the religion rules (the same as for the
// OpenITI books: Sunni-only religious works, authors died by 1375 AH). A scan that matches no work, or more than one,
// is left out. tools/scan-harvest.ts adds the matched ones to the harvest; tools/scan-select.ts applies the rest of
// the scan rules (print year, one copy of each printing, the OCR language sample, the rule for prints after 1930).
//
//   node tools/scan-dli.ts        match, and write data/scans/dli-matches.json (every match, for checking)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readTsv, select, RELEASE } from "./openiti-select.ts";
import { printedAh, printedCe } from "./scan-harvest.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const CACHE = "data/cache/scans/dli-arabic.json";
// A function: openiti-select.ts reaches this file again through scan-select.ts, before RELEASE is set.
const tsv = () => `data/cache/openiti-release/OpenITI_metadata_${RELEASE.replace(/\./g, "-")}.tsv`;

/** Words that say nothing of which work it is: articles, kinship words, honorifics, volume marks, numerals. */
const STOP = new Set(("al el ul il ud ad ur us un ut ush e wa wal fi fil min ma ala ila an li lil bi bil kitab kitabu kitabul kitabus kitabut kitaab ibnul ibnil ibnu vol volume part parts no pt jild juz juzw juzaau aljuzaau aljuz " +
  "i ii iii iv v vi vii viii ix x xi xii first second third fourth al-awwal al-thani awwal thani salis rabi ibn ibni ibne bin bn abu abi abw abil abul aba umm imam alimam " +
  "shaikh shaykh shaik shaikh-ul sheikh shekh allama allamah hazrat maulana moulana molana mulla qazi qadi hafiz hafiz-ul sayyid syed saiyid sayed mir ").split(/\s+/).filter(Boolean));

/** A word's consonant skeleton, so that the many Latin spellings of one Arabic word meet: «Tazkiratul» and «Tadhkira» → «tzkr». */
export function skel(word: string): string {
  let w = word.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'`ʼʻʾʿ~]/g, "");
  w = w.replace(/^(al|el|ul|il)-?(?=[a-z]{3})/, "");
  if (w.length > 6) w = w.replace(/(ush|ul|ut|us|un|ur|ud|uz|il|in|ir|is|it|id)$/, "");
  w = w.replace(/dh|zh/g, "z").replace(/th/g, "s").replace(/sh/g, "s").replace(/kh/g, "k").replace(/gh/g, "g").replace(/ph/g, "f")
    .replace(/q/g, "k").replace(/v/g, "w").replace(/c/g, "").replace(/[aeiouwy]/g, "").replace(/(.)\1+/g, "$1");
  return w.replace(/[ht]$/, "");
}

/** The telling words of a title or name, as skeletons. «TadhkiraHuffaz» is split at its capitals. */
export function words(s: string): string[] {
  return String(s ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").split(/[\s\-_,.:;()\[\]/&]+/).map((x) => x.toLowerCase().replace(/[’'`ʼʻʾʿ~]/g, ""))
    .filter((x) => x && !STOP.has(x) && !/^\d+$/.test(x)).map(skel).filter((x) => x.length >= 2 && !TITLES.has(x));
}

/**
 * Honorifics as skeletons, however they are spelt («Als’~yk’» al-Shaykh, «Alel~amh» al-Allama, «Alealim», «Alqad’y»
 * al-Qadi): «Als’~yk’ Fars Aafndy» is not Ibn al-Sikkit.
 */
const TITLES = new Set(["sk", "lm", "kd", "mm"]);

const lev = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
/**
 * Two skeletons are one word: the same, or (four letters or more) one letter apart.
 */
export const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && lev(a, b) <= 1);
/** A title in English («Commentary on the Hidayah», «… tr. by …»): a translation or a book about the work, not a print of it. */
const ENGLISH = /\b(the|of|and|with|on|commentary|translation|translated|tr|notes|edited|by|selections?|history|grammar|introduction)\b/i;
/** In titles only (names are too short for it): the scan's word may be the work's with the article joined to its end. */
const sameInTitle = (a: string, b: string) => same(a, b) || (a.length >= 2 && b.length === a.length + 1 && b.startsWith(a) && /[lnsrdzt]$/.test(b));

/** Names too common to tell an author by (Muhammad, Ahmad, Ali, Abd Allah…). */
const COMMON = new Set(["mhmd", "mhd", "hmd", "l", "bdlh", "bdl", "bdlrhmn", "brhm", "smd", "hsn", "hsyn", "mr", "sms", "dn", "bkr", "slmn", "sf", "zd", "mhmmd"].map(skel));

export interface Work { book: string; title: string; author: string; died: number; genre: string; titleWords: string[][]; authorWords: string[] }

/** The works a print may be of: every work of OpenITI's catalogue the site's rules allow, whatever its typed versions. */
export function works(): Work[] {
  const rows = readTsv(tsv());
  const lat = new Map<string, { title: Set<string>; author: string }>();
  for (const r of rows) {
    const e = lat.get(r.book) ?? { title: new Set<string>(), author: r.book.split(".")[0].replace(/^\d+/, "") };
    e.title.add(r.book.split(".")[1]);
    for (const t of String(r.title_lat ?? "").split(" :: ")) if (t.trim()) e.title.add(t);
    lat.set(r.book, e);
  }
  return select(rows, new Set(), true).taken.map((t) => {
    const e = lat.get(t.book)!;
    return { book: t.book, title: t.title, author: t.author, died: t.died, genre: t.genre,
      titleWords: [...e.title].map(words).filter((w) => w.length), authorWords: words(e.author).filter((w) => !COMMON.has(w)) };
  });
}

/**
 * The work a scan is of, when exactly one fits: every telling word of the work's author name is in the scan's
 * author, and the work's title and the scan's title hold the same telling words (one more word in the scan's title
 * at most, never a third of it: «al-Tanbih … li-ma fi Dhayl Tadhkirat al-Huffaz» is another book than Tadhkirat
 * al-Huffaz).
 */
export function matchWork(title: string, creator: string, all: Work[], byWord = index(all)): Work | null {
  if (ENGLISH.test(title)) return null;
  const t = words(title), a = words(creator);
  if (!t.length || !a.length) return null;
  const fits = new Set<Work>();
  for (const w of new Set(t.flatMap((x) => byWord.get(x) ?? []))) {
    if (!w.authorWords.length || !w.authorWords.every((x) => a.some((y) => same(x, y)))) continue;
    // A short name («Sina», two letters) tells little: its title must match whole.
    const short = w.authorWords.join("").length < 3;
    for (const tw of w.titleWords) {
      const ok = tw.every((x) => t.some((y) => sameInTitle(x, y)));
      const extra = t.filter((y) => !tw.some((x) => sameInTitle(x, y))).length;
      const telling = tw.join("").length >= (tw.length === 1 ? 5 : 4);
      // OpenITI often names a work by its first words («QawlMusaddad» for «al-Qawl al-Musaddad fi al-Dhabb an
      // al-Musnad»): two words or more that begin the scan's title, in order, are the work too.
      const opens = tw.length >= 2 && tw.every((x, i) => t[i] !== undefined && sameInTitle(x, t[i]));
      if (short ? ok && telling && tw.length >= 2 && extra === 0 : ok && telling && (opens || (extra <= 1 && extra * 3 < t.length))) { fits.add(w); break; }
    }
  }
  return fits.size === 1 ? [...fits][0] : null;
}

function index(all: Work[]): Map<string, Work[]> {
  const m = new Map<string, Work[]>();
  for (const w of all) for (const x of new Set(w.titleWords.flat())) m.set(x, [...(m.get(x) ?? []), w]);
  return m;
}

async function scrape(): Promise<any[]> {
  if (existsSync(CACHE)) return JSON.parse(readFileSync(CACHE, "utf8")).items;
  const q = "collection:digitallibraryindia AND language:(Arabic OR ara)";
  const fields = "identifier,title,date,creator,language,subject,publisher,description,imagecount";
  const r = await fetch("https://archive.org/services/search/v1/scrape?" + new URLSearchParams({ q, fields, count: "10000" }), { headers: UA });
  const d = await r.json() as any;
  writeFileSync(CACHE, JSON.stringify(d));
  return d.items;
}

const arr = (v: any): string[] => (v == null ? [] : Array.isArray(v) ? v.map(String) : [String(v)]);
const field = (desc: string, name: string) => (desc.match(new RegExp(`dc\\.${name.replace(/\./g, "\\.")}:\\s*([^<\\n]*?)\\s*(?:<br|dc\\.|$)`)) ?? [])[1]?.trim() ?? "";

/** The matched scans, as harvest records (source «dli»). */
export async function dliBooks(): Promise<any[]> {
  const items = await scrape(), all = works(), byWord = index(all);
  const books: any[] = [], matches: any[] = [];
  for (const x of items) {
    const langs = arr(x.language).map((l) => l.toLowerCase());
    if (langs.length !== 1 || !/^(ara|arabic)$/.test(langs[0])) continue;
    const y = (String(arr(x.date)[0] ?? "").match(/^(\d{4})/) ?? [])[1];
    // 1800 stands for "year not known" in this catalogue (351 items, Taj al-Arus among them): no print year.
    const ce = y && y !== "1800" ? printedCe(y) : null;
    if (ce === null) continue;
    const title = arr(x.title)[0] ?? "", creator = arr(x.creator)[0] ?? "";
    const w = matchWork(title, creator, all, byWord);
    if (!w) continue;
    const desc = arr(x.description).join(" ");
    const pages = Number(field(desc, "description.totalpages")) || Number(x.imagecount) || 0;
    if (!pages) continue;
    const press = field(desc, "publisher").replace(/^-$/, "");
    const ah = printedAh(y!);
    matches.push({ id: x.identifier, catalog_title: title, creator, year: y, work: w.book, title: w.title, author: w.author });
    books.push({ id: x.identifier, source: "dli", title: w.title, catalog_title: title, author: w.author, creators: [creator], year: String(ce), ...(ah ? { ah: String(ah) } : {}),
      press, languages: langs, subjects: arr(x.subject), pages, work: w.book, died: w.died, work_genre: w.genre });
  }
  writeFileSync("data/scans/dli-matches.json", `{\n "about": "Digital Library of India scans matched to one OpenITI work by title and author (tools/scan-dli.ts).",\n "matches": [\n` +
    matches.map((m) => "  " + JSON.stringify(m)).join(",\n") + "\n ]\n}\n");
  return books;
}

if (import.meta.main) {
  const b = await dliBooks();
  console.log(`${b.length} scans matched to a work, ${b.reduce((n, x) => n + x.pages, 0)} pages`);
}
