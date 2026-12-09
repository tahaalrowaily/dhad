// Tasks of the "across" engine (packages/core/src/across.ts): quoted evidence across the books the site holds.
//
//   node tools/across-tasks.ts pacross   the proverb in the other proverb books: each proverb of al-Maydani with the
//                                        entries of al-Askari close to it (shared words, rare ones weighing more)
//                                        → data/across/pacross-tasks.json
//   node tools/across-tasks.ts wit       a verse in the books: each poem with the prose passages where the citation map
//                                        found one of its lines (8 to a task) → data/across/wit-tasks.json
// Then pack and seed them as every task set is (tools/pack-texts.ts, data/texts/README.md).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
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

const BEFORE = 260, AFTER = 80, PER_TASK = 8;
/** A passage around a quotation, cut at spaces, with the quotation's place in it. */
function passage(text: string, start: number, end: number) {
  let a = Math.max(0, start - BEFORE), b = Math.min(text.length, end + AFTER);
  if (a > 0) { const sp = text.indexOf(" ", a); if (sp >= 0 && sp < start) a = sp + 1; }
  if (b < text.length) { const sp = text.lastIndexOf(" ", b); if (sp > end) b = sp; }
  return { text: text.slice(a, b), at: [start - a, end - a] as [number, number] };
}

export function witTasks(root = "data") {
  const poems = new Map<string, any>(); // meter/<diwan>/<poem> → its task
  for (const f of readdirSync(root + "/openiti").filter((f) => f.endsWith(".meter-tasks.json")))
    for (const t of JSON.parse(readFileSync(`${root}/openiti/${f}`, "utf8")).tasks) poems.set(t.id, t);
  const byPoem = new Map<string, any[]>();
  for (const f of readdirSync(root + "/citation").filter((f) => f.endsWith(".citation-tasks.json")).sort()) {
    for (const t of JSON.parse(readFileSync(`${root}/citation/${f}`, "utf8")).tasks) {
      for (const q of t.found ?? []) {
        if (q.kind !== "poem") continue;
        for (const ref of q.refs) {
          const m = /^poem\/(.+)#(\d+)$/.exec(ref);
          if (!m) continue;
          const pid = "meter/" + m[1];
          if (!poems.has(pid)) continue;
          const list = byPoem.get(pid) ?? [];
          if (list.some((p) => p.part === t.id && p.start === q.start)) continue;
          list.push({ part: t.id, book: { title: t.book?.title, author: t.book?.author }, ref: Number(m[2]), start: q.start, end: q.end, full: t.text });
          byPoem.set(pid, list);
        }
      }
    }
  }
  const tasks: any[] = [];
  for (const [pid, list] of byPoem) {
    const poem = poems.get(pid);
    list.sort((a, b) => a.ref - b.ref || a.part.localeCompare(b.part));
    for (let k = 0; k * PER_TASK < list.length; k++) {
      const chunk = list.slice(k * PER_TASK, (k + 1) * PER_TASK);
      const want = new Set(chunk.map((p) => p.ref));
      tasks.push({
        id: "wit/" + pid.slice("meter/".length) + (k ? "-c" + (k + 1) : ""), section: "wit", price: 3 + chunk.length,
        poem: { id: pid, title: poem.poem?.title, poet: poem.poem?.poet },
        lines: poem.lines.filter((l: any) => want.has(l.n)).map((l: any) => ({ n: l.n, sadr: l.sadr, ajuz: l.ajuz })),
        passages: chunk.map((p, i) => ({ id: "q" + (i + 1), part: p.part, book: p.book, ref: p.ref, ...passage(p.full, p.start, p.end) })),
      });
    }
  }
  return tasks;
}

if (import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()!)) {
  const what = process.argv[2];
  if (what === "wit") {
    const tasks = witTasks();
    mkdirSync("data/across", { recursive: true });
    writeFileSync("data/across/wit-tasks.json", JSON.stringify({ data_version: "wit-1", tasks }, null, 1));
    console.log(`${tasks.length} tasks, ${new Set(tasks.map((t) => t.poem.id)).size} poems, ${tasks.reduce((n, t) => n + t.passages.length, 0)} passages`);
    process.exit(0);
  }
  if (what !== "pacross") { console.error("usage: node tools/across-tasks.ts pacross | wit"); process.exit(1); }
  const tasks = proverbAcrossTasks(load("proverb-tasks.json").filter((t) => t.id.startsWith("proverb/maydani/")), load("askari-tasks.json"));
  mkdirSync("data/across", { recursive: true });
  writeFileSync("data/across/pacross-tasks.json", JSON.stringify({ data_version: "pacross-1", tasks }, null, 1));
  const strong = tasks.filter((t) => t.candidates.some((c: any) => matchKey(c.proverb).endsWith(matchKey(t.proverb)))).length;
  console.log(`${tasks.length} tasks (${strong} with a candidate of the same words), ${tasks.reduce((n, t) => n + t.candidates.length, 0)} candidates`);
}
