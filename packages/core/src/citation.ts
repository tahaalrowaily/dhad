// The checker for the citation map: each claim says a span of a pinned book quotes a
// reference text (a Quran verse, a hadith, a poem line). Text is only ever cut from the
// pinned book by position and compared with the pinned reference; nothing is retyped.

import { matchKey, wordCount, editDistance } from "./normalize.ts";
import { COMMON_HALVES } from "./common-halves.ts";
import { tellFaults } from "./faults.ts";

export const CITATION_CHECKER_VERSION = "citation-0.5.0";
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
  // Windows one word shorter or longer too: a variant reading can split or join a word
  // («في الأبعد» for «للأبعد»). The extra or missing letters still count as edits.
  const rw = refKey.split(" "), n = spanKey.split(" ").length;
  let best = Infinity;
  for (const len of [n - 1, n, n + 1]) {
    if (len < 1) continue;
    for (let i = 0; i + len <= rw.length; i++) best = Math.min(best, editDistance(rw.slice(i, i + len).join(" "), spanKey));
  }
  return best;
}

/**
 * Formulas every book repeats: the basmala, the praise, the blessings on the Prophet, the prayers for the
 * Companions. Some are words of the Quran, but in a book they open a chapter or follow a name; they are not a
 * quotation. A match made only of a formula's words does not count; one that runs on past it still does.
 */
export const FORMULAS = [
  "بسم الله الرحمن الرحيم", "الحمد لله رب العالمين", "صلى الله عليه وسلم", "صلى الله عليه وآله وسلم", "صلى الله عليه وعلى آله وسلم",
  "رسول الله صلى الله عليه وسلم", "رضي الله عنه", "رضي الله عنها", "رضي الله عنهما", "رضي الله عنهم", "عليه السلام", "عليه الصلاة والسلام",
  "لا إله إلا الله", "لا إله إلا الله وحده لا شريك له", "لا حول ولا قوة إلا بالله", "إنا لله وإنا إليه راجعون", "سبحان الله وبحمده",
  "والله أعلم", "الله أعلم", "حسبنا الله ونعم الوكيل", "أستغفر الله", "تبارك وتعالى", "سبحانه وتعالى", "عز وجل",
].map((f) => matchKey(f));
export const isFormula = (spanKey: string) => {
  const bare = spanKey.replace(/^[وف](?=\S{3})/, ""); // «وحسبنا الله ونعم الوكيل» is the formula with «و»
  return FORMULAS.some((f) => [spanKey, bare].some((s) => f === s || (" " + f + " ").includes(" " + s + " ")));
};

/** The fewest words a quotation of this verse must cover: its shorter half-line. */
export function halfLineWords(verse: string): number {
  const halves = verse.split("…").map((h) => matchKey(h).split(" ").filter(Boolean).length).filter((x) => x > 0);
  return halves.length ? Math.max(MIN_WORDS, Math.min(...halves)) : MIN_WORDS;
}
/** Names only («علي بن أبي طالب»): a chain of narrators, not a quotation, unless the whole verse is there. */
export const nameLike = (spanKey: string) => /(^| )(بن|ابن|بنت|ابي|ابو)( |$)/.test(spanKey);
/**
 * Whether a span may stand as a quotation of a verse (poetry only). An exact span must hold one of its half-lines
 * whole (a few words inside a half are a common phrase: «يا رسول الله هذا»), and the whole verse when that
 * half is only names or one of the half-lines the books use as a phrase (COMMON_HALVES). A near span (a slip or
 * two) must be as long as the longer half less one word.
 */
export function poemSpanOk(spanKey: string, verse: string, near = false): boolean {
  const halves = verse.split("…").map((h) => matchKey(h)).filter(Boolean);
  const n = wordCount(spanKey), wholeKey = halves.join(" ");
  if (near) return n >= Math.max(MIN_WORDS, Math.max(...halves.map(wordCount)) - 1);
  const held = halves.filter((h) => containsWords(spanKey, h));
  if (!held.length) return false;
  const weak = (h: string) => nameLike(h) || COMMON_HALVES.has(h);
  return !held.every(weak) || containsWords(spanKey, wholeKey);
}

/**
 * A quotation that runs over several verses of one sura («وَالَّذِينَ يَرْمُونَ … إِلَّا الَّذِينَ تَابُوا», 24:4–5): its refs are those verses in
 * order, and together they hold it. The key of the verses joined, when the span needs all of them; else null.
 */
