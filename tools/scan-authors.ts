// The authors of the harvested scans (data/scans/harvest.json) on Wikidata, for the site's rule that an author
// must have died by 1375 AH (1956 CE). archive.org gives the name only («الجوهري، إسماعيل بن حماد»), so the name is
// searched as written and in its usual order («إسماعيل بن حماد الجوهري»), and every human Wikidata finds is kept
// with his birth and death years. Nothing is decided here: tools/scan-select.ts reads these candidates.
// Writes data/scans/authors.json; read-only on Wikidata (CC0). Answers are cached in data/cache/scans/wikidata.json.
//   node tools/scan-authors.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { headingDeath } from "./scan-harvest.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const API = "https://www.wikidata.org/w/api.php";

/** A creator field as names to search: the parts of a joint authorship, each as written and in its usual order. */
export function namesOf(creator: string): string[][] {
  const s = creator.replace(/[‎‏"«»\[\]()]/g, " ").replace(/\s+/g, " ").trim().replace(/[.،,\s]+$/, "");
  return s.split(/\s+و\s+(?=\S)|\s*؛\s*/).map((one) => {
    const parts = one.split(/\s*[،,]\s*/).filter((p) => p && !/\d/.test(p));
    const forms = new Set<string>();
    if (parts.length >= 2) forms.add(`${parts[1]} ${parts[0]}`.trim());
    forms.add(parts.join(" ").trim());
    if (parts.length >= 2 && parts[0].includes(" ")) forms.add(parts[0]);   // «مالك بن أنس ، أبو عبد الله»
    // A classical name («الغزالي، أبو حامد محمد بن محمد») is known on Wikidata by its nisba alone («الغزالي»).
    if (parts.length >= 2 && / بن /.test(parts[1]) && /^ال\S+$/.test(parts[0])) forms.add(parts[0]);
    // The same with the usual spelling: a final «ى» that is «ي», a bare alif that takes a hamza.
    for (const f of [...forms]) {
      const g = f.replace(/ى(?=\s|$)/g, "ي").replace(/(^|\s)احمد/g, "$1أحمد").replace(/(^|\s)ابراهيم/g, "$1إبراهيم").replace(/(^|\s)اسماعيل/g, "$1إسماعيل").replace(/(^|\s)امين/g, "$1أمين").replace(/(^|\s)اسعد/g, "$1أسعد");
      forms.add(g);
    }
    return [...forms].filter((f) => f.length >= 3);
  }).filter((f) => f.length);
}

/** A creator that is a press, a library or a body, not a person. */
export const institution = (creator: string) => /^\s*$|د\.?\s*ن|مطبعة|المطبعة|دار\s|نقابة|جمعية|وزارة|نظارة|مكتبة|الحكومة|مجلس|لجنة|شركة|مدرسة|المدرسة|جامعة|الجامعة|ادارة|إدارة|^مصر\.?$|طبع بمعرفة|Leroux|Brill|Imprimerie|Librairie|Verlag|Société/.test(creator);

const yearOf = (claim: any): number | null => {
  const t = claim?.mainsnak?.datavalue?.value?.time as string | undefined;
  const m = t && /^([+-])(\d+)-/.exec(t);
  return m ? (m[1] === "-" ? -1 : 1) * Number(m[2]) : null;
};

async function get(params: Record<string, string>): Promise<any> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(API + "?" + new URLSearchParams({ format: "json", maxlag: "5", ...params }), { headers: UA });
      if (r.ok) { const d = await r.json(); if (!d.error) return d; }
    } catch { /* retry */ }
    // Wikidata slows a long run down: wait longer each time (up to about 13 minutes in all) before giving up.
    if (i >= 8) throw new Error(`Wikidata did not answer: ${params.action} ${params.search ?? ""}`);
    await new Promise((ok) => setTimeout(ok, 5000 * 2 ** Math.min(i, 5)));
  }
}

export interface Candidate { qid: string; label: string; born: number | null; died: number | null }

