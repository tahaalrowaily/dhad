// Tasks of the link engine (packages/core/src/links.ts).
//
//   node tools/link-tasks.ts occasion   the occasion of a poem: passages of story-telling books that quote one of its
//                                       lines after a story marker (لما، فلما، وذلك أن، دخل على…) → data/across/occasion-tasks.json
//   node tools/link-tasks.ts quotedby   later books that take a long run of words from an earlier book's part
//                                       → data/across/quotedby-tasks.json
//   node tools/link-tasks.ts difev      lines of a diwan where the prints differ, with the prose passages that quote
//                                       the line → data/across/difev-tasks.json
//   node tools/link-tasks.ts record     each digital copy's opening (catalogue line, title page) → data/across/record-tasks.json
// Then pack and seed them as every task set is (tools/pack-texts.ts, data/texts/README.md).
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { matchKey, words } from "../packages/core/src/index.ts";

const ROOT = "data";
const citationFiles = (skip?: RegExp) => readdirSync(ROOT + "/citation").filter((f) => f.endsWith(".citation-tasks.json") && !(skip && skip.test(f))).sort();
const readTasks = (path: string) => JSON.parse(readFileSync(path, "utf8")).tasks as any[];

/** A window of a text around [start, end), cut at spaces, with the span's place in it. */
export function windowOf(text: string, start: number, end: number, before: number, after: number) {
  let a = Math.max(0, start - before), b = Math.min(text.length, end + after);
  if (a > 0) { const sp = text.indexOf(" ", a); if (sp >= 0 && sp < start) a = sp + 1; }
  if (b < text.length) { const sp = text.lastIndexOf(" ", b); if (sp > end) b = sp; }
  return { text: text.slice(a, b), at: [start - a, end - a] as [number, number] };
}

function poemIndex() {
  const poems = new Map<string, any>();
  for (const f of readdirSync(ROOT + "/openiti").filter((f) => f.endsWith(".meter-tasks.json")))
    for (const t of readTasks(`${ROOT}/openiti/${f}`)) poems.set(t.id, t);
  return poems;
}

const chunked = <T>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, k) => xs.slice(k * n, (k + 1) * n));
const idOf = (section: string, base: string, k: number) => `${section}/${base}${k ? "-c" + (k + 1) : ""}`;

// ---- occasion
const STORY = /(^|\s)(لما|فلما|وذلك أن|وذلك ان|وسبب|سبب ذلك|فقال في ذلك|فقال فيه|فقال فيها|فأنشده|فانشده|دخل على|وفد على|بلغه|فبلغ)(\s|$)/;
const NOT_STORIES = /Sibawayhi|UsulFiNahw|SharhCalaAlfiyya|Mukhassas|Badic|DalailIcjaz|AsrarBalagha|SirrFasaha|Sinacatayn|CiyarShicr|MathalSair|Muzhir|Muwatta|Musnad|Sahih|Sunan|Lugha/;

export function occasionTasks() {
  const poems = poemIndex(), byPoem = new Map<string, any[]>();
  for (const f of citationFiles(NOT_STORIES)) for (const t of readTasks(`${ROOT}/citation/${f}`)) for (const q of t.found ?? []) {
    if (q.kind !== "poem" || !STORY.test(t.text.slice(Math.max(0, q.start - 300), q.start))) continue;
    for (const ref of q.refs) {
      const m = /^poem\/(.+)#\d+$/.exec(ref), pid = m ? "meter/" + m[1] : "";
      if (!poems.has(pid)) continue;
      const list = byPoem.get(pid) ?? [];
      // Lines quoted one after another in a passage are one candidate.
      if (list.some((c) => c.part === t.id && Math.abs(c.start - q.start) < 900)) continue;
      list.push({ part: t.id, book: t.book, start: q.start, end: q.end, full: t.text });
      byPoem.set(pid, list);
    }
  }
  const tasks: any[] = [];
  for (const [pid, list] of byPoem) {
    const p = poems.get(pid), base = pid.slice("meter/".length);
    chunked(list, 5).forEach((chunk, k) => tasks.push({
      id: idOf("occasion", base, k), section: "occasion", price: 4,
      unit: { id: pid, title: `${p.poem?.title ?? ""} (${p.poem?.poet ?? ""})` },
      candidates: chunk.map((c, i) => ({ id: "c" + (i + 1), source: { title: c.book?.title, author: c.book?.author, ref: c.part }, ...windowOf(c.full, c.start, c.end, 900, 150) })),
    }));
  }
  return tasks;
}

