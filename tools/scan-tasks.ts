// One transcription task per page of each scanned item in data/scans/items.json (pages are numbered from 0,
// as archive.org numbers them). Prints JSON for apps/api/scripts/seed.ts:
//   node tools/scan-tasks.ts | node apps/api/scripts/seed.ts - > scans.sql
// It also writes apps/site/public/data/scans.json (each item's title), which the site's task links read.
import { readFileSync, writeFileSync } from "node:fs";
import { scanTask } from "../packages/core/src/index.ts";

export function scanTasks(file = "data/scans/items.json") {
  const { items } = JSON.parse(readFileSync(file, "utf8"));
  return (items as any[]).flatMap((it) => Array.from({ length: it.pages }, (_, n) => scanTask(it, n)));
}
if (import.meta.main) {
  const { items } = JSON.parse(readFileSync("data/scans/items.json", "utf8"));
  writeFileSync("apps/site/public/data/scans.json", JSON.stringify(Object.fromEntries((items as any[]).map((x) => [x.id, x.title])), null, 1) + "\n");
  process.stdout.write(JSON.stringify({ data_version: "archive.org page lists", tasks: scanTasks() }));
}
