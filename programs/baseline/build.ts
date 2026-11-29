// Builds the baseline's word table from the accepted vowellings in data/results, as they stand when the
// baseline is registered (so the verses it is scored on are not in it).
//   node programs/baseline/build.ts
import { writeFileSync } from "node:fs";
import { referenceSet } from "../../tools/vowel-programs.ts";
import { stripVowels } from "../../packages/core/src/vowels.ts";

const counts = new Map<string, Map<string, number>>();
for (const h of referenceSet()) for (const w of h.text.normalize("NFC").split(/\s+/)) {
  const k = stripVowels(w);
  if (!k) continue;
  const m = counts.get(k) ?? new Map();
  m.set(w, (m.get(w) ?? 0) + 1);
  counts.set(k, m);
}
const table = Object.fromEntries([...counts].sort((a, b) => a[0].localeCompare(b[0]))
  .map(([k, m]) => [k, [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0]]));
writeFileSync(new URL("table.json", import.meta.url), JSON.stringify(table, null, 0) + "\n");
console.log(`${Object.keys(table).length} words`);
