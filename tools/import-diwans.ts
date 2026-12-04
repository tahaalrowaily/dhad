// Imports diwans from OpenITI: for each { repo, path } in a list, pins the repository's current commit,
// downloads the file into data/cache/diwans/, reads the poet and title from the file's own #META# header,
// and cuts the meter tasks with tools/openiti-meter-tasks.ts into data/openiti/.
//   node tools/import-diwans.ts <list.json>
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

// reshift: the edition shifts its verse halves by one in stretches (data/openiti/sources.json says which diwans).
// repairs: rows the edition garbled, paired again by hand (tools/verse-layouts.ts applyRepairs).
const list = JSON.parse(readFileSync(process.argv[2], "utf8")) as { repo: string; path: string; layout?: "halves" | "sep" | "numbered"; reshift?: boolean; repairs?: unknown[] }[];
const heads = new Map<string, string>();
const head = (repo: string) => heads.get(repo) ?? (heads.set(repo, execFileSync("gh", ["api", `repos/OpenITI/${repo}/commits/HEAD`, "--jq", ".sha"], { encoding: "utf8" }).trim()), heads.get(repo)!);
mkdirSync("data/cache/diwans", { recursive: true });
const done: any[] = [];
// Arabic names for authors whose OpenITI header gives none (data/openiti/poets.json).
const POETS: Record<string, string> = existsSync("data/openiti/poets.json") ? JSON.parse(readFileSync("data/openiti/poets.json", "utf8")) : {};
// Fixes to what a file's own header says (a wrong author, a collection's year): data/openiti/corrections.json.
const CORRECTIONS: Record<string, { title?: string; died?: number; note?: string }> = existsSync("data/openiti/corrections.json") ? JSON.parse(readFileSync("data/openiti/corrections.json", "utf8")) : {};
const redo = process.argv.includes("--redo");
for (const it of list) {
  const file = it.path.split("/").pop()!, base = file.replace(/-ara\d.*$/, "");
  const out = join("data/openiti", `${base}.meter-tasks.json`);
  if (existsSync(out) && !redo) continue;
  if (redo && !existsSync(out)) continue;
  try {
    const sha = head(it.repo), local = join("data/cache/diwans", file);
    if (!existsSync(local)) {
      const r = await fetch(`https://raw.githubusercontent.com/OpenITI/${it.repo}/${sha}/${it.path}`, { headers: { "user-agent": "dhad-site/0.1" } });
      if (!r.ok) { console.error("download failed", r.status, file); continue; }
      writeFileSync(local, Buffer.from(await r.arrayBuffer()));
    }
    const text = readFileSync(local, "utf8");
    const meta = (k: string) => (new RegExp(String.raw`#META# [0-9]+\.${k}\s*::\s*(.+)`).exec(text)?.[1] ?? "").trim();
    const aka = meta("AuthorAKA"), name = meta("AuthorNAME");
    const author = base.split(".")[0];
    const poet = POETS[author] ?? ((aka && aka !== "NODATA" ? aka : name.split(" ").slice(0, 4).join(" ")) || author);
    const t = meta("BookTITLE"), title = CORRECTIONS[base]?.title ?? (POETS[author] || !t || t === "NODATA" || /[A-Za-z]/.test(t) ? `ديوان ${poet.replace(/^أبو /, "أبي ")}` : t); // «ديوان أبي نواس»: the name follows in the genitive
    const json = execFileSync(process.execPath, ["tools/openiti-meter-tasks.ts", local, "--repo", `OpenITI/${it.repo}`, "--commit", sha, "--path", it.path, "--poet", poet, "--title", title, "--license", "CC BY-NC-SA 4.0", ...(it.layout ? ["--layout", it.layout] : []), ...(it.reshift ? ["--reshift"] : []), ...(it.repairs ? ["--repairs", JSON.stringify(it.repairs)] : [])], { encoding: "utf8", maxBuffer: 500e6 });
    const n = JSON.parse(json).tasks.length;
    if (!n) { console.error("no tasks", file); continue; }
    writeFileSync(out, json);
    done.push({ base, poet, title, repo: it.repo, sha: sha.slice(0, 10), tasks: n });
    console.error(`${base}: ${n} tasks (${poet})`);
  } catch (e) { console.error("failed", file, String((e as Error).message).slice(0, 120)); }
}
writeFileSync("data/cache/diwans/imported.json", JSON.stringify(done, null, 1));
console.error(`${done.length} diwans imported`);
