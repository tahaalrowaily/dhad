// The explanations of HadeethEnc.com (موسوعة الأحاديث النبوية, by the Islamic Content Service Association, the team
// of IslamHouse.com), shown on the page of each narration they explain. Their content may be republished with the
// text unchanged, the source named and its metadata kept (their policy: github.com/IslamHouse-API/
// multilingual-quran-hadith-islamic-content-database-api-hub). So every field is kept exactly as their API gives it.
// The site shows the explanation, the meanings of words and the benefits, never a grade (Dhad gives no grade).
//
//   node tools/hadeethenc.ts fetch      every Arabic hadith from their API into data/hadith/hadeethenc-raw.json
//                                       (resumes where it stopped; a few requests at a time)
//   node tools/hadeethenc.ts match      each one linked to the narrations of the collections its reference names
//                                       (صحيح البخاري، صحيح مسلم، …), by the words of the text → data/hadith/hadeethenc.json
//   node tools/hadeethenc.ts sql > x.sql   rows for the hadith_explanations table (migration 0025)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { matchKey } from "../packages/core/src/index.ts";
import { runsOf } from "./hadith-links.ts";

const API = "https://hadeethenc.com/api/v1";
const RAW = "data/hadith/hadeethenc-raw.json", OUT = "data/hadith/hadeethenc.json";
const get = async (path: string): Promise<any> => {
  for (let i = 0; ; i++) {
    const r = await fetch(API + path, { headers: { "user-agent": "dhad-tools" } }).catch(() => null);
    if (r?.ok) return r.json();
    if (i >= 4) throw new Error(`${path}: ${r?.status ?? "no answer"}`);
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
};

/** The collections a reference line names, as Dhad's collection keys. */
const COLLECTIONS: [RegExp, string][] = [
  [/صحيح البخاري/, "bukhari"], [/صحيح مسلم/, "muslim"], [/سنن أبي داود/, "abudawud"],
  [/(سنن|جامع) الترمذي/, "tirmidhi"], [/(سنن النسائي|السنن الصغرى|المجتبى)/, "nasai"], [/سنن ابن ماجه/, "ibnmajah"],
  [/موطأ|الموطأ/, "malik"], [/مسند أحمد/, "ahmad"],
];
export function collectionsIn(reference: string, attribution: string): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const line of String(reference ?? "").split("\n")) for (const [re, col] of COLLECTIONS) if (re.test(line)) {
    // The narration's number is the last number in brackets: «صحيح مسلم (1/ 545) (791)».
    const ns = [...line.matchAll(/\((\d+)\)/g)].map((m) => Number(m[1]));
    out.set(col, [...(out.get(col) ?? []), ...ns.slice(-1)]);
  }
  // «متفق عليه» is al-Bukhari and Muslim, even where the references list one of them.
  if (/متفق عليه/.test(attribution ?? "")) for (const c of ["bukhari", "muslim"]) if (!out.has(c)) out.set(c, []);
  return out;
}

