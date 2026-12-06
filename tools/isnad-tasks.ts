// Tasks for the chains of a hadith collection (section isnad): one per narration, id isnad/hadith/<hadith id>, the
// text its chain as data/hadith/<collection>.json has it. Each carries the baseline's proposal as a hint (the runs of
// name words and the Taqrib entries they may be, packages/core/src/isnad.ts); it never counts as anyone's work.
//   node tools/isnad-tasks.ts <collection> [--first N] [--from K] > isnad-tasks.json   → for apps/api/scripts/seed.ts
// The Taqrib index is read from data/heritage/bio-tasks.json (release files-1, data/files.json).
import { readFileSync } from "node:fs";
import { narratorOf, proposeChain, COLLECTION_CODES, type Narrator } from "../packages/core/src/index.ts";

export function isnadTasks(collection: string, hadiths: { id: string; isnad?: string }[], index: Narrator[]) {
  // The Muwatta and the Musnad have no code of their own in the Taqrib: their men are not filtered by book.
  const out: any[] = [];
  for (const h of hadiths) {
    const text = (h.isnad ?? "").trim();
    // A narration with no chain of its own («وبه», a heading) has nothing to mark.
    if (text.split(/\s+/).length < 4) continue;
    const runs = proposeChain(text, index, collection);
    const men = runs.filter((r) => r.kin || r.candidates.length);
    out.push({
      id: `isnad/hadith/${h.id}`, section: "isnad", price: Math.min(14, 2 + Math.max(1, men.length)), hadith: h.id, text,
      hint: runs.map((r) => ({ text: r.text, start: r.start, end: r.end, ...(r.kin ? { kin: r.kin } : {}), ...(r.unnamed ? { unnamed: true } : {}), candidates: r.candidates.slice(0, 3).map((c) => ({ who: c.who, name: c.name, tabaqa: c.tabaqa })) })),
    });
  }
  return out;
}

if (import.meta.main) {
  const [collection] = process.argv.slice(2);
  const flag = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) : undefined; };
  if (!collection) throw new Error("Use: node tools/isnad-tasks.ts <collection> [--first N] [--from K]");
  const book = JSON.parse(readFileSync(`data/hadith/${collection}.json`, "utf8"));
  const bio = JSON.parse(readFileSync("data/heritage/bio-tasks.json", "utf8")).tasks;
  const index = bio.map((t: any) => narratorOf(t.id, t.text));
  const from = flag("--from") ?? 0, first = flag("--first") ?? 1e9;
  const tasks = isnadTasks(collection, book.hadiths.slice(from, from + first), index);
  process.stdout.write(JSON.stringify({ data_version: `${collection}@${book.source?.repo ?? "data"}`, tasks }));
}
