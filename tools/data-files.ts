// The task files (data/openiti, data/citation, data/dictionaries, data/evidence, data/heritage, data/morph)
// grow with every source added, so they are not kept in git. Each file is published, gzipped, as a file of a
// GitHub release (files-1, files-2, …), whose total size GitHub does not limit; data/files.json lists every
// file with its address and SHA-256, so the repository holds only that list and the small source lists.
//
//   node tools/data-files.ts fetch [prefix…]   download what is missing or changed (all, or under a prefix)
//   node tools/data-files.ts publish [prefix…] upload new or changed files (all, or under a prefix), then update data/files.json
//   node tools/data-files.ts check             say which local files differ from the list
//
// A file's release name starts with its hash («3f9a…-tasks-01.json.gz»), so a changed file is a new upload
// and an old address keeps working.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, rmSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { dirname, join } from "node:path";

export const REPO = "tahaalrowaily/dhad";
export const MANIFEST = "data/files.json";
/** Folders whose task files live in releases, and which of their files those are. */
export const MOVED = ["data/openiti", "data/across", "data/citation", "data/dictionaries", "data/evidence", "data/heritage", "data/morph", "data/spell", "data/quran", "data/hadith"];
export const isMoved = (path: string) => MOVED.some((d) => path.startsWith(d + "/")) && (/tasks[^/]*\.json$/.test(path) || /^data\/(hadith|quran)\/[^/]+\.json$/.test(path)) && !openitiBook(path);

/**
 * The OpenITI books' part files (some 10 GB) are not published here: every workflow fetches these files, and the
 * books are rebuilt exactly from the pinned OpenITI release by tools/import-openiti.ts (their texts are in the
 * texts-25 and later releases anyway).
 */
let OPENITI_BOOKS: Set<string> | null = null;
function openitiBook(path: string): boolean {
  if (!path.startsWith("data/citation/")) return false;
  OPENITI_BOOKS ??= new Set(existsSync("data/citation/openiti-select.json") ? (JSON.parse(readFileSync("data/citation/openiti-select.json", "utf8")).taken as { path: string }[])
    .map((t) => `data/citation/${t.path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "")}.citation-tasks.json`) : []);
  return OPENITI_BOOKS.has(path.replace(/\\/g, "/"));
}
const PER_RELEASE = 900; // GitHub allows 1,000 files in a release

export interface Entry { path: string; bytes: number; sha256: string; url: string }

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
export const assetName = (e: { path: string; sha256: string }) => `${e.sha256.slice(0, 12)}-${e.path.split("/").pop()}.gz`;
const readManifest = (root = "."): Entry[] => (existsSync(join(root, MANIFEST)) ? JSON.parse(readFileSync(join(root, MANIFEST), "utf8")).files : []);
const writeManifest = (files: Entry[]) => writeFileSync(MANIFEST, JSON.stringify({ about: "Task files kept in GitHub releases; node tools/data-files.ts fetch downloads them.", files: files.sort((a, b) => a.path.localeCompare(b.path)) }, null, 1) + "\n");

export function localFiles(root = "."): string[] {
  const out: string[] = [];
  const walk = (d: string) => { if (!existsSync(join(root, d))) return; for (const f of readdirSync(join(root, d))) { const p = `${d}/${f}`; statSync(join(root, p)).isDirectory() ? walk(p) : isMoved(p) && out.push(p); } };
  MOVED.forEach(walk);
  return out.sort();
}

async function download(url: string): Promise<Buffer> {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { "user-agent": "dhad-site/0.1" }, redirect: "follow" });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (i >= 3) throw new Error(`${r.status} ${url}`);
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
}

export async function fetchFiles(prefixes: string[], root = ".") {
  const want = readManifest(root).filter((e) => !prefixes.length || prefixes.some((p) => e.path.startsWith(p)));
  let got = 0;
  for (let i = 0; i < want.length; i += 8) {
    await Promise.all(want.slice(i, i + 8).map(async (e) => {
      const local = join(root, e.path);
      if (existsSync(local) && sha(readFileSync(local)) === e.sha256) return;
      const body = gunzipSync(await download(e.url));
      if (sha(body) !== e.sha256) throw new Error(`checksum differs: ${e.path}`);
      mkdirSync(dirname(local), { recursive: true });
      writeFileSync(local, body);
      got++;
    }));
  }
  console.error(`${want.length} files listed, ${got} downloaded`);
}

function publish(prefixes: string[] = []) {
  const old = new Map(readManifest().map((e) => [e.path, e]));
  const changed: Entry[] = [];
  for (const p of localFiles().filter((p) => !prefixes.length || prefixes.some((x) => p.startsWith(x)))) {
    const b = readFileSync(p), h = sha(b);
    if (old.get(p)?.sha256 !== h) changed.push({ path: p, bytes: b.length, sha256: h, url: "" });
  }
  if (!changed.length) { console.error("nothing new"); return; }
  const gh = (...a: string[]) => execFileSync("gh", a, { encoding: "utf8", maxBuffer: 100e6 });
  const tags = gh("release", "list", "--repo", REPO, "--limit", "200", "--json", "tagName", "--jq", ".[].tagName").split("\n").filter((t) => /^files-\d+$/.test(t));
  let n = Math.max(0, ...tags.map((t) => Number(t.slice(6))));
  let room = n ? PER_RELEASE - Number(gh("release", "view", `files-${n}`, "--repo", REPO, "--json", "assets", "--jq", ".assets | length").trim()) : 0;
  const stage = "data/cache/files-upload";
  rmSync(stage, { recursive: true, force: true });
  let batch: string[] = [];
  const upload = () => { if (batch.length) { for (let i = 0; i < batch.length; i += 50) gh("release", "upload", `files-${n}`, "--repo", REPO, "--clobber", ...batch.slice(i, i + 50)); batch = []; } };
  for (const e of changed) {
    if (room <= 0) {
      upload();
      n++;
      gh("release", "create", `files-${n}`, "--repo", REPO, "--title", `Task files ${n}`, "--notes", "Task files of the site, gzipped; data/files.json lists them and tools/data-files.ts fetch downloads them.");
      room = PER_RELEASE;
    }
    const name = assetName(e), f = join(stage, `files-${n}`, name);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, gzipSync(readFileSync(e.path), { level: 9 }));
    batch.push(f);
    e.url = `https://github.com/${REPO}/releases/download/files-${n}/${name}`;
    old.set(e.path, e);
    room--;
  }
  upload();
  writeManifest([...old.values()]);
  rmSync(stage, { recursive: true, force: true });
  console.error(`${changed.length} files uploaded; ${old.size} listed in ${MANIFEST}`);
}

function check() {
  const m = new Map(readManifest().map((e) => [e.path, e]));
  const local = localFiles();
  const differ = local.filter((p) => m.get(p)?.sha256 !== sha(readFileSync(p)));
  const missing = [...m.keys()].filter((p) => !existsSync(p));
  console.log(`${local.length} local, ${m.size} listed; ${differ.length} new or changed, ${missing.length} not downloaded`);
  for (const p of differ.slice(0, 20)) console.log("changed", p);
  return differ.length;
}

if (import.meta.main) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "fetch") await fetchFiles(rest);
  else if (cmd === "publish") publish(process.argv.slice(3));
  else if (cmd === "check") process.exitCode = check() ? 1 : 0;
  else { console.error("usage: node tools/data-files.ts fetch [prefix…] | publish [prefix…] | check"); process.exitCode = 1; }
}
