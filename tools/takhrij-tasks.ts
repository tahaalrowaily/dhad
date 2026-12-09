// «الرواية في كتب أخرى» (takhrij): each narration of the eight collections with the narrations of the other
// collections whose text (matn) shares at least half of its runs of four words. One task per narration, the best
// four of other collections (at most one per collection, the closest). Agents confirm the Companion.
//   node tools/takhrij-tasks.ts   → data/across/takhrij-tasks.json
import { readFileSync, writeFileSync } from "node:fs";
import { matchKey } from "../packages/core/src/index.ts";

const COLLECTIONS = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"];
export const MIN_SHARE = 0.5, MIN_WORDS = 10, MAX_COMMON = 40;

const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
// The Prophet's name and blessing are in every narration: out, so they do not make two narrations look alike.
const PRAISE = / ?(صلي الله عليه وسلم|صلي الله عليه و سلم|رسول الله|النبي)/g;

export function takhrijTasks() {
  const all: { id: string; col: string; isnad: string; matn: string; grams: number[] }[] = [];
  for (const c of COLLECTIONS) for (const h of JSON.parse(readFileSync(`data/hadith/${c}.json`, "utf8")).hadiths) {
    if (!h.isnad || !h.matn) continue;
    const ws = matchKey(h.matn).replace(PRAISE, " ").split(" ").filter(Boolean);
    if (ws.length < MIN_WORDS) continue;
    const grams = [...new Set(ws.slice(0, -3).map((_, i) => fnv(ws.slice(i, i + 4).join(" "))))];
    all.push({ id: h.id, col: c, isnad: h.isnad, matn: h.matn, grams });
  }
  const index = new Map<number, number[]>();
  all.forEach((x, i) => { for (const g of x.grams) { const l = index.get(g) ?? []; if (l.length <= MAX_COMMON) l.push(i); index.set(g, l); } });
  const tasks: any[] = [];
  all.forEach((x, i) => {
    const hits = new Map<number, number>();
    for (const g of x.grams) { const l = index.get(g)!; if (l.length > MAX_COMMON) continue; for (const j of l) if (all[j].col !== x.col) hits.set(j, (hits.get(j) ?? 0) + 1); }
    const best = new Map<string, { j: number; share: number }>();
    for (const [j, n] of hits) {
      const share = n / Math.max(x.grams.length, all[j].grams.length);
      if (share < MIN_SHARE) continue;
      const b = best.get(all[j].col);
      if (!b || share > b.share) best.set(all[j].col, { j, share });
    }
    const cands = [...best.values()].sort((a, b) => b.share - a.share).slice(0, 4);
    if (!cands.length) return;
    tasks.push({
      id: "takhrij/" + x.id, section: "takhrij", price: 3,
      unit: { id: x.id, isnad: x.isnad, matn: x.matn },
      candidates: cands.map(({ j, share }) => ({ id: all[j].id, isnad: all[j].isnad, matn: all[j].matn, share: Math.round(share * 100) / 100 })),
    });
  });
  return tasks;
}

if (import.meta.main) {
  const tasks = takhrijTasks();
  writeFileSync("data/across/takhrij-tasks.json", JSON.stringify({ program: "takhrij-0.1.0", made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  const by: Record<string, number> = {};
  for (const t of tasks) by[t.id.split("/")[1]] = (by[t.id.split("/")[1]] ?? 0) + 1;
  console.log("takhrij:", tasks.length, "tasks,", tasks.reduce((s, t) => s + t.candidates.length, 0), "candidates", by);
}
