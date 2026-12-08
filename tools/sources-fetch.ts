// Downloads the other OpenITI versions of every work the site reads (data/sources/inventory.json, from
// tools/sources-inventory.mjs), pinned to a commit, into data/cache/versions/, and lists them in
// data/sources/versions.json: work → [{ version, repo, commit, path, edition, words }]. The agreement program
// (tools/agreement.ts) reads them from there. A version already downloaded is kept.
//
//   node tools/sources-fetch.ts [kind…]        kinds: hadith diwan book dict heritage (all when none given)
//
// OpenITI keeps each author's works in the repo of the 25-year span of the death year (0256 → 0275AH).
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";

const inv = JSON.parse(readFileSync("data/sources/inventory.json", "utf8")) as any[];
const kinds = process.argv.slice(2);
const out: Record<string, any[]> = existsSync("data/sources/versions.json") ? JSON.parse(readFileSync("data/sources/versions.json", "utf8")) : {};
mkdirSync("data/cache/versions", { recursive: true });

const heads = new Map<string, string>();
const gh = (path: string) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 1 << 26 }));
const head = (repo: string) => { if (!heads.has(repo)) heads.set(repo, gh(`repos/OpenITI/${repo}/commits/HEAD`).sha); return heads.get(repo)!; };
export const repoOf = (author: string) => String(Math.ceil(Number(author.slice(0, 4)) / 25) * 25).padStart(4, "0") + "AH";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function download(url: string): Promise<Buffer> {
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "dhad-tools" } });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      if (r.status === 404) throw new Error("404 " + url);
    } catch (e: any) { if (String(e.message).startsWith("404") || t >= 4) throw e; }
    await sleep(3000 * (t + 1));
  }
}

let got = 0, kept = 0, failed = 0;
for (const w of inv) {
  if (kinds.length && !kinds.includes(w.kind)) continue;
  for (const v of w.openiti ?? []) {
    const version = String(v.v).replace(/-ara\d+$/, "");
    if ((out[w.id] ?? []).some((x) => x.version === version)) { kept++; continue; }
    const [author, book] = version.split(".");
    const repo = repoOf(author), dir = `data/${author}/${author}.${book}`;
    try {
      const sha = head(repo);
      const files = gh(`repos/OpenITI/${repo}/contents/${dir}?ref=${sha}`) as { name: string; path: string }[];
      // The version's text file: with or without its status suffix (.completed / .mARkdown / .inProgress).
      const f = files.find((x) => x.name.startsWith(String(v.v)) && !x.name.endsWith(".yml"));
      if (!f) throw new Error("no file for " + v.v);
      const local = `data/cache/versions/${f.name}`;
      if (!existsSync(local) || statSync(local).size === 0) writeFileSync(local, await download(`https://raw.githubusercontent.com/OpenITI/${repo}/${sha}/${f.path}`));
      (out[w.id] ??= []).push({ version, repo: `OpenITI/${repo}`, commit: sha, path: f.path, file: f.name, edition: v.ed || "", words: v.tok || 0 });
      got++;
      writeFileSync("data/sources/versions.json", JSON.stringify(out, null, 1) + "\n");
      console.log(w.kind, version, Math.round(statSync(local).size / 1024) + " KB");
    } catch (e: any) {
      failed++;
      console.error("skip", w.id, v.v, String(e.message).slice(0, 160));
    }
  }
}
writeFileSync("data/sources/versions.json", JSON.stringify(out, null, 1) + "\n");
console.log({ got, kept, failed });
