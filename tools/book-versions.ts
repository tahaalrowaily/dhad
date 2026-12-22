// Typed books against their other typed versions (docs/PLAN-whole-project.md part 2): every book of OpenITI on the site
// whose work has another version there is lined up with it word by word, part by part, as tools/agreement.ts does for the
// texts that came first. What it writes goes to GitHub files, not to the site's folder: there are thousands.
//
//   node tools/book-versions.ts list <work folder>                 which books, and which versions of each
//   node tools/book-versions.ts run  <work folder> --shard 0/4     downloads and compares; goes on where it stopped
//   node tools/book-versions.ts status <work folder>
//   node tools/book-versions.ts pack <work folder> <out.jsonl>     one line a work and one a part, for tools/task-files.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compare, openitiStream, versionLabel } from "./agreement.ts";
import { cutParts } from "./citation-tasks.ts";
import { RELEASE_COMMIT, RELEASE_REPO } from "./import-openiti.ts";

const [cmd, dir, ...rest] = process.argv.slice(2), opt = (k: string, d = "") => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const TABLE = opt("--table", "C:/Dev/dhad/data/cache/openiti-release/OpenITI_metadata_2025-1-9.tsv"), BOOKS = opt("--books", "C:/Dev/dhad/data/cache/books");
interface Version { version: string; edition: string; path: string; words: number }
interface Work { id: string; file: string; words: number; edition: string; others: Version[] }
/** Texts compared with ours: at most two, of other prints before the same print typed again, and near in length. */
const MOST = 2, NEAR = [0.6, 1.6];
/** Libraries not read: those of the Shia, the Zaydis and the Ibadis (the owner's rule: Sunni sources only), and texts a machine read from pictures that nobody corrected. */
const NOT_READ = /\.(E?Shia|Rafed|Zaydiyya|ShamIbadiyya|Qaemiyeh|NH|Kraken|EScr)/;

