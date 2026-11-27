// Cuts meter tasks from an OpenITI diwan (mARkdown format) pinned at a commit.
//
//   node tools/openiti-meter-tasks.ts <local file> --repo OpenITI/0375AH --commit <sha>
//        --path data/.../file --poet "المتنبي" --title "ديوان المتنبي" --license "CC BY-NC-SA 4.0"
//        [--chunk 10] > tasks.json
//
// OpenITI marks a line of poetry as a paragraph ("# ") whose two halves are joined by "%~%".
// A run of such lines is one poem; any other paragraph or header ends it. Long poems are cut
// into chunks so one task stays small. Lines that are not clean Arabic are skipped, not fixed.

import { readFileSync } from "node:fs";
import { matchKey } from "../packages/core/src/index.ts";

export interface Line { n: number; sadr: string; ajuz: string }
export interface Options { repo: string; commit: string; path: string; poet: string; title: string; license: string; chunk: number }

/** Keep Arabic letters, marks and spaces; drop page markers, milestones, digits and tags. */
export function cleanHalf(s: string): string {
  return s
    .replace(/PageV\d+P\d+/g, " ")
    .replace(/\bms\d+\b/g, " ")
    .replace(/[~@#|*%\[\](){}«»"'.,،؛:!?؟\-–—_0-9٠-٩]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ARABIC_ONLY = /^[ء-يً-ٰٟٱ ]+$/;

/** Split an OpenITI text into poems: arrays of clean lines. */
export function parsePoems(text: string): Line[][] {
  const body = text.includes("#META#Header#End#") ? text.split("#META#Header#End#")[1] : text;
  // Paragraphs start with "# "; "~~" continues the previous paragraph on a new line.
  const paras: string[] = [];
  for (const raw of body.split(/\r?\n/)) {
    if (raw.startsWith("~~")) { if (paras.length) paras[paras.length - 1] += " " + raw.slice(2); }
    else if (raw.startsWith("#")) paras.push(raw);
    else if (raw.trim() && paras.length) paras[paras.length - 1] += " " + raw;
  }
  const poems: Line[][] = [];
  let cur: Line[] = [];
  const end = () => { if (cur.length) poems.push(cur); cur = []; };
  for (const p of paras) {
    const isVerse = p.startsWith("# ") && p.includes("%~%");
    if (!isVerse) { end(); continue; }
    const [a, b] = p.slice(2).split("%~%");
    const sadr = cleanHalf(a ?? ""), ajuz = cleanHalf(b ?? "");
    if (!sadr || !ajuz || !ARABIC_ONLY.test(sadr) || !ARABIC_ONLY.test(ajuz) || sadr.split(" ").length < 2 || ajuz.split(" ").length < 2) continue;
    cur.push({ n: cur.length + 1, sadr, ajuz });
  }
  end();
  return poems;
}

export function makeTasks(text: string, o: Options) {
  const base = o.path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");
  const tasks: unknown[] = [], quotes: unknown[] = [];
  parsePoems(text).forEach((poem, pi) => {
    const pid = `${base}/p${String(pi + 1).padStart(4, "0")}`;
    for (const l of poem) {
      quotes.push({ id: `poem/${pid}#${l.n}`, kind: "poem", display: `${l.sadr} … ${l.ajuz}`,
        source: `${o.title}، ${o.poet} (OpenITI ${base}، ${o.license})`, label: "listed" });
    }
    for (let i = 0; i < poem.length; i += o.chunk) {
      const part = poem.slice(i, i + o.chunk);
      const suffix = poem.length > o.chunk ? `-c${i / o.chunk + 1}` : "";
      tasks.push({
        id: `meter/${pid}${suffix}`, section: "meter", price: Math.max(4, part.length * 2),
        poem: { title: `${o.title}، القصيدة ${pi + 1}`, poet: o.poet, opening: poem[0].sadr },
        source: { repo: o.repo, commit: o.commit, path: o.path, license: o.license },
        lines: part,
      });
    }
  });
  return { data_version: `${o.repo}@${o.commit.slice(0, 7)}`, tasks, quotes };
}

/** Lines repeated in the same diwan (copy slips) would make quote lookups ambiguous. */
export function duplicateCount(quotes: { display: string }[]): number {
  const seen = new Set<string>(); let d = 0;
  for (const q of quotes) { const k = matchKey(q.display); if (seen.has(k)) d++; seen.add(k); }
  return d;
}

if (import.meta.main) {
  const a = (n: string, d?: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const file = process.argv[2];
  const need = (n: string) => a(n) ?? (console.error(`missing ${n}`), process.exit(1));
  if (!file) { console.error("usage: node tools/openiti-meter-tasks.ts <file> --repo --commit --path --poet --title --license [--chunk 10]"); process.exit(1); }
  const out = makeTasks(readFileSync(file, "utf8"), {
    repo: need("--repo"), commit: need("--commit"), path: need("--path"), poet: need("--poet"),
    title: need("--title"), license: need("--license"), chunk: Number(a("--chunk", "10")),
  });
  console.error(`${out.tasks.length} tasks, ${out.quotes.length} lines, ${duplicateCount(out.quotes as any)} repeated lines`);
  process.stdout.write(JSON.stringify(out, null, 1));
}
