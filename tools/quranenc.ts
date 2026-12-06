// The tafsir of QuranEnc.com (موسوعة القرآن الكريم, by the Islamic Content Service Association, the team of
// IslamHouse.com, a partner of the project), shown verse by verse on the Quran pages. Their content may be
// republished with the text unchanged, the publisher and source named and the version kept (their policy:
// github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub, and each book's page).
// So the tafsir is kept exactly as their API gives it. Their Quran text is not kept: the verses stay Tanzil's.
//
//   node tools/quranenc.ts fetch [key]     every sura of a tafsir (default arabic_mokhtasar) from their API into
//                                          data/quran/quranenc-<key>.json (a few requests at a time)
//   node tools/quranenc.ts sql [key] > x.sql   rows for the quran_tafsir table (migration 0026)
import { readFileSync, writeFileSync } from "node:fs";

const API = "https://quranenc.com/api/v1";
/** The tafsirs Dhad shows: their QuranEnc key and their name as the source writes it. */
export const TAFSIRS: Record<string, { name: string; by: string }> = {
  arabic_mokhtasar: { name: "المختصر في تفسير القرآن الكريم", by: "مركز تفسير للدراسات القرآنية" },
};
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
if ((cmd === "fetch" || cmd === "sql") && !TAFSIRS[key]) throw new Error(`unknown tafsir ${key}: ${Object.keys(TAFSIRS).join(", ")}`);
if (cmd === "fetch") {
  const suras = JSON.parse(readFileSync("apps/site/public/data/suras.json", "utf8")) as { n: number; verses: number }[];
  const verses: { sura: number; aya: number; text: string; footnotes: string | null }[] = [];
  const todo = suras.map((s) => s.n);
  let bad = 0;
  const work = async () => { for (let n = todo.shift(); n; n = todo.shift()) {
    const d = await get(`/translation/sura/${key}/${n}`);
    const rows = (d.result ?? []) as any[];
    // Every verse of the sura, in order, or the sura is reported (Tanzil's verse count is the measure).
    if (rows.length !== suras[n - 1].verses || rows.some((r, i) => Number(r.aya) !== i + 1)) { bad++; console.error(`sura ${n}: ${rows.length} rows, ${suras[n - 1].verses} verses`); }
    for (const r of rows) verses.push({ sura: Number(r.sura), aya: Number(r.aya), text: r.translation, footnotes: r.footnotes || null });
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
} else if (cmd === "sql") {
  const d = JSON.parse(readFileSync(out(key), "utf8"));
  const q = (v: unknown) => (v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
  const rows: string[] = [`DELETE FROM quran_tafsir WHERE source = ${q(key)};`];
  for (const v of d.verses) rows.push(`INSERT INTO quran_tafsir (source, sura, aya, text, footnotes, fetched) VALUES (${q(key)}, ${v.sura}, ${v.aya}, ${q(v.text)}, ${q(v.footnotes)}, ${q(d.fetched)});`);
  process.stdout.write(rows.join("\n") + "\n");
} else if (import.meta.main) {
  console.log("Use: fetch [key] | sql [key]");
}
