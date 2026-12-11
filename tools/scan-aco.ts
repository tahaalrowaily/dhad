// Arabic Collections Online (ACO, aco.dlib.nyu.edu): about 17,700 public-domain Arabic volumes scanned by NYU,
// Princeton, Cornell, Columbia, the American University of Beirut, the American University in Cairo and others,
// each with a IIIF manifest (Arabic title, the author's heading with dates) and IIIF page images.
//
//   node tools/scan-aco.ts list        reads every browse page (cached in data/cache/scans/aco/) into
//                                      data/cache/scans/aco/list.json: id, title, author, year, press, place, subjects
//   node tools/scan-aco.ts manifests   reads the manifest of each volume printed by 1955 (what it says cached in records/) into
//                                      data/cache/scans/aco/records.json: Arabic title and author, pages
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ahEndCe } from "./scan-harvest.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const DIR = "data/cache/scans/aco";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, file: string): Promise<string> {
  if (existsSync(file)) return readFileSync(file, "utf8");
  for (let tries = 0; ; tries++) {
    const r = await fetch(url, { headers: UA }).catch(() => null);
    if (r?.ok) { const t = await r.text(); writeFileSync(file, t); await sleep(400); return t; }
    if (tries >= 4) throw new Error(`${url}: ${r?.status}`);
    await sleep(3000 * (tries + 1));
  }
}

const text = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

/** The entries of one browse page: each starts at the link to its first page. */
export function parseList(html: string) {
  const parts = html.split(/<a href="https:\/\/aco\.dlib\.nyu\.edu\/book\/([a-z]+_aco\d+)\/1">/).slice(1);
  const out: any[] = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const id = parts[i], body = parts[i + 1];
    if (out.some((x) => x.id === id) || !/^[^<]*<\/a>/.test(body)) continue;
    const lines = text(body).split(/ (?=(?:Author|Category|Publisher|Place of Publication|Date of Publication|Subjects|Provider): )/);
    const f: Record<string, string> = {};
    for (const l of lines) { const m = l.match(/^(Author|Category|Publisher|Place of Publication|Date of Publication|Provider): (.*)$/); if (m) f[m[1]] = m[2].replace(/ (شاهِد فوراً|Read Online).*$/, "").trim(); }
    const ar = body.match(new RegExp(`book/${id}/1\\?lang=ar">([^<]*)<`));
    const subjects = [...body.matchAll(/class="md_subject"[^>]*>([^<]*)</g)].map((m) => text(m[1]));
    out.push({ id, latin: text(body.slice(0, body.indexOf("</a>"))), title: ar ? text(ar[1]) : "", author: f.Author ?? "", year: f["Date of Publication"] ?? "",
      press: f.Publisher ?? "", place: f["Place of Publication"] ?? "", category: f.Category ?? "", subjects, provider: f.Provider ?? "" });
  }
  return out;
}

/**
 * The year a volume was printed by: the last year in its date («1306 [1888 or 1889]» gives 1889, a span its end;
 * the Gregorian year when both are given), a Hijri year alone read as the CE year it ends in.
 */
export function yearOf(s: string): number | undefined {
  const ys = [...String(s).matchAll(/(\d{4})/g)].map((m) => Number(m[1]));
  const greg = ys.filter((y) => y >= 1700 && y <= 2100);
  if (greg.length) return Math.max(...greg);
  const h = Math.max(0, ...ys.filter((y) => y >= 1100 && y < 1500));
  return h ? Math.floor(ahEndCe(h)) : undefined;
}

/** The libraries that scanned for ACO, as sources (tools/scan-tasks.ts names them). */
export const ACO_LIBRARIES: Record<string, string> = {
  "American University of Beirut": "aco_aub", "Columbia University Libraries": "aco_columbia", "Princeton University Libraries": "aco_princeton",
  "The American University in Cairo": "aco_auc", "New York University Libraries": "aco_nyu", "Cornell University Libraries": "aco_cornell",
  "United Arab Emirates National Archives": "aco_uae",
};

const ROLE = /[,،]*\s*(author of introduction|author|editor|translator|compiler|commentator|contributor|annotator|writer of[^,]*|مؤلف|محرر|مترجم|محقق|مقدمة)[\s.,،]*$/i;
/** A catalogue heading without its role («…, author.»), a lone closing date («-1970») written as a death («d. 1970»). */
export const heading = (h: string) => String(h).replace(ROLE, "").replace(ROLE, "").replace(/[,،\s]+-\s*(\d{3,4})\s*[.,،]*$/, ", d. $1").replace(/[\s.,،]+$/, "").trim();
/** Direction marks the catalogue leaves in its Arabic fields («مدرسة نصيبين الشهيرة :‪‪‪‪»). */
const BIDI = /[‎‏‪-‮⁦-⁩]/g;
/**
 * An Arabic heading as a name, without dates or role. Its fields are joined by «،,» («السفاريني، محمد بن احمد،,
 * 1702 او 1703-1774،, مؤلف.» → «السفاريني، محمد بن احمد»); a heading of one field loses its dates.
 */