export function listWorks(): Work[] {
  const T = readFileSync(TABLE, "utf8").split("\n"), H = T[0].split("\t"), at = (n: string) => H.indexOf(n), by = new Map<string, Version[]>();
  for (const l of T.slice(1)) { const r = l.split("\t"), version = (r[at("version_uri")] ?? "").replace(/-ara\d+$/, ""), p = version.split("."); if (p.length < 3) continue; const k = p.slice(0, 2).join("."); (by.get(k) ?? by.set(k, []).get(k)!).push({ version, edition: r[at("ed_info")] ?? "", path: r[at("local_path")] ?? "", words: Number(r[at("tok_length")]) || 0 }); }
  const files = new Map(readdirSync(BOOKS).map((f) => [f.replace(/-ara\d+.*$/, ""), f])), done = new Set(existsSync("apps/site/public/data/agreement") ? readdirSync("apps/site/public/data/agreement").filter((d) => d.startsWith("part-")).map((d) => d.slice(5)) : []);
  const works = (JSON.parse(readFileSync("apps/site/public/data/catalog.json", "utf8")).works as any[]).filter((w) => w.kind === "book" && w.id.startsWith("citation/"));
  return works.flatMap((w) => {
    const id = w.id.slice(9), all = by.get(id.split(".").slice(0, 2).join(".")) ?? [], me = all.find((x) => x.version === id), file = files.get(id);
    if (!me || !file || done.has(id)) return [];
    const mine = versionLabel(me).lineage, near = all.filter((x) => x.version !== id && !NOT_READ.test(x.version) && x.words / me.words > NEAR[0] && x.words / me.words < NEAR[1]);
    const others = near.map((x) => ({ x, other: versionLabel(x).lineage !== mine })).sort((a, b) => Number(b.other) - Number(a.other) || Math.abs(a.x.words - me.words) - Math.abs(b.x.words - me.words)).slice(0, MOST).map((y) => y.x);
    return others.length ? [{ id, file, words: me.words, edition: me.edition, others }] : [];
  });
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function version(v: Version, folder: string): Promise<string | null> {
  const local = join(folder, v.version + ".txt");
  if (existsSync(local) && statSync(local).size > 500) return readFileSync(local, "utf8");
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/${RELEASE_REPO}/${RELEASE_COMMIT}/${v.path}`, { headers: { "user-agent": "dhad-tools/1.0" }, signal: AbortSignal.timeout(90_000) });
      if (r.status === 404) return null;
      if (r.ok) { const text = await r.text(); writeFileSync(local + ".part", text); renameSync(local + ".part", local); return text; }
    } catch { /* tried again */ }
    await sleep(2000 * (t + 1));
  }
  return null;
}
/** The marks of the file format (line joins, headings, page numbers) are no words of the book. */
export const unmarked = (s: string | null) => (s == null ? null : s.replace(/~~|PageV\d+P\d+|\bms\d+\b|@\w+|[#%|>~]/g, " ").replace(/\s+/g, " ").trim());
const same = (s: string | null) => (s ?? "").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا");
/** A book's comparison without those marks: a difference that was only a mark is gone, and the counts say so. */
export function cleaned(r: any): any {
  for (const u of Object.values(r.units) as any[]) for (const k of Object.keys(u.d ?? {})) {
    const was = u.d[k].length, L = u.d[k].map(([a, b]: [string, string | null]) => [unmarked(a), unmarked(b) || null]).filter(([a, b]: [string, string | null]) => same(a) !== same(b));
    const all = (u.dn?.[k] ?? was) - (was - L.length); u.d[k] = L; if (u.dn?.[k]) u.dn[k] = all;
    if (!L.length && all <= 0) { delete u.d[k]; if (u.dn) delete u.dn[k]; u.s[k] = "a"; }
  }
  const U = Object.values(r.units) as any[]; r.counts = { units: U.length, agree: 0, differs: 0, absent: 0, all: 0 };
  for (const s of r.sources) { const n = { agree: 0, differs: 0, absent: 0 }; for (const u of U) { const v = u.s[s.id]; if (v === "a") n.agree++; else if (v === "d") n.differs++; else if (v === "x") n.absent++; } s.counts = n; }
  for (const u of U) { const v = Object.values(u.s); if (v.includes("a")) r.counts.agree++; else if (v.includes("d")) r.counts.differs++; else r.counts.absent++; if (v.length && v.every((x) => x === "a")) r.counts.all++; }
  return r;
}
const idOf = (v: string) => v.split(".").pop()!.replace(/[^A-Za-z0-9]/g, "");

if (import.meta.main) {
  if (!cmd || !dir) { console.error("usage: node tools/book-versions.ts list|run|status|pack <work folder>"); process.exit(1); }
  const files = opt("--files", join(dir, "files")), out = join(dir, "out"); mkdirSync(files, { recursive: true }); mkdirSync(out, { recursive: true });
  const list = join(dir, "list.json");
  if (cmd === "list") { const L = listWorks(); writeFileSync(list, JSON.stringify(L)); console.log(L.length, "books,", L.reduce((n, w) => n + w.others.length, 0), "versions,", Math.round(L.reduce((n, w) => n + w.others.reduce((m, v) => m + v.words, 0), 0) * 6.5 / 1e6), "MB"); process.exit(); }
  const L = JSON.parse(readFileSync(list, "utf8")) as Work[];
  if (cmd === "status") { const n = readdirSync(out).length; console.log(`${n} of ${L.length} books compared (${Math.round((n / L.length) * 100)}%)`); process.exit(); }
  if (cmd === "run") {
    const [k, of] = opt("--shard", "0/1").split("/").map(Number), mine = L.filter((_, i) => i % of === k).filter((w) => !existsSync(join(out, w.id + ".json")));
    for (const w of mine) {
      const at = Date.now();
      try {
        const base = readFileSync(join(BOOKS, w.file), "utf8"), units = cutParts(base, 3000).map(([a, b], i) => ({ id: `part${String(i + 1).padStart(3, "0")}`, text: base.slice(a, b) }));
        const got = (await Promise.all(w.others.map(async (v) => ({ v, text: await version(v, files) })))).filter((x) => x.text);
        const mineIs = versionLabel({ version: w.id, edition: w.edition }).lineage;
        const { units: per, ...head } = compare(units, got.map(({ v, text }) => ({ id: idOf(v.version), ...versionLabel(v), source: { repo: RELEASE_REPO, commit: RELEASE_COMMIT, path: v.path }, stream: () => openitiStream(text!) })));
        for (const s of head.sources as any[]) if (s.lineage === mineIs) s.same_print = true;
        writeFileSync(join(out, w.id + ".json"), JSON.stringify({ id: w.id, ...head, missing: w.others.length - got.length || undefined, units: per }));
        console.log(w.id, units.length, "parts", JSON.stringify(head.counts), Date.now() - at, "ms");
      } catch (e: any) { console.error("fail", w.id, String(e?.message).slice(0, 200)); }
    }
    console.log("shard", k, "finished");
  }
  if (cmd === "pack") {
    const lines: string[] = [];
    for (const f of readdirSync(out).sort()) { const { units, id, ...head } = cleaned(JSON.parse(readFileSync(join(out, f), "utf8"))); if (!head.sources?.length) continue; lines.push(JSON.stringify({ id: `compared/${id}`, section: "compared", price: 0, ...head })); for (const [p, u] of Object.entries(units)) lines.push(JSON.stringify({ id: `compared/${id}/${p}`, section: "compared", price: 0, ...(u as object) })); }
    writeFileSync(rest[0], lines.join("\n") + "\n"); console.log(lines.length, "lines");
  }
}
