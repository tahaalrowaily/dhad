// One transcription task per page of each scanned item in data/scans/items.json (pages are numbered from 0,
// as archive.org numbers them). Prints JSON for apps/api/scripts/seed.ts:
//   node tools/scan-tasks.ts | node apps/api/scripts/seed.ts - > scans.sql
import { readFileSync } from "node:fs";
import { scanTask } from "../packages/core/src/index.ts";

export function scanTasks(file = "data/scans/items.json") {
  const { items } = JSON.parse(readFileSync(file, "utf8"));
  return (items as any[]).flatMap((it) => Array.from({ length: it.pages }, (_, n) => scanTask(it, n)));
}
if (import.meta.main) process.stdout.write(JSON.stringify({ data_version: "archive.org page lists", tasks: scanTasks() }));
