// Tasks for the verses inside books (verse/…): every run of verses a book part quotes that is not already tied to a
// diwan poem, cut from the part's own text (packages/core/src/verse.ts). Prints JSON for seed.ts:
//   node tools/verse-tasks.ts [book …] | node apps/api/scripts/seed.ts - > verse.sql
// With book names (a part of the file name, e.g. Sibawayhi IbnCaqil), only those books.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { verseTasksOf } from "../packages/core/src/index.ts";

export function verseTasks(books: string[] = [], root = "data") {
  const dir = join(root, "citation");
  return readdirSync(dir).filter((f) => f.endsWith(".citation-tasks.json") && (!books.length || books.some((b) => f.includes(b)))).sort()
    .flatMap((f) => (JSON.parse(readFileSync(join(dir, f), "utf8")).tasks as any[]).flatMap(verseTasksOf));
}

if (import.meta.main) {
  const tasks = verseTasks(process.argv.slice(2));
  process.stdout.write(JSON.stringify({ data_version: "verses cut from the repository's citation task files", tasks }));
  console.error(`${tasks.length} tasks, ${tasks.reduce((n, t) => n + t.lines.length, 0)} lines`);
}
