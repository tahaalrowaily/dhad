// Cuts the tasks that ask which word is right where two copies of a book differ (core variants.ts, section «variant»):
// lines each typed book up with its other prints, as tools/book-versions.ts does, keeps the differences a reader can
// decide, and writes them as passages of the book with a few places each. The copies are those that program downloaded.
//
//   node tools/variant-tasks.ts --out <dir> --versions <work folder of book-versions.ts> --data <citation files> --index <texts-index.json> [--packs <packs.json>] [--works a,b]
//       writes <dir>/units/variant.jsonl; then: node tools/made-tasks.ts pack --out <dir> --release … --first …
//
// Nothing of the Quran is asked about: its words have one right form, and a place inside a verse is left out.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cutText } from "../packages/core/src/cut.ts";
import { unitAgreement } from "../packages/core/src/agreement.ts";
import { matchKey } from "../packages/core/src/normalize.ts";
import { asOne, worthAsking, type Other } from "../packages/core/src/variants.ts";
import { fw, openitiStream, versionLabel } from "./agreement.ts";
import { linesOf, pageAt, short } from "./made-tasks.ts";

/** The most letters in a passage, the most places in one, and the text shown before the first and after the last. */
export const PASSAGE = 1900, PLACES = 8, BEFORE = 260, AFTER = 200;
/** A copy that differs in more words than this, of the words a reader could decide, is a careless one: its slips are not asked about. */
export const CARELESS = 0.02;
export type VariantUnit = [ref: string, from: number, to: number, places: number[], part: number, page: string | null, head: string | null, v: Other[][]];

/** The words of a text as they are compared, each with its place in the text. */
export function placedWords(text: string): { w: string[]; at: [number, number][] } {
  const f = fw(text), at: [number, number][] = []; let from = 0;
  const where = f.tokens.map((t): [number, number] | null => { const i = text.indexOf(t, from); if (i < 0 || i > from + 400) return null; from = i + t.length; return [i, from]; });
  const w: string[] = [];
  f.w.forEach((x, k) => { w.push(x); at.push(where[f.tok[k]] ?? [-1, -1]); });
  return { w, at };
}
const trim = (text: string, s: number, e: number): [number, number] => { while (s < e && !/[ء-ي]/.test(text[s])) s++; while (e > s && !/[ء-يً-ٰٟ]/.test(text[e - 1])) e--; return [s, e]; };
const letters = (s: string) => s.replace(/[ً-ٰٟـ]/g, "").replace(/[^ء-ي\s]/g, " ").replace(/\s+/g, " ").trim();

/** Runs of three words found in the Quran. */
export const quranRuns = (lines: string[]) => { const S = new Set<string>(); for (const l of lines) { const w = matchKey(l).split(" "); for (let i = 0; i + 3 <= w.length; i++) S.add(w.slice(i, i + 3).join(" ")); } return S; };

interface Found { at: [number, number]; others: Map<string, Set<number>> }
/** The places of each part where another copy has a word worth asking about. */
export function differing(parts: { clean: string }[], copies: { w: string[]; shown: string[] }[], quran: Set<string>): Found[][] {
  const P = parts.map((p) => placedWords(p.clean)), a = P.flatMap((p) => p.w), out = parts.map(() => new Map<string, Found>());
  copies.forEach((c, k) => {
    const r = unitAgreement(P.map((p) => p.w.length), a, c.w), mine: [number, string, [number, number], string][] = []; let words = 0;
    r.forEach((u, i) => {
      if (u.state === "absent") return;
      const { w, at } = P[i], text = parts[i].clean; words += u.placed;
      for (const d of u.diffs) {
        if (!d.other || d.to <= d.from || d.ofrom == null || d.oto == null || at[d.from][0] < 0 || at[d.to - 1][0] < 0) continue;
        const [s, e] = trim(text, at[d.from][0], at[d.to - 1][1]), ours = text.slice(s, e), theirs = c.shown.slice(d.ofrom, d.oto).join(" ").replace(/^[^ء-ي]+|[^ء-يً-ٰٟ]+$/g, "");
        if (!worthAsking(ours, theirs)) continue;
        const run = (mid: string[]) => { const L = [...w.slice(Math.max(0, d.from - 2), d.from), ...mid, ...w.slice(d.to, d.to + 2)]; for (let q = 0; q + 3 <= L.length; q++) if (quran.has(L.slice(q, q + 3).join(" "))) return true; return false; };
        if (run(matchKey(ours).split(" ")) || run(matchKey(theirs).split(" "))) continue;
        if ([["﴿", "﴾"], ["{", "}"]].some(([o, c]) => text.lastIndexOf(o, s) > text.lastIndexOf(c, s))) continue;
        mine.push([i, `${s}-${e}`, [s, e], letters(theirs)]);
      }
    });
    if (mine.length > words * CARELESS) return;
    for (const [i, key, at, theirs] of mine) {
      const f = out[i].get(key) ?? { at, others: new Map() };
      // A place that lies over another one is left to the first.
      if (!out[i].has(key) && [...out[i].values()].some((x) => x.at[0] < at[1] && at[0] < x.at[1])) continue;
      (f.others.get(theirs) ?? f.others.set(theirs, new Set()).get(theirs)!).add(k); out[i].set(key, f);
    }
  });
  return out.map((m) => [...m.values()].filter((f) => f.others.size < 4).sort((x, y) => x.at[0] - y.at[0]));
}

