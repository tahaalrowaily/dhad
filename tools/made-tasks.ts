// Cuts the tasks that are kept in files (apps/api/src/made.ts) from the books the site holds: every place the patterns of
// tools/made-cues.ts find, a few to a passage, each passage pointing at the part's text in the pack it already lies in.
// No book text is written again, and the database gets no row.
//
//   node tools/made-tasks.ts --out <dir> --data <dir of citation files>… --index <texts-index.json>… [--kinds a,b] [--works w,…]
//       writes <dir>/units/<kind>.jsonl: one line a book, { work, book, units }
//   node tools/made-tasks.ts pack --out <dir> --release made-1 --first 20001
//       writes the packs, <dir>/packs.sql, <dir>/packs.json and data/made/index.json; with --add, also the works a
//       published kind does not have yet
//
// A book's units keep their order for good (a task's id is its number), so a kind already published is never cut again:
// new books and new kinds are added beside it.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { createHash } from "node:crypto";
import { availableParallelism } from "node:os";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cutText, foldAt } from "../packages/core/src/cut.ts";
import { CUES, ENTRIES, type BookAt } from "./made-cues.ts";
import { Packer, packsSql } from "./pack-texts.ts";
import { PART } from "../apps/api/src/made.ts";

/** The most letters in a passage, the most places in one, and how near two places of one passage may stand. */
export const PASSAGE = 2600, PLACES = 5, APART = 45;
export type Unit = [ref: string, from: number, to: number, places: number[], part: number, page: string | null, head?: string];
export interface Part { text: string; ref: string; part: number; /** Its lines, once worked out. */ lines?: Lines }
type Lines = ReturnType<typeof linesOf> & { f: ReturnType<typeof foldAt> };
const read = (p: Part): Lines => { if (!p.lines) { const l = linesOf(p.text); p.lines = { ...l, f: foldAt(l.clean) }; } return p.lines; };

