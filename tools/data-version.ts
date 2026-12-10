// The site's data version (PLAN-sources idea 8): citations name it, so a citation can be found again after new
// sources change a text's counts. A version is the day the data was published: 2026.12.10 (a second one that day
// gets .2). Each version is also a GitHub release «data-<version>», which Zenodo archives with a DOI once the
// repository is switched on in Zenodo's GitHub settings (its metadata is .zenodo.json).
//
//   node tools/data-version.ts            write apps/site/public/data/version.json for today
//   node tools/data-version.ts release    the same, and publish the GitHub release for it (needs gh)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const FILE = "apps/site/public/data/version.json";

export function nextVersion(today: string, prev: string | null) {
  const base = today.replace(/-/g, ".");
  if (!prev || !prev.startsWith(base)) return base;
  const n = Number(prev.slice(base.length + 1) || 1);
  return `${base}.${n + 1}`;
}

if (process.argv[1]?.endsWith("data-version.ts")) {
  const today = new Date().toISOString().slice(0, 10);
  const prev = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : null;
  const release = process.argv[2] === "release";
  // Rewriting on the same day keeps the version unless a release was already made for it.
  const version = prev?.date === today && !prev.released ? prev.version : nextVersion(today, prev?.version ?? null);
  const v = { version, date: today, released: false, cite: `Dhad (ضاد), data version ${version}, https://dhadproject.org` };
  if (release) {
    execFileSync("gh", ["release", "create", `data-${version}`, "--title", `Data ${version}`, "--notes",
      `Dhad's data as published on ${today}: the texts, the accepted work and the agreement files (apps/site/public/data/agreement). Citations on the site name this version («نسخة بيانات ضاد ${version}»).`], { stdio: "inherit" });
    v.released = true;
  }
  writeFileSync(FILE, JSON.stringify(v, null, 1) + "\n");
  console.log(FILE, version, release ? "(released)" : "");
}
