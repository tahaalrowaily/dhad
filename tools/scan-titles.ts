// The titles two owners copied from title pages («سجل الطبعة») for books catalogued in Latin letters, written into
// data/scans/titles.json so the repository's own lists name them too:
//   node tools/scan-titles.ts [--api https://dhadproject.org]
// Then node tools/scan-select.ts (gives taken books their titles.json title, the old one kept as catalog_title),
// node tools/scan-tasks.ts --out <dir> --since data/scans/items.json (scans.json) and node tools/catalog.ts.
// The site does not wait for this: the API and the pages read the agreed titles live (/api/scan-titles).
import { readFileSync, writeFileSync } from "node:fs";

if (import.meta.main) {
  const i = process.argv.indexOf("--api"), api = i > 0 ? process.argv[i + 1] : "https://dhadproject.org";
  const res = await fetch(`${api}/api/scan-titles`, { headers: { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" } });
  if (!res.ok) throw new Error(`${api}/api/scan-titles: ${res.status}`);
  const agreed = (await res.json()) as Record<string, string>;
  const file = "data/scans/titles.json", j = JSON.parse(readFileSync(file, "utf8"));
  let n = 0;
  for (const [id, title] of Object.entries(agreed)) if (j.titles[id] !== title) { j.titles[id] = title; n++; }
  writeFileSync(file, JSON.stringify(j, null, 1) + "\n");
  console.error(`${Object.keys(agreed).length} agreed titles, ${n} new or changed in ${file}`);
}
