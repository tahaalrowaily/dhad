// Marked sections: an agent marks exact spans of a text with labels from a fixed list. The checker proves
// every span is the text's own words and holds each section's own rules; whether a label is right rests on
// agreement, so these sections count as trusted only when three owners mark the same independently.
//
//   structure  book parts   headings and verses inside prose (a verse must hold a hemistich break «...»)
//   isnad      book parts   chains of narrators: the chain holds a word of transmission, its names lie inside
//   names      poems        people, places, tribes, books, groups
//   purpose    poems        what the poem is for (مدح، هجاء، رثاء…), one to three, no spans
//   rhetoric   poems        simile, metaphor, metonymy, antithesis, contrast, wordplay; a wordplay pair must
//                           look alike and an antithesis pair be two different words

import { matchKey, editDistance } from "./normalize.ts";
import { words } from "./baseline.ts";
import { readTaqrib } from "./heritage.ts";

export const MARKUP_CHECKER_VERSION = "markup-0.1.0";

export interface MarkupSchema { labels: Record<string, string>; on: "part" | "poem"; maxWords: number; whole?: string[]; pairs?: string[] }
export const MARKUP: Record<string, MarkupSchema> = {
  structure: { on: "part", maxWords: 400, labels: { heading: "عنوان", verse: "شعر" } },
  isnad: { on: "part", maxWords: 120, labels: { chain: "سند", narrator: "راوٍ" } },
  names: { on: "poem", maxWords: 6, labels: { person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب" } },
  purpose: { on: "poem", maxWords: 0, labels: {}, whole: ["مدح", "هجاء", "رثاء", "غزل", "فخر", "وصف", "حكمة", "زهد", "اعتذار", "عتاب", "شكوى", "حنين", "خمر", "طرد", "وعظ"] },
  rhetoric: { on: "poem", maxWords: 25, labels: { simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" }, pairs: ["antithesis", "wordplay"] },
};

/** The text a poem task is marked on: each line as «sadr … ajuz», one per line. */
export function poemText(lines: { sadr: string; ajuz: string }[]): string {
  return lines.map((l) => `${l.sadr} … ${l.ajuz}`).join("\n");
}

interface Span { start: number; end: number }
export interface Mark extends Span { label: string; pair?: Span; who?: string } // who: a narrator's Taqrib entry, e.g. "bio/taqrib/0001"
export interface MarkupSubmission { task: string; marks?: Mark[]; labels?: string[] }

const TRANSMIT = /(^| )(حدثنا|حدثني|اخبرنا|اخبرني|انبانا|انباني|سمعت|عن|قال|روي|رواه)( |$)/;

/**
 * narrators: Taqrib entries (bio/taqrib/… → text) for the narrators a chain links. A linked narrator's name
 * must be in his entry, and down a chain («حدثنا A عن B عن C») each narrator's generation is the same as or
 * later than his teacher's: a student cannot be of an earlier generation than the man he heard from.
 */
export function checkMarkup(section: string, task: { id: string; text: string }, sub: MarkupSubmission, narrators: Map<string, string> = new Map()) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: MARKUP_CHECKER_VERSION });
  const sc = MARKUP[section];
  if (!sc) return no(`no marked section ${section}`);
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  if (sc.whole) {
    const ls = sub.labels ?? [];
    if (!Array.isArray(ls) || ls.length < 1 || ls.length > 3) return no(`give one to three labels: ${sc.whole.join("، ")}`);
    const bad = ls.find((l) => !sc.whole!.includes(l));
    if (bad) return no(`«${bad}» is not one of: ${sc.whole.join("، ")}`);
    if (new Set(ls).size !== ls.length) return no("a label is given twice");
    return { verdict: "ACCEPTED" as const, checker: MARKUP_CHECKER_VERSION, output: { marks: [...ls].sort().map((l) => ({ label: l })) } };
  }
  const ms = sub.marks ?? [];
  if (!Array.isArray(ms) || !ms.length) return no("Send { task, marks: [{ text, label }] } with at least one mark.");
  if (ms.length > 150) return no("At most 150 marks.");
  const inText = (s: Span | undefined) => !!s && Number.isInteger(s.start) && Number.isInteger(s.end) && s.start >= 0 && s.end > s.start && s.end <= task.text.length;
  const out: any[] = [];
  for (const [i, m] of ms.entries()) {
    const at = `mark ${i + 1}`;
    if (!sc.labels[m.label]) return no(`${at}: «${m.label}» is not one of ${Object.keys(sc.labels).join(", ")}`);
    if (!inText(m)) return no(`${at}: its place is outside the text (copy the words as "text")`);
    const span = task.text.slice(m.start, m.end), n = words(span).length;
    if (!n) return no(`${at}: the span holds no Arabic words`);
    if (n > sc.maxWords) return no(`${at}: at most ${sc.maxWords} words`);
    if (section === "structure" && m.label === "verse" && !/\.\.\.|…|%~%|%/.test(span)) return no(`${at}: a verse inside prose shows its two halves (… or %)`);
    if (section === "structure" && m.label === "heading" && n > 15) return no(`${at}: a heading has at most 15 words`);
    if (section === "isnad" && m.label === "chain" && !TRANSMIT.test(matchKey(span))) return no(`${at}: a chain holds a word of transmission (حدثنا، أخبرنا، عن، سمعت…)`);
    if (section === "isnad" && m.label === "narrator") {
      if (n > 8) return no(`${at}: a narrator's name has at most 8 words`);
      if (!ms.some((c) => c.label === "chain" && c.start <= m.start && m.end <= c.end)) return no(`${at}: a narrator lies inside a marked chain`);
      if (m.who) {
        const entry = narrators.get(m.who);
        if (!entry) return no(`${at}: unknown Taqrib entry ${m.who}`);
        const head = " " + matchKey(entry).split(" ").slice(0, 16).join(" ") + " ";
        const named = matchKey(span).split(" ").filter((w) => w.length > 2 && !/^(ابن|بن|ابو|ابي|ابا|عبد)$/.test(w));
        if (!named.length || !named.every((w) => head.includes(" " + w + " "))) return no(`${at}: «${span}» is not the name in ${m.who}`);
      }
    }
    if (sc.pairs?.includes(m.label)) {
      if (!inText(m.pair)) return no(`${at}: a ${sc.labels[m.label]} marks two words: give "pair" too`);
      const a = matchKey(span).replace(/ /g, ""), b = matchKey(task.text.slice(m.pair!.start, m.pair!.end)).replace(/ /g, "");
      if (a === b) return no(`${at}: the two words are the same`);
      if (m.label === "wordplay" && editDistance(a, b) > Math.max(1, Math.floor(Math.max(a.length, b.length) / 2))) return no(`${at}: the two words of a جناس should look alike («${a}» / «${b}»)`);
    }
    out.push({ label: m.label, start: m.start, end: m.end, ...(m.pair ? { pair: [m.pair.start, m.pair.end] } : {}), ...(m.who ? { who: m.who } : {}) });
  }
  if (section === "isnad" && !out.some((m) => m.label === "narrator")) return no("mark the narrators inside each chain");
  // Down each chain, linked narrators go from later generations to earlier ones.
  for (const c of out.filter((m) => m.label === "chain")) {
    const linked = out.filter((m) => m.label === "narrator" && m.who && c.start <= m.start && m.end <= c.end).sort((a, b) => a.start - b.start)
      .map((m) => ({ m, t: readTaqrib(narrators.get(m.who)!).tabaqa }));
    for (let i = 1; i < linked.length; i++) {
      const s = linked[i - 1], t = linked[i];
      if (s.t !== null && t.t !== null && s.t < t.t) return no(`«${task.text.slice(s.m.start, s.m.end)}» (generation ${s.t}) cannot have heard from «${task.text.slice(t.m.start, t.m.end)}» (generation ${t.t}); check the links`);
    }
  }
  return { verdict: "ACCEPTED" as const, checker: MARKUP_CHECKER_VERSION, output: { marks: out } };
}

/** The task for a marked section: from a book part (citation task) or a poem (meter task). */
export function markupFrom(section: string, t: any) {
  const sc = MARKUP[section], { id, section: _s, price, found, lines, ...rest } = t;
  const rest2 = id.split("/").slice(1).join("/");
  if (sc.on === "part") return { ...rest, id: `${section}/${rest2}`, section, price: 10, text: t.text };
  return { ...rest, id: `${section}/${rest2}`, section, price: sc.whole ? 2 : 6, lines, text: poemText(lines) };
}

/** What owners marked, gathered: each mark with how many different owners gave it. */
export function gatherMarks(text: string, results: { owner: string; output: any }[]) {
  const by = new Map<string, { label: string; text: string; pair?: string; start?: number; end?: number; at?: number[]; owners: Set<string> }>();
  for (const r of results) for (const m of r.output?.marks ?? []) {
    const key = `${m.label}:${m.start ?? ""}-${m.end ?? ""}:${m.pair ?? ""}`;
    const e = by.get(key) ?? {
      label: m.label, text: m.start !== undefined ? text.slice(m.start, m.end) : "", ...(m.start !== undefined ? { start: m.start, end: m.end } : {}),
      ...(m.pair ? { pair: text.slice(m.pair[0], m.pair[1]), at: m.pair } : {}), owners: new Set<string>(),
    };
    e.owners.add(r.owner);
    by.set(key, e);
  }
  return [...by.values()].map((e) => ({ ...e, owners: e.owners.size })).sort((a, b) => b.owners - a.owners);
}

/**
 * Where a span of a poem task's text (poemText) falls: for each half it touches, the line, the half and its
 * first and last word, counting words as the halves split on spaces (as the reading page shows them).
 */
export function poemSpan(lines: { n: number; sadr: string; ajuz: string }[], start: number, end: number) {
  const out: { n: number; half: "sadr" | "ajuz"; from: number; to: number }[] = [];
  let o = 0;
  for (const l of lines) {
    for (const half of ["sadr", "ajuz"] as const) {
      const s = l[half], a = o, b = o + s.length;
      if (start < b && end > a) {
        let from = -1, to = -1, i = 0;
        for (const m of s.matchAll(/\S+/g)) {
          const ws = a + m.index!, we = ws + m[0].length;
          if (ws < end && we > start) { if (from < 0) from = i; to = i; }
          i++;
        }
        if (from >= 0) out.push({ n: l.n, half, from, to });
      }
      o = b + (half === "sadr" ? 3 : 1); // " … " between the halves, a new line between lines
    }
  }
  return out;
}