// ---- quotedby
const NOT_BOOKS = /Muwatta|Musnad|Sahih|Sunan|Jamic/; // hadith collections share narrations, not a book's words
const SHINGLE = 10, MIN_RUN = 15;
const fnv = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export function quotedbyTasks() {
  type Part = { id: string; book: any; text: string; ws: { key: string; start: number; end: number }[]; when: number; work: string };
  const parts: Part[] = [];
  for (const f of citationFiles(NOT_BOOKS)) {
    const when = Number(f.slice(0, 4)), work = f.split(".").slice(0, 2).join(".");
    for (const t of readTasks(`${ROOT}/citation/${f}`)) {
      // Known quotations (the Quran, hadith, poems) are shared by every book: their words are left out.
      const skip = (t.found ?? []).map((q: any) => [q.start, q.end]);
      const ws = words(t.text).filter((w) => !skip.some(([a, b]: number[]) => w.start < b && w.end > a));
      parts.push({ id: t.id, book: t.book, text: t.text, ws, when, work });
    }
  }
  // Every 10-word run whose hash falls in one sixteenth, first seen in the earliest book.
  const first = new Map<number, { p: number; i: number }>();
  parts.forEach((p, pi) => { for (let i = 0; i + SHINGLE <= p.ws.length; i++) { const h = fnv(p.ws.slice(i, i + SHINGLE).map((w) => w.key).join(" ")); if (h % 16 === 0 && !first.has(h)) first.set(h, { p: pi, i }); } });
  const hits = new Map<number, any[]>(); // earlier part → passages of later books
  parts.forEach((p, pi) => {
    let skipTo = -1;
    for (let i = 0; i + SHINGLE <= p.ws.length; i++) {
      if (i < skipTo) continue;
      const h = fnv(p.ws.slice(i, i + SHINGLE).map((w) => w.key).join(" "));
      if (h % 16 !== 0) continue;
      const e = first.get(h);
      if (!e || e.p === pi) continue;
      const q = parts[e.p];
      if (q.work === p.work || q.when >= p.when) continue;
      // Grow the run both ways while the words agree.
      let a = 0; while (i - a - 1 >= 0 && e.i - a - 1 >= 0 && p.ws[i - a - 1].key === q.ws[e.i - a - 1].key) a++;
      let b = SHINGLE; while (i + b < p.ws.length && e.i + b < q.ws.length && p.ws[i + b].key === q.ws[e.i + b].key) b++;
      if (a + b < MIN_RUN) continue;
      skipTo = i + b;
      const s = p.ws[i - a].start, en = p.ws[i + b - 1].end;
      // Verses (%~% between the halves, «...» in some files) are poems both books quote, not one book quoting the other.
      if (/%~%| \.\.\. | % /.test(p.text.slice(s, en))) continue;
      const list = hits.get(e.p) ?? [];
      if (!list.some((x) => x.part === p.id && Math.abs(x.start - s) < 400)) list.push({ part: p.id, book: p.book, start: s, end: en, full: p.text, run: a + b });
      hits.set(e.p, list);
    }
  });
  const tasks: any[] = [];
  for (const [pi, list] of hits) {
    const q = parts[pi], base = q.id.slice("citation/".length);
    list.sort((x, y) => y.run - x.run);
    chunked(list.slice(0, 24), 6).forEach((chunk, k) => tasks.push({
      id: idOf("quotedby", base, k), section: "quotedby", price: 3,
      unit: { id: q.id, title: `${q.book?.title ?? ""}${q.book?.part ? "، الجزء " + q.book.part : ""} (${q.book?.author ?? ""})` },
      candidates: chunk.map((c, i) => ({ id: "c" + (i + 1), source: { title: c.book?.title, author: c.book?.author, ref: c.part }, ...windowOf(c.full, c.start, c.end, 400, 60) })),
    }));
  }
  return tasks;
}

