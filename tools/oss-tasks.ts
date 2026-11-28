// Open GitHub issues about Arabic or right-to-left text in well-used projects, as tasks for section 7.
// Uses the GitHub CLI (gh) with the maintainer's sign-in, read-only. Keeps issues in repositories with at
// least 1,000 stars, updated in the last three years, not locked. Writes data/oss/issues.json.
//   node tools/oss-tasks.ts
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const QUERIES = ["is:issue is:open label:rtl", "is:issue is:open arabic in:title label:bug", "is:issue is:open arabic in:title rtl", "is:issue is:open bidi in:title arabic", "is:issue is:open arabic in:title rendering"];
const gh = (args: string[]) => JSON.parse(execFileSync("gh", ["api", "-X", "GET", ...args], { encoding: "utf8", maxBuffer: 50e6 }));

const issues = new Map<string, any>();
for (const q of QUERIES) for (let page = 1; page <= 5; page++) {
  const r = gh(["search/issues", "-f", `q=${q}`, "-f", "per_page=100", "-f", `page=${page}`]);
  for (const it of r.items) if (!it.locked && Date.parse(it.updated_at) > Date.now() - 3 * 365 * 864e5) issues.set(it.html_url, it);
  if (r.items.length < 100) break;
}
const stars = new Map<string, number>();
const out: any[] = [];
for (const it of issues.values()) {
  const repo = it.repository_url.split("/repos/")[1];
  if (!stars.has(repo)) { try { stars.set(repo, gh([`repos/${repo}`]).stargazers_count); } catch { stars.set(repo, 0); } }
  if ((stars.get(repo) ?? 0) < 1000) continue;
  out.push({ id: `oss/${repo.replace("/", "__")}/${it.number}`, section: "oss", price: 50, repo, issue: it.number, url: it.html_url, title: it.title, labels: it.labels.map((l: any) => l.name), stars: stars.get(repo), updated: it.updated_at.slice(0, 10) });
}
out.sort((a, b) => b.stars - a.stars);
mkdirSync("data/oss", { recursive: true });
writeFileSync("data/oss/issues.json", JSON.stringify({ data_version: "github search " + new Date().toISOString().slice(0, 10), tasks: out }, null, 1));
console.error(`${issues.size} issues found, ${out.length} in ${new Set(out.map((x) => x.repo)).size} repositories with 1,000+ stars`);
for (const x of out.slice(0, 12)) console.error(x.stars, x.repo, "#" + x.issue, x.title.slice(0, 70));
