// Puts tasks into the files of a GitHub release and tells the site where they are (core taskfile.ts):
//   node tools/task-files.ts <tasks.jsonl>… --release tasks-1 --first 900001 --out <folder> [--directory <old directory.json>]
//     → <folder>/tasks-<pack>.jsonl, <folder>/files.sql, <folder>/directory.json
//   gh release create tasks-1 <folder>/tasks-*.jsonl --notes "…"
//   node tools/d1-import.ts <folder>/files.sql       after the release is up: from then on the tasks are open
// --key: the list these files are named in. Only what is in 'task-files' is given out as work; 'compared-files' holds the
// comparisons of books (tools/book-versions.ts), which are only read.
// Nothing is removed: a section keeps the rows it has, and gains what is in the files.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { taskFiles, taskFileName, totalOf, type Directory, type Filed } from "../packages/core/src/taskfile.ts";

export function build(tasks: Filed[], o: { release: string; first: number; old?: Directory; repo?: string; key?: string }) {
  const { files, directory } = taskFiles(tasks, o.first), all: Directory = { ...(o.old ?? {}) };
  for (const [s, L] of Object.entries(directory)) all[s] = [...(all[s] ?? []).filter((f) => !L.some((x) => x.pack === f.pack)), ...L].sort((a, b) => (a.first < b.first ? -1 : 1));
  for (const L of Object.values(all)) for (let i = 1; i < L.length; i++) if (L[i].first <= L[i - 1].last) throw new Error(`files ${L[i - 1].pack} and ${L[i].pack} overlap at ${L[i].first}: a section's files must follow each other`);
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`, url = (p: number) => `https://github.com/${o.repo ?? "tahaalrowaily/dhad"}/releases/download/${o.release}/${taskFileName(p)}`;
  const sql = [...files.map((f) => `INSERT OR REPLACE INTO packs (id, url, bytes, sha256) VALUES (${f.pack}, ${q(url(f.pack))}, ${f.bytes.length}, ${q(createHash("sha256").update(f.bytes).digest("hex"))});`),
    `INSERT INTO snapshots (key, value, at) VALUES (${q(o.key ?? "task-files")}, ${q(JSON.stringify(all))}, ${Date.now()}) ON CONFLICT (key) DO UPDATE SET value = excluded.value, at = excluded.at;`];
  return { files, directory: all, sql };
}
if (import.meta.main) {
  const opt = (k: string, d = "") => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, ins = process.argv.slice(2).filter((a, i, L) => !a.startsWith("--") && !L[i - 1]?.startsWith("--"));
  const release = opt("--release"), first = Number(opt("--first")), out = opt("--out");
  if (!ins.length || !release || !first || !out) { console.error("usage: node tools/task-files.ts <tasks.jsonl>… --release tasks-1 --first 900001 --out <folder> [--directory old.json]"); process.exit(1); }
  const tasks = ins.flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Filed));
  const r = build(tasks, { release, first, key: opt("--key", "task-files"), old: opt("--directory") ? JSON.parse(readFileSync(opt("--directory"), "utf8")) : undefined });
  mkdirSync(out, { recursive: true }); for (const f of r.files) writeFileSync(join(out, taskFileName(f.pack)), f.bytes);
  writeFileSync(join(out, "files.sql"), r.sql.join("\n") + "\n"); writeFileSync(join(out, "directory.json"), JSON.stringify(r.directory, null, 1));
  console.log(`${tasks.length} tasks in ${r.files.length} files:`, Object.keys(r.directory).map((s) => `${s} ${totalOf(r.directory, s)}`).join(", "));
}
