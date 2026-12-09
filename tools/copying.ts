// Which digital copies come from the same print («من نسخ عن من»): two copies of a work that differ from the site's
// text in the same words, the same way, were made from one print, whatever their labels say. Read off the agreement
// program's output (tools/agreement.ts → apps/site/public/data/agreement/<kind>-<key>/); no agent needed.
// Writes apps/site/public/data/agreement/copying.json: { "<kind>-<key>": [{ a, b, la, lb, same, of }] }.
//   node tools/copying.ts
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";

const A = "apps/site/public/data/agreement";
export const MIN_SHARED = 10, MIN_RATIO = 0.8; // at least ten differences, four in five of them shared

export function copyingPairs(dir: string) {
  const ix = JSON.parse(readFileSync(`${A}/${dir}/index.json`, "utf8"));
  const S: { id: string; label: string }[] = ix.sources ?? [];
  if (S.length < 2) return [];
  const same = new Map<string, number>(), either = new Map<string, number>();
  for (const f of readdirSync(`${A}/${dir}`).filter((x) => /^\d+\.json$/.test(x))) {
    for (const u of Object.values<any>(JSON.parse(readFileSync(`${A}/${dir}/${f}`, "utf8")))) {
      if (!u.d) continue;
      for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
        const a = u.d[S[i].id], b = u.d[S[j].id];
        if (!a && !b) continue;
        const k = i + "-" + j;
        either.set(k, (either.get(k) ?? 0) + 1);
        if (a && b && JSON.stringify(a) === JSON.stringify(b)) same.set(k, (same.get(k) ?? 0) + 1);
      }
    }
  }
  const out: any[] = [];
  for (const [k, n] of either) {
    const s = same.get(k) ?? 0, [i, j] = k.split("-").map(Number);
    if (s >= MIN_SHARED && s / n >= MIN_RATIO) out.push({ a: S[i].id, b: S[j].id, la: S[i].label, lb: S[j].label, same: s, of: n });
  }
  return out;
}

if (import.meta.main) {
  const all: Record<string, any[]> = {};
  for (const d of readdirSync(A).filter((d) => existsSync(`${A}/${d}/index.json`))) { const p = copyingPairs(d); if (p.length) all[d] = p; }
  writeFileSync(`${A}/copying.json`, JSON.stringify(all) + "\n");
  console.log(Object.keys(all).length, "works,", Object.values(all).reduce((n, p) => n + p.length, 0), "pairs of copies from one print");
}
