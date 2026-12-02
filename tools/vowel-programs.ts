// The vowel-marking (تشكيل) programs board. A program is registered on the site at a fixed commit of a
// public GitHub repository; its score counts only verses whose vowelling was accepted AFTER it was
// registered, so the program cannot have seen them. The GitHub Action vowel-programs runs every program
// with no network (see .github/workflows/vowel-programs.yml) and this file does the trusted parts:
//
//   node tools/vowel-programs.ts list    --api URL                 programs=<json> for $GITHUB_OUTPUT
//   node tools/vowel-programs.ts inputs  --api URL --out io        io/inputs/{practice,<id>}.txt + io/references/
//   node tools/vowel-programs.ts deps    <program dir> <python|node> <registered_at> <out file>
//   node tools/vowel-programs.ts score   --api URL --io io --outs outs --out data/programs
//   node tools/vowel-programs.ts practice --out dir                 the public set, to test a program locally
//   node tools/vowel-programs.ts check   <reference.txt> <output.txt>

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { stripVowels, markedShare, scoreVowelling, validProgram, IMAGES, type Score, type Program } from "../packages/core/src/vowels.ts";

export { validProgram, IMAGES };
export const PRACTICE_MAX = 2000, HIDDEN_MAX = 10000;

export interface Hemistich { text: string; task: string; owner: string; accepted_at: string }

/** Every accepted, fully vowelled hemistich in data/results (meter lines and dictionary verses), in order. */
export function referenceSet(dir = "data/results"): Hemistich[] {
  const out: Hemistich[] = [];
  const read = (sub: string) => existsSync(join(dir, sub)) ? readdirSync(join(dir, sub)).filter((f) => f.endsWith(".jsonl")).sort()
    .flatMap((f) => readFileSync(join(dir, sub, f), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))) : [];
  const add = (r: any, h: unknown) => {
    if (typeof h === "string" && h.trim() && markedShare(h) >= 0.6) out.push({ text: h.trim(), task: r.task, owner: r.owner, accepted_at: r.accepted_at });
  };
  for (const r of read("meter")) for (const l of r.lines ?? []) if (!l.unscannable) { add(r, l.sadr); add(r, l.ajuz); }
  for (const r of read("evidence")) for (const v of r.verses ?? []) { add(r, v.sadr); add(r, v.ajuz); }
  return out;
}

/** The verses a program is scored on: accepted after it was registered, and not vowelled by its own owner. */
export function hiddenFor(p: Pick<Program, "owner" | "registered_at">, set: Hemistich[]): Hemistich[] {
  return set.filter((h) => h.accepted_at > p.registered_at && h.owner !== p.owner).slice(0, HIDDEN_MAX);
}
export const practiceSet = (set: Hemistich[]) => set.slice(0, PRACTICE_MAX);

// Dependencies: names and version ranges only, so nothing is fetched from a URL, a git repository or
// another index. Python wheels only (no package code runs while installing) and npm with scripts off;
// both limited to releases published before the program was registered.
const PY_LINE = /^[A-Za-z0-9][A-Za-z0-9._-]*(\[[A-Za-z0-9._,-]+\])?\s*((==|>=|<=|~=|!=|<|>)\s*[A-Za-z0-9.*+!-]+\s*,?\s*)*$/;
const NPM_RANGE = /^[\^~<>=0-9a-zA-Z.*| -]{1,60}$/;

export function pythonRequirements(text: string): { ok: true; lines: string[] } | { ok: false; reason: string } {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+#.*$/, "").trim()).filter((l) => l && !l.startsWith("#"));
  for (const l of lines) if (!PY_LINE.test(l)) return { ok: false, reason: `requirements.txt: only names and versions are allowed, not «${l.slice(0, 80)}»` };
  return { ok: true, lines };
}
export function npmDependencies(pkg: any): { ok: true; deps: Record<string, string> } | { ok: false; reason: string } {
  const deps = pkg?.dependencies ?? {};
  if (typeof deps !== "object" || Array.isArray(deps)) return { ok: false, reason: "package.json: dependencies must be an object" };
  for (const [n, v] of Object.entries(deps)) {
    if (!/^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(n) || typeof v !== "string" || !NPM_RANGE.test(v) || /^[a-z]+:/i.test(v) || /\.(tgz|tar(\.gz)?)$/i.test(v))
      return { ok: false, reason: `package.json: only registry packages with version ranges are allowed, not «${n}: ${String(v).slice(0, 60)}»` };
  }
  return { ok: true, deps: deps as Record<string, string> };
}

/** "2026-11-29 10:00:00" (UTC) as the ISO time uv and npm take. */
export const isoTime = (t: string) => t.replace(" ", "T") + "Z";

async function programs(api: string): Promise<Program[]> {
  const res = await fetch(`${api}/api/programs`);
  if (!res.ok) throw new Error(`programs: ${res.status}`);
  const list = ((await res.json()) as any).programs ?? [];
  return (list as any[]).filter(validProgram);
}

const arg = (n: string, d = "") => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const lines = (f: string) => existsSync(f) ? readFileSync(f, "utf8").replace(/\r/g, "").split("\n") : [];
const writeLines = (f: string, ls: string[]) => writeFileSync(f, ls.join("\n") + (ls.length ? "\n" : ""));

