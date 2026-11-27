// The checker for the citation map: each claim says a span of a pinned book quotes a
// reference text (a Quran verse, a hadith, a poem line). Text is only ever cut from the
// pinned book by position and compared with the pinned reference; nothing is retyped.

import { matchKey, wordCount, editDistance } from "./normalize.ts";

export const CITATION_CHECKER_VERSION = "citation-0.1.0";
export const MIN_WORDS = 4;

export interface CitationClaim {
  start: number;       // character offsets into the pinned book text
  end: number;
  kind: "quran" | "hadith" | "poem";
  refs: string[];      // every reference the span matches, e.g. ["2:255"] or ["poem/123#4"]
}

export interface ClaimVerdict {
  ok: boolean;
  label?: "exact" | "near";
  reason?: string;
  claim: CitationClaim;
}

/** Where a key appears as whole words inside a longer key. */
function containsWords(hay: string, needle: string): boolean {
  return (" " + hay + " ").includes(" " + needle + " ");
}

/** The best same-length word window of the reference, by edit distance. */
function bestWindow(refKey: string, spanKey: string): number {
  const rw = refKey.split(" "), n = spanKey.split(" ").length;
  let best = Infinity;
  for (let i = 0; i + n <= rw.length; i++) best = Math.min(best, editDistance(rw.slice(i, i + n).join(" "), spanKey));
  return best;
}

export function checkClaim(book: string, claim: CitationClaim, refs: Map<string, string>): ClaimVerdict {
  const no = (reason: string): ClaimVerdict => ({ ok: false, reason, claim });
  if (!(claim.start >= 0 && claim.end > claim.start && claim.end <= book.length)) return no("offsets are outside the book");
  if (!claim.refs.length) return no("no reference given");
  const spanKey = matchKey(book.slice(claim.start, claim.end));
  if (!spanKey) return no("the span holds no Arabic text");

  let label: "exact" | "near" = "exact";
  for (const ref of claim.refs) {
    const text = refs.get(ref);
    if (text === undefined) return no(`unknown reference ${ref}`);
    const refKey = matchKey(text);
    const short = wordCount(refKey) < MIN_WORDS;
    if (wordCount(spanKey) < MIN_WORDS && !(short && spanKey === refKey)) return no(`a quotation needs at least ${MIN_WORDS} words, or the whole reference`);
    if (containsWords(refKey, spanKey)) continue;
    const allowed = Math.floor(spanKey.replace(/ /g, "").length / 10);
    if (allowed > 0 && bestWindow(refKey, spanKey) <= allowed) { label = "near"; continue; }
    return no(`the span does not match ${ref}`);
  }

  // A span matching other references too must list them all.
  if (label === "exact") {
    const others: string[] = [];
    for (const [ref, text] of refs) if (!claim.refs.includes(ref) && containsWords(matchKey(text), spanKey)) others.push(ref);
    if (others.length) return no(`the span also matches ${others.slice(0, 5).join(", ")}; list every place it matches`);
  }
  return { ok: true, label, claim };
}

export interface CitationSubmission { task: string; claims: CitationClaim[] }

export function checkCitationSubmission(taskId: string, book: string, sub: CitationSubmission, refs: Map<string, string>) {
  if (sub.task !== taskId) return { verdict: "REJECTED" as const, reason: `submission is for task ${sub.task}`, checker: CITATION_CHECKER_VERSION };
  const sorted = [...sub.claims].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start < sorted[i - 1].end) return { verdict: "REJECTED" as const, reason: `claims overlap at offset ${sorted[i].start}`, checker: CITATION_CHECKER_VERSION };
  }
  const results = sorted.map((c) => checkClaim(book, c, refs));
  const bad = results.find((r) => !r.ok);
  if (bad) return { verdict: "REJECTED" as const, reason: `claim at ${bad.claim.start}: ${bad.reason}`, checker: CITATION_CHECKER_VERSION };
  return { verdict: "ACCEPTED" as const, checker: CITATION_CHECKER_VERSION, output: results.map((r) => ({ ...r.claim, label: r.label })) };
}