// ---- difev
const AGREEMENT = "apps/site/public/data/agreement";
const CTX_BEFORE = 3, CTX_AFTER = 2;

/** Units and their texts for one agreement folder (poem-…, part-…, entry-…, text-…, hadith-…). */
async function unitTexts(dir: string): Promise<Map<string, string>> {
  const ag: any = await import("./agreement.ts");
  const [kind, ...rest] = dir.split("-"), key = rest.join("-");
  const r = kind === "poem" ? ag.poemUnits(key) : kind === "part" ? ag.partUnits(key) : kind === "entry" ? ag.entryUnits(key) : kind === "text" ? ag.textUnits(key) : kind === "hadith" ? ag.hadithUnits(key) : null;
  return new Map((r?.units ?? []).map((u: any) => [u.id, u.text]));
}

/** The task id's base for a unit: meter/<diwan>/p0001 → <diwan>/p0001, citation/… and dict/… drop their section, a narration keeps hadith/. */
const difevBase = (unit: string) => /^(meter|citation|dict|proverb|bio)\//.test(unit) ? unit.split("/").slice(1).join("/") : "hadith/" + unit;

export async function difevTasks() {
  // 1. Every one-for-one word difference, as two phrases with the same words around it.
  type Want = { unit: string; work: string; a: string[]; b: string[]; labelB: string; kind: string };
  const wants: Want[] = [];
  // The Quran's words are never a reading to argue over: a difference inside a quoted verse is left out.
  const quran = " " + matchKey(readFileSync("data/references/quran-simple-clean.txt", "utf8")) // numbers fall away with matchKey + " ";
  // Narrations wait for the hadith commentaries (their chains are formulas many narrations share).
  for (const dir of readdirSync(AGREEMENT).filter((d) => !d.startsWith("hadith-") && existsSync(`${AGREEMENT}/${d}/index.json`))) {
    const index = JSON.parse(readFileSync(`${AGREEMENT}/${dir}/index.json`, "utf8"));
    const labels = new Map<string, string>((index.sources ?? []).map((x: any) => [x.id, x.label]));
    let texts: Map<string, string> | null = null;
    for (const shard of readdirSync(`${AGREEMENT}/${dir}`).filter((x) => /^\d+\.json$/.test(x))) {
      const units = JSON.parse(readFileSync(`${AGREEMENT}/${dir}/${shard}`, "utf8"));
      for (const [unit, u] of Object.entries<any>(units)) {
        if (!u.d) continue;
        for (const [src, pairs] of Object.entries<any>(u.d)) for (const [base, theirs] of (pairs as any[]).slice(0, 4)) {
          if (!base || !theirs) continue; // only a word read another way; a word missing in one print has no place to quote
          texts ??= await unitTexts(dir);
          const ws = (texts.get(unit) ?? "").length ? matchKey(texts.get(unit)!).split(" ") : [];
          const bw = matchKey(base).split(" "), tw = matchKey(theirs).split(" ");
          let at = -1;
          for (let i = 0; i + bw.length <= ws.length && at < 0; i++) if (bw.every((w, j) => ws[i + j] === w)) at = i;
          if (at < 0) continue;
          const pre = ws.slice(Math.max(0, at - CTX_BEFORE), at), post = ws.slice(at + bw.length, at + bw.length + CTX_AFTER);
          const a = [...pre, ...bw, ...post], b = [...pre, ...tw, ...post];
          if (a.length < 5 || b.length < 5) continue;
          if (quran.includes(" " + a.slice(1, -1).join(" ") + " ") || quran.includes(" " + b.slice(1, -1).join(" ") + " ")) continue;
          wants.push({ unit, work: index.work, a, b, labelB: labels.get(src) ?? src, kind: index.kind });
        }
      }
    }
  }
  // 2. One pass over the books and dictionaries we hold: where does either phrase stand?
  const byHead = new Map<string, { w: number; r: "a" | "b" }[]>();
  wants.forEach((x, i) => { for (const r of ["a", "b"] as const) { const k = x[r].slice(0, 4).join(" "); const l = byHead.get(k) ?? []; l.push({ w: i, r }); byHead.set(k, l); } });
  const hits = new Map<number, any[]>();
  const scan = (id: string, work: string, title: string, author: string, text: string) => {
    const ws = words(text);
    for (let i = 0; i + 4 <= ws.length; i++) {
      const l = byHead.get(ws[i].key + " " + ws[i + 1].key + " " + ws[i + 2].key + " " + ws[i + 3].key);
      if (!l) continue;
      for (const { w, r } of l) {
        const x = wants[w], ph = x[r];
        if (work === x.work || i + ph.length > ws.length) continue;
        if (!ph.every((k, j) => ws[i + j].key === k)) continue;
        const list = hits.get(w) ?? [];
        if (list.length < 3 && !list.some((c) => c.ref === id)) list.push({ ref: id, title, author, ...windowOf(text, ws[i].start, ws[i + ph.length - 1].end, 250, 150) });
        hits.set(w, list);
      }
    }
  };
  for (const f of citationFiles(NOT_BOOKS)) {
    const work = f.replace(/\.citation-tasks\.json$/, "");
    for (const t of readTasks(`${ROOT}/citation/${f}`)) scan(t.id, work, t.book?.title, t.book?.author, t.text);
  }
  for (const d of readdirSync(ROOT + "/dictionaries", { withFileTypes: true }).filter((x) => x.isDirectory()))
    for (const f of readdirSync(`${ROOT}/dictionaries/${d.name}`).filter((x) => /^tasks-\d+\.json$/.test(x)))
      for (const t of readTasks(`${ROOT}/dictionaries/${d.name}/${f}`)) scan(t.id, t.id.split("/")[1], t.dictionary?.title, t.dictionary?.author, t.text);
  // 3. A task for each unit with found passages.
  const byUnit = new Map<string, any[]>();
  for (const [w, list] of hits) {
    const x = wants[w];
    for (const c of list) {
      const l = byUnit.get(x.unit) ?? [];
      l.push({ source: { title: c.title, author: c.author, ref: c.ref }, text: c.text, at: c.at, readings: { a: x.a.join(" "), b: x.b.join(" ") }, labels: { a: "النص المعتمد في الموقع", b: x.labelB } });
      byUnit.set(x.unit, l);
    }
  }
  const tasks: any[] = [];
  for (const [unit, list] of byUnit) chunked(list.slice(0, 18), 6).forEach((chunk, k) => tasks.push({
    id: idOf("difev", difevBase(unit), k), section: "difev", price: 3,
    unit: { id: unit, title: unit },
    candidates: chunk.map((c, i) => ({ id: "c" + (i + 1), ...c })),
  }));
  console.log(`differences ${wants.length}, found in a book ${hits.size}`);
  return tasks;
}

