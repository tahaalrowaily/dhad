// Imports the books listed in data/citation/books.json from OpenITI: pins each repository's current
// commit, downloads the file into data/cache/books/, and cuts the citation tasks with
// tools/citation-tasks.ts into data/citation/. Books already cut are skipped. The hadith collections (flagged
// hadith) are cut too, as the input of tools/hadith-split.ts, but their parts are not seeded as tasks: they are
// read in the hadith section, one narration a page.
// It also writes apps/site/public/data/books.json (each book's id start and short name) for the site.
//   node tools/import-books.ts
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

interface Book { repo: string; path: string; title: string; author: string; short: string }
const list = JSON.parse(readFileSync("data/citation/books.json", "utf8")) as Book[];
const heads = new Map<string, string>();
const head = (repo: string) => heads.get(repo) ?? (heads.set(repo, execFileSync("gh", ["api", `repos/OpenITI/${repo}/commits/HEAD`, "--jq", ".sha"], { encoding: "utf8" }).trim()), heads.get(repo)!);
const baseOf = (path: string) => path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");
mkdirSync("data/cache/books", { recursive: true });

for (const b of list) {
  const file = b.path.split("/").pop()!, out = join("data/citation", `${baseOf(b.path)}.citation-tasks.json`);
  if (existsSync(out)) continue;
  try {
    const sha = head(b.repo), local = join("data/cache/books", file);
    if (!existsSync(local)) {
      const r = await fetch(`https://raw.githubusercontent.com/OpenITI/${b.repo}/${sha}/${b.path}`, { headers: { "user-agent": "dhad-site/0.1" } });
      if (!r.ok) { console.error("download failed", r.status, file); continue; }
      writeFileSync(local, Buffer.from(await r.arrayBuffer()));
    }
    const json = execFileSync(process.execPath, ["tools/citation-tasks.ts", local, "--repo", `OpenITI/${b.repo}`, "--commit", sha, "--path", b.path, "--title", b.title, "--author", b.author, "--license", "CC BY-NC-SA 4.0"], { encoding: "utf8", maxBuffer: 1e9 });
    writeFileSync(out, json);
    const tasks = JSON.parse(json).tasks;
    console.error(`${b.short}: ${tasks.length} parts, ${tasks.reduce((n: number, t: any) => n + t.found.length, 0)} found by the baseline`);
  } catch (e) { console.error("failed", file, String((e as Error).message).slice(0, 160)); }
}

// The site names book parts from this file (tasks.js); the first three books came before the list.
const names: Record<string, string> = {
  "0370AbuQasimAmidi.Muwazana": "الموازنة للآمدي",
  "0392IbnCabdCazizJurjani.Wisata": "الوساطة للقاضي الجرجاني",
  "0429AbuMansurThacalibi.MutanabbiWaMaLahu": "المتنبي وما له وما عليه للثعالبي",
};
for (const b of list) names[baseOf(b.path).split(".").slice(0, 2).join(".")] = b.short;
writeFileSync("apps/site/public/data/books.json", JSON.stringify(names, null, 1) + "\n");

// The citation map (books.html) draws each book's quotations by kind: [Quran verses, lines of poetry] found by
// the baseline. The counts never change after a book is cut, so they ship as a file.
const cites: Record<string, [number, number]> = {};
for (const b of list) {
  const f = join("data/citation", `${baseOf(b.path)}.citation-tasks.json`);
  if (!existsSync(f)) continue;
  let q = 0, p = 0;
  for (const t of JSON.parse(readFileSync(f, "utf8")).tasks) for (const x of t.found) x.kind === "quran" ? q++ : p++;
  cites[`citation/${baseOf(b.path)}`] = [q, p];
}
writeFileSync("apps/site/public/data/cites.json", JSON.stringify(cites) + "\n");
