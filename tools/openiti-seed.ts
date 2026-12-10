// The tasks of the OpenITI books cut by tools/import-openiti.ts, ready for tools/pack-texts.ts: for each book part,
// the four sections the earlier books have (citation, rhymed prose «saj», structure, chains of narrators «isnad»).
// One tasks file per 40 books, so no file grows past what one JSON string holds; a batch is a slice of the chosen
// books, in the order of data/citation/openiti-select.json, and gets its own texts release (a release holds at most
// 1,000 files).
//   node tools/openiti-seed.ts --from 0 --count 600 --out <dir>    → <dir>/books-NNN.json
//   node tools/pack-texts.ts --tasks <dir>/books-*.json --release texts-N --out <dir>/packed
//   node tools/openiti-seed.ts --names                              → the site's books.json and cites.json
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { sajFrom, markupFrom } from "../packages/core/src/index.ts";
import { outFile } from "./import-openiti.ts";
import type { Taken } from "./openiti-select.ts";

export const SECTIONS = ["saj", "structure", "isnad"] as const;

/** A part's tasks in every section. */
export function partTasks(t: any): any[] {
  return [t, sajFrom(t), markupFrom("structure", t), markupFrom("isnad", t)];
}

/** «البيان والتبيين» by «الجاحظ» → «البيان والتبيين للجاحظ». */
export const shortTitle = (title: string, author: string) => `${title} ${author.startsWith("ال") ? "ل" + author.slice(1) : "ل" + author}`;

/** The site's names of book parts (apps/site/public/data/books.json) and the baseline's counts (cites.json), for every book cut. */
function names() {
  const books = JSON.parse(readFileSync("apps/site/public/data/books.json", "utf8")), cites = JSON.parse(readFileSync("apps/site/public/data/cites.json", "utf8"));
  let n = 0;
  for (const t of JSON.parse(readFileSync("data/citation/openiti-select.json", "utf8")).taken as Taken[]) {
    if (!existsSync(outFile(t))) continue;
    const d = JSON.parse(readFileSync(outFile(t), "utf8")), base = d.tasks[0]?.id.split("/")[1];
    if (!base) continue;
    books[base.split(".").slice(0, 2).join(".")] = shortTitle(t.title, t.author);
    let q = 0, p = 0;
    for (const x of d.tasks) for (const f of x.found) f.kind === "quran" ? q++ : p++;
    cites[`citation/${base}`] = [q, p];
    n++;
  }
  writeFileSync("apps/site/public/data/books.json", JSON.stringify(books, null, 1) + "\n");
  writeFileSync("apps/site/public/data/cites.json", JSON.stringify(cites) + "\n");
  console.error(`${n} books named`);
}

if (import.meta.main) {
  const a = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  if (process.argv.includes("--names")) { names(); process.exit(0); }
  const from = Number(a("--from") ?? 0), count = Number(a("--count") ?? 600), out = a("--out");
  if (!out) { console.error("usage: node tools/openiti-seed.ts --from 0 --count 600 --out <dir>"); process.exit(1); }
  mkdirSync(out, { recursive: true });
  const list = (JSON.parse(readFileSync("data/citation/openiti-select.json", "utf8")).taken as Taken[]).slice(from, from + count);
  let file = 0, books = 0, parts = 0, tasks: any[] = [], missing = 0;
  const flush = () => { if (!tasks.length) return; writeFileSync(join(out, `books-${String(file++).padStart(3, "0")}.json`), JSON.stringify({ data_version: "OpenITI/RELEASE@cfc4157", tasks })); tasks = []; };
  for (const t of list) {
    if (!existsSync(outFile(t))) { missing++; continue; }
    const d = JSON.parse(readFileSync(outFile(t), "utf8"));
    // About 1,000 parts a file (some 130 MB): a long book (al-Manar has 2,180 parts) is spread over several.
    for (const p of d.tasks) { tasks.push(...partTasks(p)); if (tasks.length >= 4000) flush(); }
    books++; parts += d.tasks.length;
  }
  flush();
  console.error(`${books} books, ${parts} parts, ${file} files${missing ? `; ${missing} books not cut yet` : ""}`);
  // A batch with books not yet cut is not loaded: it would be marked done without them.
  if (missing && !process.argv.includes("--allow-missing")) process.exit(2);
}
