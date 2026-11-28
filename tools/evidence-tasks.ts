// Cuts dictionary-evidence tasks (شواهد المعاجم) from the dictionary task files: one task for every entry
// (or part of a long entry) that quotes verse, with the same text. The plain exact search runs first: the
// diwan lines and Quran verses it finds ride along as "found" and score nothing.
//
//   node tools/evidence-tasks.ts [data/dictionaries] [data/evidence]
//
// The files keep only { id, entry, found }; the text is the dictionary task's, joined back by expandEvidence
// (and by --emit, which prints full tasks for apps/api/scripts/seed.ts).
// An entry counts as quoting verse when it says أنشد, الشاعر, الراجز or كقول, or holds a diwan line.

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { RefIndex, findExact, words } from "../packages/core/src/index.ts";
import { loadQuran, loadPoems } from "./citation-tasks.ts";

export const VERSE_HINT = /أنشد|الشاعر|الراجز|كقول/;
const PER_FILE = 1000;

/**
 * A diwan match counts only when it covers most of the line (at least 60% of its words, and 5 words):
 * four words a poem happens to share with the lexicographers' prose («ولست منه على ثقة») are not evidence.
 */
export function coversLine(spanWords: number, lineWords: number) {
  return spanWords >= 5 && spanWords >= 0.6 * lineWords;
}

export function evidenceTask(t: any, index: RefIndex) {
  const lineWords = (id: string) => index.words[index.ids.indexOf(id)]?.length ?? Infinity;
  const found = findExact(t.text, index)
    .map((c) => ({ start: c.start, end: c.end, kind: c.kind, refs: c.kind === "poem" ? c.refs.filter((r) => coversLine(words(t.text.slice(c.start, c.end)).length, lineWords(r))) : c.refs }))
    .filter((c) => c.refs.length);
  if (!VERSE_HINT.test(t.text) && !found.some((f) => f.kind === "poem")) return null;
  return { id: t.id.replace(/^dict\//, "evidence/"), entry: t.id, found };
}

/** A full evidence task from its lean record and the dictionary task it reads. */
export function expandEvidence(lean: { id: string; entry: string; found: any[] }, dict: any) {
  const { id, price, section, ...rest } = dict;
  return { ...rest, ...lean, section: "evidence", price: 10 };
}

if (import.meta.main && process.argv[2] === "--emit") {
  // Full tasks for one dictionary, for seed.ts: node tools/evidence-tasks.ts --emit lisan | node apps/api/scripts/seed.ts -
  const name = process.argv[3], dicts = new Map<string, any>();
  let version = "";
  for (const f of readdirSync(join("data/dictionaries", name)).filter((f) => f.endsWith(".json"))) {
    const file = JSON.parse(readFileSync(join("data/dictionaries", name, f), "utf8"));
    version = file.data_version;
    for (const t of file.tasks) dicts.set(t.id, t);
  }
  const tasks = readdirSync(join("data/evidence", name)).filter((f) => f.endsWith(".json")).sort()
    .flatMap((f) => JSON.parse(readFileSync(join("data/evidence", name, f), "utf8")).tasks.map((l: any) => expandEvidence(l, dicts.get(l.entry))));
  process.stdout.write(JSON.stringify({ data_version: version, tasks }));
} else if (import.meta.main) {
  const src = process.argv[2] ?? "data/dictionaries", dst = process.argv[3] ?? "data/evidence";
  const index = new RefIndex([...loadQuran("data/references/quran-simple-clean.txt"), ...loadPoems("data/openiti")]);
  for (const d of readdirSync(src, { withFileTypes: true }).filter((x) => x.isDirectory())) {
    const out: any[] = [];
    let version = "";
    for (const f of readdirSync(join(src, d.name)).filter((f) => f.endsWith(".json")).sort()) {
      const file = JSON.parse(readFileSync(join(src, d.name, f), "utf8"));
      version = file.data_version;
      for (const t of file.tasks) { const e = evidenceTask(t, index); if (e) out.push(e); }
    }
    mkdirSync(join(dst, d.name), { recursive: true });
    for (let i = 0; i * PER_FILE < out.length; i++)
      writeFileSync(join(dst, d.name, `tasks-${String(i + 1).padStart(2, "0")}.json`), JSON.stringify({ data_version: version, tasks: out.slice(i * PER_FILE, (i + 1) * PER_FILE) }, null, 1));
    const poems = out.filter((t: any) => t.found.some((f: any) => f.kind === "poem")).length;
    console.error(`${d.name}: ${out.length} evidence tasks (${poems} with a diwan line found)`);
  }
}
