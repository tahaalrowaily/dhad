// Lemmatized-library tasks: one per poem part of the diwans (the same parts as the meter tasks), the
// words of its lines in order. Also writes data/dictionaries/roots.txt, every root the dictionaries have
// (folded), for checking roots without the dictionaries' full text.
//
//   node tools/lemma-tasks.ts [--from data/openiti] [--out data/lemma] [--roots data/dictionaries/roots.txt]

import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { morphFold } from "../packages/core/src/index.ts";

export function lemmaTask(meter: any) {
  const words = meter.lines.flatMap((l: any) => [...l.sadr.split(/\s+/), ...l.ajuz.split(/\s+/)]).filter(Boolean);
  return {
    id: meter.id.replace(/^meter\//, "lemma/"), section: "lemma", price: Math.min(20, 2 + Math.ceil(words.length / 10)),
    poem: meter.poem, source: meter.source, lines: meter.lines, words,
  };
}

if (import.meta.main) {
  const a = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const from = a("--from", "data/openiti"), out = a("--out", "data/lemma"), rootsOut = a("--roots", "data/dictionaries/roots.txt");
  mkdirSync(out, { recursive: true });
  let n = 0;
  for (const f of readdirSync(from).filter((f) => f.endsWith(".meter-tasks.json"))) {
    const d = JSON.parse(readFileSync(join(from, f), "utf8"));
    const tasks = d.tasks.map(lemmaTask);
    writeFileSync(join(out, f.replace(".meter-tasks.json", ".lemma-tasks.json")), JSON.stringify({ data_version: d.data_version, tasks }, null, 1));
    n += tasks.length;
  }
  // Every root the four dictionaries have.
  const roots = new Set<string>();
  const dict = "data/dictionaries";
  if (existsSync(dict)) for (const d of readdirSync(dict, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of readdirSync(join(dict, d.name)).filter((f) => /^tasks-\d+\.json$/.test(f))) {
      for (const t of JSON.parse(readFileSync(join(dict, d.name, f), "utf8")).tasks) roots.add(morphFold(t.root));
    }
  }
  writeFileSync(rootsOut, [...roots].sort().join("\n") + "\n");
  console.error(`${n} lemma tasks; ${roots.size} roots written to ${rootsOut}`);
}
