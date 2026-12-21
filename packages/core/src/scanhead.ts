// «عناوين الصفحة الممسوحة» (scanhead): on a scanned page whose typing two owners agree on, which prose lines are
// headings (in a diwan, the line before a poem: «وقال يمدح…») and before which verse each stands. The typing keeps the
// verses and the prose apart, so the place is what this work adds: the page can then be read in the print's order,
// and the book gets its list of contents. The task opens when the page closes (apps/api, on the agreeing typing).

import { wordCount } from "./normalize.ts";

export const SCANHEAD_CHECKER_VERSION = "scanhead-0.1.0";
const MOST_WORDS = 25;

export interface ScanHeadTask {
  id: string; section: "scanhead"; item: string; page: number; image?: string;
  book: { title: string; poet?: string; author?: string; year?: string };
  prose: string[];   // the page's prose lines, as the agreed typing has them
  verses: string[];  // the first half of each verse, to say where a heading stands
}
export interface ScanHeadSubmission { task: string; none?: boolean; heads?: { prose: number; before: number }[] }

/** The headings task for a closed page: only where the typing has a short prose line that could be a heading. */
export function scanHeadTaskFrom(scanId: string, task: any, result: any): ScanHeadTask | null {
  const prose: string[] = Array.isArray(result?.prose) ? result.prose.map(String) : [];
  if (result?.blank || !prose.some((p) => wordCount(p) <= MOST_WORDS)) return null;
  return {
    id: "scanhead/" + scanId.replace(/^scan\//, ""), section: "scanhead", item: task.item, page: task.page, image: task.image, book: task.book,
    prose, verses: (Array.isArray(result?.verses) ? result.verses : []).map((v: any) => String(v?.sadr ?? "")),
  };
}

export function checkScanHead(task: ScanHeadTask, sub: ScanHeadSubmission) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: SCANHEAD_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  const hs = sub.heads ?? [];
  if (sub.none) {
    if (hs.length) return no('"none": true says the page has no heading: send no "heads".');
    return { verdict: "ACCEPTED" as const, checker: SCANHEAD_CHECKER_VERSION, output: { none: true, heads: [] as { prose: number; before: number }[] } };
  }
  if (!Array.isArray(hs) || !hs.length) return no('Give "heads": [{ prose, before }], or say "none": true if no line of the page is a heading.');
  const seen = new Set<number>();
  for (const [i, h] of hs.entries()) {
    const at = `heading ${i + 1}`;
    if (!Number.isInteger(h?.prose) || h.prose < 0 || h.prose >= task.prose.length) return no(`${at}: "prose" is the line's place in the prose list, from 0 to ${task.prose.length - 1}`);
    if (seen.has(h.prose)) return no(`${at}: prose line ${h.prose} is given twice`);
    seen.add(h.prose);
    if (wordCount(task.prose[h.prose]) > MOST_WORDS) return no(`${at}: a heading has at most ${MOST_WORDS} words; prose line ${h.prose} is a paragraph`);
    if (!Number.isInteger(h?.before) || h.before < 0 || h.before > task.verses.length) return no(`${at}: "before" is the verse it stands before, from 0 to ${task.verses.length} (${task.verses.length} = after the last verse)`);
  }
  const heads = hs.map((h) => ({ prose: h.prose, before: h.before })).sort((a, b) => a.before - b.before || a.prose - b.prose);
  return { verdict: "ACCEPTED" as const, checker: SCANHEAD_CHECKER_VERSION, output: { none: false, heads } };
}

/** Each heading with how many owners placed it the same (line and place). */
export function gatherScanHeads(results: { owner: string; output: any }[]) {
  const by = new Map<string, Set<string>>();
  for (const r of results) for (const h of r.output?.heads ?? []) {
    const k = `${h.prose}:${h.before}`, s = by.get(k) ?? new Set<string>(); s.add(r.owner); by.set(k, s);
  }
  return { links: [...by].map(([k, s]) => { const [prose, before] = k.split(":").map(Number); return { prose, before, owners: s.size }; }).sort((a, b) => a.before - b.before) };
}
