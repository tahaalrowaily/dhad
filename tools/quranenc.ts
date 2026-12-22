// The tafsir of QuranEnc.com (موسوعة القرآن الكريم, by the Islamic Content Service Association, the team of
// IslamHouse.com, a partner of the project), shown verse by verse on the Quran pages. Their content may be
// republished with the text unchanged, the publisher and source named and the version kept (their policy:
// github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub, and each book's page).
// So the tafsir is kept exactly as their API gives it. Their Quran text is never shown: the verses stay Tanzil's.
// It is kept apart (data/quran/quranenc-quran.json) only to be read against Tanzil's (tools/quran-agreement.ts).
//
//   node tools/quranenc.ts fetch [key]     every sura of a tafsir (default arabic_mokhtasar) from their API into
//                                          data/quran/quranenc-<key>.json (a few requests at a time)
//   node tools/quranenc.ts sql [key] > x.sql   rows for the quran_tafsir table (migration 0026)
//   node tools/quranenc.ts site [key|all]  the tafsirs not in the database as static files for the Quran page:
//                                          apps/site/public/data/tafsir/<key>/<sura>.json and data/tafsir/index.json
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const API = "https://quranenc.com/api/v1";
/**
 * The tafsirs Dhad shows: their QuranEnc key and their name as the source writes it (the title of the book's page
 * there; `by` only where that page names the author). The first is served by the API from the database; the others
 * are static files (`site`). Al-Sa'di is on QuranEnc's site but not in its API, so it is not here.
 */
