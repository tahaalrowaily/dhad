// «الأعلام والأماكن» (wd) for the parts of the books we hold: the full names they give («عمر بن الخطاب»،
// «عبد الملك بن مروان»), searched in Wikidata; for each name in a part, the people whose Arabic name fits. Agents
// pick the one the part means, or none (packages/core/src/wikidata.ts, the same checker as the narrators').
// Task ids: wd/<book>/partNNN-cK, one name each. Wikidata is read-only here (CC0); lookups are cached.
//   node tools/wikidata-parts.ts   → data/across/wd-parts-tasks.json
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { matchKey } from "../packages/core/src/index.ts";
import { windowOf } from "./link-tasks.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const API = "https://www.wikidata.org/w/api.php";
const SEARCH = "data/cache/wd-parts-search.json", ENT = "data/cache/wd-parts-entities.json";
export const MAX_TERMS = 5000, PER_PART = 8, PER_NAME = 6;
const ahOf = (ce: number) => Math.round((ce - 622) * 33 / 32);
const get = async (params: Record<string, string>) => {
  for (let i = 0; i < 4; i++) {
    try { const r = await fetch(API + "?" + new URLSearchParams({ format: "json", ...params }), { headers: UA }); if (r.ok) return await r.json(); } catch { /* retry */ }
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
  return null;
};

const STOP = /^(سمعت|وسمعت|رأيت|ورأيت|لقيت|ذكر|وذكر|يعني|قال|وقال|فقال|عن|من|في|الى|إلى|على|و|او|أو|ثم|حدثنا|اخبرنا|أخبرنا|حدثني|ان|أن|إن|كان|هو|هي|يا|لا|ما|عليه|عليها|الله)$/;
/** Full names in a text: «X بن Y (بن Z)» with «عبد»/«أبو» before X kept, and a nisba after («الخطاب» is Y). */
export function namesIn(text: string) {
  const ws = [...text.matchAll(/[ء-ي٠-٩]+/g)].map((m) => ({ w: m[0].replace(/[ً-ْ]/g, ""), at: m.index!, end: m.index! + m[0].length }));
  const out: { name: string; at: number; end: number }[] = [];
  for (let i = 1; i + 1 < ws.length; i++) {
    if (!/^(بن|ابن)$/.test(ws[i].w) || STOP.test(ws[i - 1].w) || /^(بن|ابن)$/.test(ws[i - 1].w)) continue;
    if (i >= 2 && /^(بن|ابن)$/.test(ws[i - 2].w)) continue; // inside a longer chain already taken
    let a = i - 1;
    if (a > 0 && /^(عبد|أبو|ابو|أبي|ابي|أم)$/.test(ws[a - 1].w)) a--;
    let b = i + 1;
    if (/^(عبد|أبي|ابي)$/.test(ws[b].w) && ws[b + 1]) b++;
    while (ws[b + 2] && /^(بن|ابن)$/.test(ws[b + 1].w) && !STOP.test(ws[b + 2].w)) { b += 2; if (/^(عبد|أبي|ابي)$/.test(ws[b].w) && ws[b + 1]) b++; }
    const first = ws[a].w; // «وائل» keeps its و: a joined «و» is rare before a full name and cannot be told apart
    if (STOP.test(first) || first.length < 2) continue;
    out.push({ name: [first, ...ws.slice(a + 1, b + 1).map((x) => x.w)].join(" "), at: ws[a].at, end: ws[b].end });
  }
  return out;
}

async function main() {
  const files = readdirSync("data/citation").filter((f) => f.endsWith(".citation-tasks.json") && !/Muwatta|Musnad|Sahih|Sunan|Jamic/.test(f));
  const parts: { id: string; text: string; names: { name: string; at: number; end: number }[] }[] = [];
  const freq = new Map<string, number>();
  for (const f of files) for (const t of JSON.parse(readFileSync("data/citation/" + f, "utf8")).tasks) {
    const ns = namesIn(t.text), seen = new Set<string>();
    parts.push({ id: t.id, text: t.text, names: ns });
    for (const n of ns) if (!seen.has(n.name)) { seen.add(n.name); freq.set(n.name, (freq.get(n.name) ?? 0) + 1); }
  }
  const terms = [...freq].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, MAX_TERMS).map(([s]) => s);
  const search: Record<string, string[]> = existsSync(SEARCH) ? JSON.parse(readFileSync(SEARCH, "utf8")) : {};
  const ents: Record<string, any> = existsSync(ENT) ? JSON.parse(readFileSync(ENT, "utf8")) : {};
  const save = () => { writeFileSync(SEARCH, JSON.stringify(search)); writeFileSync(ENT, JSON.stringify(ents)); };
  const todo = terms.filter((s) => !(s in search));
  console.log("parts", parts.length, "names", freq.size, "terms", terms.length, "to search", todo.length);
  for (let i = 0; i < todo.length; i += 8) {
    await Promise.all(todo.slice(i, i + 8).map(async (s) => { const j = await get({ action: "wbsearchentities", search: s, language: "ar", uselang: "ar", type: "item", limit: "8" }); if (j) search[s] = (j.search ?? []).map((x: any) => x.id); }));
    if (i % 400 === 0) { save(); console.log("searched", i, "/", todo.length); }
  }
  save();
  const ids = [...new Set(terms.flatMap((s) => search[s] ?? []))].filter((q) => !(q in ents));
  console.log("entities to read:", ids.length);
  for (let i = 0; i < ids.length; i += 50) {
    const j = await get({ action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props: "labels|descriptions|aliases|claims", languages: "ar" });
    for (const [q, e] of Object.entries<any>(j?.entities ?? {})) {
      const year = (p: string) => { const v = e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value?.time; const m = v && /^([+-])0*(\d+)-/.exec(v); return m ? (m[1] === "-" ? -1 : 1) * Number(m[2]) : null; };
      ents[q] = { label: e.labels?.ar?.value ?? null, desc: e.descriptions?.ar?.value ?? null, aliases: (e.aliases?.ar ?? []).map((a: any) => a.value), human: (e.claims?.P31 ?? []).some((c: any) => c.mainsnak?.datavalue?.value?.id === "Q5"), born: year("P569"), died: year("P570") };
    }
    if (i % 1000 === 0) { save(); console.log("read", i, "/", ids.length); }
  }
  save();
  // Candidates per name: people (not places or books), dead before 1900, the name in the label or an alias.
  const candsOf = new Map<string, any[]>();
  for (const s of terms) {
    const key = matchKey(s), cands: any[] = [];
    for (const q of search[s] ?? []) {
      const e = ents[q];
      if (!e || !e.human || !e.label || (e.died != null && e.died > 1900)) continue;
      const names = [e.label, ...e.aliases].map((x: string) => matchKey(x));
      if (!names.some((x) => x && (x.includes(key) || key.includes(x)))) continue;
      cands.push({ id: q, label: e.label, ...(e.desc ? { description: e.desc } : {}), ...(e.died != null ? { died_ce: e.died, died_ah: ahOf(e.died) } : {}), ...(e.born != null ? { born_ce: e.born } : {}) });
    }
    if (cands.length) candsOf.set(s, cands.slice(0, 6));
  }
  const used = new Map<string, number>(), tasks: any[] = [];
  for (const p of parts) {
    const seen = new Set<string>(); let k = 0;
    for (const n of p.names) {
      if (seen.has(n.name) || !candsOf.has(n.name) || (used.get(n.name) ?? 0) >= PER_NAME || k >= PER_PART) continue;
      seen.add(n.name); used.set(n.name, (used.get(n.name) ?? 0) + 1); k++;
      const w = windowOf(p.text, n.at, n.end, 250, 250);
      tasks.push({ id: `wd/${p.id.slice("citation/".length)}-c${k}`, section: "wd", price: 2, unit: { id: p.id, name: n.name, text: w.text, at: w.at }, candidates: candsOf.get(n.name) });
    }
  }
  writeFileSync("data/across/wd-parts-tasks.json", JSON.stringify({ program: "wikidata-parts-0.1.0", made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  console.log("wd parts:", tasks.length, "tasks;", candsOf.size, "names with candidates");
}

if (import.meta.main) await main();
