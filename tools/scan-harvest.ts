// Finds Arabic books printed up to 1955 on archive.org (those after PD_YEAR, 1930 in 2026, under a stricter rule in scan-select), for the transcription section: the Bibliotheca
// Alexandrina's scans, and the scans of university and national libraries there (Toronto, McGill, Columbia,
// Princeton, BULAC, Wellcome and the other library collections in LIBRARIES; docs/SOURCES-REVIEW.md says why each
// is taken and why others are not). For the Bibliotheca Alexandrina, archive.org's year field is not reliable on these items ("1900" stands in for an
// unknown year; some years are Hijri), so every candidate's own metadata is read and a book is kept only when
// its printed date is certain: a CE year 1700–1955 other than 1900, or a Hijri year up to 1375.
// Writes data/scans/harvest.json (every book kept, with its pages); data/scans/items.json is what is seeded.
// Library scans come with their catalogue record (MARC): a CE date, subject headings, the author's dates, often the
// title and author in Arabic script. They are read in one pass from archive.org's search index (data/cache/scans/
// libraries.json); a book is kept when its catalogued date is a print year (1701–1955, not a placeholder such as
// 1800 or 1900 for «18--») and its language is Arabic. scan-select.ts applies the site's rules to both.
//   node tools/scan-harvest.ts [--limit N]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dliBooks } from "./scan-dli.ts";
import { acoBooks } from "./scan-aco.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };

/**
 * The last year whose prints are in the public domain in the US: a book is protected there for 95 years from the
 * end of its year of printing, so on 1 January 2026 the prints of 1930 came out. It moves on each January.
 */
export const PD_YEAR = new Date().getUTCFullYear() - 96;
/** Prints are harvested up to these years; one printed after PD_YEAR is taken only under scan-select's lateRule. */
export const LAST_PRINT_CE = 1955, LAST_PRINT_AH = 1375;
/** The CE year a Hijri year ends in: a print dated 1348 AH was out by the end of 1930. */
export const ahEndCe = (ah: number) => (ah + 1) * 0.970224 + 621.5774;

/** A catalogue date read as one printed year, or null when it is not certain.
 *  One year: «1911.», «1320 هـ», «[1323]».
 *  A Hijri year with its CE year in brackets, as the Bibliotheca Alexandrina catalogues: «1323 [1905]»,
 *  «1320 [1902 او 1903]»; the bracket must agree with the Hijri year (within a year), or the date is not certain.
 *  A run of volumes, «1313-1315 [1895-1898]» or «1886-1888.»: the last year, when every volume was out by then. */
function printedYear(date: string | undefined): { y: number; hijri: boolean } | null {
  if (!date) return null;
  const s = String(date).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const years = (t: string) => [...t.matchAll(/(?<!\d)(\d{4})(?!\d)/g)].map((m) => Number(m[1]));
  const isHijri = (y: number) => /هـ|ه\b|هجري|AH/.test(s) || (y >= 1200 && y <= 1500);
  const all = years(s);
  if (all.length === 1) return { y: all[0], hijri: isHijri(all[0]) };
  // The bracket is the first one that holds a year; the main part is the rest.
  const br = (s.match(/\[[^\]]*\d{4}[^\]]*\]/) ?? [""])[0];
  const main = years(br ? s.replace(br, " ") : s), inBr = years(br);
  const run = (ys: number[], t: string) => ys.length === 2 && ys[0] <= ys[1] && ys[1] - ys[0] <= 30 && /\d{4}\s*-\s*\d{4}/.test(t);
  const mainText = br ? s.replace(br, " ") : s;
  let y: number;
  if (main.length === 1) y = main[0];
  else if (run(main, mainText)) y = main[1];
  else return null;
  if (!br) return { y, hijri: isHijri(y) };
  // A bracket beside a Hijri year: each CE year in it lies within a year of the Hijri year's.
  if (!(y >= 1200 && y <= 1500)) return null;
  const lo = main[0] * 0.970224 + 621.5774, hi = (y + 1) * 0.970224 + 621.5774;
  return inBr.length && inBr.every((c) => c >= lo - 1 && c <= hi + 1) ? { y, hijri: true } : null;
}

/** The printed year as Hijri when the date gives it so, else null («1320 هـ» → 1320; «1323 [1905]» → 1323). */
export function printedAh(date: string | undefined): number | null {
  const p = printedYear(date);
  return p && p.hijri ? p.y : null;
}

/** The printed year as CE when it is certain, else null. "1911." → 1911; "1320 هـ" → 1902; "1323 [1905]" → 1905;
 *  "1900" → null (a placeholder). */
