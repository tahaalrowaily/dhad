// Imports the OpenITI books chosen by tools/openiti-select.ts (data/citation/openiti-select.json): downloads each
// version from the OpenITI/RELEASE repository pinned at the release's commit into data/cache/books/, and cuts its
// citation tasks (tools/citation-tasks.ts: parts of about 3,000 words, with the baseline's exact quotations) into
// data/citation/<version>.citation-tasks.json. Books already cut are skipped, so a run can stop and go on.
// The Quran and poem index is built once per run. --shard i/n takes every n-th book (for n runs side by side).
//   node tools/import-openiti.ts [--shard 0/4] [--limit 100] [--genre hadith]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { RefIndex } from "../packages/core/src/index.ts";
import { loadQuran, loadPoems, makeCitationTasks } from "./citation-tasks.ts";
import type { Taken } from "./openiti-select.ts";

/** OpenITI/RELEASE at the 2025.1.9 release. */
export const RELEASE_REPO = "OpenITI/RELEASE", RELEASE_COMMIT = "cfc4157a3cf2054c0888f133970a4eaa3e22e58c";
const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
export const outFile = (t: Pick<Taken, "path">) => join("data/citation", `${t.path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "")}.citation-tasks.json`);

/** The text and its path in the repository: the metadata's path has no ending, the file may have one. */
async function download(t: Taken): Promise<{ text: string; path: string } | null> {
  mkdirSync("data/cache/books", { recursive: true });
  for (const end of ["", ".completed", ".mARkdown", ".inProgress"]) {
    const path = t.path + end, local = join("data/cache/books", path.split("/").pop()!);
    if (existsSync(local)) return { text: readFileSync(local, "utf8"), path };
  }
  for (const end of ["", ".completed", ".mARkdown", ".inProgress"]) {
    const path = t.path + end;
    for (let tries = 0; tries < 4; tries++) {
      const r = await fetch(`https://raw.githubusercontent.com/${RELEASE_REPO}/${RELEASE_COMMIT}/${path}`, { headers: UA }).catch(() => null);
      if (r?.status === 404) break;
      if (!r?.ok) { await new Promise((ok) => setTimeout(ok, 2000 * (tries + 1))); continue; }
      const text = Buffer.from(await r.arrayBuffer()).toString("utf8");
      writeFileSync(join("data/cache/books", path.split("/").pop()!), text);
      return { text, path };
    }
  }
  return null;
}

if (import.meta.main) {
  const a = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  const [k, n] = (a("--shard") ?? "0/1").split("/").map(Number);
  let list = (JSON.parse(readFileSync("data/citation/openiti-select.json", "utf8")).taken as Taken[]).filter((_, i) => i % n === k);
  if (a("--genre")) list = list.filter((t) => t.genre === a("--genre"));
  list = list.filter((t) => !existsSync(outFile(t))).slice(0, Number(a("--limit") ?? Infinity));
  console.error(`${list.length} books to cut`);
  const index = new RefIndex([...loadQuran("data/references/quran-simple-clean.txt"), ...loadPoems("data/openiti")]);
  let done = 0, parts = 0;
  // Downloads run one book ahead of the cutting.
  let next = list.length ? download(list[0]) : null;
  for (let i = 0; i < list.length; i++) {
    const t = list[i], got = await next;
    next = i + 1 < list.length ? download(list[i + 1]) : null;
    if (!got) { console.error("not found", t.path); continue; }
    try {
      const out = makeCitationTasks(got.text, index, { repo: RELEASE_REPO, commit: RELEASE_COMMIT, path: got.path, title: t.title, author: t.author, license: "CC BY-NC-SA 4.0", words: 3000 });
      writeFileSync(outFile(t), JSON.stringify(out));
      done++; parts += out.tasks.length;
      if (done % 25 === 0) console.error(`${done} of ${list.length} books, ${parts} parts`);
    } catch (e) { console.error("failed", t.book, String((e as Error).message).slice(0, 160)); }
  }
  console.error(`done: ${done} books, ${parts} parts`);
}
