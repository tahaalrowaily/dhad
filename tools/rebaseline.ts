// Recomputes the baseline quotations ("found") of every book part in data/citation with today's matcher and
// references, keeping everything else of each task as it was pinned (text, source, commit). Run it after the
// matcher or the reference texts change.
//   node tools/rebaseline.ts [--only <file name part>]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { RefIndex, findExact } from "../packages/core/src/index.ts";
import { loadQuran, loadPoems } from "./citation-tasks.ts";

const i = process.argv.indexOf("--only"), only = i > 0 ? process.argv[i + 1] : "";
const index = new RefIndex([...loadQuran("data/references/quran-simple-clean.txt"), ...loadPoems("data/openiti")]);
let before = 0, after = 0;
for (const f of readdirSync("data/citation").filter((f) => f.endsWith(".citation-tasks.json") && f.includes(only)).sort()) {
  const d = JSON.parse(readFileSync(`data/citation/${f}`, "utf8"));
  let b = 0, a = 0;
  for (const t of d.tasks) {
    b += t.found.length;
    t.found = findExact(t.text, index).map((c) => ({ ...c, label: "exact", by: "baseline" }));
    a += t.found.length;
  }
  d.quotes = undefined;
  writeFileSync(`data/citation/${f}`, JSON.stringify(d, null, 1));
  before += b; after += a;
  console.error(`${f.split(".").slice(0, 2).join(".")}: ${b} → ${a}`);
}
console.error(`all books: ${before} → ${after} baseline quotations`);
