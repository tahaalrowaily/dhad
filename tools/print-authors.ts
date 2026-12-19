// «مؤلف الطبعة»: the prints of 1901 to the public-domain year left out because their author's death year is not
// known (tools/scan-select.ts), as tasks: one an author, with his books (packages/core/src/printauthor.ts). What two
// owners agree on comes back into data/scans/authors-checked.json, and the next scan-select.ts takes his books.
//   node tools/print-authors.ts tasks                  → data/scans/author-tasks.json (seed: apps/api/scripts/seed.ts)
//   node tools/print-authors.ts gather <answers.json>  answers: [{ task_id, owner, output }], the accepted ones from D1
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pageImage, pageViewer, matchKey, type AuthorTask } from "../packages/core/src/index.ts";
import { PD_YEAR } from "./scan-harvest.ts";
import { OLD_PRINT, otherReligion, printerAsAuthor } from "./scan-select.ts";

const FILE = "data/scans/author-tasks.json", CHECKED = "data/scans/authors-checked.json";
const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));

/** One task an author: the same name written with other points or brackets is one man. */
export function authorTasks(books: any[]): AuthorTask[] {
  const by = new Map<string, any[]>();
  for (const b of books) { const k = matchKey(b.author) || b.author.toLowerCase().replace(/[^\p{L} ]/gu, "").trim(); if (!k) continue; if (!by.has(k)) by.set(k, []); by.get(k)!.push(b); }
  return [...by.values()].map((bs) => {
    const first = bs[0];
    return { id: `author/${first.id}`, section: "author" as const, price: 3, author: first.author,
      prints: bs.slice(0, 12).map((b) => ({ id: b.id, title: b.title, year: b.year, ...(b.press ? { press: b.press } : {}), ...(b.pages ? { pages: b.pages } : {}) })),
      images: Array.from({ length: Math.min(6, first.pages ?? 6) }, (_, p) => pageImage(first, p)), viewer: pageViewer(first, 0) };
  });
}

/** The death years two different owners gave for one author, at most a year apart (a Hijri year straddles two). */
export function agreedDeaths(rows: { task_id: string; owner: string; output: any }[]): Map<string, { died_ce: number; url: string }> {
  const by = new Map<string, Map<string, any>>(), out = new Map<string, { died_ce: number; url: string }>();
  for (const r of rows) { const o = typeof r.output === "string" ? JSON.parse(r.output) : r.output; if (o?.died_ce == null) continue; if (!by.has(r.task_id)) by.set(r.task_id, new Map()); by.get(r.task_id)!.set(r.owner, o); }
  for (const [id, owners] of by) {
    const os = [...owners.values()];
    const pair = os.flatMap((a, i) => os.slice(i + 1).map((b) => [a, b])).find(([a, b]) => Math.abs(a.died_ce - b.died_ce) <= 1);
    if (pair) out.set(id, { died_ce: Math.max(pair[0].died_ce, pair[1].died_ce), url: pair[0].source.url }); // the later year: the stricter
  }
  return out;
}

if (import.meta.main) {
  const [cmd, file] = process.argv.slice(2);
  if (cmd === "tasks") {
    const harvest = new Map(read("data/scans/harvest.json").books.map((b: any) => [b.id, b])), lang = read("data/scans/lang.json").books;
    const wait = read("data/scans/left-out.json").books.filter((b: any) => /^(author's death year not found|name too common)/.test(b.reason) && +b.year > OLD_PRINT && +b.year <= PD_YEAR)
      .map((b: any) => ({ ...(harvest.get(b.id) as any ?? {}), ...b })).filter((b: any) => b.author && !printerAsAuthor(b.author) && !otherReligion(b) && lang[b.id]?.verdict === "arabic");
    const tasks = authorTasks(wait);
    writeFileSync(FILE, JSON.stringify({ data_version: "print-authors-1", tasks }, null, 0).replace(/\{"id":"author/g, '\n{"id":"author') + "\n");
    console.log(`${tasks.length} authors, ${wait.length} prints, ${wait.reduce((s: number, b: any) => s + (b.pages ?? 0), 0)} pages`);
  } else if (cmd === "gather") {
    const agreed = agreedDeaths(read(file)), tasks = new Map(read(FILE).tasks.map((t: any) => [t.id, t])), checked = existsSync(CHECKED) ? read(CHECKED) : { authors: {} };
    let n = 0;
    for (const [id, a] of agreed) { const t: any = tasks.get(id); if (!t || checked.authors[t.author]) continue; checked.authors[t.author] = { qid: "", died_ce: a.died_ce, why: `two contributors' agents agree (${id}): ${a.url}` }; n++; }
    writeFileSync(CHECKED, JSON.stringify(checked, null, 1) + "\n");
    console.log(`${n} authors settled of ${agreed.size} agreed; run tools/scan-select.ts next`);
  } else console.error("node tools/print-authors.ts tasks | gather <answers.json>");
}
