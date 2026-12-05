// The narrator index (table narrators, migration 0023) from the Taqrib's bio tasks: one row per entry, read by
// packages/core/src/isnad.ts (narratorOf). GET /api/narrators and `dhad narrator` rank names against it.
//   node tools/narrator-index.ts [data/heritage/bio-tasks.json] > narrators.sql
//   env -u CLOUDFLARE_API_TOKEN npx wrangler d1 execute dhad --remote --file narrators.sql   (from apps/api)
import { readFileSync } from "node:fs";
import { narratorOf } from "../packages/core/src/index.ts";

const q = (v: unknown) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

export function narratorSql(tasks: { id: string; text: string }[]): string {
  const out = ["DELETE FROM narrators;"];
  for (const t of tasks) {
    if (!/^bio\/taqrib\//.test(t.id)) continue;
    const n = narratorOf(t.id, t.text);
    out.push(`INSERT OR REPLACE INTO narrators (id, name, key, nick, kunya, codes, tabaqa, death) VALUES (${[n.id, n.name, n.key, JSON.stringify(n.nick), JSON.stringify(n.kunya), n.codes.join(" "), n.tabaqa, n.death].map(q).join(", ")});`);
  }
  return out.join("\n") + "\n";
}

if (import.meta.main) {
  const file = process.argv[2] ?? "data/heritage/bio-tasks.json";
  process.stdout.write(narratorSql(JSON.parse(readFileSync(file, "utf8")).tasks));
}