/** The places of one part gathered into passages. */
export function passages(raw: string, ref: string, part: number, found: Found[], head = ""): VariantUnit[] {
  const { L, clean } = linesOf(raw), out: VariantUnit[] = [], heads = L.filter((l) => l.head);
  const under = (at: number) => { let h = head; for (const x of heads) { if (x.at > at) break; h = clean.slice(x.at, x.end); } return h; };
  for (let i = 0; i < found.length; ) {
    const first = Math.max(0, L.findIndex((l) => l.end > found[i].at[0] - BEFORE)), from = L[first], reach = (k: number, z: number) => { while (z < L.length - 1 && L[z].end < found[k].at[1] + AFTER) z++; return z; };
    let j = i, last = reach(i, first);
    while (j + 1 < found.length && j + 1 - i < PLACES) { const z = reach(j + 1, last); if (L[z].end - from.at > PASSAGE) break; last = z; j++; }
    const text = cutText(raw, from.from, L[last].to), at: number[] = [], v: Other[][] = [];
    for (const f of found.slice(i, j + 1)) if (text.slice(f.at[0] - from.at, f.at[1] - from.at) === clean.slice(...f.at)) { at.push(f.at[0] - from.at, f.at[1] - from.at); v.push(asOne([...f.others].map(([w, s]) => [w, [...s]]))); }
    if (at.length && text.length > 60) { const h = short(under(found[i].at[0])); out.push([ref, from.from, L[last].to, at, part, pageAt(raw, from.from), h || null, v]); }
    i = j + 1;
  }
  return out;
}

