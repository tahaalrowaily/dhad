// «Where the evidence is thin» (PLAN-sources idea 5): agents are pointed at the weakest places first. From the
// agreement files (tools/agreement.ts), each unit whose text no other print agrees with gets a gap level:
//   2  no other print holds it (one source only)
//   1  the prints hold it, but none letter for letter (sources differ)
// The levels go to the gaps table (migration 0027); /api/desk/next offers open tasks on those units first, the
// higher level first, at random within a level.
//
//   node tools/trust-gap.ts            counts per kind and level
//   node tools/trust-gap.ts sql        writes data/cache/trust-gap.sql (the whole gaps table), then:
//   cd apps/api && env -u CLOUDFLARE_API_TOKEN npx wrangler d1 execute dhad --remote --file ../../data/cache/trust-gap.sql
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tally } from "./trust-history.ts";

const A = "apps/site/public/data/agreement";

/** Each unit's gap level, for the kinds whose task ids carry the unit (poems, narrations). */
export function gaps() {
  const out = new Map<string, number>();
  for (const d of readdirSync(A)) {
    if (!/^(poem|hadith)-/.test(d) || !existsSync(`${A}/${d}/index.json`)) continue;
    const index = JSON.parse(readFileSync(`${A}/${d}/index.json`, "utf8"));
    for (const f of readdirSync(`${A}/${d}`)) {
      if (!/^\d+\.json$/.test(f)) continue;
      const part = JSON.parse(readFileSync(`${A}/${d}/${f}`, "utf8"));
      for (const [id, u] of Object.entries<any>(part)) {
        const t = tally(index.sources, u);
        const g = t.agree ? 0 : t.held ? 1 : 2;
        if (g) out.set(id, g);
      }
    }
  }
  return out;
}

if (process.argv[1]?.endsWith("trust-gap.ts")) {
  const g = gaps();
  const by: Record<string, number[]> = {};
  for (const [id, lv] of g) { const k = id.startsWith("meter/") ? "poem" : "hadith"; (by[k] ??= [0, 0, 0])[lv]++; }
  console.log(Object.entries(by).map(([k, v]) => `${k}: ${v[2]} in one source, ${v[1]} where the sources differ`).join("\n"));
  // The counts for the contribute page («أين يحتاج العمل»).
  writeFileSync(`${A}/gaps.json`, JSON.stringify({ made: new Date().toISOString().slice(0, 10), poem: { one: by.poem?.[2] ?? 0, differ: by.poem?.[1] ?? 0 }, hadith: { one: by.hadith?.[2] ?? 0, differ: by.hadith?.[1] ?? 0 } }) + String.fromCharCode(10));
  if (process.argv[2] === "sql") {
    const rows = [...g].map(([id, lv]) => `('${id}', '${id.startsWith("meter/") ? "poem" : "hadith"}', ${lv}, ${Math.random().toFixed(9)})`);
    const lines = ["DELETE FROM gaps;"];
    for (let i = 0; i < rows.length; i += 400) lines.push(`INSERT INTO gaps (unit, kind, gap, rnd) VALUES ${rows.slice(i, i + 400).join(", ")};`);
    mkdirSync("data/cache", { recursive: true });
    writeFileSync("data/cache/trust-gap.sql", lines.join(String.fromCharCode(10)) + String.fromCharCode(10));
    console.log("data/cache/trust-gap.sql", rows.length, "units");
  }
}
