// Tasks of the "across" engine (packages/core/src/across.ts): quoted evidence across the books the site holds.
//
//   node tools/across-tasks.ts pacross   the proverb in the other proverb books: each proverb of al-Maydani with the
//                                        entries of al-Askari close to it (shared words, rare ones weighing more)
//                                        → data/across/pacross-tasks.json
// Then pack and seed them as every task set is (tools/pack-texts.ts, data/texts/README.md).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { matchKey, proverbWords } from "../packages/core/src/index.ts";

const load = (f: string) => JSON.parse(readFileSync("data/heritage/" + f, "utf8")).tasks as any[];
const PRICE = 3, MIN_SCORE = 0.45, MAX_CANDIDATES = 3;

export function proverbAcrossTasks(first: any[], other: any[]) {
  const key = (t: any) => [...new Set(proverbWords(t.proverb).filter((w) => w.length > 1))];
  const df = new Map<string, number>();
  for (const t of [...first, ...other]) for (const w of key(t)) df.set(w, (df.get(w) ?? 0) + 1);
  const total = first.length + other.length;
  const idf = (w: string) => Math.log(1 + total / (df.get(w) ?? 1));
  const weight = (ws: Iterable<string>) => [...ws].reduce((s, w) => s + idf(w), 0);
  const others = other.map((t) => ({ t, w: new Set(key(t)), sum: weight(key(t)) }));
  const tasks: any[] = [];
  for (const m of first) {
    const mw = key(m);
    if (!mw.length) continue;
    const mine = weight(mw);
    const cands = others
      .map(({ t, w, sum }) => ({ t, s: mw.filter((x) => w.has(x)).reduce((a, x) => a + idf(x), 0) / Math.max(mine, sum) }))
      .filter((c) => c.s >= MIN_SCORE)
      .sort((a, b) => b.s - a.s)
      .slice(0, MAX_CANDIDATES);
    if (!cands.length) continue;
    tasks.push({
      id: "pacross/" + m.id.replace(/^proverb\//, ""), section: "pacross", price: PRICE,
      from: m.id, proverb: m.proverb, book: m.book, text: m.text,
      candidates: cands.map(({ t }) => ({ id: t.id, proverb: t.proverb, book: t.book, text: t.text })),
    });
  }
  return tasks;
}

if (import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()!)) {
  const what = process.argv[2];
  if (what !== "pacross") { console.error("usage: node tools/across-tasks.ts pacross"); process.exit(1); }
  const tasks = proverbAcrossTasks(load("proverb-tasks.json").filter((t) => t.id.startsWith("proverb/maydani/")), load("askari-tasks.json"));
  mkdirSync("data/across", { recursive: true });
  writeFileSync("data/across/pacross-tasks.json", JSON.stringify({ data_version: "pacross-1", tasks }, null, 1));
  const strong = tasks.filter((t) => t.candidates.some((c: any) => matchKey(c.proverb).endsWith(matchKey(t.proverb)))).length;
  console.log(`${tasks.length} tasks (${strong} with a candidate of the same words), ${tasks.reduce((n, t) => n + t.candidates.length, 0)} candidates`);
}
