// The titles two owners copied from title pages («سجل الطبعة») for books catalogued in Latin letters, written into
// the repository's own files, so its lists and downloads name them too (the daily export runs it):
//   node tools/scan-titles.ts [--api https://dhadproject.org]
// It patches data/scans/titles.json (scan-select.ts reads it on a rebuild), data/scans/items.json and the site's
// apps/site/public/data/scans.json and catalog.json, the catalogue title kept as catalog_title. Nothing else is
// rebuilt, so it needs only these files. The live site does not wait for it: it reads /api/scan-titles.
import { readFileSync, writeFileSync } from "node:fs";

/** Gives each book its agreed title; returns how many changed. */
export function applyTitles(agreed: Record<string, string>, list: { id: string; title: string; catalog_title?: string }[]) {
  let n = 0;
  for (const it of list) {
    const t = agreed[it.id];
    if (!t || it.title === t) continue;
    it.catalog_title ??= it.title;
    it.title = t;
    n++;
  }
  return n;
}

if (import.meta.main) {
  const i = process.argv.indexOf("--api"), api = i > 0 ? process.argv[i + 1] : "https://dhadproject.org";
  const res = await fetch(`${api}/api/scan-titles`, { headers: { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" } });
  if (!res.ok) throw new Error(`${api}/api/scan-titles: ${res.status}`);
  const agreed = (await res.json()) as Record<string, string>;

  const tf = "data/scans/titles.json", tj = JSON.parse(readFileSync(tf, "utf8"));
  let n = 0;
  for (const [id, title] of Object.entries(agreed)) if (tj.titles[id] !== title) { tj.titles[id] = title; n++; }
  if (n) writeFileSync(tf, JSON.stringify(tj, null, 1) + "\n");

  // items.json keeps scan-select's layout: one book a line.
  const itf = "data/scans/items.json", cur = JSON.parse(readFileSync(itf, "utf8"));
  if (applyTitles(agreed, cur.items)) {
    const { items, ...rest } = cur;
    writeFileSync(itf, "{\n" + Object.entries(rest).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") +
      ' "items": [\n' + (items as any[]).map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]\n}\n");
  }
  const sf = "apps/site/public/data/scans.json", sj = JSON.parse(readFileSync(sf, "utf8")) as Record<string, string>;
  let s = 0;
  for (const [id, title] of Object.entries(agreed)) if (id in sj && sj[id] !== title) { sj[id] = title; s++; }
  if (s) writeFileSync(sf, JSON.stringify(sj) + "\n");
  const cf = "apps/site/public/data/catalog.json", cj = JSON.parse(readFileSync(cf, "utf8"));
  if (applyTitles(agreed, (cj.works as any[]).filter((w) => w.kind === "scan"))) writeFileSync(cf, JSON.stringify(cj) + "\n");
  console.error(`${Object.keys(agreed).length} agreed titles; ${n} new in titles.json`);
}
