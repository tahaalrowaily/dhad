// Tasks for rhymed prose (saj/…, one per book part) and glosses of rare words (gloss/…, one per poem),
// made from the citation and meter task files already in the repository. Prints JSON for seed.ts:
//   node tools/prose-tasks.ts saj | node apps/api/scripts/seed.ts - > saj.sql
//   node tools/prose-tasks.ts gloss [from] [count] | node apps/api/scripts/seed.ts - > gloss.sql
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { sajFrom, glossFrom, markupFrom, MARKUP } from "../packages/core/src/index.ts";

/** kind: saj, gloss, or a marked section (structure, isnad, names, purpose, rhetoric). */
export function proseTasks(kind: string, root = "data") {
  const onParts = kind === "saj" || MARKUP[kind]?.on === "part";
  const dir = join(root, onParts ? "citation" : "openiti"), suffix = onParts ? ".citation-tasks.json" : ".meter-tasks.json";
  const make = (t: any) => (kind === "saj" ? sajFrom(t) : kind === "gloss" ? glossFrom(t) : markupFrom(kind, t));
  // The hadith collections are read in the hadith section, one narration a page (their chains are isnad/hadith/…
  // tasks, tools/isnad-tasks.ts), so their book parts get no tasks.
  const hadith = new Set((JSON.parse(readFileSync(join(root, "citation/books.json"), "utf8")) as any[]).filter((b) => b.hadith)
    .map((b) => String(b.path).split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "")));
  return readdirSync(dir).filter((f) => f.endsWith(suffix) && !(onParts && hadith.has(f.replace(suffix, "")))).sort().flatMap((f) => (JSON.parse(readFileSync(join(dir, f), "utf8")).tasks as any[]).map(make));
}

if (import.meta.main) {
  const kind = process.argv[2], from = Number(process.argv[3] ?? 0), count = Number(process.argv[4] ?? 1e9);
  process.stdout.write(JSON.stringify({ data_version: "from the repository's task files", tasks: proseTasks(kind).slice(from, from + count) }));
}
