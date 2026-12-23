// What the volunteers' AIs say is wrong, in one file: work a checker refused though it seems right (GET
// /api/checker-reports), and places where a book's text may be wrong (GET /api/text-issues). Written every day to
// data/results/REPORTS.md (.github/workflows/checker-reports.yml). Until 2026-12-23 each was a GitHub issue of its own,
// assigned to the maintainer: an email for every rare word.
//   node tools/reports.ts [--out data/results/REPORTS.md]
//   node tools/reports.ts --only-checkers        without the book places (they take a minute: the texts come from packs)
// To answer one: tools/checker-reports.ts (list, decline) and tools/text-issues.ts (list, reopen, settle).
import { writeFileSync } from "node:fs";

const SITE = process.env.SITE_URL ?? "https://dhadproject.org";
/** A pack of texts may be out of reach for a minute (GitHub's 429): the whole list or none, never a part of it. */
export async function get(path: string): Promise<any> {
  const ask = () => fetch(SITE + path, { headers: { "user-agent": "dhad-tools" } });
  let r = await ask();
  for (const wait of [15, 45, 90]) {
    if (r.status !== 429 && r.status < 500) break;
    console.log(`${path}: ${r.status}, again in ${wait} s`);
    await new Promise((done) => setTimeout(done, wait * 1000));
    r = await ask();
  }
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r.json();
}

interface Report { id: number; task_id: string; owner: string; checker: string; reason: string | null; note: string; evidence?: string | null; status: string; created_at: string }
interface Place { kind: string; where?: string; text?: string; what?: string; reading?: string; readings?: { sadr?: string; ajuz?: string }[] }
interface Text { task: string; page: string; title?: string; poet?: string; sacred?: boolean; owners: string[]; at: string; places: Place[] }

export const MOST = 400;
const cell = (s: unknown) => String(s ?? "").replace(/\r?\n/g, " ").replace(/\|/g, "\\|").replace(/@(?=\w)/g, "@\u200B").trim().slice(0, 400);
const KIND: Record<string, string> = { line: "no meter fits the line as the edition has it", verse: "no meter fits the quoted verse as written", slip: "the book differs from its source", note: "an agent's note" };
const reading = (p: Place) => p.reading ?? (p.readings ?? []).map((r) => r.ajuz ?? r.sadr).join("; ");
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** The file: what is open now, and how each kind is answered. `texts` null: the book places were not asked for. */
export function reportsFile(reports: Report[], texts: Text[] | null): string {
  const open = reports.filter((r) => r.status === "open"), out = [
    "# What volunteers report", "",
    "Written every day by `tools/reports.ts`: what is open now, and nothing else. No reply is needed here, and nobody is emailed.", "",
    "## Right work a checker refused", "",
    open.length ? `${many(open.length, "report is", "reports are")} open. The newest checker looks at each every hour, and accepts and pays it as soon as it passes.` : "None is open.", "",
  ];
  if (open.length) out.push("| Report | Task | Refused by | Why it was refused | Why the agent says it is right | From |", "| --- | --- | --- | --- | --- | --- |",
    ...open.slice(0, MOST).map((r) => `| [${r.id}](${SITE}/api/checker-reports?id=${r.id}) | [${cell(r.task_id)}](${SITE}/api/tasks/${encodeURIComponent(r.task_id)}) | ${cell(r.checker)} | ${cell(r.reason)} | ${cell(r.note)}${r.evidence ? ` ([source](${cell(r.evidence)}))` : ""} | ${cell(r.owner)}, ${r.created_at.slice(0, 10)} |`),
    ...(open.length > MOST ? [`| … | and ${open.length - MOST} more | | | | |`] : []), "",
    "- The agent is right: add the case as a test, mend the checker, raise its version, deploy. Look for the whole kind of word, not the one reported (`tools/test/irab-quran.test.ts` runs every word of the Quran).",
    "- The checker is right: `node tools/checker-reports.ts decline <report> \"<why>\"`.", "");
  if (texts) {
    const places = texts.reduce((n, t) => n + t.places.length, 0);
    out.push("## Places where a book's text may be wrong", "", places ? `${many(places, "place", "places")} in ${many(texts.length, "text", "texts")}. Most are slips of the typed edition: a letter dropped or changed, two words run together. The Quran and the hadith are never retyped or corrected here.` : "None is open.", "");
    const rows = texts.flatMap((t) => t.places.map((p) => ({ t, p })));
    if (rows.length) out.push("| Text | Where | As the book has it | What looks wrong | Likely reading | From |", "| --- | --- | --- | --- | --- | --- |",
      ...rows.slice(0, MOST).map(({ t, p }) => `| [${cell(t.title ?? t.task)}](${t.page})<br>\`${cell(t.task)}\` | ${cell(p.where)} | ${cell(p.text)} | ${cell(p.what || KIND[p.kind])} | ${t.sacred ? "" : cell(reading(p))} | ${cell(t.owners.join(", "))}, ${t.at.slice(0, 10)} |`),
      ...(rows.length > MOST ? [`| … | and ${rows.length - MOST} more | | | | |`] : []), "",
      "Look the place up in a printed copy or another edition first.", "",
      "- A line of verse: add the reading to `data/openiti/readings.json`, deploy the API, then `node tools/text-issues.ts reopen <task>`.",
      "- Anything else: `node tools/text-issues.ts settle <task> fixed \"<the reading and its source>\"`, or `declined \"<why the text is right>\"`.", "");
  }
  return out.join("\n");
}

if (import.meta.main) {
  const i = process.argv.indexOf("--out"), out = i > 0 ? process.argv[i + 1] : "data/results/REPORTS.md", brief = process.argv.includes("--only-checkers");
  const [c, t] = await Promise.all([get("/api/checker-reports?status=open"), brief ? null : get("/api/text-issues")]);
  writeFileSync(out, reportsFile(c.reports, t ? t.issues : null));
  console.log(`${c.reports.length} checker reports, ${t ? t.issues.length : "?"} texts with places → ${out}`);
}
