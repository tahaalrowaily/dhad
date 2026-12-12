// Arabic periodicals in the University and State Library of Bonn's Visual Library (the «Translatio» collection of
// the Institute of Oriental and Asian Studies, digitale-sammlungen.ulb.uni-bonn.de): each year's volume of a journal
// is one scanned item, its pages served from the library's image cache by their image ids. Marked Public Domain or
// «No Known Copyright» by the library. Only volumes whose issues all came out by the end of PD_YEAR are taken.
//
//   node tools/scan-bonn.ts fetch   reads the OAI set «ulbbnioa» and the METS record of every journal and volume
//                                   (cached in data/cache/scans/bonn/mets/)
//   node tools/scan-bonn.ts         writes the volumes of the journals below into data/scans/items.json (in place of
//                                   any taken before), source "bonn", shelf "periodical", with each volume's page
//                                   image ids as runs (`leaves`, read by packages/core pageImage)
//
// The journals are listed by hand with their Arabic titles (the catalogue gives them only in transliteration). Left
// out: the Persian and Ottoman Turkish journals; at-Tahḏīb (Cairo 1902, the religious paper of the Karaite Jews) and
// al-ʿIrfān (Sidon 1909, a journal "with special attention to Shia affairs"), as religious periodicals outside the
// Sunni tradition. Of al-Muqtaṭaf and aḍ-Ḍiyāʾ, which the site already has from the Bibliotheca Alexandrina and
// ACO, only the volumes not there are taken.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { PD_YEAR } from "./scan-harvest.ts";

const BASE = "https://digitale-sammlungen.ulb.uni-bonn.de/oai/";
const UA = { "User-Agent": "dhad-site/0.1 (https://dhadproject.org)" };
const CACHE = "data/cache/scans/bonn";
const SET = "ulbbnioa";

/** Bonn's journal id → its Arabic title, the place it came out, and (when the site has some volumes already) the volume numbers to take. */
export const JOURNALS: Record<string, { title: string; place: string; only?: number[] }> = {
  "4212183": { title: "المقتطف", place: "القاهرة", only: [24, 25] },
  "3039125": { title: "الضياء", place: "القاهرة", only: [2] },
  "3039131": { title: "البيان", place: "القاهرة" },
  "3027201": { title: "الجامعة", place: "الإسكندرية ثم نيويورك" },
  "3727821": { title: "الطبيب", place: "بيروت" },
  "7487803": { title: "الراوي", place: "القاهرة" },
  "8092974": { title: "الأهالي", place: "القاهرة" },
  "8726927": { title: "المتحف", place: "القاهرة" },
  "8726928": { title: "المفتاح", place: "القاهرة" },
  "6648647": { title: "النبراس", place: "بيروت" },
  "4898494": { title: "الزهور", place: "القاهرة" },
  "7142009": { title: "الفجر", place: "تونس" },
  "6793868": { title: "الحرية", place: "بغداد" },
  "8726926": { title: "كل شيء", place: "القاهرة" },
  "7142000": { title: "الفكاهة", place: "القاهرة" },
  "8198819": { title: "العالم", place: "القاهرة" },
  "8425538": { title: "الأحرار المصورة", place: "بيروت" },
  "8643633": { title: "المجلة السورية", place: "القاهرة" },
  "7293902": { title: "البلاغ الأسبوعي", place: "القاهرة" },
  "8775459": { title: "كل شيء والعالم", place: "القاهرة" },
  "7293906": { title: "الدنيا المصورة", place: "القاهرة" },
};

const dec = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");
const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function get(url: string, ok: (s: string) => boolean) {
  for (let t = 0; ; t++) {
    try { const r = await fetch(url, { headers: UA }); const s = await r.text(); if (r.ok && ok(s)) return s; } catch {}
    if (t > 4) throw new Error("failed: " + url);
    await sleep(5000);
  }
}

async function fetchAll() {
  mkdirSync(`${CACHE}/mets`, { recursive: true });
  const ids: string[] = [];
  for (let url: string | null = `${BASE}?verb=ListIdentifiers&metadataPrefix=oai_dc&set=${SET}`; url;) {
    const s = await get(url, (x) => x.includes("<OAI-PMH"));
    ids.push(...[...s.matchAll(/<identifier>oai:[^<]*:(\d+)<\/identifier>/g)].map((m) => m[1]));
    const tok = (s.match(/<resumptionToken[^>]*>([^<]+)</) || [])[1];
    url = tok ? `${BASE}?verb=ListIdentifiers&resumptionToken=${encodeURIComponent(tok)}` : null;
    await sleep(300);
  }
  // A journal's volumes are not always in the set: read them from the journal's own record too.
  const queue = [...new Set(ids)];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i], f = `${CACHE}/mets/${id}.xml`;
    if (!existsSync(f)) {
      writeFileSync(f, await get(`${BASE}?verb=GetRecord&metadataPrefix=mets&identifier=oai:digitale-sammlungen.ulb.uni-bonn.de:${id}`, (x) => x.includes("<mets:")));
      await sleep(250);
    }
    if (JOURNALS[id]) for (const m of readFileSync(f, "utf8").matchAll(/<mets:div[^>]*ID="log(\d+)"[^>]*TYPE="volume"/g)) if (!queue.includes(m[1])) queue.push(m[1]);
    if (i % 50 === 0) console.error(i, queue.length);
  }
}