/** A part's text line by line: where each line lies in the file and in the cleaned text. */
export function linesOf(raw: string) {
  const L: { from: number; to: number; at: number; end: number; head: boolean }[] = [];
  let clean = "", from = 0;
  for (const m of raw.matchAll(/[^\n]*(?:\n|$)/g)) {
    if (!m[0]) break;
    const to = from + m[0].length, c = cutText(m[0].replace(/^~~/, ""));
    if (c) { const sep = !clean ? "" : m[0].startsWith("~~") ? " " : "\n"; L.push({ from, to, at: clean.length + sep.length, end: clean.length + sep.length + c.length, head: /^#{3,} /.test(m[0]) }); clean += sep + c; }
    from = to;
  }
  return { L, clean };
}
export const pageAt = (raw: string, from: number) => { const m = /PageV(\d+)P(\d+)/.exec(raw.slice(from, from + 12000)); return m ? `${Number(m[1])}/${Number(m[2])}` : null; };
export const short = (s: string) => (s.length > 90 ? s.slice(0, s.lastIndexOf(" ", 90)) + "…" : s);

/** Every unit of one kind in a book, in the book's order. */
export function unitsOf(kind: string, b: BookAt, parts: Part[]): Unit[] {
  const c = CUES[kind], out: Unit[] = [], [before, after] = c.around, re = typeof c.re === "function" ? c.re(b) : c.re;
  let head = "";
  for (const p of parts) {
    const { L, clean, f } = read(p);
    const cues: [number, number][] = [];
    for (const m of f.s.matchAll(re)) {
      const lead = /^\s*/.exec(m[0])![0].length, s = f.at[m.index + lead], e = f.at[m.index + m[0].trimEnd().length - 1] + 1;
      if (cues.length && s < cues[cues.length - 1][1] + APART) continue;
      if (e > s) cues.push([s, e]);
    }
    const heads = L.filter((l) => l.head), under = (at: number) => { let h = head; for (const x of heads) { if (x.at > at) break; h = clean.slice(x.at, x.end); } return h; };
    for (let i = 0; i < cues.length; ) {
      const first = Math.max(0, L.findIndex((l) => l.end > cues[i][0] - before)), from = L[first];
      let j = i, last = first;
      const reach = (k: number) => { let z = last; while (z < L.length - 1 && L[z].end < cues[k][1] + after) z++; return z; };
      last = reach(i);
      while (j + 1 < cues.length && j + 1 - i < PLACES) { const z = reach(j + 1); if (L[z].end - from.at > PASSAGE) break; last = z; j++; }
      // A passage does not run on into another heading's matter once its last place has had its say.
      const text = cutText(p.text, from.from, L[last].to), at: number[] = [];
      for (const [s, e] of cues.slice(i, j + 1)) if (text.slice(s - from.at, e - from.at) === clean.slice(s, e)) at.push(s - from.at, e - from.at);
      if (at.length && text.length > 60) { const h = short(under(cues[i][0])); out.push([p.ref, from.from, L[last].to, at, p.part, pageAt(p.text, from.from), ...(h ? [h] as [string] : [])]); }
      i = j + 1;
    }
    if (heads.length) head = clean.slice(heads.at(-1)!.at, heads.at(-1)!.end);
  }
  return out;
}

/** A book of entries: each unit is one entry, or a few short ones that follow one another. */
export function entriesOf(headRe: RegExp, parts: Part[]): Unit[] {
  const out: Unit[] = [];
  for (const p of parts) {
    const { L } = read(p), rawAt = (i: number) => p.text.slice(L[i].from, L[i].from + 12);
    const opens = L.flatMap((l, i) => (l.head && headRe.test(rawAt(i)) ? [i] : [])), all = L.flatMap((l, i) => (l.head ? [i] : []));
    const E = opens.map((i) => { const next = all.find((k) => k > i) ?? L.length; let z = next - 1; while (z > i && L[z].end - L[i].at > PASSAGE) z--; return { i, z, open: next === L.length }; })
      // Too short to say anything, or cut off by the part's end.
      .filter((e) => { const n = L[e.z].end - L[e.i].at; return n >= 70 && !(e.open && n < 250); });
    for (let k = 0; k < E.length; ) {
      let n = k;
      while (n + 1 < E.length && n + 1 - k < 4 && E[n + 1].i === E[n].z + 1 && L[E[n + 1].z].end - L[E[k].i].at <= 1500) n++;
      const from = L[E[k].i], to = L[E[n].z], text = cutText(p.text, from.from, to.to), at: number[] = [];
      for (const e of E.slice(k, n + 1)) {
        const s = L[e.i].at - from.at, line = text.slice(s, L[e.i].end - from.at), num = /^[\d٠-٩]+ ?(?:[-–.:)]+ ?)?(?:[\d٠-٩]+ ?[-–.:)]+ ?)?/.exec(line)?.[0].length ?? 0, w = /^(?:\S+ ?){1,4}/.exec(line.slice(num))?.[0].trimEnd() ?? "";
        if (w && /[ء-ي]/.test(w)) at.push(s + num, s + num + w.length);
      }
      if (at.length) out.push([p.ref, from.from, to.to, at, p.part, pageAt(p.text, from.from)]);
      k = n + 1;
    }
  }
  return out;
}

interface Job extends BookAt { file: string; author: string }
interface Made { work: string; kind: string; book: { title: string; author: string }; units: Unit[]; lost: number }

function make(b: Job, kinds: Set<string> | null, refOf: (sha: string) => string | undefined): Made[] {
  const cues = Object.keys(CUES).filter((k) => (!kinds || kinds.has(k)) && CUES[k].in(b)), entries = ENTRIES.filter((e) => (!kinds || kinds.has(e.kind)) && e.in(b)).slice(0, 1);
  if (!cues.length && !entries.length) return [];
  let lost = 0;
  const parts = (JSON.parse(readFileSync(b.file, "utf8")).tasks as any[]).flatMap((t): Part[] => {
    const ref = refOf(createHash("sha1").update(JSON.stringify(t.text)).digest("base64"));
    if (!ref) { lost++; return []; }
    return [{ text: t.text, ref, part: t.book?.part ?? (Number(/part0*(\d+)/.exec(t.id)?.[1]) || 1) }];
  });
  const book = { title: b.title, author: b.author };
  return [...cues.map((kind) => ({ work: b.id, kind, book, units: unitsOf(kind, b, parts), lost })), ...entries.map((e) => ({ work: b.id, kind: e.kind, book, units: entriesOf(e.head, parts), lost }))].filter((m) => m.units.length || lost);
}

/** The books of the catalogue that the kinds may read, with their files. */
export function booksIn(dirs: string[], root = "."): Job[] {
  const works = JSON.parse(readFileSync(join(root, "apps/site/public/data/catalog.json"), "utf8")).works as any[];
  return works.filter((w) => w.kind === "book").flatMap((w) => { const id = w.id.replace(/^citation\//, ""), file = dirs.map((d) => join(d, id + ".citation-tasks.json")).find(existsSync); return file ? [{ id, file, genre: w.genre ?? "", died: w.died ?? 0, title: w.title, author: w.author ?? "" }] : []; });
}

if (!isMainThread && workerData && "kinds" in workerData) {
  const { shared, keys, kinds } = workerData as { shared: string; keys: string; kinds: string[] | null };
  void keys;
  const index = JSON.parse(readFileSync(shared, "utf8")) as Record<string, string>;
  parentPort!.on("message", (L: Job[]) => parentPort!.postMessage(L.flatMap((b) => make(b, kinds ? new Set(kinds) : null, (s) => index[s]))));
} else if (import.meta.main) await main();

/** A value of a pack already published, by its ref. */
async function published(ref: string): Promise<any> {
  const [id, start, n] = ref.split(":").map(Number), url = (JSON.parse(readFileSync("data/texts/packs.json", "utf8")) as { id: number; url: string }[]).find((p) => p.id === id)!.url;
  const r = await fetch(url, { headers: { range: `bytes=${start}-${start + n - 1}`, "user-agent": "dhad-tools/1.0" } });
  if (r.status !== 206) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

async function main() {
  const args = process.argv.slice(2), all = (n: string) => args.flatMap((a, i) => (a === n ? [args[i + 1]] : [])), one = (n: string) => all(n)[0], out = one("--out");
  if (!out) { console.error("usage: see the top of tools/made-tasks.ts"); process.exit(1); }
  if (args[0] === "pack") return pack(out, one("--release")!, Number(one("--first")), args.includes("--add"));
  mkdirSync(join(out, "units"), { recursive: true });
  // Only refs into packs the site has count: an index may remember a trial run that was never published.
  const packs = new Map((JSON.parse(readFileSync("data/texts/packs.json", "utf8")).packs ?? JSON.parse(readFileSync("data/texts/packs.json", "utf8"))).map((p: any) => [p.id, p.bytes]));
  // --packs: the packs table's own list ([{ id, bytes }], or wrangler's answer), for packs published without packs.json.
  for (const f of all("--packs")) { const j = JSON.parse(readFileSync(f, "utf8")); for (const p of j[0]?.results ?? j) packs.set(p.id, p.bytes); }
  const index: Record<string, string> = {};
  for (const f of all("--index")) for (const [k, r] of Object.entries(JSON.parse(readFileSync(f, "utf8")) as Record<string, string>)) { const [p, s, n] = r.split(":").map(Number), size = packs.get(p) as number | undefined; if (size && s + n <= size) index[k] ??= r; }
  const shared = join(out, "index.json"); writeFileSync(shared, JSON.stringify(index));
  const kinds = one("--kinds")?.split(",") ?? null, only = one("--works")?.split(",");
  const jobs = booksIn(all("--data")).filter((b) => !only || only.some((w) => b.id.includes(w))).filter((b) => [...Object.entries(CUES).filter(([k, c]) => (!kinds || kinds.includes(k)) && c.in(b)), ...ENTRIES.filter((e) => (!kinds || kinds.includes(e.kind)) && e.in(b))].length).sort((a, b) => b.id.localeCompare(a.id));
  const made: Made[] = [], n = Math.max(1, Math.min(10, availableParallelism() - 2, jobs.length));
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { shared, kinds } }), give = () => { if (next < jobs.length) { w.postMessage(jobs.slice(next, next + 8)); next += 8; } else { void w.terminate(); ok(); } };
    w.on("message", (m: Made[]) => { made.push(...m); give(); }); w.on("error", no); give();
  })));
  made.sort((a, b) => a.work.localeCompare(b.work));
  const by = new Map<string, Made[]>();
  for (const m of made) if (m.units.length) by.set(m.kind, [...(by.get(m.kind) ?? []), m]);
  for (const [kind, L] of [...by].sort()) {
    const f = join(out, "units", kind + ".jsonl"); rmSync(f, { force: true });
    for (const { work, book, units } of L) appendFileSync(f, JSON.stringify({ work, book, units }) + "\n");
    console.log(kind.padEnd(10), String(L.reduce((s, m) => s + m.units.length, 0)).padStart(8), "tasks", String(L.reduce((s, m) => s + m.units.reduce((t, u) => t + u[3].length / 2, 0), 0)).padStart(9), "places", String(L.length).padStart(5), "books");
  }
  const lost = made.filter((m, i) => m.lost && made.findIndex((x) => x.work === m.work) === i);
  console.log(`${jobs.length} books read; ${lost.reduce((s, m) => s + m.lost, 0)} parts of ${lost.length} books are in no published pack`);
}

