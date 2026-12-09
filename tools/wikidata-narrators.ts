// «ويكي بيانات» for the narrators of Taqrib al-Tahdhib: for each entry, the Wikidata people whose Arabic name fits
// and whose death year (when both give one) is near the year the entry states. Agents pick the right one, or none;
// the checker holds the pick to the candidates and the dates to the text. Wikidata is read-only here (CC0).
//   node tools/wikidata-narrators.ts          → data/across/wd-tasks.json (lookups cached in data/cache/wd-*.json)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { readTaqrib, matchKey } from "../packages/core/src/index.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const API = "https://www.wikidata.org/w/api.php";
const SEARCH = "data/cache/wd-search.json", ENT = "data/cache/wd-entities.json";
export const NEAR_YEARS = 15; // a candidate's death within this many years of the entry's (the agent then needs 3)

const ahOf = (ce: number) => Math.round((ce - 622) * 33 / 32);
const get = async (params: Record<string, string>) => {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(API + "?" + new URLSearchParams({ format: "json", ...params }), { headers: UA });
      if (r.ok) return await r.json();
    } catch { /* retry */ }
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
  return null;
};

/** The name an entry opens with: «أحمد بن محمد بن نيزك …» → «أحمد بن محمد بن نيزك»; its kunya («أبو جعفر») if it gives one. */
export function entryName(text: string) {
  const ws = text.replace(/[«»(),.،:؛]/g, " ").split(/\s+/).filter(Boolean);
  let i = 0;
  const name = [ws[0]];
  if (/^(عبد|أبو|ابو|أبي|أم)$/.test(ws[0]) && ws[1]) { name.push(ws[1]); i = 1; }
  while (/^(بن|ابن|بنت)$/.test(ws[i + 1] ?? "") && ws[i + 2]) {
    name.push(ws[i + 1], ws[i + 2]); i += 2;
    if (/^(عبد|أبي|ابي)$/.test(ws[i]) && ws[i + 1]) { name.push(ws[i + 1]); i += 1; }
  }
  const k = /(أبو|أبا|أبي|أم) ([^\s]+)/.exec(ws.slice(i + 1, i + 12).join(" "));
  return { name: name.join(" "), kunya: k ? "أبو " + k[2] : null };
}

async function main() {
  const bio = JSON.parse(readFileSync("data/heritage/bio-tasks.json", "utf8"));
  const entries = ((bio.tasks ?? bio) as any[]).filter((t) => t.id.startsWith("bio/taqrib/"));
  const search: Record<string, string[]> = existsSync(SEARCH) ? JSON.parse(readFileSync(SEARCH, "utf8")) : {};
  const ents: Record<string, any> = existsSync(ENT) ? JSON.parse(readFileSync(ENT, "utf8")) : {};
  const save = () => { writeFileSync(SEARCH, JSON.stringify(search)); writeFileSync(ENT, JSON.stringify(ents)); };
  // 1. Search each name, eight at a time (a kunya alone, «أبو علي», names too many to search).
  const terms = [...new Set(entries.flatMap((t) => { return [entryName(t.text).name]; }))].filter((s) => s.split(" ").length >= 2 && !(s in search));
  console.log("terms to search:", terms.length);
  for (let i = 0; i < terms.length; i += 8) {
    await Promise.all(terms.slice(i, i + 8).map(async (s) => {
      const j = await get({ action: "wbsearchentities", search: s, language: "ar", uselang: "ar", type: "item", limit: "8" });
      if (j) search[s] = (j.search ?? []).map((x: any) => x.id);
    }));
    if (i % 400 === 0) { save(); console.log("searched", i, "/", terms.length); }
  }
  save();
  // 2. Their labels, descriptions, kinds and dates, fifty at a time.
  const ids = [...new Set(Object.values(search).flat())].filter((q) => !(q in ents));
  console.log("entities to read:", ids.length);
  for (let i = 0; i < ids.length; i += 50) {
    const j = await get({ action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props: "labels|descriptions|aliases|claims", languages: "ar" });
    for (const [q, e] of Object.entries<any>(j?.entities ?? {})) {
      const year = (p: string) => { const v = e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value?.time; const m = v && /^([+-])0*(\d+)-/.exec(v); return m ? (m[1] === "-" ? -1 : 1) * Number(m[2]) : null; };
      ents[q] = {
        label: e.labels?.ar?.value ?? null, desc: e.descriptions?.ar?.value ?? null, aliases: (e.aliases?.ar ?? []).map((a: any) => a.value),
        human: (e.claims?.P31 ?? []).some((c: any) => c.mainsnak?.datavalue?.value?.id === "Q5"), born: year("P569"), died: year("P570"),
      };
    }
    if (i % 1000 === 0) { save(); console.log("read", i, "/", ids.length); }
  }
  save();
  // 3. Candidates for each entry.
  const tasks: any[] = [];
  for (const t of entries) {
    const n = entryName(t.text), death = readTaqrib(t.text).death;
    const key = matchKey(n.name), seen = new Set<string>(), cands: any[] = [];
    for (const q of search[n.name] ?? []) {
      const e = ents[q];
      if (!e || seen.has(q) || !e.human || !e.label) continue;
      seen.add(q);
      const diedAh = e.died != null ? ahOf(e.died) : null;
      if (diedAh != null && (diedAh > 400 || (death != null && Math.abs(diedAh - death) > NEAR_YEARS))) continue;
      // The name must be in the label or an alias (letters folded), or the label in the name.
      const names = [e.label, ...e.aliases].map((x: string) => matchKey(x));
      if (!names.some((x) => x && (x.includes(key) || key.includes(x)))) continue;
      cands.push({ id: q, label: e.label, ...(e.desc ? { description: e.desc } : {}), ...(e.died != null ? { died_ce: e.died, died_ah: diedAh } : {}), ...(e.born != null ? { born_ce: e.born } : {}) });
    }
    if (!cands.length) continue;
    tasks.push({ id: "wd/" + t.id.slice(4), section: "wd", price: 2, unit: { id: t.id, name: n.name, text: t.text, ...(death != null ? { died_ah: death } : {}) }, candidates: cands.slice(0, 6) });
  }
  writeFileSync("data/across/wd-tasks.json", JSON.stringify({ program: "wikidata-narrators-0.1.0", made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  console.log("wd:", tasks.length, "tasks of", entries.length, "entries;", tasks.reduce((s, t) => s + t.candidates.length, 0), "candidates");
}

if (import.meta.main) await main();
