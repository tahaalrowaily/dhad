// Verses with two attributions (أبيات بنسبتين): a line of one of the site's diwans that a prose book quotes
// after naming another poet («قال النابغة» before a line of al-Mutanabbi's diwan). Worked out from the
// citation map's quotations; the dictionaries' evidence verses are compared live by the API.
// Writes apps/site/public/data/attributions.json.
//   node tools/attributions.ts
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { poetNamed, samePoet } from "../packages/core/src/index.ts";

export function bookAttributions(root = "data") {
  const poets = new Map<string, string>(); // diwan id → poet
  for (const f of readdirSync(join(root, "openiti")).filter((f) => f.endsWith(".meter-tasks.json")))
    for (const t of JSON.parse(readFileSync(join(root, "openiti", f), "utf8")).tasks) poets.set(t.id.split("/")[1], t.poem?.poet ?? "");
  const out: any[] = [];
  for (const f of readdirSync(join(root, "citation")).filter((f) => f.endsWith(".citation-tasks.json"))) {
    for (const t of JSON.parse(readFileSync(join(root, "citation", f), "utf8")).tasks) {
      for (const q of t.found ?? []) {
        if (q.kind !== "poem") continue;
        const named = poetNamed(t.text.slice(Math.max(0, q.start - 80), q.start));
        if (!named) continue;
        for (const ref of q.refs) {
          const diwanPoet = poets.get(ref.split("/")[1]) ?? "";
          if (diwanPoet && !samePoet(named, diwanPoet))
            out.push({ ref, diwan_poet: diwanPoet, named, where: t.id, at: [q.start, q.end], book: t.book?.title, text: t.text.slice(q.start, q.end).replace(/~~|#/g, "").replace(/\s+/g, " ").trim() });
        }
      }
    }
  }
  return out;
}

if (import.meta.main) {
  const out = bookAttributions();
  mkdirSync("apps/site/public/data", { recursive: true });
  writeFileSync("apps/site/public/data/attributions.json", JSON.stringify({ made: new Date().toISOString().slice(0, 10), books: out }, null, 1));
  console.error(`${out.length} diwan lines quoted under another poet's name`);
  for (const x of out.slice(0, 10)) console.error(`${x.named} ≠ ${x.diwan_poet}: ${x.text.slice(0, 60)} (${x.where.split("/").slice(1).join("/")})`);
}