export function printedCe(date: string | undefined): number | null {
  const p = printedYear(date);
  if (!p) return null;
  if (p.hijri) return p.y <= LAST_PRINT_AH ? Math.round(p.y * 0.970224 + 621.5774) : null;
  if (p.y === 1900) return null;
  return p.y >= 1700 && p.y <= LAST_PRINT_CE ? p.y : null;
}

const clean = (t: string) => String(t ?? "").replace(/^\d+\s*[-_]\s*/, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();

async function json(url: string): Promise<any> {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch { /* retry */ }
    if (i >= 4) return null;
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
}

/** The library collections on archive.org taken: each scanned and catalogued by the library itself. */
export const LIBRARIES = ["university_of_toronto", "toronto", "robarts", "mcgilluniversity", "ColumbiaUniversityLibraries", "Princeton", "bulac",
  "europeanlibraries", "wellcomelibrary", "medicalheritagelibrary", "ukmhl", "OhioStateUniversityLibrary", "duke_libraries", "brigham_young_university",
  "library_of_congress", "university_of_illinois_urbana-champaign", "uclalibrarypreservation", "getty", "prscr", "rbcgen", "cdl", "americana"];

/** Which library a scan comes from, by its identifier and collections. */
export function libraryOf(id: string, collections: string[]): string {
  if (/^AAlexandrina-/.test(id)) return "bibalex";
  if (/^McGill/.test(id)) return "mcgill";
  if (/^ldpd_/.test(id) || collections.includes("ColumbiaUniversityLibraries")) return "columbia";
  if (/^(BULAC|BIULO|MS)\./.test(id) || collections.includes("bulac")) return "bulac";
  if (collections.includes("bethmardutho")) return "bethmardutho";
  if (collections.includes("Princeton")) return "princeton";
  if (collections.some((c) => /toronto|robarts/.test(c))) return "toronto";
  if (collections.some((c) => /wellcome|medicalheritage|ukmhl/.test(c))) return "wellcome";
  if (collections.includes("europeanlibraries")) return "european";
  return collections.find((c) => c !== "americana" && LIBRARIES.includes(c)) ?? "americana";
}

/** A catalogued (MARC) date as the CE print year, or null. Library records give CE years; 1700, 1800 and 1900 stand for «17--», «18--», «19--». */
export function catalogueCe(date: string | undefined): number | null {
  const ys = [...String(date ?? "").matchAll(/(?<!\d)(\d{4})(?!\d)/g)].map((m) => Number(m[1]));
  if (ys.length !== 1) return null;
  const y = ys[0];
  return y > 1700 && y <= LAST_PRINT_CE && y !== 1800 && y !== 1900 ? y : null;
}

/** An author's death year CE from a catalogue heading: «…, 1598 or 9-1680 or 81» → 1680, «…, d. 1578» → 1578, «(1712-1773)» → 1773; null when not given. */
export function headingDeath(h: string): number | null {
  const s = String(h ?? "");
  let m = /(?:^|[\s,(])(?:ca\.\s*)?\d{3,4}\??(?:\s*or\s*\d{1,4})?\s*-\s*(?:ca\.\s*)?(\d{3,4})(?!\d)/.exec(s);
  if (m) return Number(m[1]);
  m = /\bd\.\s*(?:ca\.\s*)?(\d{3,4})(?!\d)/.exec(s);
  return m ? Number(m[1]) : null;
}

const arr = (v: any): string[] => (v == null ? [] : Array.isArray(v) ? v.map(String) : [String(v)]);
/** The Arabic-script part of a catalogue field («نشر المثاني Našr al-maṯānī» → «نشر المثاني»). */
export const arabicPart = (s: string) => (s.match(/[؀-ۿ][؀-ۿ\s\d٠-٩:،؛.\-\[\]()«»"!؟,]*[؀-ۿ\])]|[؀-ۿ]/g) ?? []).join(" ").replace(/\s+/g, " ").trim();

/** The library scans: one scrape of archive.org's search index, then the page list of those it gives no count for. */
export async function libraryBooks(): Promise<any[]> {
  const cacheFile = "data/cache/scans/libraries.json";
  const rows: any[] = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, "utf8")) : [];
  if (!rows.length) {
    const fields = "identifier,title,creator,date,language,subject,publisher,imagecount,title-alt-script,creator-alt-script,collection,contributor,volume,licenseurl";
    const q = `mediatype:texts AND (language:ara OR language:arabic OR language:Arabic) AND collection:(${LIBRARIES.join(" OR ")}) AND NOT identifier:AAlexandrina-*`;
    for (let cursor: string | undefined; ; ) {
      const d = await json("https://archive.org/services/search/v1/scrape?" + new URLSearchParams({ q, fields, count: "5000", ...(cursor ? { cursor } : {}) }));
      rows.push(...(d?.items ?? []));
      cursor = d?.cursor;
      if (!cursor) break;
    }
    writeFileSync(cacheFile, JSON.stringify(rows));
  }
  const pagesFile = "data/cache/scans/library-pages.json";
  const pages: Record<string, number | null> = existsSync(pagesFile) ? JSON.parse(readFileSync(pagesFile, "utf8")) : {};
  const books: any[] = [];
  for (const x of rows) {
    const id = x.identifier as string, cols = arr(x.collection);
    const ce = catalogueCe(arr(x.date)[0]);
    const langs = arr(x.language).map((l) => l.toLowerCase());
    if (ce === null || !langs.some((l) => /^(ara|arabic)$/.test(l))) continue;
    const title = arr(x.title)[0] ?? "", alt = arr(x["title-alt-script"])[0] ?? "";
    const creators = arr(x.creator).filter((c) => c.trim());
    const altAuthors = arr(x["creator-alt-script"]);
    books.push({
      id, source: libraryOf(id, cols), title: (/[؀-ۿ]/.test(alt) ? alt : arabicPart(title)) || title, catalog_title: title,
      author: altAuthors[0] || arabicPart(creators[0] ?? "") || (creators[0] ?? "").replace(/,?\s*(author|editor)\.?$/, ""),
      creators, ...(altAuthors.length ? { creators_ar: altAuthors } : {}), year: String(ce), press: clean(arr(x.publisher)[0] ?? ""), languages: langs,
      subjects: arr(x.subject).flatMap((s) => s.split(/;/)).map((s) => s.trim()).filter((s) => s && !/Digitized Title/.test(s)), collections: cols,
      ...(arr(x.volume)[0] ? { volume: arr(x.volume)[0] } : {}), pages: Number(x.imagecount) || pages[id] || null,
    });
  }
  const todo = books.filter((b) => !b.pages && !(b.id in pages));
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(todo.slice(i, i + 6).map(async (b) => {
      const files = await json(`https://archive.org/metadata/${b.id}/files`);
      const pn = (files?.result ?? []).map((f: any) => f.name as string).find((n: string) => n.endsWith("_page_numbers.json"));
      pages[b.id] = pn ? (await json(`https://archive.org/download/${b.id}/${encodeURIComponent(pn)}`))?.pages?.length ?? null : null;
      b.pages = pages[b.id];
    }));
    if (i % 120 === 0) { writeFileSync(pagesFile, JSON.stringify(pages)); console.error(`pages: ${i} of ${todo.length}`); }
    await new Promise((ok) => setTimeout(ok, 300));
  }
  writeFileSync(pagesFile, JSON.stringify(pages));
  return books.filter((b) => b.pages);
}

/** The Bibliotheca Alexandrina's scans searched: archive.org's year only narrows the search (a Hijri year such as 1350 is in the range too); each item's own date decides. */
const BIBALEX_QUERY = `identifier:AAlexandrina-* AND mediatype:texts AND year:[1000 TO ${LAST_PRINT_CE + 1}]`;

/** Subject headings of the Bibliotheca Alexandrina's scans (for the shelves), from the search index. */
async function bibalexSubjects(): Promise<Record<string, string[]>> {
  const f = `data/cache/scans/bibalex-subjects-${LAST_PRINT_CE}.json`;
  if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  const out: Record<string, string[]> = {};
  for (let cursor: string | undefined; ; ) {
    const d = await json("https://archive.org/services/search/v1/scrape?" + new URLSearchParams({ q: BIBALEX_QUERY, fields: "identifier,subject", count: "5000", ...(cursor ? { cursor } : {}) }));
    for (const x of d?.items ?? []) out[x.identifier] = arr(x.subject);
    cursor = d?.cursor;
    if (!cursor) break;
  }
  writeFileSync(f, JSON.stringify(out));
  return out;
}

if (import.meta.main) {
  const li = process.argv.indexOf("--limit"), limit = li > 0 ? Number(process.argv[li + 1]) : Infinity;
  mkdirSync("data/cache/scans", { recursive: true });
  // 1. Every candidate id (the year filter here only narrows the search; each item is checked below).
  const ids: string[] = [];
  // archive.org's scrape API pages with a cursor and has no 10,000-result cap.
  for (let cursor: string | undefined; ; ) {
    const q = new URLSearchParams({ q: BIBALEX_QUERY, fields: "identifier", count: "5000", ...(cursor ? { cursor } : {}) });
    const d = await json("https://archive.org/services/search/v1/scrape?" + q);
    ids.push(...(d?.items ?? []).map((x: any) => x.identifier));
    cursor = d?.cursor;
    if (!cursor) break;
  }
  console.error(`${ids.length} candidates`);
  // 2. Each item's metadata, kept in data/cache/scans so a second run reads only new ones.
  const cacheFile = "data/cache/scans/metadata.json";
  const cache: Record<string, any> = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, "utf8")) : {};
  let done = 0;
  // Read again: a cached record with no page count whose date is now in range (its pages were not read then).
  const stale = (m: any) => m && !m.imagecount && printedCe(Array.isArray(m.date) ? m.date[0] : m.date) !== null && /arab|ara/i.test(String(m.language ?? ""));
  const todo = ids.filter((id) => !(id in cache) || stale(cache[id])).slice(0, limit);
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(todo.slice(i, i + 6).map(async (id) => {
      // The whole record (its files too): these items give no imagecount, so the pages come from the scan's own
      // page list (…_page_numbers.json), read only for a book whose printed year is certain.
      const full = await json(`https://archive.org/metadata/${id}`);
      const m = full?.metadata ?? null;
      let pages: number | null = Number(m?.imagecount) || null;
      if (m && !pages && printedCe(Array.isArray(m.date) ? m.date[0] : m.date) !== null && /arab|ara/i.test(String(m.language ?? ""))) {
        const pn = (full.files ?? []).map((f: any) => f.name as string).find((n: string) => n.endsWith("_page_numbers.json"));
        if (pn) pages = (await json(`https://archive.org/download/${id}/${encodeURIComponent(pn)}`))?.pages?.length ?? null;
      }
      cache[id] = m ? { title: m.title, creator: m.creator, publisher: m.publisher, date: m.date, language: m.language, imagecount: pages } : null;
    }));
    done += 6;
    if (done % 600 === 0) { writeFileSync(cacheFile, JSON.stringify(cache)); console.error(`${done} of ${todo.length}`); }
    await new Promise((ok) => setTimeout(ok, 300));
  }
  writeFileSync(cacheFile, JSON.stringify(cache));
  // 3. The books kept: Arabic, a certain printed year up to LAST_PRINT_CE, pages known. A Hijri date is kept beside
  // its CE year (`ah`), so scan-select can tell a print of 1349 AH from one of 1930.
  const dateOf = (m: any) => (Array.isArray(m.date) ? m.date[0] : m.date);
  const kept = ids.map((id) => [id, cache[id]] as const).filter(([, m]) => m && /arab|ara/i.test(String(m.language ?? "")) && m.imagecount)
    .map(([id, m]) => ({ id, m, ce: printedCe(dateOf(m)), ah: printedAh(dateOf(m)) })).filter((x) => x.ce !== null)
    .map(({ id, m, ce, ah }) => ({ id, title: clean(Array.isArray(m.title) ? m.title[0] : m.title), author: clean(Array.isArray(m.creator) ? m.creator[0] : m.creator ?? "").replace(/^"|"$/g, ""),
      year: String(ce), ...(ah ? { ah: String(ah) } : {}), press: clean(Array.isArray(m.publisher) ? m.publisher[0] : m.publisher ?? ""), pages: m.imagecount }))
    .sort((a, b) => Number(a.year) - Number(b.year) || a.id.localeCompare(b.id));
  const subjects = await bibalexSubjects();
  const books = [...kept.map((b) => ({ ...b, source: "bibalex", subjects: (subjects[b.id] ?? []).filter((s) => !/bibalex/.test(s)) })), ...await libraryBooks(), ...await dliBooks(), ...acoBooks()];
  const about = "Arabic books printed up to 1955 on archive.org (tools/scan-harvest.ts): the Bibliotheca Alexandrina's scans (kept only when the printed year is certain) and the scans of the library collections in LIBRARIES (kept when the catalogued date is a print year and the language Arabic), the Digital Library of India scans that match one OpenITI work by title and author (tools/scan-dli.ts), and the Arabic Collections Online volumes (NYU's IIIF, tools/scan-aco.ts).";
  writeFileSync("data/scans/harvest.json", `{\n "about": ${JSON.stringify(about)},\n "books": [\n` + books.map((b) => "  " + JSON.stringify(b)).join(",\n") + "\n ]\n}\n");
  const by = new Map<string, number>(); for (const b of books) by.set(b.source, (by.get(b.source) ?? 0) + 1);
  console.error(`${books.length} books kept, ${books.reduce((n, b) => n + b.pages, 0)} pages: ${[...by].map(([k, n]) => k + " " + n).join(", ")}`);
}