export const TAFSIRS: Record<string, { name: string; by: string | null; db?: boolean }> = {
  arabic_mokhtasar: { name: "المختصر في تفسير القرآن الكريم", by: "مركز تفسير للدراسات القرآنية", db: true },
  arabic_moyassar: { name: "التفسير الميسر", by: null },
  arabic_nafahat: { name: "النفحات المكية", by: "محمد بن صالح الشاوي" },
  arabic_yaseer: { name: "بيان معاني القرآن الكريم باللغة العربية", by: null },
  arabic_seraj: { name: "معاني الكلمات", by: null },
};
const QURAN = "data/quran/quranenc-quran.json";
const out = (key: string) => `data/quran/quranenc-${key}.json`;
const get = async (path: string): Promise<any> => {
  for (let i = 0; ; i++) {
    const r = await fetch(API + path, { headers: { "user-agent": "dhad-tools" } }).catch(() => null);
    if (r?.ok) return r.json();
    if (i >= 4) throw new Error(`${path}: ${r?.status ?? "no answer"}`);
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
};

const [cmd, key = "arabic_mokhtasar"] = import.meta.main ? process.argv.slice(2) : [];
if ((cmd === "fetch" || cmd === "sql" || (cmd === "site" && key !== "all")) && !TAFSIRS[key]) throw new Error(`unknown tafsir ${key}: ${Object.keys(TAFSIRS).join(", ")}`);
if (cmd === "fetch") {
  const suras = JSON.parse(readFileSync("apps/site/public/data/suras.json", "utf8")) as { n: number; verses: number }[];
  const verses: { sura: number; aya: number; text: string; footnotes: string | null }[] = [];
  // Their Quran text, aya by aya, as they give it with every tafsir: kept once, for comparison only.
  const quran: { sura: number; aya: number; text: string }[] = [];
  const todo = suras.map((s) => s.n);
  let bad = 0;
  const work = async () => { for (let n = todo.shift(); n; n = todo.shift()) {
    const d = await get(`/translation/sura/${key}/${n}`);
    const rows = (d.result ?? []) as any[];
    // Every verse of the sura, in order, or the sura is reported (Tanzil's verse count is the measure).
    if (rows.length !== suras[n - 1].verses || rows.some((r, i) => Number(r.aya) !== i + 1)) { bad++; console.error(`sura ${n}: ${rows.length} rows, ${suras[n - 1].verses} verses`); }
    for (const r of rows) {
      verses.push({ sura: Number(r.sura), aya: Number(r.aya), text: r.translation, footnotes: r.footnotes || null });
      if (r.arabic_text) quran.push({ sura: Number(r.sura), aya: Number(r.aya), text: r.arabic_text });
    }
  } };
  await Promise.all([work(), work(), work()]);
  verses.sort((a, b) => a.sura - b.sura || a.aya - b.aya);
  writeFileSync(out(key), JSON.stringify({
    source: "QuranEnc.com — موسوعة القرآن الكريم", url: `https://quranenc.com/ar/browse/${key}`, key, ...TAFSIRS[key],
    publisher: "Islamic Content Service Association (IslamHouse.com)",
    terms: "https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub#readme",
    fetched: new Date().toISOString().slice(0, 10), verses,
  }));
  console.error(`${verses.length} verses in ${out(key)}${bad ? `, ${bad} suras incomplete` : ""}`);
  if (!existsSync(QURAN) && quran.length === verses.length && !bad) {
    quran.sort((a, b) => a.sura - b.sura || a.aya - b.aya);
    writeFileSync(QURAN, JSON.stringify({
      source: "QuranEnc.com — موسوعة القرآن الكريم", note: "the Quran text QuranEnc gives with each tafsir (field arabic_text), kept only to be compared with Tanzil's; never shown", via: key,
      fetched: new Date().toISOString().slice(0, 10), verses: quran,
    }));
    console.error(`${quran.length} verses of their Quran text in ${QURAN}`);
  }
} else if (cmd === "sql") {
  const d = JSON.parse(readFileSync(out(key), "utf8"));
  const q = (v: unknown) => (v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
  const rows: string[] = [`DELETE FROM quran_tafsir WHERE source = ${q(key)};`];
  for (const v of d.verses) rows.push(`INSERT INTO quran_tafsir (source, sura, aya, text, footnotes, fetched) VALUES (${q(key)}, ${v.sura}, ${v.aya}, ${q(v.text)}, ${q(v.footnotes)}, ${q(d.fetched)});`);
  process.stdout.write(rows.join("\n") + "\n");
} else if (cmd === "site") {
  // One file a sura for each tafsir not in the database, the text exactly as fetched, with its source and day.
  const base = "apps/site/public/data/tafsir", index: any[] = [];
  const before = existsSync(`${base}/index.json`) ? JSON.parse(readFileSync(`${base}/index.json`, "utf8")) : [];
  for (const k of Object.keys(TAFSIRS)) {
    // A tafsir that was not fetched this time keeps its line and its files.
    if (!existsSync(out(k))) { const e = before.find((x: any) => x.key === k); if (e) index.push(e); continue; }
    const d = JSON.parse(readFileSync(out(k), "utf8")), meta = { key: k, name: d.name, by: d.by ?? null, site: "موسوعة القرآن الكريم (QuranEnc.com)", url: d.url, fetched: d.fetched };
    index.push({ ...meta, db: !!TAFSIRS[k].db });
    if (TAFSIRS[k].db || (key !== "all" && key !== k)) continue;
    rmSync(`${base}/${k}`, { recursive: true, force: true }); mkdirSync(`${base}/${k}`, { recursive: true });
    const by = new Map<number, any[]>();
    for (const v of d.verses) { if (!by.has(v.sura)) by.set(v.sura, []); by.get(v.sura)!.push({ aya: v.aya, text: v.text, ...(v.footnotes ? { footnotes: v.footnotes } : {}) }); }
    for (const [n, verses] of by) writeFileSync(`${base}/${k}/${n}.json`, JSON.stringify({ ...meta, url: `${d.url}/${n}`, sura: n, verses }) + "\n");
    console.error(`${k}: ${by.size} suras`);
  }
  mkdirSync(base, { recursive: true });
  // Keep the other tafsirs' lines (the classical works, written by tools/tafsir-classical.ts) after QuranEnc's.
  const old = existsSync(`${base}/index.json`) ? JSON.parse(readFileSync(`${base}/index.json`, "utf8")) : [];
  for (const e of index) e.group = "modern";
  for (const e of old) if (!(e.key in TAFSIRS)) index.push(e);
  writeFileSync(`${base}/index.json`, JSON.stringify(index, null, 1) + "\n");
} else if (import.meta.main) {
  console.log("Use: fetch [key] | sql [key] | site [key|all]");
}
