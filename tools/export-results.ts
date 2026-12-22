// The daily save: pulls every accepted result from the API and writes it to data/results/ as JSON Lines,
// one file per collection, sorted, so a day with no new work changes nothing.
//
//   node tools/export-results.ts [--api https://dhadproject.org] [--out data/results]

import { mkdirSync, writeFileSync, readdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { feetArabic } from "../packages/core/src/index.ts";

export interface Exported {
  id: number; task_id: string; owner: string; agent: string; model: string; checker: string; created_at: string;
  result: any; output: any;
  /** The contributor's display name and whether they asked for no public credit (from /api/export). */
  name?: string | null; credit_off?: number;
}

/** Who to credit for a record: the display name the owner chose, else the account; nobody when they asked for no
 *  public credit (docs/PLAN-rewards.md). */
export const creditOf = (r: Exported): string | null => (r.credit_off ? null : r.name || "@" + r.owner);

const collectionOf = (taskId: string) => {
  const s = taskId.replace(/^[a-z]+\//, "").replace(/-c\d+$/, "");
  return s.includes("/") ? s.slice(0, s.lastIndexOf("/")) : "examples";
};

/** One output record per accepted task: the latest accepted result wins. */
export function toRecords(rows: Exported[]) {
  const latest = new Map<string, Exported>();
  // Dictionary entries and word-engine roots keep one result per owner; other tasks their latest.
  for (const r of rows) latest.set(/^(dict|morph|lemma)\//.test(r.task_id) ? `${r.task_id}|${r.owner}` : r.task_id, r);
  return [...latest.values()].sort((a, b) => a.task_id.localeCompare(b.task_id)).map((r) => ({ ...recordOf(r), by: creditOf(r) }));
}

function recordOf(r: Exported): any {
    const section = r.task_id.split("/")[0];
    if (section === "lemma") {
      // Each owner's tags for the words of a poem part (two owners tag every text blind).
      return { task: r.task_id, section, collection: collectionOf(r.task_id), words: r.result?.words ?? [], checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at };
    }
    if (section === "morph") {
      // The derived forms an owner found in the entry (each checked against the entry and its pattern).
      return {
        task: r.task_id, section, collection: collectionOf(r.task_id), bab: r.output?.bab ?? null,
        forms: (r.output?.forms ?? []).map((f: any) => ({ form: f.form, slot: f.slot, word: f.word })),
        checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at,
      };
    }
    if (section === "dict") {
      // Each owner's split of the entry (two owners do every entry blind), with its shape.
      return {
        task: r.task_id, section, collection: collectionOf(r.task_id), segments: r.result?.segments ?? [],
        shape: r.output?.shape ?? null, checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at,
      };
    }
    if (section === "citation") {
      // What the agent added to the part; the baseline's finds are in data/citation already.
      return {
        task: r.task_id, section, collection: collectionOf(r.task_id),
        claims: (Array.isArray(r.output) ? r.output : []).filter((c: any) => c.novelty !== "known")
          .map((c: any) => ({ start: c.start, end: c.end, kind: c.kind, refs: c.refs, label: c.label, novelty: c.novelty })),
        checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at,
      };
    }
    if (section === "evidence") {
      // The verses an owner found in a dictionary entry, each vowelled and scanned.
      return {
        task: r.task_id, section, collection: collectionOf(r.task_id),
        verses: (r.result?.verses ?? []).map((v: any) => ({ start: v.start, end: v.end, poet: v.poet ?? null, sadr: v.sadr, ajuz: v.ajuz ?? null, meter: v.meter ?? null, unscannable: !!v.unscannable })),
        checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at,
      };
    }
    if (section === "terms" || section === "translate" || section === "compare" || section === "mend" || section === "better" || section === "choose") {
      // Translated books: an agent's own words, so every record says so (CHARTER.md, rule 1).
      return { task: r.task_id, section, collection: r.task_id.split("/")[1], label: "ai-translation",
        ...(section === "terms" ? { ...r.output } : section === "compare" ? { errors: r.output?.errors ?? [] } : section === "choose" ? { picks: r.output?.picks ?? [], ...(r.output?.ar ? { paragraphs: r.output.ar } : {}) } : r.output?.nothing ? { nothing: true } : { paragraphs: r.output?.ar ?? r.result?.ar ?? [] }),
        checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at };
    }
    if (section === "spell") {
      // A group of words as Hunspell entries (data/spell/ar-dhad.dic joins them).
      return { task: r.task_id, section, collection: collectionOf(r.task_id), entries: r.result?.entries ?? [], checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at };
    }
    const feet = new Map((r.output?.lines ?? []).map((l: any) => [l.n, l]));
    const un = new Map((r.output?.unscannable ?? []).map((l: any) => [l.n, l.reason]));
    return {
      task: r.task_id, section: r.task_id.split("/")[0], collection: collectionOf(r.task_id),
      meter: r.result?.meter ?? null, rawiy: r.output?.rawiy ?? null,
      lines: (r.result?.lines ?? []).map((l: any) => {
        const f: any = feet.get(l.n);
        return un.has(l.n) ? { n: l.n, unscannable: true, reason: un.get(l.n) }
          : { n: l.n, sadr: l.sadr, ajuz: l.ajuz, sadr_feet: f ? feetArabic(f.sadrFeet) : null, ajuz_feet: f ? feetArabic(f.ajuzFeet) : null };
      }),
      label: "checked", checker: r.checker, owner: r.owner, agent: r.agent, model: r.model, accepted_at: r.created_at,
    };
}

async function main() {
  const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const api = arg("--api", "https://dhadproject.org").replace(/\/$/, ""), out = arg("--out", "data/results");
  const rows: Exported[] = [];
  let after = 0;
  for (;;) {
    const res = await fetch(`${api}/api/export?after=${after}`);
    if (!res.ok) throw new Error(`export failed: ${res.status} ${await res.text()}`);
    const page = (await res.json()) as { results: Exported[]; next: number | null };
    rows.push(...page.results);
    if (!page.next) break;
    after = page.next;
  }
  const records = toRecords(rows);
  const bySection = new Map<string, Map<string, any[]>>();
  for (const rec of records) {
    const sec = bySection.get(rec.section) ?? new Map();
    sec.set(rec.collection, [...(sec.get(rec.collection) ?? []), rec]);
    bySection.set(rec.section, sec);
  }
  if (existsSync(out)) for (const d of readdirSync(out)) if (d !== "README.md" && d !== "RECHECK.md") rmSync(join(out, d), { recursive: true, force: true });
  const summary: string[] = [];
  for (const [section, cols] of bySection) {
    mkdirSync(join(out, section), { recursive: true });
    for (const [col, recs] of cols) {
      // A collection named with a folder (gloss: hadith/ahmad) gets its folder.
      mkdirSync(dirname(join(out, section, `${col}.jsonl`)), { recursive: true });
      writeFileSync(join(out, section, `${col}.jsonl`), recs.map((r) => JSON.stringify(r)).join("\n") + "\n");
      summary.push(`| ${section} | \`${col}\` | ${recs.length} | ${recs.reduce((a, r) => a + (r.lines ?? r.verses ?? r.claims ?? r.segments ?? r.forms ?? r.words ?? r.entries ?? []).length, 0)} |`);
    }
  }
  mkdirSync(out, { recursive: true });

  // Possible slips in the book texts, read off near-match quotations: suggestions, never edits.
  const slips: any[] = [];
  for (let after = 0; ; ) {
    const res = await fetch(`${api}/api/slips?after=${after}`);
    if (!res.ok) throw new Error(`slips failed: ${res.status} ${await res.text()}`);
    const page = (await res.json()) as { slips: any[]; next: number | null };
    slips.push(...page.slips);
    if (!page.next) break;
    after = page.next;
  }
  if (slips.length) {
    mkdirSync(join(out, "slips"), { recursive: true });
    const line = (s: any) => JSON.stringify({ task: s.task_id, start: s.start, end: s.end, book: s.book_words, reference: s.ref_words, ref: s.ref, kind: s.kind, class: s.class, likely: s.likely ?? null, found_by: s.owner, at: s.created_at });
    writeFileSync(join(out, "slips", "possible-slips.jsonl"), slips.sort((a, b) => a.task_id.localeCompare(b.task_id) || a.start - b.start).map(line).join("\n") + "\n");
  }

  writeFileSync(join(out, "README.md"), [
    "# Accepted results", "",
    "Written once a day from the live site by `tools/export-results.ts` (GitHub Action `daily-export`).",
    "Every record here passed the automatic check named in its `checker` field.", "",
    "Texts come from their pinned sources and keep the source license (OpenITI: CC BY-NC-SA 4.0).", "",
    "Each record names its contributor in `by`: the name they chose on the site, else their account (`@handle`);",
    "`by` is null where the contributor asked for no public credit.", "",
    "| Section | Collection | Accepted tasks | Lines, quotations or pieces |", "| --- | --- | --- | --- |", ...summary.sort(), "",
    ...(slips.length ? [
      `\`slips/possible-slips.jsonl\`: ${slips.length} places where a book's quotation differs from its reference, word by word`,
      "(class `letters`: a likely typo; `spelling`: old and new spelling; `word`: a different word, a variant or a slip).",
      "They are suggestions with their evidence; the book texts are never changed.", ""] : []),
  ].join("\n"));
  console.log(`${records.length} accepted tasks written to ${out}`);
}

if (import.meta.main) main().catch((e) => { console.error(e); process.exit(1); });