const [cmd] = import.meta.main ? process.argv.slice(2) : [];
if (cmd === "fetch") {
  const raw = existsSync(RAW) ? JSON.parse(readFileSync(RAW, "utf8")) : { source: "https://hadeethenc.com", api: API, language: "ar", items: {} as Record<string, any> };
  const cats = (await get("/categories/roots/?language=ar")) as { id: string }[];
  const ids = new Set<string>();
  for (const c of cats) for (let page = 1; ; page++) {
    const d = await get(`/hadeeths/list/?language=ar&category_id=${c.id}&page=${page}&per_page=100`);
    for (const h of d.data ?? []) ids.add(String(h.id));
    if (!d.meta || page >= Number(d.meta.last_page ?? 1)) break;
  }
  const todo = [...ids].filter((id) => !raw.items[id]);
  console.error(`${ids.size} hadiths, ${todo.length} to fetch`);
  let done = 0;
  const work = async () => { for (let id = todo.shift(); id; id = todo.shift()) {
    const h = await get(`/hadeeths/one/?language=ar&id=${id}`);
    delete h.translations;
    raw.items[id] = h;
    if (++done % 200 === 0) { raw.fetched = new Date().toISOString().slice(0, 10); writeFileSync(RAW, JSON.stringify(raw)); console.error(`${done} fetched`); }
  } };
  await Promise.all([work(), work(), work()]);
  raw.fetched = new Date().toISOString().slice(0, 10);
  writeFileSync(RAW, JSON.stringify(raw));
  console.error(`done: ${Object.keys(raw.items).length} hadiths in ${RAW}`);
} else if (cmd === "match") {
  const raw = JSON.parse(readFileSync(RAW, "utf8"));
  const items = Object.values<any>(raw.items).sort((a, b) => Number(a.id) - Number(b.id));
  const wanted = new Set(items.flatMap((h) => [...collectionsIn(h.reference, h.attribution).keys()]));
  // The runs (word pairs) of every narration of the collections named, weighted by how rare they are.
  const ours: { id: string; col: string; n: number; runs: Set<string> }[] = [];
  for (const col of wanted) for (const h of JSON.parse(readFileSync(`data/hadith/${col}.json`, "utf8")).hadiths) ours.push({ id: h.id, col, n: h.n, runs: new Set(runsOf(h.matn ?? "")) });
  const index = new Map<string, number[]>();
  ours.forEach((h, i) => { for (const r of h.runs) { const l = index.get(r); if (l) l.push(i); else index.set(r, [i]); } });
  const weight = (r: string) => Math.log(ours.length / (index.get(r)?.length ?? ours.length));
  let linked = 0, links = 0;
  const out = items.map((h) => {
    // The Prophet's words, between «», are what the narrations share; the narrator's intro differs.
    const said = [...String(h.hadeeth).matchAll(/«([^»]+)»/g)].map((m) => m[1]).join(" ") || String(h.hadeeth);
    const runs = runsOf(said).filter((r) => (index.get(r)?.length ?? 0) < 2000), size = runs.reduce((s, r) => s + weight(r), 0);
    const cols = collectionsIn(h.reference, h.attribution), found: { hadith: string; score: number }[] = [];
    if (size > 0 && runs.length >= 3) {
      const score = new Map<number, number>();
      for (const r of runs) for (const i of index.get(r) ?? []) if (cols.has(ours[i].col)) score.set(i, (score.get(i) ?? 0) + weight(r));
      // In each collection, the narrations that hold most of the text: the best one (at least 60% of it), and the
      // repeats of it a collection gives in other chapters (80% or more, and close to the best), five at most.
      for (const col of cols.keys()) {
        const ranked = [...score].filter(([i]) => ours[i].col === col).map(([i, s]) => ({ i, f: s / size })).sort((x, y) => y.f - x.f);
        const top = ranked[0]?.f ?? 0;
        if (top < 0.6) continue;
        for (const r of ranked.filter((r, k) => k === 0 || (r.f >= 0.8 && r.f >= top - 0.1)).slice(0, 5)) found.push({ hadith: ours[r.i].id, score: Math.round(Math.min(1, r.f) * 100) / 100 });
      }
    }
    if (found.length) { linked++; links += found.length; }
    return { ...h, hadiths: found };
  });
  writeFileSync(OUT, JSON.stringify({ source: "HadeethEnc.com — موسوعة الأحاديث النبوية", url: "https://hadeethenc.com", publisher: "Islamic Content Service Association (IslamHouse.com)", terms: "https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub#readme", fetched: raw.fetched, items: out }));
  console.error(`${items.length} hadiths: ${linked} linked to ${links} narrations`);
} else if (cmd === "sql") {
  const d = JSON.parse(readFileSync(OUT, "utf8"));
  const q = (v: unknown) => `'${String(v).replace(/'/g, "''")}'`;
  const rows: string[] = ["DELETE FROM hadith_explanations WHERE source = 'hadeethenc';"];
  for (const h of d.items) {
    // What the site shows, exactly as given; the grade stays in the data file (Dhad shows no grade).
    const { grade, categories, hadiths, ...shown } = h;
    for (const l of hadiths) rows.push(`INSERT OR REPLACE INTO hadith_explanations (hadith, source, ext_id, score, payload, fetched) VALUES (${q(l.hadith)}, 'hadeethenc', ${q(h.id)}, ${l.score}, ${q(JSON.stringify(shown))}, ${q(d.fetched)});`);
  }
  process.stdout.write(rows.join("\n") + "\n");
} else if (import.meta.main) {
  console.log("Use: fetch | match | sql");
}