const HONORIFIC = /^(الشيخ|شيخ|السيد|سيد|الامام|الإمام|باشا|بك|بيك|افندي|أفندي|الافندي|الدكتور|المعلم|الخواجه|الخواجة|المرحوم|العلامه|العلامة)$/;
/** A name as words to compare: no vowels, one alif, ي for ى, ه for ة, «ابن» for «بن», titles dropped. */
export function nameWords(s: string): string[] {
  return String(s ?? "").replace(/[ًٌٍَُِّْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[^ء-ي\s]/g, " ").split(/\s+/).filter(Boolean).map((w) => (w === "بن" ? "ابن" : w)).filter((w) => !HONORIFIC.test(w));
}
/**
 * Kept for review only (authors.json `namesakes`); tools/scan-select.ts does not decide by it, since a longer name
 * can be the same man («صبرى، محمد» is «محمد صبري السوربوني»).
 * Whether a Wikidata person found by searching a name form bears that name, not merely one that begins with it:
 * a search for «سعد زغلول» also returns «سعد زغلول فاروق», a different man. A form of one word (a nisba such as
 * «الغزالي») keeps every person found, as before; a longer form must be one of the person's names, word for word,
 * or begin it with three words or more.
 */
export function bearsName(form: string, names: string[]): boolean {
  const f = nameWords(form);
  if (f.length <= 1) return true;
  // Also a shorter name of the same man: «رشيد الشرتوني» for «رشيد بن عبد الله الشرتوني» (same first and last word, no other).
  return names.some((n) => { const w = nameWords(n); return w.join(" ") === f.join(" ") || (f.length >= 3 && w.slice(0, f.length).join(" ") === f.join(" ")) ||
    (w.length >= 2 && w[0] === f[0] && w[w.length - 1] === f[f.length - 1] && w.every((x) => f.includes(x))); });
}

/** Birth and death years from a Library of Congress heading: «Shuqayr, Shākir, 1850-1896», «…, -1923», «…, d. 1578», «…, 1870-». */
export function lcDates(label: string): { born: number | null; died: number | null } {
  let m = /(\d{4})?\??\s*-\s*(\d{4})?\??\s*$/.exec(label);
  if (m && (m[1] || m[2])) return { born: m[1] ? Number(m[1]) : null, died: m[2] ? Number(m[2]) : null };
  m = /\bd\.\s*(?:ca\.\s*)?(\d{4})/.exec(label);
  if (m) return { born: null, died: Number(m[1]) };
  m = /\bb\.\s*(?:ca\.\s*)?(\d{4})/.exec(label);
  return { born: m ? Number(m[1]) : null, died: null };
}

if (import.meta.main) {
  // A library book whose catalogue heading gives the author's death year needs no search (tools/scan-select.ts).
  // An Arabic Collections Online volume is searched only when it could need it: one person named, with no death
  // year in the heading, printed after 1885 (tools/scan-select.ts libraryAuthorRule).
  const acoNeeds = (b: any) => !/^aco/.test(b.source ?? "") || (Number(b.year) > 1885 && (b.creators ?? []).length === 1 && headingDeath(b.creators[0]) === null);
  const books = (JSON.parse(readFileSync("data/scans/harvest.json", "utf8")).books as any[]).filter((b) => b.source !== "dli" && (b.source === "bibalex" || /[؀-ۿ]/.test(b.author)) && acoNeeds(b));
  const cacheFile = "data/cache/scans/wikidata.json";
  const cache: Record<string, Candidate[]> = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, "utf8")) : {};
  const creators = [...new Set(books.map((b) => b.author))].filter((c) => !institution(c));
  const queries = [...new Set(creators.flatMap((c) => namesOf(c).flat()))].filter((q) => !(q in cache));
  console.error(`${creators.length} creators, ${queries.length} names to search`);
  let n = 0;
  for (let i = 0; i < queries.length; i += 4) {
    await Promise.all(queries.slice(i, i + 4).map(async (q) => {
      const s = await get({ action: "wbsearchentities", search: q, language: "ar", uselang: "ar", type: "item", limit: "10" });
      const ids: string[] = (s.search ?? []).map((x: any) => x.id);
      if (!ids.length) { cache[q] = []; return; }
      const e = await get({ action: "wbgetentities", ids: ids.join("|"), props: "labels|claims", languages: "ar|en" });
      cache[q] = ids.map((id) => e.entities[id]).filter((x: any) => (x?.claims?.P31 ?? []).some((c: any) => c.mainsnak?.datavalue?.value?.id === "Q5"))
        .map((x: any) => ({ qid: x.id, label: x.labels?.ar?.value ?? x.labels?.en?.value ?? "", born: yearOf(x.claims.P569?.[0]), died: yearOf(x.claims.P570?.[0]) }));
    }));
    n += 4;
    if (n % 200 === 0) { writeFileSync(cacheFile, JSON.stringify(cache)); console.error(`${n} of ${queries.length}`); }
    await new Promise((ok) => setTimeout(ok, 250));
  }
  writeFileSync(cacheFile, JSON.stringify(cache));
  // Every name of each person found (labels and aliases in Arabic, Egyptian Arabic and English), for bearsName.
  const namesFile = "data/cache/scans/wikidata-names.json";
  const known: Record<string, string[]> = existsSync(namesFile) ? JSON.parse(readFileSync(namesFile, "utf8")) : {};
  const qids = [...new Set(Object.values(cache).flat().map((x) => x.qid))].filter((q) => !(q in known));
  for (let i = 0; i < qids.length; i += 50) {
    const e = await get({ action: "wbgetentities", ids: qids.slice(i, i + 50).join("|"), props: "labels|aliases", languages: "ar|arz|en" });
    for (const [q, x] of Object.entries<any>(e.entities ?? {})) known[q] = [...Object.values<any>(x.labels ?? {}).map((l) => l.value), ...Object.values<any>(x.aliases ?? {}).flat().map((a: any) => a.value)];
    if (i % 1000 === 0) { writeFileSync(namesFile, JSON.stringify(known)); console.error(`names ${i} of ${qids.length}`); }
  }
  writeFileSync(namesFile, JSON.stringify(known));
  // The Library of Congress name authorities (id.loc.gov, US public domain): a catalogue heading's Arabic form
  // («شقير، شاكر») is the form the Bibliotheca Alexandrina writes, and the heading carries the dates that tell
  // namesakes apart. Every person whose Arabic heading is the creator's name, word for word, is kept.
  const lcFile = "data/cache/scans/lc.json";
  const lc: Record<string, { token: string; label: string; ar: string[] }[]> = existsSync(lcFile) ? JSON.parse(readFileSync(lcFile, "utf8")) : {};
  const lcTodo = creators.filter((c) => namesOf(c).length === 1 && !(c in lc));
  for (let i = 0; i < lcTodo.length; i += 4) {
    await Promise.all(lcTodo.slice(i, i + 4).map(async (c) => {
      const q = c.replace(/[‎‏"«»\[\]()]/g, " ").replace(/[.\s]+$/, "").replace(/\s+/g, " ").trim();
      for (let k = 0; k < 4; k++) {
        try {
          const r = await fetch("https://id.loc.gov/authorities/names/suggest2?" + new URLSearchParams({ q, searchtype: "keyword", count: "20" }), { headers: UA });
          if (r.ok) { const d = await r.json(); lc[c] = (d.hits ?? []).filter((h: any) => (h.more?.rdftypes ?? []).includes("PersonalName")).map((h: any) => ({ token: h.token, label: h.aLabel, ar: h.more?.nonlatinLabels ?? [] })); return; }
        } catch { /* retry */ }
        await new Promise((ok) => setTimeout(ok, 2000 * (k + 1)));
      }
    }));
    if (i % 200 === 0) { writeFileSync(lcFile, JSON.stringify(lc)); console.error(`LC ${i} of ${lcTodo.length}`); }
    await new Promise((ok) => setTimeout(ok, 200));
  }
  writeFileSync(lcFile, JSON.stringify(lc));
  const out: Record<string, { names: string[][]; candidates: Candidate[][]; namesakes: Candidate[][]; lc?: Candidate[] }> = {};
  for (const c of creators) {
    const names = namesOf(c);
    const found = (keep: (f: string, x: Candidate) => boolean) => names.map((forms) => { const m = new Map<string, Candidate>(); for (const f of forms) for (const x of cache[f] ?? []) if (keep(f, x)) m.set(x.qid, x); return [...m.values()]; });
    // candidates: everyone the searches found; namesakes: those who bear the name searched (bearsName).
    out[c] = { names, candidates: found(() => true), namesakes: found((f, x) => bearsName(f, [x.label, ...(known[x.qid] ?? [])])) };
    const me = nameWords(c).join(" ");
    const people = (lc[c] ?? []).filter((h) => h.ar.some((a) => nameWords(a.replace(/[,،]?\s*[\d٠-٩?-]+.*$/, "")).join(" ") === me)).map((h) => ({ qid: "lc:" + h.token, label: h.label, ...lcDates(h.label) }));
    if (people.length) out[c].lc = people;
  }
  writeFileSync("data/scans/authors.json", JSON.stringify({ about: "Wikidata humans found for each creator name of the harvested scans (tools/scan-authors.ts), with birth and death years CE; namesakes are those who bear the name searched, not merely a name that begins with it. Wikidata data is CC0.", authors: out }, null, 1) + "\n");
  console.error(`${creators.length} creators written`);
}
