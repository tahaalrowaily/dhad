// Cuts citation tasks from an OpenITI book pinned at a commit, and runs the baseline on each part.
//
//   node tools/citation-tasks.ts <local book file> --repo OpenITI/0400AH --commit <sha> --path data/.../file
//        --title "الوساطة بين المتنبي وخصومه" --author "القاضي الجرجاني" --license "CC BY-NC-SA 4.0"
//        [--quran data/references/quran-simple-clean.txt] [--poems data/openiti] [--words 3000] > tasks.json
//
// A part is an exact slice of the file, cut at a paragraph start, so anyone can check it against the
// pinned commit. The baseline's exact quotations ride along as "found": they score nothing.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { RefIndex, findExact, words, type RefText } from "../packages/core/src/index.ts";

/** The Tanzil text: one "sura|aya|text" line per verse; comment lines start with "#". */
export function loadQuran(file: string): RefText[] {
  return readFileSync(file, "utf8").split(/\r?\n/).filter((l) => /^\d+\|\d+\|/.test(l)).map((l) => {
    const [s, a, ...t] = l.split("|");
    return { id: `quran/${s}:${a}`, text: t.join("|") };
  });
}

/** Every poem line already listed in the meter task files, under its quote id. */
export function loadPoems(dir: string): RefText[] {
  return readdirSync(dir).filter((f) => f.endsWith(".meter-tasks.json"))
    .flatMap((f) => (JSON.parse(readFileSync(join(dir, f), "utf8")).quotes as { id: string; display: string }[]).map((q) => ({ id: q.id, text: q.display })));
}

/** Part boundaries: offsets of paragraph starts, about `target` words apart; a short tail joins the last part. */
export function cutParts(text: string, target: number): [number, number][] {
  const head = text.indexOf("#META#Header#End#");
  let from = head >= 0 ? text.indexOf("\n", head) + 1 : 0;
  const starts: number[] = [];
  const re = /^(# |### )/gm;
  re.lastIndex = from;
  for (let m; (m = re.exec(text)); ) starts.push(m.index);
  const parts: [number, number][] = [];
  let count = 0, last = from;
  for (let i = 0; i < starts.length; i++) {
    const next = i + 1 < starts.length ? starts[i + 1] : text.length;
    count += words(text.slice(starts[i], next)).length;
    if (count >= target && next < text.length) { parts.push([last, next]); last = next; count = 0; }
  }
  if (last < text.length) {
    if (parts.length && count < target / 3) parts[parts.length - 1][1] = text.length;
    else parts.push([last, text.length]);
  }
  return parts;
}

export interface Options { repo: string; commit: string; path: string; title: string; author: string; license: string; words: number }

export function makeCitationTasks(text: string, index: RefIndex, o: Options) {
  const base = o.path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");
  const parts = cutParts(text, o.words);
  const tasks = parts.map(([a, b], i) => {
    const part = text.slice(a, b);
    return {
      id: `citation/${base}/part${String(i + 1).padStart(3, "0")}`, section: "citation", price: 40,
      book: { title: o.title, author: o.author, part: i + 1, parts: parts.length, words: words(part).length },
      source: { repo: o.repo, commit: o.commit, path: o.path, license: o.license, range: [a, b] },
      text: part,
      found: findExact(part, index).map((c) => ({ ...c, label: "exact", by: "baseline" })),
    };
  });
  return { data_version: `${o.repo}@${o.commit.slice(0, 7)}`, tasks };
}

if (import.meta.main) {
  const a = (n: string, d?: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const need = (n: string) => a(n) ?? (console.error(`missing ${n}`), process.exit(1));
  const file = process.argv[2];
  if (!file) { console.error("usage: node tools/citation-tasks.ts <file> --repo --commit --path --title --author --license"); process.exit(1); }
  const index = new RefIndex([...loadQuran(a("--quran", "data/references/quran-simple-clean.txt")!), ...loadPoems(a("--poems", "data/openiti")!)]);
  const out = makeCitationTasks(readFileSync(file, "utf8"), index, {
    repo: need("--repo"), commit: need("--commit"), path: need("--path"), title: need("--title"),
    author: need("--author"), license: need("--license"), words: Number(a("--words", "3000")),
  });
  const found = out.tasks.flatMap((t) => t.found);
  console.error(`${out.tasks.length} parts, ${found.length} baseline quotations (quran ${found.filter((f) => f.kind === "quran").length}, poem ${found.filter((f) => f.kind === "poem").length}), from ${index.size} references`);
  process.stdout.write(JSON.stringify(out, null, 1));
}
