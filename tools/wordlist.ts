// A word list for Arabic spell checkers (Hunspell .dic), from the site's own texts: a word is listed when
// it is written the same way in two independent sources, the diwans and the dictionaries. A word that
// appears in only one of them may be a misprint, so it is left out. Writes data/wordlist/.
//   node tools/wordlist.ts
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { stripMarks } from "../packages/core/src/index.ts";

const WORD = /[ء-ي]+/g;
function tokens(text: string, into: Map<string, number>) {
  for (const m of stripMarks(text).replace(/ٱ/g, "ا").matchAll(WORD)) if (m[0].length > 1) into.set(m[0], (into.get(m[0]) ?? 0) + 1);
}

/** Every distinct word of the diwans and of the dictionaries, with how often it occurs. */
export function wordSources(root = "data") {
  const poems = new Map<string, number>(), dicts = new Map<string, number>();
  for (const f of readdirSync(join(root, "openiti")).filter((f) => f.endsWith(".meter-tasks.json")))
    for (const t of JSON.parse(readFileSync(join(root, "openiti", f), "utf8")).tasks) for (const l of t.lines) { tokens(l.sadr, poems); tokens(l.ajuz, poems); }
  for (const d of readdirSync(join(root, "dictionaries"), { withFileTypes: true }).filter((d) => d.isDirectory()))
    for (const f of readdirSync(join(root, "dictionaries", d.name)).filter((f) => f.endsWith(".json")))
      for (const t of JSON.parse(readFileSync(join(root, "dictionaries", d.name, f), "utf8")).tasks) tokens(t.text, dicts);
  return { poems, dicts };
}

export function wordList(root = "data") {
  const { poems, dicts } = wordSources(root);
  const both = [...poems.keys()].filter((w) => dicts.has(w)).sort((a, b) => a.localeCompare(b, "ar"));
  return { both, poems: poems.size, dicts: dicts.size };
}

if (import.meta.main) {
  const { both, poems, dicts } = wordList();
  mkdirSync("data/wordlist", { recursive: true });
  writeFileSync("data/wordlist/ar-classical.dic", `${both.length}\n${both.join("\n")}\n`);
  writeFileSync("data/wordlist/README.md", [
    "# A word list for Arabic spell checkers", "",
    "`ar-classical.dic` is a Hunspell word list (first line: the count). A word is listed when it is written the",
    "same way in two independent sources the site holds: its diwans and its dictionaries (OpenITI, pinned).",
    "Words found in only one source may be misprints and are left out. Vowel marks are removed.", "",
    `Words: ${both.length.toLocaleString("en")} (from ${poems.toLocaleString("en")} distinct words in the diwans and ${dicts.toLocaleString("en")} in the dictionaries).`, "",
    "Every form is listed as written. The spell section (data/spell) has agents group these words into stems",
    "with affix flags (data/spell/ar-dhad.aff); data/spell/ar-dhad.dic gathers what is accepted.",
    "Made by `node tools/wordlist.ts`. Text license of the sources: CC BY-NC-SA 4.0.", "",
  ].join("\n"));
  console.error(`${both.length} words in both sources (${poems} in diwans, ${dicts} in dictionaries)`);
}
