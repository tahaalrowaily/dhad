// Cuts dictionary-entry tasks from an OpenITI dictionary pinned at a commit, one root per task (long
// entries in parts), and writes them in files of 1,000 tasks.
//
//   node tools/dictionary-tasks.ts <file> --dict lisan|mukhtar|maqayis --repo OpenITI/0725AH --commit <sha>
//        --path data/.../file --title "لسان العرب" --author "ابن منظور" --out data/dictionaries/<name>
//
// Where each dictionary marks a root:
//   lisan    a line holding only the root («# بثأ»), the entry following it («# ] بثأ : …»)
//   mukhtar  a paragraph opening with the root's letters spaced («# أ ب د الأبد الدهر …»)
//   maqayis  the root in brackets inside the running text («( أخ ) وأما الهمزة والخاء …»)
//   heading  a heading line with only the root (see HEADING below)
//   muhkam   the root's letters named in words, and «مقلوبه: (ك ع ز)» for its other orders
//   qamus    no root marks: chapter (last letter), section (first letter) and headword (tools/qamus.ts)

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { entryText } from "../packages/core/src/index.ts";
import { findQamusEntries } from "./qamus.ts";

export type DictKind = "lisan" | "mukhtar" | "maqayis" | "qamus" | "heading" | "muhkam";
export interface Entry { root: string; start: number; end: number }

const L = "\\u0621-\\u064A";
const MARKERS: Record<Exclude<DictKind, "qamus" | "heading" | "muhkam">, RegExp> = {
  lisan: new RegExp(`^# ([${L}]{2,6})[ \\t]*$`, "gm"),
  mukhtar: new RegExp(`^# ((?:[${L}] ){1,4}[${L}])(?= |$)`, "gm"),
  maqayis: new RegExp(`\\( ([${L}]{2,5}) \\)`, "g"),
};

// Words the editions put in brackets that are not roots («فارغة»: an empty page).
const NOT_ROOTS = new Set(["فارغة", "مكرر", "كذا"]);

// heading: a heading line holding only the root, plain, spaced or bracketed («### | أب د», «### | [نفأ]»,
// «### | (ء ب ر)»), as al-Jawhari, al-Zamakhshari, al-Fayyumi, Ibn Durayd and al-Zabidi are marked in
// OpenITI. Any other heading («### | [كتاب الألف]») is a chapter title and ends the entry before it.
// Spaced roots come in groups of one or two letters (al-Zamakhshari writes «أب د»), so a short chapter title
// («باب ما») is not taken for one.
const HEADING = new RegExp(`^### \\| [\\[(]?((?:[${L}]{1,2} ){1,4}[${L}]{1,2}|[${L}]{2,6})[\\])]?(?: ms\\d+)?[ \\t]*$`);
const NOT_HEADWORDS = new Set(["مقدمة", "تمهيد", "خاتمة", "فصل", "باب", "كتاب", "تنبيه", "فائدة", "تذييل", "تكملة", "المقدمة", "الخاتمة", "تتمة"]);