async function main() {
  const cmd = process.argv[2], api = arg("--api", "https://dhadproject.org").replace(/\/$/, "");
  if (cmd === "list") {
    const ps = (await programs(api)).map((p) => ({ ...p, docker: IMAGES[p.image], since: isoTime(p.registered_at) }));
    process.stdout.write(`programs=${JSON.stringify(ps)}\n`);
  } else if (cmd === "inputs") {
    const io = arg("--out", "io"), set = referenceSet();
    mkdirSync(join(io, "inputs"), { recursive: true }); mkdirSync(join(io, "references"), { recursive: true });
    const practice = practiceSet(set);
    writeLines(join(io, "inputs", "practice.txt"), practice.map((h) => stripVowels(h.text)));
    writeLines(join(io, "references", "practice.txt"), practice.map((h) => h.text));
    for (const p of await programs(api)) {
      const hidden = hiddenFor(p, set);
      writeLines(join(io, "inputs", `${p.id}.txt`), hidden.map((h) => stripVowels(h.text)));
      writeLines(join(io, "references", `${p.id}.txt`), hidden.map((h) => h.text));
    }
  } else if (cmd === "deps") {
    // Writes the install list for the build step, or exits 1 with the reason (shown on the board).
    const [, , , dir, image, since, out] = process.argv;
    if (image === "python") {
      const f = join(dir, "requirements.txt");
      if (!existsSync(f)) { writeFileSync(out, ""); return; }
      const r = pythonRequirements(readFileSync(f, "utf8"));
      if (!r.ok) { console.error(r.reason); process.exit(1); }
      writeLines(out, r.lines);
    } else if (image === "node") {
      const f = join(dir, "package.json");
      if (!existsSync(f)) { writeFileSync(out, ""); return; }
      const r = npmDependencies(JSON.parse(readFileSync(f, "utf8")));
      if (!r.ok) { console.error(r.reason); process.exit(1); }
      writeFileSync(out, Object.keys(r.deps).length ? JSON.stringify({ name: "deps", private: true, dependencies: r.deps }) : "");
    }
    void since;
  } else if (cmd === "score") {
    const io = arg("--io", "io"), outs = arg("--outs", "outs"), outDir = arg("--out", "data/programs");
    const ps = await programs(api);
    const prev: any[] = existsSync(join(outDir, "scores.json")) ? JSON.parse(readFileSync(join(outDir, "scores.json"), "utf8")).programs ?? [] : [];
    const board = ps.map((p) => {
      const d = join(outs, `out-${p.id}`);
      const status = existsSync(join(d, "status.json")) ? JSON.parse(readFileSync(join(d, "status.json"), "utf8")) : { error: "the run did not finish" };
      // status.json is written by the runner's own shell, outside the program's container.
      const score = (set: "hidden" | "practice", ref: string): Score | null => {
        const refs = lines(join(io, "references", `${ref}.txt`)).filter(Boolean);
        if (!refs.length || status.error || status[set]?.exit !== 0) return null;
        return scoreVowelling(refs, lines(join(d, `${set}.out`)));
      };
      const failed = ["practice", "hidden"].map((s) => status[s]?.exit).find((x) => x && x !== 0);
      return {
        id: p.id, owner: p.owner, name: p.name, repo: p.repo, commit: p.commit, dir: p.dir, image: p.image, registered_at: p.registered_at,
        scored_at: new Date().toISOString().slice(0, 19).replace("T", " "),
        hidden_lines: lines(join(io, "references", `${p.id}.txt`)).filter(Boolean).length,
        hidden: score("hidden", String(p.id)), practice: score("practice", "practice"),
        seconds: status.seconds ?? null,
        error: status.error ?? (failed === 124 ? "took longer than the time limit" : failed ? `the program stopped with exit code ${failed}` : null),
      };
    });
    // Withdrawn programs keep their last score, marked as such.
    for (const old of prev) if (!board.some((b) => b.id === old.id)) board.push({ ...old, withdrawn: true });
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "scores.json"), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), programs: board.sort((a, b) => a.id - b.id) }, null, 1) + "\n");
    console.log(`${board.length} programs scored`);
  } else if (cmd === "practice") {
    const dir = arg("--out", "practice"), set = practiceSet(referenceSet());
    mkdirSync(dir, { recursive: true });
    writeLines(join(dir, "input.txt"), set.map((h) => stripVowels(h.text)));
    writeLines(join(dir, "reference.txt"), set.map((h) => h.text));
    console.log(`${set.length} hemistichs: ${dir}/input.txt (give it to your program) and ${dir}/reference.txt`);
  } else if (cmd === "check") {
    const refs = lines(process.argv[3]).filter(Boolean);
    console.log(JSON.stringify(scoreVowelling(refs, lines(process.argv[4])), null, 1));
  } else {
    console.error("usage: list | inputs | deps | score | practice | check (see the top of this file)");
    process.exit(1);
  }
}

if (import.meta.main) main().catch((e) => { console.error(e); process.exit(1); });