// ---- record
/** A copy's opening: its catalogue lines (as #META# gives them, Arabic only) and the first page of its text. */
export function openingOf(raw: string, max = 2600) {
  const end = raw.indexOf("#META#Header#End#");
  const head = (end >= 0 ? raw.slice(0, end) : "").split(/\n/).filter((l) => l.startsWith("#META#")).map((l) => l.slice(6).replace(/¶/g, "،").trim())
    .filter((l) => /[ء-ي]{3}/.test(l) && !/^(authinf|ndata|Lng)\b/.test(l)).map((l) => l.replace(/^[A-Za-z_]+\s*:\s*/, ""));
  const body = (end >= 0 ? raw.slice(end + 17) : raw).replace(/PageV\d+P\d+|ms\d+|~~|###? ?\|*/g, " ").replace(/\s+/g, " ").trim().slice(0, 1200);
  return (head.join(" \n") + " \n" + body).slice(0, max);
}

export function recordTasks() {
  const versions = JSON.parse(readFileSync(ROOT + "/sources/versions.json", "utf8")) as Record<string, any[]>;
  const cacheDirs = readdirSync(ROOT + "/cache", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => ROOT + "/cache/" + d.name);
  const findFile = (name: string) => { for (const d of cacheDirs) for (const f of readdirSync(d)) if (f.startsWith(name + "-ara") || f === name) return d + "/" + f; return null; };
  const tasks: any[] = [];
  for (const [work, list] of Object.entries(versions)) {
    const cands: any[] = [];
    const base = findFile(work);
    if (base) cands.push({ source: { title: "النص المعتمد في الموقع", ref: "version/" + work }, text: openingOf(readFileSync(base, "utf8")) });
    for (const v of list) {
      const p = ROOT + "/cache/versions/" + v.file;
      if (existsSync(p)) cands.push({ source: { title: "نسخة " + v.version.split(".").pop(), ref: "version/" + v.version }, text: openingOf(readFileSync(p, "utf8")) });
    }
    if (!cands.length) continue;
    chunked(cands, 4).forEach((chunk, k) => tasks.push({
      id: idOf("record", work, k), section: "record", price: 2,
      unit: { id: "work/" + work, title: work },
      candidates: chunk.map((c, i) => ({ id: "c" + (i + 1), ...c })),
    }));
  }
  return tasks;
}

// ---- titlepage («سجل الطبعة» of a scanned print): small tasks, straight to SQL (no packs).
export async function titlePageSql() {
  const { titlePageTask } = await import("../packages/core/src/titlepage.ts");
  const { items } = JSON.parse(readFileSync(ROOT + "/scans/items.json", "utf8"));
  const q = (v: string) => "'" + v.replace(/'/g, "''") + "'";
  const lines = (items as any[]).map((it) => { const { price, ...t } = titlePageTask(it); return `INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (${q(t.id)}, 'titlepage', ${q(JSON.stringify(t))}, ${price}, 'archive.org page images');`; });
  writeFileSync(ROOT + "/cache/titlepage-tasks.sql", lines.join("\n") + "\n");
  console.log("titlepage:", lines.length, "tasks → data/cache/titlepage-tasks.sql");
}

function write(name: string, tasks: any[], version: string) {
  mkdirSync(ROOT + "/across", { recursive: true });
  writeFileSync(`${ROOT}/across/${name}-tasks.json`, JSON.stringify({ data_version: version, tasks }, null, 1));
  const units = new Set(tasks.map((t) => t.unit.id)).size, cands = tasks.reduce((n, t) => n + t.candidates.length, 0);
  console.log(`${name}: ${tasks.length} tasks, ${units} units, ${cands} candidates`);
}

if (import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()!)) {
  const what = process.argv[2];
  if (what === "occasion") write("occasion", occasionTasks(), "occasion-1");
  else if (what === "quotedby") write("quotedby", quotedbyTasks(), "quotedby-1");
  else if (what === "difev") write("difev", await difevTasks(), "difev-1");
  else if (what === "record") write("record", recordTasks(), "record-1");
  else if (what === "titlepage") await titlePageSql();
  else { console.error("usage: node tools/link-tasks.ts occasion | quotedby | difev | record"); process.exit(1); }
}