/** Every cached volume: its journal, label, number, years, page image ids as runs. */
export function volumes() {
  const out: { id: string; journal: string; label: string; number: number | null; years: number[]; pages: number; leaves: (number | [number, number])[] }[] = [];
  for (const f of readdirSync(`${CACHE}/mets`)) {
    const id = f.replace(".xml", ""), s = readFileSync(`${CACHE}/mets/${f}`, "utf8");
    const vol = (s.match(new RegExp(`<mets:div[^>]*ID="log${id}"[^>]*>`)) || [""])[0];
    if (!/TYPE="volume"/.test(vol)) continue;
    const journal = (s.match(/<mets:div[^>]*ID="log(\d+)"[^>]*TYPE="(?:periodical|newspaper)"/) || s.match(/<mets:div[^>]*TYPE="(?:periodical|newspaper)"[^>]*ID="log(\d+)"/) || [])[1] ?? "";
    const label = dec((vol.match(/LABEL="([^"]*)"/) || [])[1] || "");
    const phys = s.split(/<mets:structMap[^>]*TYPE="PHYSICAL"/)[1] || "";
    const ids = [...phys.matchAll(/<mets:div[^>]*TYPE="page"[^>]*>([\s\S]*?)<\/mets:div>/g)].map((m) => Number((m[1].match(/FILEID="IMG_DEFAULT_(\d+)"/) || [])[1])).filter(Boolean);
    const runs: [number, number][] = [];
    for (const p of ids) { const r = runs[runs.length - 1]; if (r && r[0] + r[1] === p) r[1]++; else runs.push([p, 1]); }
    // The CE years in the volume's label and in its issues' dates («1. Ausgabe (1. Januar 1936 // 6. Šawwāl 1354)»).
    const issues = [...s.matchAll(/<mets:div[^>]*TYPE="issue"[^>]*>/g)].map((m) => dec((m[0].match(/LABEL="([^"]*)"/) || [])[1] || ""));
    const years = [label, ...issues].flatMap((l) => [...l.matchAll(/(?<!\d)(1[789]\d\d)(?!\d)/g)].map((m) => Number(m[1])));
    const n = label.match(/(?<!\d)(\d+)\. Jahrgang/);
    out.push({ id, journal, label, number: n ? Number(n[1]) : null, years, pages: ids.length, leaves: runs.map(([a, c]) => (c === 1 ? a : [a, c])) });
  }
  return out;
}

if (import.meta.main) {
  if (process.argv[2] === "fetch") { await fetchAll(); process.exit(0); }
  const ar = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  const items: any[] = [];
  const vols = volumes().filter((v) => JOURNALS[v.journal] && v.pages > 0 && v.years.length && Math.max(...v.years) <= PD_YEAR)
    .sort((a, b) => a.journal.localeCompare(b.journal) || Math.min(...a.years) - Math.min(...b.years));
  for (const v of vols) {
    const j = JOURNALS[v.journal];
    if (j.only && !j.only.includes(v.number ?? -1)) continue;
    const first = Math.min(...v.years), last = Math.max(...v.years);
    items.push({ id: `bonn_${v.id}`, source: "bonn", title: `${j.title}، ${v.number ? `المجلد ${ar(v.number)}، ` : ""}سنة ${ar(first)}`, author: "", year: String(last), press: j.place, pages: v.pages, genre: "periodical", leaves: v.leaves });
  }
  const byJ = new Map<string, number[]>();
  for (const x of items) { const t = x.title.split("،")[0]; byJ.set(t, [...(byJ.get(t) ?? [0, 0])].map((n, i) => n + (i ? x.pages : 1))); }
  for (const [t, [n, p]] of byJ) console.error(`${t}: ${n} volumes, ${p} pages`);
  const file = "data/scans/items.json", cur = JSON.parse(readFileSync(file, "utf8"));
  const { items: old, ...rest } = cur;
  const all = [...(old as any[]).filter((x) => x.source !== "bonn"), ...items];
  writeFileSync(file, "{\n" + Object.entries(rest).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") +
    ' "items": [\n' + all.map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]\n}\n");
  console.error(`${items.length} volumes, ${items.reduce((a, x) => a + x.pages, 0)} pages written to ${file}`);
}
