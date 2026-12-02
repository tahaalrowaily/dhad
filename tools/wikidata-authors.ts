// Wikidata as a second source for the people behind the site's works: for every poet and author in the catalog,
// the Wikidata item that names the same person, with its death date. A candidate is taken only when it is a
// human (P31 Q5) whose death year (P570) agrees with the year the site already has (within 3 years; a poet the
// site counts as Jahili must have died before 640 CE), so a namesake from another century is never taken.
// Writes data/wikidata/authors.json; read-only on Wikidata (its data is CC0).
//   node tools/wikidata-authors.ts
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const API = "https://www.wikidata.org/w/api.php";

/** A CE year as an AH year (the Hijri year that the CE year mostly falls in). */
export const ceToAh = (ce: number) => Math.round((ce - 622) * (365.2425 / 354.367));

export interface Person { qid: string; label: string; died_ce: number | null; died_ah: number | null; occupations: string[] }

/** Whether a Wikidata death year fits the site's year: within 3 AH years, or before 640 CE for a Jahili poet. */
export function agrees(siteDied: number | null, wdCe: number | null): boolean {
  if (wdCe === null || siteDied === null) return false;
  if (siteDied <= 1) return wdCe <= 640;
  return Math.abs(ceToAh(wdCe) - siteDied) <= 3;
}

async function get(params: Record<string, string>): Promise<any> {
  for (let i = 0; ; i++) {
    const r = await fetch(API + "?" + new URLSearchParams({ format: "json", ...params }), { headers: UA });
    if (r.ok) return r.json();
    if (i >= 3) throw new Error(`${r.status} ${params.action}`);
    await new Promise((ok) => setTimeout(ok, 3000 * (i + 1)));
  }
}

const yearOf = (claim: any): number | null => {
  const t = claim?.mainsnak?.datavalue?.value?.time as string | undefined;
  const m = t && /^([+-])(\d+)-/.exec(t);
  return m ? (m[1] === "-" ? -1 : 1) * Number(m[2]) : null;
};

/** The candidates Wikidata finds for a name, as people with their death years. */
async function candidates(name: string): Promise<Person[]> {
  const s = await get({ action: "wbsearchentities", search: name, language: "ar", uselang: "ar", type: "item", limit: "10" });
  const ids = (s.search ?? []).map((x: any) => x.id);
  if (!ids.length) return [];
  const e = await get({ action: "wbgetentities", ids: ids.join("|"), props: "labels|claims", languages: "ar|en" });
  return ids.map((id: string) => e.entities[id]).filter((x: any) => (x?.claims?.P31 ?? []).some((c: any) => c.mainsnak?.datavalue?.value?.id === "Q5"))
    .map((x: any) => { const ce = yearOf(x.claims.P570?.[0]); return { qid: x.id, label: x.labels?.ar?.value ?? x.labels?.en?.value ?? "", died_ce: ce, died_ah: ce === null ? null : ceToAh(ce), occupations: (x.claims.P106 ?? []).map((c: any) => c.mainsnak?.datavalue?.value?.id).filter(Boolean) }; });
}

if (import.meta.main) {
  const works = JSON.parse(readFileSync("apps/site/public/data/catalog.json", "utf8")).works as { id: string; kind: string; author: string; died: number | null }[];
  const people = new Map<string, { author: string; died: number | null; works: string[] }>();
  for (const w of works) {
    if (!w.author) continue;
    const k = w.author + "|" + w.died;
    if (!people.has(k)) people.set(k, { author: w.author, died: w.died, works: [] });
    people.get(k)!.works.push(w.id);
  }
  const out: any[] = [];
  let n = 0;
  for (const p of people.values()) {
    // The name as the site writes it, then without a leading «ال» and without «ديوان» words, until one is found.
    const names = [...new Set([p.author, p.author.replace(/^ال/, ""), p.author.split("،")[0]])];
    let match: Person | null = null, seen: Person[] = [];
    for (const nm of names) {
      const c = await candidates(nm);
      seen = seen.concat(c);
      match = c.find((x) => agrees(p.died, x.died_ce)) ?? null;
      if (match) break;
    }
    const near = !match ? seen.filter((x) => x.died_ah !== null).sort((a, b) => Math.abs((a.died_ah ?? 0) - (p.died ?? 0)) - Math.abs((b.died_ah ?? 0) - (p.died ?? 0)))[0] : undefined;
    out.push({ author: p.author, site_died_ah: p.died, works: p.works,
      ...(match ? { qid: match.qid, label: match.label, wikidata_died_ce: match.died_ce, wikidata_died_ah: match.died_ah, agrees: true }
        : { qid: null, nearest: near ? { qid: near.qid, label: near.label, died_ah: near.died_ah } : null, agrees: false }) });
    if (++n % 25 === 0) console.error(`${n} of ${people.size}`);
    await new Promise((ok) => setTimeout(ok, 250));
  }
  mkdirSync("data/wikidata", { recursive: true });
  writeFileSync("data/wikidata/authors.json", JSON.stringify({ about: "Wikidata items for the site's poets and authors (tools/wikidata-authors.ts); taken only when the death year agrees with the site's. Wikidata data is CC0.", authors: out }, null, 1) + "\n");
  const found = out.filter((x) => x.agrees).length;
  console.error(`${found} of ${out.length} authors matched on Wikidata with an agreeing death year; ${out.filter((x) => !x.agrees && x.nearest).length} have a namesake whose year differs`);
}
