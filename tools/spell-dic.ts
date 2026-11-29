// Joins the spell section into a Hunspell dictionary: data/spell/ar-dhad.dic (with ar-dhad.aff beside it).
// Accepted tasks give their entries (stems with affix flags); tasks no one has done yet give their words as
// written, so the dictionary always holds the whole word list and only gets shorter as the work goes on.
//   node tools/spell-dic.ts [--results data/results/spell]    (the task files: node tools/data-files.ts fetch data/spell)
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SPELL_AFF, parseAff, expandEntry, checkSpellSubmission } from "../packages/core/src/index.ts";

export function buildDic(tasks: { id: string; words: string[]; misspellings: string[] }[], accepted: Map<string, string[]>) {
  const lines = new Set<string>();
  let done = 0;
  for (const t of tasks) {
    const e = accepted.get(t.id);
    // An accepted answer is checked again here, so a checker change can never let a bad entry into the file.
    if (e && checkSpellSubmission({ ...t, section: "spell", aff: "" } as any, { task: t.id, entries: e }).verdict === "ACCEPTED") { e.forEach((x) => lines.add(x)); done++; }
    else t.words.forEach((w) => lines.add(w));
  }
  const sorted = [...lines].sort((a, b) => a.localeCompare(b, "ar"));
  return { text: `${sorted.length}\n${sorted.join("\n")}\n`, entries: sorted.length, done };
}

if (import.meta.main) {
  const i = process.argv.indexOf("--results"), dir = i > 0 ? process.argv[i + 1] : "data/results/spell";
  const tasks = readdirSync("data/spell").filter((f) => /^tasks-\d+\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync(join("data/spell", f), "utf8")).tasks);
  if (!tasks.length) { console.error("No task files in data/spell: run node tools/data-files.ts fetch data/spell"); process.exit(1); }
  const accepted = new Map<string, string[]>();
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith(".jsonl")))
    for (const line of readFileSync(join(dir, f), "utf8").split("\n").filter(Boolean)) { const r = JSON.parse(line); accepted.set(r.task, r.entries); }
  const { text, entries, done } = buildDic(tasks, accepted);
  writeFileSync("data/spell/ar-dhad.dic", text);
  writeFileSync("data/spell/ar-dhad.aff", SPELL_AFF);
  const forms = new Set<string>();
  const aff = parseAff(SPELL_AFF);
  for (const l of text.split("\n").slice(1).filter(Boolean)) for (const w of expandEntry(l, aff)) forms.add(w);
  console.error(`${entries} entries (${done} of ${tasks.length} tasks done), ${forms.size} word forms accepted`);
}
