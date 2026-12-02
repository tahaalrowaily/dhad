// Finds Arabic books printed before 1927 among the Bibliotheca Alexandrina's scans on archive.org, for the
// transcription section. archive.org's year field is not reliable on these items ("1900" stands in for an
// unknown year; some years are Hijri), so every candidate's own metadata is read and a book is kept only when
// its printed date is certain: a CE year 1700–1926 other than 1900, or a Hijri year up to 1345 (1926 CE).
// Writes data/scans/harvest.json (every book kept, with its pages); data/scans/items.json is what is seeded.
//   node tools/scan-harvest.ts [--limit N]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };

/** The printed year as CE when it is certain, else null. "1911." → 1911; "1320 هـ" → 1902; "1900" → null. */
export function printedCe(date: string | undefined): number | null {
  if (!date) return null;
  const s = String(date).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const ys = [...s.matchAll(/(?<!\d)(\d{4})(?!\d)/g)].map((m) => Number(m[1]));
  if (ys.length !== 1) return null; // none, or a range: not certain
  const y = ys[0];
  const hijri = /هـ|ه\b|هجري|AH/.test(s) || (y >= 1200 && y <= 1500);
  if (hijri) return y <= 1345 ? Math.round(y * 0.970224 + 621.5774) : null;
  if (y === 1900) return null;
  return y >= 1700 && y <= 1926 ? y : null;
}

const clean = (t: string) => String(t ?? "").replace(/^\d+\s*[-_]\s*/, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();

async function json(url: string): Promise<any> {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch { /* retry */ }
    if (i >= 4) return null;
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
}

if (import.meta.main) {
  const li = process.argv.indexOf("--limit"), limit = li > 0 ? Number(process.argv[li + 1]) : Infinity;
  mkdirSync("data/cache/scans", { recursive: true });
  // 1. Every candidate id (the year filter here only narrows the search; each item is checked below).
  const ids: string[] = [];
  // archive.org's scrape API pages with a cursor and has no 10,000-result cap.
  for (let cursor: string | undefined; ; ) {
    const q = new URLSearchParams({ q: "identifier:AAlexandrina-* AND mediatype:texts AND year:[1000 TO 1926]", fields: "identifier", count: "5000", ...(cursor ? { cursor } : {}) });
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
  const todo = ids.filter((id) => !(id in cache)).slice(0, limit);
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
  // 3. The books kept: Arabic, a certain printed year before 1927, pages known.
  const kept = ids.map((id) => [id, cache[id]] as const).filter(([, m]) => m && /arab|ara/i.test(String(m.language ?? "")) && m.imagecount)
    .map(([id, m]) => ({ id, m, ce: printedCe(Array.isArray(m.date) ? m.date[0] : m.date) })).filter((x) => x.ce !== null)
    .map(({ id, m, ce }) => ({ id, title: clean(Array.isArray(m.title) ? m.title[0] : m.title), author: clean(Array.isArray(m.creator) ? m.creator[0] : m.creator ?? "").replace(/^"|"$/g, ""),
      year: String(ce), press: clean(Array.isArray(m.publisher) ? m.publisher[0] : m.publisher ?? ""), pages: m.imagecount }))
    .sort((a, b) => Number(a.year) - Number(b.year) || a.id.localeCompare(b.id));
  writeFileSync("data/scans/harvest.json", JSON.stringify({ about: "Arabic books printed before 1927 among the Bibliotheca Alexandrina's scans on archive.org (tools/scan-harvest.ts); a book is kept only when its printed year is certain.", books: kept }, null, 1) + "\n");
  console.error(`${kept.length} books kept, ${kept.reduce((n, b) => n + b.pages, 0)} pages`);
}
