// Writes apps/site/public/data/diwans.json: each diwan's OpenITI author id (death year and name) and the
// poet's name as it follows «ديوان …» («ديوان أبي تمام»), read from the meter task files in data/openiti.
// The site's task links (tasks.js) read this file, so adding a diwan needs no code change.
//   node tools/diwan-names.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const names: Record<string, string> = {};
for (const f of readdirSync("data/openiti").filter((f) => f.endsWith(".meter-tasks.json")).sort()) {
  const t = JSON.parse(readFileSync(`data/openiti/${f}`, "utf8")).tasks[0];
  if (f.includes(".Ziyada.")) continue; // a volume of a poet's other poems (tools/wikisource-ar.ts) does not name him
  names[f.split(".")[0]] = t.poem.title.replace(/^ديوان /, "").replace(/، القصيدة.*$/, "");
}
writeFileSync("apps/site/public/data/diwans.json", JSON.stringify(names, null, 1) + "\n");
console.error(`${Object.keys(names).length} diwans`);