export function nameOf(h: string): string {
  const s = String(h).replace(BIDI, "").replace(/\s*\([^)]*\)/g, "");
  const parts = s.split(/،\s*,\s*/);
  const name = parts.length > 1 ? parts[0] : nameOfOne(s);
  // Catalogue leftovers after the name: «or or» (an uncertain date dropped), a title in Latin letters («Amir of Mascara»).
  return name.replace(/(?:[\s,،.\-]*\bor)+\s*$/i, "").replace(/(?<=[ء-ي][\s.,،]*)[،,]?\s*[A-Za-z][A-Za-z .]*$/, "").replace(/[\s.,،\-]+$/, "").trim();
}
const nameOfOne = (h: string) => heading(h).replace(/[,،\s]*(approximately\s*|ca\.\s*|d\.\s*)?\d{3,4}\??\s*-?\s*(approximately\s*|ca\.\s*)?(\d{3,4})?\??/g, "")
  .replace(/،\s*,/g, "،").replace(/[\s.,،]+$/, "").replace(/\s+/g, " ").trim();

/**
 * The ACO volumes printed by 1955 as harvest records (tools/scan-harvest.ts), for tools/scan-select.ts: the Arabic
 * title (a volume's «v.2» kept apart), the first author's Arabic name, every person's catalogue heading with dates
 * (the author rule reads them), the catalogue's language, the subjects (the religion rule) and the page count.
 */
