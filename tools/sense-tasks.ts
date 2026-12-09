// «المعنى الواحد في المعاجم» (sense) and «أول استعمال» (first). The program reads the defining clauses of
// Mukhtar al-Sihah, a short dictionary whose entries define word by word: «… فآزرني عليه فلان إذا ظاهرك وعاونك»
// gives the word «آزرني» and its sense «ظاهرك وعاونك». For each sense:
//   sense: the same root's entries in five other dictionaries; agents copy each one's own wording of the sense.
//   first: passages of the oldest dated books we hold where that word form stands; agents say which use it in this
//          sense; the site shows the oldest.
//   node tools/sense-tasks.ts   → data/across/sense-tasks.json, data/across/first-tasks.json
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { matchKey, words } from "../packages/core/src/index.ts";
import { windowOf } from "./link-tasks.ts";

const D = "data/dictionaries";
const OTHERS: Record<string, string> = { lisan: "لسان العرب", sihah: "الصحاح", maqayis: "مقاييس اللغة", qamus: "القاموس المحيط", asas: "أساس البلاغة" };
export const SENSES_PER_ENTRY = 2, MAX_ENTRY = 2400, FIRST_BOOKS = 5;

const entries = (dir: string) => readdirSync(`${D}/${dir}`).filter((f) => /^tasks-\d+\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync(`${D}/${dir}/${f}`, "utf8")).tasks);
const rootKey = (r: string) => matchKey(r).replace(/ /g, "");
const strongOf = (root: string) => { const a = rootKey(root).split(""), s = a.filter((c) => !/[اويء]/.test(c)); return s.length >= 2 ? s : a; };
const holdsRoot = (w: string, r: string[]) => { let i = 0; for (const ch of w) if (ch === r[i]) i++; return i >= r.length; };
const bare = (w: string) => w.replace(/^(و|ف)/, "").replace(/^(ب|ل|ك)?(ال)?/, "");

