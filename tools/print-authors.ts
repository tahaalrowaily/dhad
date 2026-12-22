// «مؤلف الطبعة»: the prints of 1901 to the public-domain year left out because their author's death year is not
// known (tools/scan-select.ts), as tasks: one an author, with his books (packages/core/src/printauthor.ts). What two
// owners agree on comes back into data/scans/authors-checked.json, and the next scan-select.ts takes his books.
//   node tools/print-authors.ts tasks                  → data/scans/author-tasks.json (seed: apps/api/scripts/seed.ts)
//   node tools/print-authors.ts more <out.sql>         → more of them, added at the end of author-tasks.json: prints whose author has a
//     namesake on Wikidata, or whose language was not sampled; data/scans/author-review.json says which were kept out by hand
//   node tools/print-authors.ts gather <answers.json>  answers: [{ task_id, owner, output }], the accepted ones from D1
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pageImage, pageViewer, matchKey, type AuthorTask } from "../packages/core/src/index.ts";
import { PD_YEAR } from "./scan-harvest.ts";
import { OLD_PRINT, otherReligion, printerAsAuthor } from "./scan-select.ts";
import { genreOf } from "./scan-genre.ts";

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

/** One man under two spellings of his catalogue name: the words in any order, without the article, titles and dates. */
export const manKey = (author: string): string => matchKey(author.replace(/[،,.]/g, " ")).split(" ").map((w) => w.replace(/^ال(?=..)/, "")).filter((w) => w && !/^(?:\d+|باشا|بك|قس|خوري|اب|شيخ|دكتور|سيد|لورد|بارون)$/.test(w)).sort().join(" ");

/** Tasks for more authors: none asked about already, none kept out by hand, the prints of one man together. */
export function moreTasks(books: any[], old: AuthorTask[], review: { out: string[]; same: string[][] }): AuthorTask[] {
  const asked = new Set(old.map((t) => manKey(t.author))), held = new Set(old.flatMap((t) => t.prints.map((p) => p.id)));
  const lists = authorTasks(books.filter((b) => !held.has(b.id) && !asked.has(manKey(b.author)))), out = new Set(review.out), group = new Map(review.same.flatMap((s) => s.map((id) => [id, s[0]] as const)));
  const by = new Map<string, AuthorTask>(), first = new Map<string, string>();
  for (const t of lists) {
    if (t.prints.some((p) => out.has(p.id))) continue;
    const named = t.prints.map((p) => group.get(p.id)).find(Boolean) ?? "", man = manKey(t.author), k = [named, man].map((x) => x && first.get(x)).find(Boolean) || named || man;
    for (const x of [named, man]) if (x) first.set(x, k);
    const had = by.get(k); if (had) had.prints = [...had.prints, ...t.prints].slice(0, 12); else by.set(k, t);
  }
  return [...by.values()];
}

/** The death years two different owners gave for one author, at most a year apart (a Hijri year straddles two). */
export function agreedDeaths(rows: { task_id: string; owner: string; output: any }[]): Map<string, { died_ce: number; url: string }> {
  const by = new Map<string, Map<string, any>>(), out = new Map<string, { died_ce: number; url: string }>();
  for (const r of rows) { const o = typeof r.output === "string" ? JSON.parse(r.output) : r.output; if (o?.died_ce == null || o.last === null) continue; // a translator whose years nobody found keeps the print shut
    if (!by.has(r.task_id)) by.set(r.task_id, new Map()); by.get(r.task_id)!.set(r.owner, { ...o, died_ce: o.last ?? o.died_ce }); } // the last to die of the author and his translator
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
  } else if (cmd === "more") {
    const harvest = new Map(read("data/scans/harvest.json").books.map((b: any) => [b.id, b])), lang = read("data/scans/lang.json").books, file0 = read(FILE);
    const wait = read("data/scans/left-out.json").books.filter((b: any) => /^(author's death year not found$|name too common|a person of this name on Wikidata|printed after \d+: the author's death year is not certain)/.test(b.reason) && +b.year > OLD_PRINT && +b.year <= PD_YEAR)
      .map((b: any) => ({ ...(harvest.get(b.id) as any ?? {}), ...b })).filter((b: any) => b.author && !printerAsAuthor(b.author) && !otherReligion(b) && (lang[b.id]?.verdict ?? "arabic") === "arabic" && !["creed", "fiqh", "quran", "hadith", "periodical"].includes(genreOf(b)) && /[ء-ي]{3}/.test(b.title + b.author));
    const more = moreTasks(wait, file0.tasks, read("data/scans/author-review.json")), q = (s: string) => `'${s.replace(/'/g, "''")}'`;
    writeFileSync(FILE, JSON.stringify({ ...file0, tasks: [...file0.tasks, ...more] }, null, 0).replace(/\{"id":"author/g, '\n{"id":"author') + "\n");
    writeFileSync(file, more.map((t) => { const { price, ...p } = t; return `INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version, rnd) VALUES (${q(t.id)}, 'author', ${q(JSON.stringify(p))}, ${price}, 'print-authors-2', ${Math.random().toFixed(9)});`; }).join("\n") + "\n");
    console.log(`${more.length} more authors, ${more.reduce((s, t) => s + t.prints.length, 0)} prints, ${more.reduce((s, t) => s + t.prints.reduce((n, p) => n + (p.pages ?? 0), 0), 0)} pages`);
  } else if (cmd === "gather") {
    const agreed = agreedDeaths(read(file)), tasks = new Map(read(FILE).tasks.map((t: any) => [t.id, t])), checked = existsSync(CHECKED) ? read(CHECKED) : { authors: {} };
    let n = 0;
    for (const [id, a] of agreed) { const t: any = tasks.get(id); if (!t || checked.authors[t.author]) continue; checked.authors[t.author] = { qid: "", died_ce: a.died_ce, why: `two contributors' agents agree (${id}): ${a.url}` }; n++; }
    writeFileSync(CHECKED, JSON.stringify(checked, null, 1) + "\n");
    console.log(`${n} authors settled of ${agreed.size} agreed; run tools/scan-select.ts next`);
  } else console.error("node tools/print-authors.ts tasks | more <out.sql> | gather <answers.json>");
}
