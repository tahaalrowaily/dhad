// One transcription task per page of each scanned item in data/scans/items.json (pages are numbered from 0,
// as archive.org numbers them), as SQL for D1 in files of 100,000 pages, and the books themselves (scan_items):
//   node tools/scan-tasks.ts --out <dir>   → <dir>/scan-items.sql, <dir>/scans-NN.sql
// Pages already on the site are left as they are (INSERT OR IGNORE). It also writes
// apps/site/public/data/scans.json (each item's title), which the site's task links read.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { scanTask } from "../packages/core/src/index.ts";

export function scanTasks(file = "data/scans/items.json") {
  const { items } = JSON.parse(readFileSync(file, "utf8"));
  return (items as any[]).flatMap((it) => Array.from({ length: it.pages }, (_, n) => scanTask(it, n)));
}

if (import.meta.main) {
  const i = process.argv.indexOf("--out"), out = i > 0 ? process.argv[i + 1] : "";
  if (!out) { console.error("usage: node tools/scan-tasks.ts --out <dir>"); process.exit(1); }
  mkdirSync(out, { recursive: true });
  const { items } = JSON.parse(readFileSync("data/scans/items.json", "utf8")) as { items: any[] };
  const q = (v: unknown) => (v == null || v === "" ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
  writeFileSync("apps/site/public/data/scans.json", JSON.stringify(Object.fromEntries(items.map((x) => [x.id, x.title]))) + "\n");
  writeFileSync(`${out}/scan-items.sql`, items.map((x) =>
    `INSERT OR REPLACE INTO scan_items (id, title, author, year, press, pages, died) VALUES (${q(x.id)}, ${q(x.title)}, ${q(x.poet ?? x.author)}, ${q(x.year)}, ${q(x.press)}, ${Number(x.pages)}, ${Number(x.died) || "NULL"});`).join("\n") + "\n");
  const PER = 100_000;
  let lines: string[] = [], file = 0, total = 0;
  const flush = () => { if (!lines.length) return; writeFileSync(`${out}/scans-${String(++file).padStart(2, "0")}.sql`, lines.join("\n") + "\n"); lines = []; };
  for (const it of items) for (let n = 0; n < it.pages; n++) {
    const { price, ...t } = scanTask(it, n);
    lines.push(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (${q(t.id)}, 'scan', ${q(JSON.stringify(t))}, ${price}, 'archive.org page lists');`);
    total++;
    if (lines.length >= PER) flush();
  }
  flush();
  console.error(`${items.length} books, ${total} pages in ${file} files`);
}
