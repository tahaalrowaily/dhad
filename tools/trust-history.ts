// «سجل الثقة»: when a new source is added and a unit's counts change, the old counts are kept, so nothing moves
// silently. tools/agreement.ts calls step() each time it rewrites a work's folder; this file also seeds the history
// from the folder's past versions in git.
//
//   <dir>/h<shard>.json   { "<unit id>": [[until, agree, held], …] }  per unit, oldest first: until that day the
//                         unit's text agreed with <agree> prints (one per lineage) out of the <held> prints that hold it
//   <dir>/history.json    { first, work: [[until, counts, sources], …] }  the same for the whole work
//
//   node tools/trust-history.ts seed       build every folder's history from git (once; folders that have one are kept)
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

export const AGREEMENT = "apps/site/public/data/agreement";

type Src = { id: string; lineage?: string };
type Index = { sources: Src[]; counts: Record<string, number>; made: string; shard?: number };
type Unit = { s: Record<string, string> };
type Shards = Record<string, Record<string, Unit>>; // shard number → units
export type Hist = Record<string, Record<string, [string, number, number][]>>; // shard → id → entries
export type WorkHist = { first: string; work: [string, Record<string, number>, number][] };

/** Prints (one per lineage) that agree with the unit letter for letter, and that hold it at all. */
export function tally(sources: Src[], u: Unit | undefined) {
  if (!u) return { agree: 0, held: 0 };
  const by = new Map<string, string[]>();
  for (const s of sources) { const k = s.lineage || s.id; by.set(k, [...(by.get(k) ?? []), u.s[s.id]]); }
  let agree = 0, held = 0;
  for (const st of by.values()) { if (st.includes("a")) agree++; if (st.includes("a") || st.includes("d")) held++; }
  return { agree, held };
}

const prints = (sources: Src[]) => new Set(sources.map((s) => s.lineage || s.id)).size;

/**
 * One rewrite of a work: prev (null when the work had no folder) → next. Entries are added only for units whose
 * counts changed; a work's first build is kept once, as history.json's «first».
 */
export function step(prev: { index: Index; shards: Shards } | null, next: { index: Index; shards: Shards }, hist: Hist, work: WorkHist | null) {
  const until = next.index.made;
  if (!prev) return { hist, work: work ?? { first: until, work: [] } };
  const old = new Map<string, Unit>();
  for (const part of Object.values(prev.shards)) for (const [id, u] of Object.entries(part)) old.set(id, u);
  for (const [k, part] of Object.entries(next.shards)) {
    for (const [id, u] of Object.entries(part)) {
      const a = tally(prev.index.sources, old.get(id)), b = tally(next.index.sources, u);
      if (a.agree === b.agree && a.held === b.held) continue;
      const h = ((hist[k] ??= {})[id] ??= []);
      // The same day rebuilt twice: the first state of that day is what stood before it.
      if (h.length && h[h.length - 1][0] === until) continue;
      h.push([until, a.agree, a.held]);
    }
  }
  const w = work ?? { first: prev.index.made, work: [] };
  const same = JSON.stringify(prev.index.counts) === JSON.stringify(next.index.counts) && prints(prev.index.sources) === prints(next.index.sources);
  if (!same && !(w.work.length && w.work[w.work.length - 1][0] === until)) w.work.push([until, prev.index.counts, prints(prev.index.sources)]);
  return { hist, work: w };
}

const readJson = (f: string) => JSON.parse(readFileSync(f, "utf8"));

/** A folder as it stands on disk: index and shards. */
export function readDir(dir: string): { index: Index; shards: Shards } | null {
  if (!existsSync(`${dir}/index.json`)) return null;
  const shards: Shards = {};
  for (const f of readdirSync(dir)) { const m = /^(\d+)\.json$/.exec(f); if (m) shards[m[1]] = readJson(`${dir}/${f}`); }
  return { index: readJson(`${dir}/index.json`), shards };
}
export function readHist(dir: string): { hist: Hist; work: WorkHist | null } {
  const hist: Hist = {};
  if (!existsSync(dir)) return { hist, work: null };
  for (const f of readdirSync(dir)) { const m = /^h(\d+)\.json$/.exec(f); if (m) hist[m[1]] = readJson(`${dir}/${f}`); }
  return { hist, work: existsSync(`${dir}/history.json`) ? readJson(`${dir}/history.json`) : null };
}
export function writeHist(dir: string, hist: Hist, work: WorkHist) {
  for (const [k, part] of Object.entries(hist)) if (Object.keys(part).length) writeFileSync(`${dir}/h${k}.json`, JSON.stringify(part) + "\n");
  writeFileSync(`${dir}/history.json`, JSON.stringify(work) + "\n");
}

/** Every past version of a folder in git, oldest first, read through `git show`. */
function versions(dir: string) {
  const git = (...a: string[]) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 30 });
  const commits = git("log", "--format=%H", "--reverse", "--", `${dir}/index.json`).split("\n").filter(Boolean);
  return commits.map((c) => {
    const files = git("ls-tree", "--name-only", c, `${dir}/`).split("\n").filter(Boolean);
    const shards: Shards = {};
    for (const f of files) { const m = /\/(\d+)\.json$/.exec(f); if (m) shards[m[1]] = JSON.parse(git("show", `${c}:${f}`)); }
    return { index: JSON.parse(git("show", `${c}:${dir}/index.json`)) as Index, shards };
  });
}

if (process.argv[1]?.endsWith("trust-history.ts") && process.argv[2] === "seed") {
  let n = 0, units = 0;
  for (const d of readdirSync(AGREEMENT)) {
    const dir = `${AGREEMENT}/${d}`;
    if (!existsSync(`${dir}/index.json`) || existsSync(`${dir}/history.json`)) continue;
    let prev: { index: Index; shards: Shards } | null = null, hist: Hist = {}, work: WorkHist | null = null;
    for (const v of versions(dir)) { ({ hist, work } = step(prev, v, hist, work)); prev = v; }
    if (!work) continue;
    writeHist(dir, hist, work);
    n++; units += Object.values(hist).reduce((t, p) => t + Object.keys(p).length, 0);
  }
  console.log(`history for ${n} works, ${units} units with a change`);
}