export function acoBooks(): any[] {
  if (!existsSync(`${DIR}/records.json`)) return [];
  const list = new Map((JSON.parse(readFileSync(`${DIR}/list.json`, "utf8")) as any[]).map((x) => [x.id, x]));
  const recs = JSON.parse(readFileSync(`${DIR}/records.json`, "utf8")) as any[];
  const LANG: Record<string, string> = { Arabic: "ara", English: "eng", French: "fre", German: "ger", Persian: "per", Turkish: "tur", "Ottoman Turkish": "ota", Urdu: "urd", Syriac: "syc", Hebrew: "heb", Latin: "lat", Italian: "ita", "Multiple languages": "mul" };
  // A press field sometimes runs on into the date («المكتبة المحمدية، [1902 or 1903») or reads «.s.n» backwards.
  const clean = (s: string) => String(s ?? "").replace(BIDI, "").replace(/[،,]?\s*\[?\d{3,4}\b.*$/, "").replace(/^\.?\s*s[.,]\s*n\.?$/i, "")
    .replace(/[\s:;،,.\/]+$/, "").replace(/^\[|\]$/g, "").trim();
  return recs.filter((r) => r.pages > 0 && r.seq).map((r) => {
    const l = list.get(r.id) ?? r;
    // A volume mark ends the title («v.1», «v.1-2», «: 2»); «2 v. in 1» says only how the volume was bound.
    // Some records have no Arabic title («N/A»): the browse list's, else the catalogue's in Latin letters (scan-select
    // leaves such a book out unless data/scans/titles.json names it).
    const arTitle = [r.titleAr, l.title].find((t) => /[ء-ي]/.test(String(t ?? ""))) ?? l.latin ?? r.title;
    let title = String(arTitle).replace(BIDI, "").replace(/\s+/g, " ").trim(), volume = r.volume || "";
    title = title.replace(/\s*\d+\s*v\.\s*in\s*\d+\s*$/i, "").trim();
    const v = title.match(/\s*[:\/]?\s*(?:v\.|vol\.|juz[ʼ']?\.?|ج\.?)\s*(\d+(?:[-\/]\d+)?)\s*$/i) ?? title.match(/\s*:\s*(\d+)\s*$/);
    if (v) { volume ||= v[1]; title = title.slice(0, v.index).trim(); }
    // Any other part mark in Latin letters after the Arabic title («v.2 pt.1», «jild1», «nisf 2», «Appendix»).
    const tail = title.match(/(?<=[ء-ي][^A-Za-z]*?)\s*[:.]?\s*([A-Za-z][A-Za-z0-9.,:\s\/-]*)$/);
    if (tail) { volume ||= tail[1].trim(); title = title.slice(0, tail.index).trim(); }
    title = title.replace(/[\s:\/;،,.=]+$/, "").trim();
    const creators = (r.authorEn as string[]).map(heading).filter(Boolean);
    const arNames = (r.authorAr as string[]).map(nameOf).filter(Boolean);
    const place = clean(r.placeAr), press = clean(r.pressAr);
    return { id: r.id, source: ACO_LIBRARIES[l.provider] ?? "aco", title, catalog_title: l.latin, author: arNames[0] ?? creators[0] ?? "", creators,
      year: String(yearOf(r.year) ?? ""), date: r.year, press: [place, press].filter((x) => x && !/^(s\.\s*n|n\.\s*p|د\.\s*ن)|^\.?\s*s[.,]\s*n|not identifi?ed|place of publication/i.test(x)).join(" : "),
      languages: String(r.language || "Arabic").split(/;\s*/).map((x) => LANG[x] ?? x.toLowerCase()),
      subjects: Array.isArray(l.subjects) ? l.subjects : [], pages: r.pages, ...(volume ? { volume } : {}), handle: r.handle };
  });
}

if (import.meta.main) {
  mkdirSync(DIR, { recursive: true });
  const step = process.argv[2];
  if (step === "list") {
    const all: any[] = [];
    for (let p = 1; ; p++) {
      const html = await get(`https://aco.dlib.nyu.edu/browse?rpp=100&page=${p}`, `${DIR}/browse-${p}.html`);
      const got = parseList(html);
      if (!got.length) break;
      all.push(...got);
      if (p % 20 === 0) console.error(p, all.length);
    }
    const ids = new Set<string>(), list = all.filter((x) => !ids.has(x.id) && ids.add(x.id));
    writeFileSync(`${DIR}/list.json`, JSON.stringify(list, null, 0).replace(/},{/g, "},\n{") + "\n");
    console.error(`${list.length} volumes`);
  } else if (step === "manifests") {
    const list = JSON.parse(readFileSync(`${DIR}/list.json`, "utf8")) as any[];
    const max = Number(process.argv[3] ?? 1955);
    const want = list.filter((x) => (yearOf(x.year) ?? 9999) <= max);
    // A manifest is about 300 KB: only what is read from it is kept, one small file per volume.
    mkdirSync(`${DIR}/records`, { recursive: true });
    const recs: any[] = [];
    let n = 0, next = 0;
    const one = async (x: any) => {
      const file = `${DIR}/records/${x.id}.json`;
      if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
      let m: any;
      for (let tries = 0; ; tries++) {
        const r = await fetch(`https://sites.dlib.nyu.edu/viewer/api/presentation/books/${x.id}/manifest.json`, { headers: UA }).catch(() => null);
        if (r?.ok) { m = await r.json().catch(() => null); if (m) break; }
        if (r?.status === 404 || tries >= 4) return null;
        await sleep(3000 * (tries + 1));
      }
      const md: Record<string, { en: string[]; ar: string[] }> = {};
      for (const e of m.metadata ?? []) md[e.label?.en?.[0] ?? ""] = { en: e.value?.en ?? [], ar: e.value?.ar ?? [] };
      const canvases: any[] = m.items ?? [];
      // The page images are numbered from 1 in the canvases' order; a volume whose canvases are not is marked.
      const seq = canvases.every((c, i) => String(c.id ?? "").endsWith(`/canvas/${i + 1}`));
      const rec = { ...x, titleAr: m.label?.ar?.[0] ?? x.title, authorAr: md["Author/Contributor"]?.ar ?? [], authorEn: md["Author/Contributor"]?.en ?? [],
        language: md.Language?.en?.join("; ") ?? "", pressAr: md.Publisher?.ar?.[0] ?? "", placeAr: md["Place of Publication"]?.ar?.[0] ?? "",
        pages: canvases.length, seq, volume: md.Volume?.en?.[0] ?? "", handle: (md["Permanent Link"]?.en?.[0] ?? "").match(/https:\/\/hdl[^'"]+/)?.[0] ?? "",
        fields: Object.keys(md) };
      writeFileSync(file, JSON.stringify(rec));
      await sleep(250);
      return rec;
    };
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next < want.length) {
        const r = await one(want[next++]);
        if (r) recs.push(r);
        if (++n % 250 === 0) console.error(n, "/", want.length);
      }
    }));
    recs.sort((a, b) => a.id.localeCompare(b.id));
    writeFileSync(`${DIR}/records.json`, JSON.stringify(recs, null, 0).replace(/},{/g, "},\n{") + "\n");
    console.error(`${recs.length} records (printed by ${max})`);
  } else if (step === "harvest") {
    // Puts the ACO volumes into data/scans/harvest.json in place of any read before (tools/scan-harvest.ts adds them
    // too when it is rerun); tools/scan-authors.ts and tools/scan-select.ts take it from there.
    const file = "data/scans/harvest.json";
    const h = JSON.parse(readFileSync(file, "utf8"));
    const books = [...(h.books as any[]).filter((b) => !/^aco/.test(b.source ?? "")), ...acoBooks()];
    writeFileSync(file, `{\n "about": ${JSON.stringify(h.about)},\n "books": [\n` + books.map((b) => "  " + JSON.stringify(b)).join(",\n") + "\n ]\n}\n");
    console.error(`${books.filter((b) => /^aco/.test(b.source)).length} ACO volumes in the harvest (${books.length} in all)`);
  } else {
    console.error("usage: node tools/scan-aco.ts list | manifests [maxYear] | harvest");
  }
}
