// Loads the OpenITI books (tools/openiti-select.ts, cut by tools/import-openiti.ts) into the site in batches of
// 600 books, each its own texts release: tasks (tools/openiti-seed.ts) → packs (tools/pack-texts.ts) → the release
// texts-N on GitHub → the packs and tasks into D1 (tools/d1-import.ts, in chunks the site keeps answering through)
// → data/texts/packs.json. A batch done is noted in data/cache/openiti-release/load-state.json, so a run that stops
// goes on with the next batch; its working files are deleted once it is in.
//   node tools/openiti-load.ts [--batches 0-7] [--first-release 25]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const PER = 600, WORK = "C:/Dev/_deploy/openiti-seed", STATE = "data/cache/openiti-release/load-state.json";
const run = (cmd: string, args: string[], cwd = ".") => execFileSync(cmd, args, { cwd, stdio: "inherit", maxBuffer: 1e9 });

const a = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const total = (JSON.parse(readFileSync("data/citation/openiti-select.json", "utf8")).taken as unknown[]).length;
const [lo, hi] = (a("--batches") ?? `0-${Math.ceil(total / PER) - 1}`).split("-").map(Number);
const firstRelease = Number(a("--first-release") ?? 25);
const state: { done: number[] } = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { done: [] };

for (let b = lo; b <= hi; b++) {
  if (state.done.includes(b)) continue;
  const dir = join(WORK, `batch-${b}`), packed = join(dir, "packed"), tag = `texts-${firstRelease + b}`;
  // A batch packed before a stop is not packed again (texts-index.json already points into its packs): it goes on
  // from the upload, which re-sends every pack, and the database load, safe to run twice.
  const packedBefore = existsSync(join(packed, "packs.json"));
  if (!packedBefore) rmSync(dir, { recursive: true, force: true });
  console.error(`batch ${b}: books ${b * PER + 1}–${Math.min(total, (b + 1) * PER)} → ${tag}`);
  if (!packedBefore) run(process.execPath, ["tools/openiti-seed.ts", "--from", String(b * PER), "--count", String(PER), "--out", dir]);
  const files = readdirSync(dir).filter((f) => /^books-\d+\.json$/.test(f)).sort().map((f) => join(dir, f));
  if (!packedBefore) run(process.execPath, ["tools/pack-texts.ts", "--tasks", ...files, "--release", tag, "--out", packed]);
  const packs = readdirSync(packed).filter((f) => /^texts-\d+\.jsonl$/.test(f)).sort();
  const tasks = files.reduce((n, f) => n + (readFileSync(f.replace(/\.json$/, ".sql").replace(dir, packed), "utf8").match(/^INSERT OR IGNORE INTO tasks /gm)?.length ?? 0), 0);
  // The release: created once, then every pack uploaded (again, if a run stopped halfway).
  const repo = "tahaalrowaily/dhad";
  try { execFileSync("gh", ["release", "view", tag, "-R", repo], { stdio: "ignore" }); }
  catch { run("gh", ["release", "create", tag, "-R", repo, "--title", `Task texts ${firstRelease + b}`, "--notes", `Task texts of ${tasks.toLocaleString("en")} tasks: OpenITI books (release 2025.1.9), batch ${b + 1}, in four sections (citation, saj, structure, isnad). Book texts from OpenITI (CC BY-NC-SA 4.0).`]); }
  // Only the packs the release lacks: after a dropped connection the rest are not sent again.
  // (A pack counts as there only at its full size: an upload cut off halfway is sent again.)
  const there = new Set(execFileSync("gh", ["release", "view", tag, "-R", repo, "--json", "assets", "--jq", '.assets[] | "\\(.name) \\(.size)"'], { encoding: "utf8" }).split(/\r?\n/).filter(Boolean));
  const todo = packs.filter((p) => !there.has(`${p} ${statSync(join(packed, p)).size}`));
  for (let i = 0; i < todo.length; i += 20) run("gh", ["release", "upload", tag, "-R", repo, "--clobber", ...todo.slice(i, i + 20).map((p) => join(packed, p))]);
  const up = Number(execFileSync("gh", ["release", "view", tag, "-R", repo, "--json", "assets", "--jq", ".assets|length"], { encoding: "utf8" }).trim());
  if (up !== packs.length) throw new Error(`${tag}: ${up} of ${packs.length} packs uploaded`);
  // The database: the packs first (a task points into them), then the tasks.
  run(process.execPath, ["tools/d1-import.ts", join(packed, "packs.sql"), ...files.map((f) => f.replace(/\.json$/, ".sql").replace(dir, packed)), "--pause", "3"]);
  const all = JSON.parse(readFileSync("data/texts/packs.json", "utf8")), have = new Set(all.map((p: any) => p.id));
  writeFileSync("data/texts/packs.json", JSON.stringify([...all, ...JSON.parse(readFileSync(join(packed, "packs.json"), "utf8")).filter((p: any) => !have.has(p.id))], null, 1) + "\n");
  state.done.push(b);
  writeFileSync(STATE, JSON.stringify(state));
  rmSync(dir, { recursive: true, force: true });
  console.error(`batch ${b} in: ${tasks} tasks, ${packs.length} packs`);
}
