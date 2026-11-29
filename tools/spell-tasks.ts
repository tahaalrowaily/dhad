// Spell-checker tasks (section "spell"): the word list's words, grouped by their stem, about 120 words a task.
// Each task carries its words and their usual misspellings that no source attests, so a checker can refuse
// entries that would let a misspelling through. Also writes the affix file the entries use.
//   node tools/spell-tasks.ts            → data/spell/tasks-NN.json, data/spell/ar-dhad.aff
import { mkdirSync, writeFileSync } from "node:fs";
import { wordSources } from "./wordlist.ts";
import { SPELL_AFF, misspellingsOf, type SpellTask } from "../packages/core/src/index.ts";

export const AFF_VERSION = "ar-dhad-1";
const PRE = ["وبال", "فبال", "وال", "فال", "بال", "كال", "لل", "ال", "و", "ف", "ب", "ك", "ل"];
const SUF = ["هما", "كما", "تها", "تهم", "هم", "هن", "ها", "كم", "كن", "نا", "ات", "ون", "ين", "ان", "ته", "ه", "ك", "ي", "ة"];

/** A rough stem, only to put a word's family side by side: the longest prefix and suffix that leave three letters. */
export function stemKey(w: string): string {
  let s = w;
  for (const p of PRE) if (s.startsWith(p) && s.length - p.length >= 3) { s = s.slice(p.length); break; }
  for (const x of SUF) if (s.endsWith(x) && s.length - x.length >= 3) { s = s.slice(0, -x.length); break; }
  return s;
}

export function spellTasks(words: string[], attested: (w: string) => boolean, size = 120): SpellTask[] {
  const sorted = [...words].sort((a, b) => stemKey(a).localeCompare(stemKey(b), "ar") || a.localeCompare(b, "ar"));
  const tasks: SpellTask[] = [];
  let cur: string[] = [];
  const close = () => {
    if (!cur.length) return;
    const mine = new Set(cur), miss = new Set<string>();
    for (const w of cur) for (const m of misspellingsOf(w)) if (!mine.has(m) && !attested(m)) miss.add(m);
    tasks.push({ id: `spell/ar-classical/s${String(tasks.length + 1).padStart(4, "0")}`, section: "spell", aff: AFF_VERSION, words: cur, misspellings: [...miss] });
    cur = [];
  };
  for (let i = 0; i < sorted.length; i++) {
    cur.push(sorted[i]);
    // Close at the size, but not inside a family: the next word's stem must differ.
    if (cur.length >= size && (i + 1 >= sorted.length || stemKey(sorted[i + 1]) !== stemKey(sorted[i]))) close();
  }
  close();
  return tasks;
}

if (import.meta.main) {
  const { poems, dicts } = wordSources();
  const both = [...poems.keys()].filter((w) => dicts.has(w));
  const tasks = spellTasks(both, (w) => poems.has(w) || dicts.has(w));
  mkdirSync("data/spell", { recursive: true });
  writeFileSync("data/spell/ar-dhad.aff", SPELL_AFF);
  writeFileSync("apps/site/public/spell.aff", SPELL_AFF); // agents read it at /spell.aff
  const per = 1500;
  for (let i = 0; i * per < tasks.length; i++)
    writeFileSync(`data/spell/tasks-${String(i + 1).padStart(2, "0")}.json`, JSON.stringify({ data_version: `wordlist@${AFF_VERSION}`, tasks: tasks.slice(i * per, (i + 1) * per).map((t) => ({ ...t, price: Math.max(4, Math.ceil(t.words.length / 12)) })) }) + "\n");
  const miss = tasks.reduce((n, t) => n + t.misspellings.length, 0);
  console.error(`${both.length} words (in ${poems.size} diwan words and ${dicts.size} dictionary words) → ${tasks.length} tasks, ${miss} known misspellings`);
}
