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
import { toStandard } from "./verse-layouts.ts";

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

export interface Poem { lines: Line[]; meterHint: string }

/**
 * Split an OpenITI text into poems. Two verse layouts are read:
 *   "# first half %~% second half"            (the mARkdown standard)
 *   "# % first half % % second half % 12"     (older diwans; the number is the line number)
 * A line "# البحر : وافر تام" opens a poem and names its meter, kept as a hint for agents.
 * A "### |" header or a prose paragraph closes the current poem.
 */
/**
 * A verse line that runs on into the next "~~" line: a standard line ending in "%~%", or a
 * percent-layout line whose second half is missing or that stops before its closing "%".
 */
function unfinished(t: string): boolean {
  const s = t.replace(/PageV\d+P\d+/g, "").trim();
  if (/%~%$/.test(s)) return true;
  if (s.includes("%~%") || !s.includes("%") || s.includes("البحر")) return false;
  return !/%\s*[\d٠-٩]*$/.test(s) || s.split("%").map(cleanHalf).filter(Boolean).length < 2;
}

export function parsePoems(text: string): Poem[] {
  const body = text.includes("#META#Header#End#") ? text.split("#META#Header#End#")[1] : text;
  const poems: Poem[] = [];
  let cur: Line[] = [], hint = "";
  const end = () => { if (cur.length) poems.push({ lines: cur, meterHint: hint }); cur = []; hint = ""; };
  const rows = body.split(/\r?\n/);
  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    if (raw.startsWith("###")) { end(); continue; }
    if (!raw.startsWith("# ") && !raw.startsWith("~~")) continue;
    let t = raw.slice(2);
    // "~~" continues an unfinished line; a "~~" after a finished line is read as its own content.
    while (i + 1 < rows.length && rows[i + 1].startsWith("~~") && unfinished(t)) t += " " + rows[++i].slice(2);
    t = t.replace(/PageV\d+P\d+/g, " ").trim();
    const meter = t.match(/^البحر\s*:\s*(.*)$/);
    if (meter) { end(); const h = meter[1].replace(/[\d٠-٩\s]+$/, "").trim(); hint = h === "-" ? "" : h; continue; }
    // A page break can glue the next poem's meter heading to the end of a verse line.
    let nextHint: string | null = null;
    const glued = t.match(/^(.*%)\s*البحر\s*:?\s*(.*)$/);
    if (glued && !glued[2].includes("%")) {
      t = glued[1];
      const h = glued[2].replace(/[\d٠-٩\s]+$/, "").trim();
      nextHint = h === "-" ? "" : h;
    }
    const closePoem = () => { if (nextHint !== null) { end(); hint = nextHint; } };
    let halves: string[];
    // Some al-Shamela editions glue the next verse on in brackets, with a blessing in it: «… ( أبوك … * … )».
    // Where one verse ends is then a guess, so the line is left out.
    if (t.includes("%~%") && /\(.*\*/.test(t)) { closePoem(); continue; }
    if (t.includes("%~%")) halves = t.split("%~%").map(cleanHalf);
    else if (t.includes("%")) halves = t.split("%").map(cleanHalf).filter(Boolean);
    else { if (cur.length) end(); continue; }
    const [sadr, ajuz] = halves;
    if (halves.length === 2 && sadr && ajuz && ARABIC_ONLY.test(sadr) && ARABIC_ONLY.test(ajuz) && sadr.split(" ").length >= 2 && ajuz.split(" ").length >= 2) {
      cur.push({ n: cur.length + 1, sadr, ajuz });
    }
    closePoem();
  }
  end();
  return poems;
}

export function makeTasks(text: string, o: Options) {
  const base = o.path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");
  const tasks: unknown[] = [], quotes: unknown[] = [];
  parsePoems(text).forEach(({ lines: poem, meterHint }, pi) => {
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
        poem: { title: `${o.title}، القصيدة ${pi + 1}`, poet: o.poet, opening: poem[0].sadr,
          ...(meterHint ? { source_meter_hint: meterHint } : {}) }, // the edition's label; a hint, not an answer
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
  if (!file) { console.error("usage: node tools/openiti-meter-tasks.ts <file> --repo --commit --path --poet --title --license [--chunk 10] [--layout halves|sep]"); process.exit(1); }
  const out = makeTasks(toStandard(readFileSync(file, "utf8"), a("--layout", "standard")!), {
    repo: need("--repo"), commit: need("--commit"), path: need("--path"), poet: need("--poet"),
    title: need("--title"), license: need("--license"), chunk: Number(a("--chunk", "10")),
  });
  console.error(`${out.tasks.length} tasks, ${out.quotes.length} lines, ${duplicateCount(out.quotes as any)} repeated lines`);
  process.stdout.write(JSON.stringify(out, null, 1));
}
