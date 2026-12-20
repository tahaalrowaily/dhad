// The numbers of every hadith, narrator, proverb and dictionary entry the site has a page for, for the site's
// sitemap: node --use-system-ca tools/site-numbers.ts
//   apps/site/public/data/site/numbers.json   { hadith: {bukhari: R}, narrators: R, proverbs: {maydani: R}, entries: {<dictionary id>: R} }
// R = [[from, to, from, to …], [ids that are not a plain number]]; an entry's R begins with how many digits its ids have. Read from the public API; the texts they
// number do not change, so this is run again only when a collection or a dictionary is added.
import fs from "node:fs";

const API = "https://dhadproject.org", LANES = 6;
async function get(path: string): Promise<any> {
  for (let i = 0; ; i++) {
    const r = await fetch(API + path, { headers: { "user-agent": "dhad-tools" } }).catch(() => null);
    if (r?.ok) return r.json();
    if (i > 7) throw new Error(`${path}: ${r?.status ?? "no answer"}`);
    await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
  }
}
async function lanes<T, R>(L: T[], f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []; let at = 0;
  await Promise.all(Array.from({ length: LANES }, async () => { while (at < L.length) { const i = at++; out[i] = await f(L[i]); } }));
  return out;
}
const pack = (ids: string[]) => { // [[from, to, from, to …], [the rest]]
  const N = [...new Set(ids.filter((x) => /^\d+$/.test(x)).map(Number))].sort((a, b) => a - b), runs: number[] = [];
  for (const n of N) if (runs.length && runs[runs.length - 1] === n - 1) runs[runs.length - 1] = n; else runs.push(n, n);
  return [runs, [...new Set(ids.filter((x) => !/^\d+$/.test(x)))]];
};

const hadith: any = {}, proverbs: any = {}, entries: any = {};
for (const col of ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"]) {
  const ch = (await get("/api/hadith?col=" + col)).chapters as any[], end = Math.max(...ch.map((c) => c.last)), from: number[] = [];
  for (let i = 1; i <= end; i += 200) from.push(i);
  const ids = (await lanes(from, (f) => get(`/api/hadith?col=${col}&from=${f}&to=${Math.min(end, f + 199)}`))).flatMap((d) => d.hadiths.map((h: any) => h.id.split("/")[1]));
  if (new Set(ids).size !== end) console.log(`  ${col}: ${end} places, ${new Set(ids).size} ids`);
  hadith[col] = pack(ids); console.log(col, ids.length);
}
const texts = async (s: string) => { const one = await get(`/api/texts?section=${s}&page=1`), rest = await lanes(Array.from({ length: one.pages - 1 }, (_, i) => i + 2), (p) => get(`/api/texts?section=${s}&page=${p}`)); return [one, ...rest].flatMap((d) => d.items.map((x: any) => x.id as string)); };
const narrators = pack((await texts("bio")).map((x) => String(+x.split("/")[2])));
const P = await texts("proverb"); for (const b of new Set(P.map((x) => x.split("/")[1]))) proverbs[b] = pack(P.filter((x) => x.split("/")[1] === b).map((x) => String(+x.split("/")[2])));
for (const d of (await get("/api/dictionaries")).dictionaries) {
  const R = (await lanes(d.letters as any[], (l) => get(`/api/dict/${encodeURIComponent(d.id)}/letter/${encodeURIComponent(l.letter)}`))).flatMap((x) => x.roots as any[]);
  entries[d.id] = [...new Set(R.map((r) => r.id.split("/")[2] as string))]; const w = entries[d.id][0]?.match(/\d+/)?.[0].length ?? 5;
  entries[d.id] = [w, ...pack(entries[d.id].map((e: string) => (/^e\d+$/.test(e) && e.length === w + 1 ? String(+e.slice(1)) : e)))]; console.log(d.title, R.length);
}
fs.writeFileSync(new URL("../apps/site/public/data/site/numbers.json", import.meta.url), JSON.stringify({ hadith, narrators, proverbs, entries }) + "\n");