// muhkam: Ibn Sida names a root's letters in words («### | العين والكاف والزاي») and gives each other
// order of them as «### | مقلوبه: (ك ع ز)».
const LETTER_NAMES: Record<string, string> = {
  "الهمزة": "ء", "الألف": "ا", "الباء": "ب", "التاء": "ت", "الثاء": "ث", "الجيم": "ج", "الحاء": "ح", "الخاء": "خ", "الدال": "د",
  "الذال": "ذ", "الراء": "ر", "الزاي": "ز", "السين": "س", "الشين": "ش", "الصاد": "ص", "الضاد": "ض", "الطاء": "ط", "الظاء": "ظ",
  "العين": "ع", "الغين": "غ", "الفاء": "ف", "القاف": "ق", "الكاف": "ك", "اللام": "ل", "الميم": "م", "النون": "ن", "الهاء": "ه",
  "الواو": "و", "الياء": "ي",
};
const INVERTED = new RegExp(`^### \\| مقلوبه:? ?\\(((?:[${L}] ){1,4}[${L}])\\)`);
function muhkamRoot(line: string): string | null {
  const inv = INVERTED.exec(line);
  if (inv) return inv[1];
  const words = line.replace(/^### \| /, "").trim().split(/ و(?=ال)/);
  if (words.length < 2 || words.length > 5) return null;
  const letters = words.map((w) => LETTER_NAMES[w.trim()]);
  return letters.every(Boolean) ? letters.join("") : null;
}

function findHeadingEntries(text: string, from: number, muhkam = false): Entry[] {
  const lines = [...text.slice(from).matchAll(/^### \|.*$/gm)].map((m) => ({ at: from + m.index!, line: m[0] }));
  const out: Entry[] = [];
  lines.forEach((h, i) => {
    const mk = muhkam ? muhkamRoot(h.line) : null;
    const m = mk ? [h.line, mk] : HEADING.exec(h.line);
    if (!m) return;
    const root = m[1].replace(/ /g, "").replace(/ء/g, "أ");
    // Roots have two to five letters; a longer heading or one with the article is a word list's title.
    if (NOT_ROOTS.has(root) || NOT_HEADWORDS.has(root) || root.length > 5 || (root.startsWith("ال") && root.length > 3)) return;
    // The entry starts after its heading line: the root is the task's own field, so agents split only the text.
    out.push({ root, start: h.at + h.line.length + 1, end: i + 1 < lines.length ? lines[i + 1].at : text.length });
  });
  return out;
}

/** The entries of a dictionary: each root marker to the next (a numbered chapter heading also ends an entry). */
export function findEntries(text: string, kind: DictKind): Entry[] {
  const head = text.indexOf("#META#Header#End#");
  const from = head >= 0 ? text.indexOf("\n", head) + 1 : 0;
  if (kind === "heading" || kind === "muhkam") return findHeadingEntries(text, from, kind === "muhkam");
  const re = new RegExp(MARKERS[kind as Exclude<DictKind, "qamus" | "heading" | "muhkam">].source, MARKERS[kind as Exclude<DictKind, "qamus" | "heading" | "muhkam">].flags);
  re.lastIndex = from;
  const marks: { at: number; root: string }[] = [];
  for (let m; (m = re.exec(text)); ) if (!NOT_ROOTS.has(m[1])) marks.push({ at: m.index, root: m[1].replace(/ /g, "") });
  // Chapter headings («# | باب …») and, in al-Razi, cross-references («# آخية في أ خ ا») close an entry.
  const stops: number[] = [];
  for (const m of text.slice(from).matchAll(new RegExp(`^# (\\| \\d+ |\\S+ في (?:[${L}] ){1,4}[${L}]\\s*$)`, "gm"))) stops.push(from + m.index!);
  stops.sort((a, b) => a - b);
  return marks.map((m, i) => {
    let end = i + 1 < marks.length ? marks[i + 1].at : text.length;
    const stop = stops.find((s) => s > m.at && s < end);
    if (stop !== undefined) end = stop;
    return { root: m.root, start: m.at, end };
  });
}

/**
 * Long entries are read in parts of even length, none over `max` characters. Each cut is made at the
 * best break near the even point: a line break, else the end of a sentence (« . »), else a comma
 * (« ، »), else a space. The break itself (one space or line break) is dropped, so the parts joined by
 * single spaces give the entry back. A heading is never left on its own.
 */
export function splitEntry(text: string, max = 10000): string[] {
  if (text.length <= max) return [text];
  const parts: string[] = [];
  let rest = text;
  for (let n = Math.ceil(text.length / max); n > 1 && rest.length > max; n = Math.ceil(rest.length / max)) {
    const aim = Math.ceil(rest.length / n), lo = Math.floor(aim * 0.75), hi = Math.min(max, Math.ceil(aim * 1.25));
    let cut = -1;
    // Each break as [pattern, offset of the character to drop]; the first kind found in range wins,
    // taking the one nearest the even point.
    for (const [re, drop] of [[/\n/g, 0], [/ \. /g, 2], [/ ، /g, 2], [/ /g, 0]] as [RegExp, number][]) {
      let best = -1;
      for (const m of rest.slice(0, hi + 1).matchAll(re)) {
        const at = m.index! + drop;
        if (at >= lo && at <= hi && (best < 0 || Math.abs(at - aim) < Math.abs(best - aim))) best = at;
      }
      if (best >= 0) { cut = best; break; }
    }
    if (cut < 0) { parts.push(rest.slice(0, max)); rest = rest.slice(max); continue; } // no space at all: a plain cut
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut + 1);
  }
  parts.push(rest);
  return parts;
}

export interface Options { kind: DictKind; repo: string; commit: string; path: string; title: string; author: string; license: string }

export function makeDictionaryTasks(text: string, o: Options) {
  const base = o.path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");
  const tasks: any[] = [];
  // al-Qamus marks no roots; its reader works them out from chapter, section and headword.
  (o.kind === "qamus" ? findQamusEntries(text) : findEntries(text, o.kind)).forEach((e, i) => {
    const clean = entryText(text.slice(e.start, e.end));
    if (clean.replace(/\s/g, "").length < 6) return; // a bare heading with nothing under it
    const parts = splitEntry(clean);
    parts.forEach((p, k) => {
      const words = p.split(/\s+/).length;
      tasks.push({
        id: `dict/${base}/e${String(i + 1).padStart(5, "0")}${parts.length > 1 ? `-p${k + 1}` : ""}`,
        section: "dictionary", price: Math.min(40, 2 + Math.ceil(words / 80)),
        // al-Qamus roots are worked out with hamza as ء; they are written with أ, as the dictionaries print them.
        dictionary: { title: o.title, author: o.author }, root: o.kind === "qamus" ? e.root.replace(/ء/g, "أ") : e.root, ...(o.kind === "qamus" ? { root_from: "headword" } : {}),
        ...(parts.length > 1 ? { part: k + 1, parts: parts.length } : {}),
        source: { repo: o.repo, commit: o.commit, path: o.path, license: o.license, range: [e.start, e.end] },
        text: p,
      });
    });
  });
  return { data_version: `${o.repo}@${o.commit.slice(0, 7)}`, base, tasks };
}

if (import.meta.main) {
  const a = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  const need = (n: string) => a(n) ?? (console.error(`missing ${n}`), process.exit(1));
  const file = process.argv[2];
  const out = makeDictionaryTasks(readFileSync(file, "utf8"), {
    kind: need("--dict") as DictKind, repo: need("--repo"), commit: need("--commit"), path: need("--path"),
    title: need("--title"), author: need("--author"), license: a("--license") ?? "CC BY-NC-SA 4.0",
  });
  const dir = need("--out");
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < out.tasks.length; i += 1000) {
    writeFileSync(join(dir, `tasks-${String(i / 1000 + 1).padStart(2, "0")}.json`), JSON.stringify({ data_version: out.data_version, tasks: out.tasks.slice(i, i + 1000) }, null, 1));
  }
  const roots = new Set(out.tasks.map((t) => t.id.replace(/-p\d+$/, ""))).size;
  console.error(`${out.base}: ${roots} entries, ${out.tasks.length} tasks, ${out.tasks.reduce((s, t) => s + t.text.length, 0)} characters`);
}
