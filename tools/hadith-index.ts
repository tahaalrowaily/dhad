// The index a hadith is searched by: node tools/hadith-index.ts [folder of the narrations]
//   apps/site/public/data/hadith-find/NNN.txt   for each two words that follow each other, the narrations that have them
//   apps/site/public/data/hadith-find/ids.json  the narrations by their number in the index
// Run it after the narrations change (data/hadith, see its README). packages/core/src/hadith-find.ts says how it is read.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HADITH_ORDER, SHARDS, findWords, pairAt, pairsOf, shardFile } from "../packages/core/src/hadith-find.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), from = process.argv[2] ?? path.join(root, "data/hadith"), out = path.join(root, "apps/site/public/data/hadith-find");
const shards = Array.from({ length: SHARDS }, () => new Map<string, number[]>()), ids: Record<string, string[]> = {};
let n = 0, pairs = 0;
for (const col of HADITH_ORDER) {
  const L = JSON.parse(fs.readFileSync(path.join(from, col + ".json"), "utf8")).hadiths as any[]; ids[col] = [];
  for (const h of L) {
    ids[col].push(String(h.id).slice(col.length + 1));
    // The words of the narration; the chain only where the book's text was not parted from it.
    for (const p of pairsOf(findWords(h.matn || h.isnad))) { const { shard, key } = pairAt(p), m = shards[shard], l = m.get(key); pairs++; if (!l) m.set(key, [n]); else if (l[l.length - 1] !== n) l.push(n); }
    n++;
  }
}
fs.mkdirSync(out, { recursive: true });
let bytes = 0; shards.forEach((m, i) => { const s = shardFile(m); bytes += s.length; fs.writeFileSync(path.join(out, String(i).padStart(3, "0") + ".txt"), s); });
fs.writeFileSync(path.join(out, "ids.json"), JSON.stringify(ids));
console.log(`${n} narrations, ${pairs} pairs, ${(bytes / 1e6).toFixed(1)} MB in ${SHARDS} files`);