function overVerses(refs: string[], texts: Map<string, string>, spanKey: string): string | null {
  const at = refs.map((r) => /^(?:quran\/)?(\d+):(\d+)$/.exec(r));
  if (refs.length < 2 || at.some((m) => !m)) return null;
  const L = refs.map((r, i) => ({ r, s: +at[i]![1], a: +at[i]![2] })).sort((x, y) => x.a - y.a);
  if (L.some((x, i) => x.s !== L[0].s || (i && x.a !== L[i - 1].a + 1) || !texts.has(x.r))) return null;
  const keys = L.map((x) => matchKey(texts.get(x.r)!)), all = keys.join(" ");
  const near = (k: string) => containsWords(k, spanKey) || (wordCount(spanKey) >= MIN_WORDS && bestWindow(k, spanKey) <= Math.floor(spanKey.replace(/ /g, "").length / 10));
  return near(all) && !near(keys.slice(1).join(" ")) && !near(keys.slice(0, -1).join(" ")) ? all : null;
}

export function checkClaim(book: string, claim: CitationClaim, refs: Map<string, string>): ClaimVerdict {
  const no = (reason: string): ClaimVerdict => ({ ok: false, reason, claim });
  if (!(claim.start >= 0 && claim.end > claim.start && claim.end <= book.length)) return no("offsets are outside the book");
  if (!Array.isArray(claim.refs) || !claim.refs.length) return no("no reference given");
  const spanKey = matchKey(book.slice(claim.start, claim.end));
  if (!spanKey) return no("the span holds no Arabic text");

  let label: "exact" | "near" = "exact";
  const run = overVerses(claim.refs, refs, spanKey);
  if (run) return { ok: true, label: containsWords(run, spanKey) ? "exact" : "near", claim };
  for (const ref of claim.refs) {
    const text = refs.get(ref);
    if (text === undefined) return no(`unknown reference ${ref}`);
    const refKey = matchKey(text);
    const short = wordCount(refKey) < MIN_WORDS;
    if (wordCount(spanKey) < MIN_WORDS && !(short && spanKey === refKey)) return no(`a quotation needs at least ${MIN_WORDS} words, or the whole reference`);
    if (isFormula(spanKey)) return no("a formula (the basmala, a blessing, a prayer) is not a quotation");
    const exact = containsWords(refKey, spanKey);
    if (ref.startsWith("poem/") && text.includes("…") && !poemSpanOk(spanKey, text, !exact)) return no("a quotation of poetry holds at least one whole half-line, and the whole verse when that half is only names or a phrase the books often use");
    if (exact) continue;
    const allowed = Math.floor(spanKey.replace(/ /g, "").length / 10);
    if (allowed > 0 && bestWindow(refKey, spanKey) <= allowed) { label = "near"; continue; }
    return no(`the span does not match ${ref}${/^(quran\/)?\d+:\d+$/.test(ref) ? "; a quotation that runs into the next verse names each verse it runs over, in order" : ""}`);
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

/** How a checked claim relates to the quotations already found in the part (baseline and earlier agents). */
export type Novelty = "known" | "extends" | "new";

export function checkCitationSubmission(taskId: string, book: string, sub: CitationSubmission, refs: Map<string, string>, known: CitationClaim[] = []) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: CITATION_CHECKER_VERSION });
  if (sub.task !== taskId) return no(`submission is for task ${sub.task}`);
  if (!Array.isArray(sub.claims)) return no("claims must be a list");
  const sorted = [...sub.claims].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start < sorted[i - 1].end) return no(`claims overlap at offset ${sorted[i].start}`);
  }
  const output: (CitationClaim & { label: "exact" | "near"; novelty: Novelty })[] = [], faults: string[] = [];
  for (const c of sorted) {
    const same = known.find((k) => k.start === c.start && k.end === c.end);
    const cut = known.find((k) => k.start < c.end && c.start < k.end && !(c.start <= k.start && k.end <= c.end));
    if (!same && cut) { faults.push(`claim at ${c.start}: it cuts into the quotation already found at ${cut.start}-${cut.end}; cover it whole or leave it`); continue; }
    const r = checkClaim(book, c, refs);
    if (!r.ok) { faults.push(`claim at ${c.start}: ${r.reason}`); continue; }
    const novelty: Novelty = same ? "known" : known.some((k) => c.start <= k.start && k.end <= c.end) ? "extends" : "new";
    output.push({ start: c.start, end: c.end, kind: c.kind, refs: [...c.refs].sort(), label: r.label!, novelty });
  }
  if (faults.length) return no(tellFaults(faults));
  return { verdict: "ACCEPTED" as const, checker: CITATION_CHECKER_VERSION, output };
}

/** Points for an accepted citation submission: 2 a new quotation, 1 an extended one, capped by the task's price. */
export function citationPoints(output: { novelty: Novelty }[], cap: number): number {
  return Math.min(cap, output.reduce((a, c) => a + (c.novelty === "new" ? 2 : c.novelty === "extends" ? 1 : 0), 0));
}
