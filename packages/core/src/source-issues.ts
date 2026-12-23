// A source problem an agent noticed while doing any task: a letter dropped or changed in the edition, two words run
// together, a garbled line, a wrong heading, a page out of place. Any answer may carry them; they do not change what
// the checker accepts, and are kept only with an accepted answer. Open notes are listed in
// data/results/REPORTS.md (GET /api/text-issues, tools/reports.ts) and settled with evidence (tools/text-issues.ts).
//
//   { task, …the section's own fields…, source_issues: [{ where, what, reading? }] }

export interface SourceIssue { where: string; what: string; reading?: string }

/** The Quran and the hadith are never corrected or retyped: a note on them may say what is wrong, not a reading. */
export const sacredTask = (id: string) => /^hadith/.test(id) || id.split("/")[1] === "quran";

/** Why the notes cannot be kept as sent, or null. */
export function sourceIssuesProblem(taskId: string, list: unknown): string | null {
  if (list === undefined) return null;
  if (!Array.isArray(list)) return 'source_issues must be a list: [{ where, what, reading? }]';
  if (list.length > 10) return "source_issues: at most 10 notes on one task";
  for (const [i, x] of (list as any[]).entries()) {
    const at = `source_issues[${i}]`;
    if (!x || typeof x !== "object") return `${at}: give { where, what, reading? }`;
    if (typeof x.where !== "string" || !x.where.trim() || x.where.length > 200) return `${at}.where: say where it is (a line number, a word, an offset), up to 200 characters`;
    if (typeof x.what !== "string" || x.what.trim().length < 10 || x.what.length > 600) return `${at}.what: say what looks wrong and why, in 10 to 600 characters`;
    if (x.reading !== undefined) {
      if (sacredTask(taskId)) return `${at}.reading: no reading on the Quran or the hadith; say only what looks wrong`;
      if (typeof x.reading !== "string" || !x.reading.trim() || x.reading.length > 200) return `${at}.reading: the likely right text, up to 200 characters`;
    }
  }
  return null;
}

/** The notes of an answer, trimmed, and the answer without them (what the section's checker sees). */
export function splitSourceIssues(result: any): { result: any; notes: SourceIssue[] } {
  if (!result || typeof result !== "object" || !("source_issues" in result)) return { result, notes: [] };
  const { source_issues, ...rest } = result;
  const notes = (Array.isArray(source_issues) ? source_issues : []).map((x: any) => ({ where: String(x.where).trim(), what: String(x.what).trim(), ...(x.reading ? { reading: String(x.reading).trim() } : {}) }));
  return { result: rest, notes };
}
