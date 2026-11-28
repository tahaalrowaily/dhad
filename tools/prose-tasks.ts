// Tasks for rhymed prose (saj/…, one per book part) and glosses of rare words (gloss/…, one per poem),
// made from the citation and meter task files already in the repository. Prints JSON for seed.ts:
//   node tools/prose-tasks.ts saj | node apps/api/scripts/seed.ts - > saj.sql
//   node tools/prose-tasks.ts gloss [from] [count] | node apps/api/scripts/seed.ts - > gloss.sql
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { sajFrom, glossFrom } from "../packages/core/src/index.ts";

export function proseTasks(kind: "saj" | "gloss", root = "data") {
  const dir = join(root, kind === "saj" ? "citation" : "openiti"), suffix = kind === "saj" ? ".citation-tasks.json" : ".meter-tasks.json";
  return readdirSync(dir).filter((f) => f.endsWith(suffix)).sort()
    .flatMap((f) => (JSON.parse(readFileSync(join(dir, f), "utf8")).tasks as any[]).map((t) => (kind === "saj" ? sajFrom(t) : glossFrom(t))));
}

if (import.meta.main) {
  const kind = process.argv[2] as "saj" | "gloss", from = Number(process.argv[3] ?? 0), count = Number(process.argv[4] ?? 1e9);
  process.stdout.write(JSON.stringify({ data_version: "from the repository's task files", tasks: proseTasks(kind).slice(from, from + count) }));
}
