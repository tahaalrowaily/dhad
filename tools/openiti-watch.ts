// Watches OpenITI for what the site could add: diwans on OpenITI that are not on the site yet (by authors who
// died by 1375 AH, so out of copyright), and pinned diwan files that changed upstream since they were pinned.
// It reads each period repository's file tree (one GitHub call per repository) and writes a report; adding a
// diwan stays a step a maintainer takes (tools/import-diwans.ts), since it writes to the site's database.
//   node tools/openiti-watch.ts [--out data/results/OPENITI-WATCH.md]      (GITHUB_TOKEN, if set, is used)
import { readFileSync, writeFileSync } from "node:fs";

const LAST_YEAR = 1375; // copyright: authors who died after 1375 AH (1956) are left out
const REPOS = Array.from({ length: Math.ceil(1450 / 25) }, (_, i) => `${String((i + 1) * 25).padStart(4, "0")}AH`);

async function gh(path: string): Promise<any> {
  const headers: Record<string, string> = { "user-agent": "dhad-site/0.1", accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com${path}`, { headers });
  if (r.status === 404 || r.status === 409) return null;
  if (!r.ok) throw new Error(`${r.status} ${path}`);
  return r.json();
}

export interface Found { repo: string; path: string; file: string; died: number }

/** The diwan files in one repository's tree: text files (…-araN, any status suffix) whose title says Diwan. */
export function diwansIn(repo: string, paths: string[]): Found[] {
  return paths
    .filter((p) => /^data\/[^/]+\/[^/]+\/[^/]+-ara\d(\.(completed|mARkdown|inProgress))?$/.test(p) && /\.(Diwan|Shicr|Dawawin)[A-Za-z]*\./.test(p.split("/").pop()!))
    .map((p) => { const file = p.split("/").pop()!; return { repo, path: p, file, died: Number(file.slice(0, 4)) }; })
    .filter((f) => f.died <= LAST_YEAR);
}

if (import.meta.main) {
  const i = process.argv.indexOf("--out"), out = i > 0 ? process.argv[i + 1] : "data/results/OPENITI-WATCH.md";
  const sources = JSON.parse(readFileSync("data/openiti/sources.json", "utf8")).diwans as { diwan: string; repo: string; commit: string; path: string }[];
  const have = new Set(sources.map((s) => s.diwan)), poets = new Set(sources.map((s) => s.diwan.split(".")[0]));
  const skipped = new Set(["1351AhmadShawqi.Diwan.ShamAY0037923", "0852IbnHajarCasqalani.Diwan.MMS00018", "1292MuhammadNassarCiraqi.DiwanNassariyyat.Shia004661"]); // left out on purpose (data/openiti/README.md)
  const fresh: Found[] = [], changed: string[] = [];
  for (const repo of REPOS) {
    const head = await gh(`/repos/OpenITI/${repo}/commits/HEAD`);
    if (!head) continue;
    const tree = await gh(`/repos/OpenITI/${repo}/git/trees/${head.sha}?recursive=1`);
    const paths: string[] = (tree?.tree ?? []).map((t: any) => t.path);
    for (const f of diwansIn(repo, paths)) {
      const base = f.file.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");
      if (!have.has(base) && !skipped.has(base)) fresh.push(f);
    }
    // A pinned file whose latest commit is newer than the pin.
    for (const s of sources.filter((x) => x.repo === `OpenITI/${repo}`)) {
      const last = await gh(`/repos/OpenITI/${repo}/commits?path=${encodeURIComponent(s.path)}&per_page=1`);
      const sha = last?.[0]?.sha;
      if (sha && sha !== s.commit) {
        const cmp = await gh(`/repos/OpenITI/${repo}/compare/${s.commit}...${sha}`);
        if (cmp && cmp.status === "ahead" && (cmp.files ?? []).some((x: any) => x.filename === s.path)) changed.push(`| ${s.diwan} | \`${s.commit.slice(0, 10)}\` | \`${sha.slice(0, 10)}\` |`);
      }
    }
  }
  const newPoets = fresh.filter((f) => !poets.has(f.file.split(".")[0])), editions = fresh.filter((f) => poets.has(f.file.split(".")[0]));
  const lines = [
    "# OpenITI watch", "",
    "Made weekly by `tools/openiti-watch.ts` (GitHub Action `openiti-watch`); the commit date is the check date.", "",
    `## Poets on OpenITI not on the site yet (${newPoets.length} files)`, "",
    "Authors who died by 1375 AH. To add them: a list of { repo, path, layout? } for `node tools/import-diwans.ts`.",
    "«ديوان» in a title is not always poetry (a register of narrators, a book of rulings): look before adding.", "",
    ...(newPoets.length ? ["| File | Repository |", "| --- | --- |", ...newPoets.map((f) => `| ${f.file} | ${f.repo} |`)] : ["None."]), "",
    `## Other editions of diwans on the site (${editions.length})`, "",
    "A second edition is a second witness: tools/edition-compare.ts lists where two editions differ.", "",
    ...(editions.length ? ["| File | Repository |", "| --- | --- |", ...editions.map((f) => `| ${f.file} | ${f.repo} |`)] : ["None."]), "",
    `## Pinned diwans changed upstream (${changed.length})`, "",
    "The site keeps its pinned text; a newer version can be compared (tools/edition-compare.ts) and cut again.", "",
    ...(changed.length ? ["| Diwan | Pinned | Now |", "| --- | --- | --- |", ...changed] : ["None."]), "",
  ];
  writeFileSync(out, lines.join("\n"));
  console.error(`${newPoets.length} files by new poets, ${editions.length} other editions, ${changed.length} changed upstream`);
}