/** The units into packs, each kind's catalogue, and the index the Worker carries. Kinds already in the index stay as they are. */
async function pack(out: string, tag: string, first: number, add: boolean) {
  const dir = join(out, "packs"), FILE = "data/made/index.json"; mkdirSync(dir, { recursive: true });
  const index = JSON.parse(readFileSync(FILE, "utf8")), packer = new Packer(dir, first), put = (v: unknown) => { const r = packer.put(JSON.stringify(v)); return `${r.pack}:${r.start}:${r.length}`; };
  const works: Record<string, string[]> = existsSync("data/made/works.json") ? JSON.parse(readFileSync("data/made/works.json", "utf8")) : {};
  for (const f of readdirSync(join(out, "units")).sort()) {
    const kind = f.replace(".jsonl", "");
    if (index.kinds[kind] && !add) { console.log(kind, "is published already: left as it is"); continue; }
    // --add: works the kind does not have yet. What a published work has stays as it is: its tasks go by their number.
    const cat: [string, number, string][] = index.kinds[kind] ? await published(index.kinds[kind].ref) : [], had = new Set(cat.map((c) => c[0])), before = cat.length;
    for (const line of readFileSync(join(out, "units", f), "utf8").split("\n")) {
      if (!line) continue;
      const { work, book, prints, units } = JSON.parse(line), of = { book, ...(prints ? { prints } : {}) };
      if (had.has(work)) continue;
      const parts = []; for (let i = 0; i < units.length; i += PART) parts.push(units.slice(i, i + PART));
      cat.push([work, units.length, put(parts.length > 1 ? { ...of, parts: parts.map(put) } : { ...of, units })]);
      works[work] = [...new Set([...(works[work] ?? []), kind])].sort();
    }
    if (cat.length === before) { console.log(kind, "has nothing new"); continue; }
    if (before) { cat.sort((a, b) => a[0].localeCompare(b[0])); console.log(kind, cat.length - before, "works added"); }
    index.kinds[kind] = { n: cat.reduce((s, c) => s + c[1], 0), ref: put(cat) };
  }
  index.works = put(works);
  const packs = packer.manifest(tag);
  writeFileSync(join(out, "packs.json"), JSON.stringify(packs, null, 1) + "\n"); writeFileSync(join(out, "packs.sql"), packsSql(packs) + "\n");
  writeFileSync(FILE, JSON.stringify(index, null, 1) + "\n"); writeFileSync("data/made/works.json", JSON.stringify(works) + "\n");
  console.log(`${packs.length} packs, ${(packs.reduce((s, p) => s + p.bytes, 0) / 1e6).toFixed(0)} MB; ${Object.values(index.kinds).reduce((s: number, k: any) => s + k.n, 0)} tasks in all`);
}
