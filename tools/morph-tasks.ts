// Word-engine tasks: one per three-letter root of Mukhtar al-Sihah, whose entries name each verb's
// class («وبابه نصر») and list its derived forms. The entry text is the same as the dictionary task's.
//
//   node tools/morph-tasks.ts [--from data/dictionaries/mukhtar-sihah] [--out data/morph/mukhtar-sihah]

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { morphFold, statedBabs } from "../packages/core/src/index.ts";

export function makeMorphTasks(dictTasks: any[]) {
  return dictTasks
    .filter((t) => !t.part && morphFold(t.root).length === 3)
    .map((t) => ({
      id: t.id.replace(/^dict\//, "morph/"), section: "morph", price: 12,
      dictionary: t.dictionary, root: t.root, source: t.source, text: t.text,
      // A hint for agents: does the entry state a class at all?
      states_bab: statedBabs(t.text),
    }));
}

if (import.meta.main) {
  const a = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const from = a("--from", "data/dictionaries/mukhtar-sihah"), out = a("--out", "data/morph/mukhtar-sihah");
  let dv = "";
  const all: any[] = [];
  for (const f of readdirSync(from).filter((f) => /^tasks-\d+\.json$/.test(f)).sort()) {
    const d = JSON.parse(readFileSync(join(from, f), "utf8"));
    dv = d.data_version;
    all.push(...d.tasks);
  }
  const tasks = makeMorphTasks(all);
  mkdirSync(out, { recursive: true });
  for (let i = 0; i < tasks.length; i += 1000) writeFileSync(join(out, `tasks-${String(i / 1000 + 1).padStart(2, "0")}.json`), JSON.stringify({ data_version: dv, tasks: tasks.slice(i, i + 1000) }, null, 1));
  console.error(`${tasks.length} morph tasks (${tasks.filter((t) => t.states_bab.length).length} entries state a class)`);
}