/** The defining clauses of an entry: the word of the root just before «إذا» or «أي», and the words after it. */
export function sensesOf(text: string, root: string) {
  const r = strongOf(root), out: { word: string; sense: string }[] = [];
  for (const m of text.matchAll(/([^.،:\n]{3,80}?) (?:إذا|أي) ([^.،:\n]{3,80})/g)) {
    const before = m[1].trim().split(/\s+/);
    // The sense stops before a quotation (@QB@ is the Quran in these files), «قلت», «ومنه», or a new word; eight words at most.
    const sense = m[2].split(/@QB@|﴿|\{| قلت | ومنه | وفي الحديث | وقال | و /)[0].trim().split(/\s+/).slice(0, 6).join(" ");
    if (/@Q|[{}﴿﴾]/.test(m[1])) continue;
    const word = before.slice(-4).reverse().find((w) => holdsRoot(matchKey(w), r));
    if (!word || matchKey(sense).split(" ").length < 2) continue;
    if (out.some((o) => o.word === word)) continue;
    out.push({ word: word.replace(/[«»"()]/g, ""), sense });
    if (out.length >= SENSES_PER_ENTRY) break;
  }
  return out;
}

export function senseTasks() {
  const byRoot = new Map<string, Map<string, any>>();
  for (const d of Object.keys(OTHERS)) {
    const m = new Map<string, any>();
    for (const t of entries(d)) { const k = rootKey(t.root ?? ""); if (k && !m.has(k)) m.set(k, t); }
    byRoot.set(d, m);
  }
  const sense: any[] = [], first: any[] = [];
  const firstWant: { task: any; key: string }[] = [];
  for (const t of entries("mukhtar-sihah")) {
    if (!t.root || rootKey(t.root).length < 3) continue; // a particle («من»، «في») has no sense to follow
    const base = t.id.replace(/^dict\//, ""), ss = sensesOf(t.text, t.root);
    ss.forEach((s, k) => {
      const sfx = k ? "-c" + (k + 1) : "";
      const unit = { id: t.id, title: `${t.root}: ${s.word}`, root: t.root, word: s.word, sense: s.sense };
      const cands: any[] = [];
      for (const [d, title] of Object.entries(OTHERS)) {
        const e = byRoot.get(d)!.get(rootKey(t.root));
        if (!e) continue;
        let text = e.text as string;
        if (text.length > MAX_ENTRY) {
          // A long entry: the stretch around the first word of the root's form the sense is about.
          const key = bare(matchKey(s.word)), ws = words(text), i = ws.findIndex((w) => bare(w.key) === key);
          text = i >= 0 ? windowOf(text, ws[i].start, ws[i].end, 600, 1200).text : text.slice(0, MAX_ENTRY);
        }
        cands.push({ id: "c" + (cands.length + 1), source: { title, author: e.dictionary?.author, ref: e.id }, text });
      }
      if (cands.length) sense.push({ id: "sense/" + base + sfx, section: "sense", price: 3, unit, candidates: cands });
      firstWant.push({ task: { id: "first/" + base + sfx, section: "first", price: 3, unit, candidates: [] as any[] }, key: bare(matchKey(s.word)) });
    });
  }
  // first: one pass over the books, oldest first; each word keeps the five oldest books that use its form.
  const want = new Map<string, any[]>();
  for (const w of firstWant) { if (w.key.length < 3) continue; const l = want.get(w.key) ?? []; l.push(w.task); want.set(w.key, l); }
  const files = readdirSync("data/citation").filter((f) => f.endsWith(".citation-tasks.json") && !/Muwatta|Musnad|Sahih|Sunan|Jamic/.test(f))
    .map((f) => ({ f, year: Number(/^(\d{4})/.exec(f)?.[1] ?? 9999) })).sort((a, b) => a.year - b.year);
  for (const { f, year } of files) {
    for (const p of JSON.parse(readFileSync("data/citation/" + f, "utf8")).tasks) {
      const ws = words(p.text), seenHere = new Set<string>();
      for (const w of ws) {
        const k = bare(w.key), ts = want.get(k);
        if (!ts || seenHere.has(k)) continue;
        seenHere.add(k);
        // Not inside a quoted verse or Quran verse: the book's own use.
        if ((p.found ?? []).some((q: any) => q.start <= w.start && w.end <= q.end)) continue;
        const left = p.text.slice(Math.max(0, w.start - 300), w.start);
        const inside = (open: string, close: string) => left.lastIndexOf(open) > left.lastIndexOf(close);
        if (inside("{", "}") || inside("﴿", "﴾") || inside("@QB@", "@QE@")) continue; // a Quran verse quoted, not the book's own use
        for (const t of ts) {
          if (t.candidates.length >= FIRST_BOOKS || t.candidates.some((c: any) => c.source.work === f)) continue;
          t.candidates.push({ id: "c" + (t.candidates.length + 1), source: { title: p.book?.title, author: p.book?.author, ref: p.id, work: f }, year, ...windowOf(p.text, w.start, w.end, 220, 220) });
        }
      }
    }
  }
  for (const { task } of firstWant) if (task.candidates.length) { task.candidates.forEach((c: any) => delete c.source.work); first.push(task); }
  return { sense, first };
}

if (import.meta.main) {
  const { sense, first } = senseTasks();
  writeFileSync("data/across/sense-tasks.json", JSON.stringify({ program: "sense-0.1.0", made: new Date().toISOString().slice(0, 10), tasks: sense }) + "\n");
  writeFileSync("data/across/first-tasks.json", JSON.stringify({ program: "first-0.1.0", made: new Date().toISOString().slice(0, 10), tasks: first }) + "\n");
  console.log("sense:", sense.length, "tasks,", sense.reduce((s, t) => s + t.candidates.length, 0), "candidates; first:", first.length, "tasks,", first.reduce((s, t) => s + t.candidates.length, 0), "candidates");
}