interface Job { id: string; title: string; author: string; file: string; others: { version: string; edition: string; words: number }[] }
if (!isMainThread) {
  const { shared, folder, quranFile } = workerData as { shared: string; folder: string; quranFile: string };
  const index = JSON.parse(readFileSync(shared, "utf8")) as Record<string, string>, quran = quranRuns(readFileSync(quranFile, "utf8").split(/\r?\n/).map((l) => l.split("|").at(-1)!));
  parentPort!.on("message", (b: Job) => {
    try {
      const T = (JSON.parse(readFileSync(b.file, "utf8")).tasks as any[]).map((t) => ({ raw: t.text as string, clean: linesOf(t.text).clean, part: (t.book?.part ?? (Number(/part0*(\d+)/.exec(t.id)?.[1]) || 1)) as number, ref: index[createHash("sha1").update(JSON.stringify(t.text)).digest("base64")] }));
      const copies = b.others.map((v) => ({ v, file: join(folder, v.version + ".txt") })).filter((x) => existsSync(x.file)), F = differing(T, copies.map((x) => openitiStream(readFileSync(x.file, "utf8"))), quran);
      let head = "", lost = 0; const units: VariantUnit[] = [];
      T.forEach((t, i) => { if (!t.ref) { lost++; return; } units.push(...passages(t.raw, t.ref, t.part, F[i], head)); const h = linesOf(t.raw).L.filter((l) => l.head).at(-1); if (h) head = t.clean.slice(h.at, h.end); });
      parentPort!.postMessage({ work: b.id, book: { title: b.title, author: b.author }, prints: copies.map((x) => versionLabel(x.v).label), units, lost });
    } catch (e: any) { parentPort!.postMessage({ work: b.id, units: [], lost: 0, error: String(e?.message).slice(0, 200) }); }
  });
} else if (import.meta.main) {
  const args = process.argv.slice(2), one = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; }, out = one("--out"), ver = one("--versions"), data = one("--data"), ix = one("--index");
  if (!out || !ver || !data || !ix) { console.error("usage: see the top of tools/variant-tasks.ts"); process.exit(1); }
  mkdirSync(join(out, "units"), { recursive: true });
  const P = JSON.parse(readFileSync(one("--packs") ?? "data/texts/packs.json", "utf8")), packs = new Map<number, number>((P[0]?.results ?? P.packs ?? P).map((p: any) => [p.id, p.bytes])), index: Record<string, string> = {};
  for (const [k, r] of Object.entries(JSON.parse(readFileSync(ix, "utf8")) as Record<string, string>)) { const [p, s, n] = r.split(":").map(Number); if (s + n <= (packs.get(p) ?? 0)) index[k] = r; }
  const shared = join(out, "index.json"); writeFileSync(shared, JSON.stringify(index));
  const works = new Map((JSON.parse(readFileSync("apps/site/public/data/catalog.json", "utf8")).works as any[]).map((w) => [w.id.replace(/^citation\//, ""), w])), only = one("--works")?.split(","), jobs = new Map<string, Job>();
  for (const f of ["list.json", "b/list.json", "c/list.json"].map((x) => join(ver, x)).filter(existsSync)) for (const w of JSON.parse(readFileSync(f, "utf8")) as any[]) {
    const c = works.get(w.id), file = join(data, w.id + ".citation-tasks.json");
    if (c && existsSync(file) && (!only || only.some((x) => w.id.includes(x)))) jobs.set(w.id, { id: w.id, title: c.title, author: c.author ?? "", file, others: w.others });
  }
  // Every book is kept as it is done, so a run that stops goes on from there.
  const kept = join(out, "done.jsonl"), done = new Set(existsSync(kept) ? readFileSync(kept, "utf8").split("\n").filter(Boolean).map((l) => l.slice(9, l.indexOf('"', 9))) : []); for (const id of done) jobs.delete(id);
  // The long books first, so that no worker is left alone with one at the end; and never more words at once than the
  // computer's memory takes easily (--words, in millions).
  const size = (j: Job) => j.others.reduce((n, v) => n + v.words, 0), most = Number(one("--words") ?? 12) * 1e6;
  const L = [...jobs.values()].sort((a, b) => size(b) - size(a)), all = L.length, idle: (() => void)[] = []; let held = 0;
  const n = Math.min(Number(one("--workers") ?? 4), L.length), began = Date.now(); let ready = 0;
  console.log(L.length, "books", done.size ? `(${done.size} done before)` : "");
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { shared, folder: one("--files") ?? join(ver, "files"), quranFile: "data/references/quran-simple-clean.txt" }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }), give = () => { if (!L.length) { void w.terminate(); ok(); return; } const i = held ? L.findIndex((j) => held + size(j) <= most) : 0; if (i < 0) { idle.push(give); return; } const [j] = L.splice(i, 1); mine = size(j); held += mine; w.postMessage(j); };
    let mine = 0;
    w.on("message", (m: any) => { held -= mine; if (m.error) console.error("fail", m.work, m.error); else appendFileSync(kept, JSON.stringify(m) + "\n"); if (++ready % 50 === 0) console.log(`${ready} of ${all}, ${Math.round((Date.now() - began) / 1000)} s`); give(); for (const g of idle.splice(0)) g(); }); w.on("error", no); give();
  })));
  const made = readFileSync(kept, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).sort((a, b) => a.work.localeCompare(b.work));
  const f = join(out, "units", "variant.jsonl"), has = made.filter((m) => m.units.length); rmSync(f, { force: true });
  for (const m of has) for (const u of m.units) u[7] = u[7].map(asOne);
  for (const { work, book, prints, units } of has) appendFileSync(f, JSON.stringify({ work, book, prints, units }) + "\n");
  console.log(`${has.length} books, ${has.reduce((s, m) => s + m.units.length, 0)} tasks, ${has.reduce((s, m) => s + m.units.reduce((t: number, u: VariantUnit) => t + u[7].length, 0), 0)} places; ${made.reduce((s, m) => s + m.lost, 0)} parts are in no published pack; ${Math.round((Date.now() - began) / 1000)} s`);
}
