// Marked sections: an agent marks exact spans of a text with labels from a fixed list. The checker proves
// every span is the text's own words and holds each section's own rules; whether a label is right rests on
// agreement, so these sections count as trusted only when three owners mark the same independently.
//
//   structure  book parts   headings and verses inside prose (a verse must hold a hemistich break «...»)
//   isnad      book parts   chains of narrators: the chain holds a word of transmission, its names lie inside
//   said       narrations   the Prophet's own words ﷺ in the text: each span follows «قال/يقول» with him named
//                           just before; shown on the page only where two owners mark the same span
//   names      poems        people, places, tribes, books, groups
//   purpose    poems        what the poem is for (مدح، هجاء، رثاء…), one to three, no spans
//   rhetoric   poems        simile, metaphor, metonymy, antithesis, contrast, wordplay; a wordplay pair must
//                           look alike and an antithesis pair be two different words
//   gist       book parts   the part summed up in its author's own words: one to three whole sentences (8 to 60
//                           words each) that carry what the part is about; shown where two owners mark the same

import { matchKey, editDistance } from "./normalize.ts";
import { words } from "./baseline.ts";
import { sameMarks } from "./consensus.ts";
import { chainCollection, nameInEntry, inCollection, kinOf, kinFits, isUnnamed, leftover, isGlue, generationOf } from "./isnad.ts";

// 0.2.0: chains of the hadith collections: the whole name part of a Taqrib entry, the book code, father and
// grandfather, nothing left out of a chain, unnamed men (packages/core/src/isnad.ts).
export const MARKUP_CHECKER_VERSION = "markup-0.5.0";

export interface MarkupSchema { labels: Record<string, string>; on: "part" | "poem"; maxWords: number; whole?: string[]; pairs?: string[] }
export const MARKUP: Record<string, MarkupSchema> = {
  structure: { on: "part", maxWords: 400, labels: { heading: "عنوان", verse: "شعر" } },
  isnad: { on: "part", maxWords: 120, labels: { chain: "سند", narrator: "راوٍ", unnamed: "مبهم" } },
  said: { on: "part", maxWords: 600, labels: { said: "كلام النبي ﷺ" } },
  names: { on: "poem", maxWords: 12, labels: { person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب" } },
  purpose: { on: "poem", maxWords: 0, labels: {}, whole: ["مدح", "هجاء", "رثاء", "غزل", "فخر", "وصف", "حكمة", "زهد", "اعتذار", "عتاب", "شكوى", "حنين", "خمر", "طرد", "وعظ", "تعليم", "قصص"] },
  gist: { on: "part", maxWords: 60, labels: { gist: "خلاصة" } },
  rhetoric: { on: "poem", maxWords: 25, labels: { simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" }, pairs: ["antithesis", "wordplay"] },
};

/**
 * «كلام النبي ﷺ» by program, where no agent is needed: the chain ends «قال رسول الله ﷺ» (or يقول) and the text holds no
 * narrator's words (no قال، قلت، تابعه، حدثنا… inside it): the whole text is his words. The site uses the same rule.
 */
const SAID_END = /(رسول الله|النبي|نبي الله) صلي الله عليه وسلم (انه )?(قال|يقول|فقال|وقال|كان يقول)$/;
const NARRATOR = /(^| )(قال|قالت|فقال|فقالت|قلت|فقلت|قالوا|فقالوا|قلنا|سالت|فسالت|يا رسول الله|ثم قال|وقال|يعني|تعني|تابعه|حدثنا|حدثني|اخبرنا|اخبرني)( |$)/;
export function saidCertain(isnad: string, matn: string): boolean {
  return SAID_END.test(matchKey(isnad)) && !NARRATOR.test(matchKey(matn));
}
/** A narration that may hold his words and needs agents to mark them: he is named and someone speaks. */
export function saidOpen(isnad: string, matn: string): boolean {
  if (saidCertain(isnad, matn)) return false;
  const tail = matchKey(isnad).split(" ").slice(-12).join(" "), m = matchKey(matn);
  return PROPHET.test(`${tail} ${m}`) && SAYS.test(`${tail} ${m}`);
}

/** The text a poem task is marked on: each line as «sadr … ajuz», one per line. */
export function poemText(lines: { sadr: string; ajuz: string }[]): string {
  return lines.map((l) => `${l.sadr} … ${l.ajuz}`).join("\n");
}

/** What «none» says, by kind. */
const NONE: Record<string, string> = { said: "none of his words", names: "no name", isnad: "no chain of narrators", structure: "no heading and no verse", rhetoric: "no figure of speech", gist: "no sentence that sums it up (only chains, names or notes)" };

interface Span { start: number; end: number }
/** who: a narrator's Taqrib entry, e.g. "bio/taqrib/0001"; no_code: his entry has no code for this collection, and it is he all the same.
 *  ajuz: a verse printed as prose, with no sign between its halves: the words of its second half. */
export interface Mark extends Span { label: string; pair?: Span; who?: string; no_code?: boolean; ajuz?: string }
/** none: true, the text holds nothing of the kind; a list (rhetoric): the lines read and found without a figure. */
export interface MarkupSubmission { task: string; marks?: Mark[]; labels?: string[]; none?: number[] | true }

const TRANSMIT = /(^| )[وف]?(حدثنا|حدثني|حدثه|حدثهم|اخبرنا|اخبرني|اخبره|انبانا|انباني|انشدنا|انشدني|انشده|سمعت|سمع|عن|قال|روي|رواه|كتب الي|ذكر لي|ذكر لنا|ناولني|اجازنا|اجازني|اجاز لي|قرات علي|قري علي|قرئ علي|بلغني)( |$)/;
// «كلام النبي ﷺ» (said): a span is the Prophet's words only where the text says so just before it: a word of saying
// in the last eight words, and the Prophet named in the last forty (the chain's end counts when the span opens the text).
const SAYS = /(^| )(قال|فقال|وقال|ثم قال|يقول|فيقول|ويقول|وهو يقول|قالها|يقولها|يقال)( |$)/;
const PROPHET = /(^| )(رسول الله|النبي|نبي الله|صلي الله عليه وسلم)( |$)/;

/**
 * narrators: Taqrib entries (bio/taqrib/… → text) for the narrators a chain links. A linked narrator's name
 * must be in his entry, and down a chain («حدثنا A عن B عن C») each narrator's generation is the same as or
 * later than his teacher's: a student cannot be of an earlier generation than the man he heard from.
 */
export function checkMarkup(section: string, task: { id: string; text: string; lead?: string; lines?: { n: number; sadr: string; ajuz: string }[] }, sub: MarkupSubmission, narrators: Map<string, string> = new Map(), opts: { strict?: boolean } = {}) {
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
  const noted = Array.isArray(sub.none) && !!task.lines?.length && task.lines.every((l) => (sub.none as number[]).includes(l.n));
  if (sub.none === true || (section === "rhetoric" && noted && Array.isArray(ms) && !ms.length)) {
    if (chainCollection(task.id) && section === "isnad") return no("a narration of the collections has its chain: mark it");
    if (ms.length) return no(`"none": true says the text holds ${NONE[section] ?? "nothing of the kind"}, and there are marks`);
    return { verdict: "ACCEPTED" as const, checker: MARKUP_CHECKER_VERSION, output: { marks: [] as any[], none: true } };
  }
  if (section === "said" && Array.isArray(ms) && !ms.length) return no('Send { task, marks: [{ text, label }] }; when the text holds none of his words ﷺ, say "none": true.');
  if (!Array.isArray(ms) || !ms.length) return no(`Send { task, marks: [{ text, label }] } with at least one mark; when the text holds ${NONE[section] ?? "nothing of the kind"}, send { task, none: true }.`);
  // A part of a book holds many more names than a poem, and the same ones again and again: each is marked once there.
  const once = section === "names" && /\/part\d+$/.test(task.id), most = once ? 400 : section === "isnad" && !chainCollection(task.id) ? 500 : 150, named = new Set<string>();
  if (ms.length > most) return no(`At most ${most} marks.`);
  if (section === "gist" && ms.length > 3) return no("At most three sentences: the ones that carry what the part is about.");
  const inText = (s: Span | undefined) => !!s && Number.isInteger(s.start) && Number.isInteger(s.end) && s.start >= 0 && s.end > s.start && s.end <= task.text.length;
  const out: any[] = [], faults: string[] = [];
  // Each mark is read by itself, and every fault is told at once.
  const read = (m: Mark, i: number): string | null => {
    const at = `mark ${i + 1}`;
    if (!sc.labels[m.label]) return `${at}: «${m.label}» is not one of ${Object.keys(sc.labels).join(", ")}`;
    if (!inText(m)) return `${at}: its place is outside the text (copy the words as "text")`;
    const span = task.text.slice(m.start, m.end), n = words(span).length;
    if (!n) return `${at}: the span holds no Arabic words`;
    if (n > sc.maxWords) return `${at}: at most ${sc.maxWords} words`;
    if (once) { const k = `${m.label}:${matchKey(span)}`; if (named.has(k)) return `${at}: «${span}» is marked already; in a book, mark a name once, where it first comes`; named.add(k); }
    let cut = 0;
    if (section === "structure" && m.label === "verse" && !/\.\.\.|…|%/.test(span)) {
      // One half to a line shows them too. Run on as prose, the agent says where the second half begins.
      const line = span.search(/\n(?!~~)/);
      if (m.ajuz) { cut = tailAt(task.text, m, String(m.ajuz)); if (!cut) return `${at}: "ajuz" is the verse's second half, the last words of the mark, copied`; }
      else if (line > 0) cut = m.start + line;
      else return `${at}: the book prints this verse with no sign between its halves: give its second half in "ajuz", copied`;
    }
    if (section === "structure" && m.label === "heading" && n > 15) return `${at}: a heading has at most 15 words`;
    if (section === "gist") {
      if (n < 8) return `${at}: a sentence of the summary has at least 8 words (it has ${n})`;
      if (!sentenceEdge(task.text, m.start, m.end)) return `${at}: mark a whole sentence, from the word after a stop (. ؟ ! : ؛ or a new line) to its own stop`;
      if (ms.some((o, j) => j !== i && o.start < m.end && m.start < o.end)) return `${at}: two sentences overlap`;
    }
    if (section === "said") {
      const his = saidPlace(task, m, ms); if (his) { m.start = his.start; m.end = his.end; }
      const before = matchKey(`${task.lead ?? ""} ${task.text.slice(0, m.start)}`).split(" ").filter(Boolean);
      if (!SAYS.test(before.slice(-8).join(" "))) return `${at}: the words just before «${span.slice(0, 40)}…» do not say that someone speaks (قال، يقول…): mark only what the text gives as said`;
      if (!PROPHET.test(before.slice(-40).join(" "))) return `${at}: the Prophet ﷺ is not named just before «${span.slice(0, 40)}…»: mark only the words the text gives to him, not a narrator's or a Companion's`;
      if (ms.some((o, j) => j !== i && o.start < m.end && m.start < o.end)) return `${at}: two marks overlap; each passage of his words is one mark`;
    }
    if (section === "isnad" && m.label === "chain" && !TRANSMIT.test(matchKey(span))) return `${at}: a chain holds a word of transmission (حدثنا، أخبرنا، عن، سمعت…)`;
    if (section === "isnad" && (m.label === "narrator" || m.label === "unnamed")) {
      if (n > 12) return `${at}: a narrator's name has at most 12 words`;
      if (!ms.some((c) => c.label === "chain" && c.start <= m.start && m.end <= c.end)) return `${at}: a narrator lies inside a marked chain`;
      if (m.label === "unnamed") {
        if (m.who) return `${at}: an unnamed man is not linked to an entry; if the chain names him, label him narrator`;
        if (!isUnnamed(span)) return `${at}: «${span}» names a man: label it narrator (unnamed is for رجل، شيخ، بعض أصحابه، امرأة…)`;
      } else if (m.who) {
        const entry = narrators.get(m.who);
        if (!entry) return `${at}: unknown Taqrib entry ${m.who}`;
        // A kin word («أبيه»، «جده») is checked against the narrator before it, once all marks are read (rule 5).
        if (!kinOf(span) && !nameInEntry(span, entry)) return `${at}: «${span}» is not the name in ${m.who}`;
        const col = chainCollection(task.id);
        if (!inCollection(entry, col) && !m.no_code) return `${at}: ${m.who} has no code for this collection (${col}) in the Taqrib: another man of this name is meant. When you are sure it is he, and the entry only lacks the code, add "no_code": true to the mark`;
      }
    }
    if (sc.pairs?.includes(m.label)) {
      if (!inText(m.pair)) return `${at}: a ${sc.labels[m.label]} marks two words: give "pair" too`;
      const a = matchKey(span).replace(/ /g, ""), b = matchKey(task.text.slice(m.pair!.start, m.pair!.end)).replace(/ /g, "");
      // جناس تام is one spelling with two meanings («الأَيْم» a snake, «الأَيِّم» a widow): the same letters in two places.
      if (m.start === m.pair!.start || (a === b && m.label !== "wordplay")) return `${at}: the two words are the same`;
      const bare = (w: string) => w.replace(/^[وف]?(ال|لل|[بلك]ال)?(?=.{3})/, "");
      if (m.label === "wordplay" && editDistance(bare(a), bare(b)) > Math.max(1, Math.floor(Math.max(bare(a).length, bare(b).length) / 2)) && editDistance(a, b) > Math.max(1, Math.floor(Math.max(a.length, b.length) / 2))) return `${at}: the two words of a جناس should look alike («${a}» / «${b}»)`;
    }
    out.push({ label: m.label, start: m.start, end: m.end, ...(section === "names" ? { name: matchKey(span) } : {}), ...(m.pair ? { pair: [m.pair.start, m.pair.end] } : {}), ...(m.who ? { who: m.who } : {}), ...(m.who && m.no_code ? { no_code: true } : {}), ...(cut ? { cut } : {}) });
    return null;
  };
  for (const [i, m] of ms.entries()) { const why = read(m, i); if (why) faults.push(why); }
  if (faults.length) return no(faults.length === 1 ? faults[0] : `${faults.length} faults, mend them all: ${faults.slice(0, 8).join("; ")}${faults.length > 8 ? `; and ${faults.length - 8} more` : ""}`);
  // Every line of a poem is read for its figures: each has a mark, or is named in "none". Agents left alone marked two
  // figures or thirteen in the same poem (docs/INSTRUCTIONS.md). New work only.
  if (opts.strict && section === "rhetoric" && task.lines?.length) {
    const none = new Set(Array.isArray(sub.none) ? sub.none : []), at = new Set(out.flatMap((m) => [[m.start, m.end], ...(m.pair ? [m.pair] : [])]).flatMap(([a, b]) => poemSpan(task.lines!, a, b).map((x) => x.n)));
    const left = task.lines.filter((l) => !at.has(l.n) && !none.has(l.n)).map((l) => l.n), both = [...none].filter((n) => at.has(n));
    if (both.length) return no(`line ${both[0]} is in "none" and has a mark`);
    if (left.length) return no(`lines ${left.slice(0, 12).join(", ")} have no mark: read each for a figure, and list those that have none in "none": [${left.slice(0, 4).join(", ")}…]`);
  }
  if (section === "isnad" && !out.some((m) => m.label === "narrator")) return no("mark the narrators inside each chain");
  const chains = out.filter((m) => m.label === "chain");
  for (const c of section === "isnad" ? chains : []) {
    const men = out.filter((m) => (m.label === "narrator" || m.label === "unnamed") && c.start <= m.start && m.end <= c.end).sort((a, b) => a.start - b.start);
    // Rule 6: nothing left out. Once the men and the words of transmission are taken away, at most two words remain.
    const left = leftover(task.text, c, men);
    // A book's own chains also tell where and when the man was heard («ببغداد سنة…»): only a name left over is a fault.
    const room = chainCollection(task.id) || left.some((w) => /^[وف]?(بن|ابن|ابو|ابي|ابا|بنت)$/.test(w)) ? 2 : 14;
    if (left.length > room) return no(`chain «${task.text.slice(c.start, c.end).slice(0, 60)}…»: «${left.slice(0, 6).join(" ")}» is left unmarked; mark every man in it (narrator, or unnamed)`);
    // Two men joined by و («يونس ومعمر») heard from the same man: they are side by side, not teacher and student.
    const joined = (a: any, b: any) => matchKey(task.text.slice(a.end, b.start)).trim() === "و";
    for (let i = 1; i < men.length; i++) {
      const s = men[i - 1], t = men[i];
      if (joined(s, t) || !s.who || !t.who) continue;
      // Down the chain, a student is not of an earlier generation than the man he heard from (rule 3).
      const st = generationOf(narrators.get(s.who)!), tt = generationOf(narrators.get(t.who)!);
      if (st !== null && tt !== null && st < tt) return no(`«${task.text.slice(s.start, s.end)}» (generation ${st}) cannot have heard from «${task.text.slice(t.start, t.end)}» (generation ${tt}); check the links`);
      // Rule 5: «أبيه» is the father the previous man's entry names; «جده» one step up.
      const kin = kinOf(task.text.slice(t.start, t.end));
      if (kin && !kinFits(kin, narrators.get(s.who)!, narrators.get(t.who)!)) return no(`«${task.text.slice(t.start, t.end)}» after «${task.text.slice(s.start, s.end)}» must be the ${kin} his entry (${s.who}) names, not ${t.who}`);
    }
  }
  // A hadith task's text is its chain: up to the end of the last chain, all of it is marked as chains (at most two
  // words outside them). What follows the last chain is the story the chain leads into («أن رجلا قال…»), unless it
  // opens another route («ح وحدثنا…», «وأخبرني…»): that route is a chain too.
  if (section === "isnad" && chainCollection(task.id)) {
    const outside: string[] = [], last = Math.max(...chains.map((c) => c.end), 0);
    for (const m of task.text.matchAll(/\S+/g)) {
      const s = m.index!, e = s + m[0].length;
      if (s >= last) {
        if (/^[وف]?(ح|حدثنا|حدثني|اخبرنا|اخبرني|انبانا)$/.test(matchKey(m[0]))) return no(`«${m[0]}» after the last marked chain opens another route: mark it as a chain too`);
        continue;
      }
      if (chains.some((c) => c.start < e && s < c.end)) continue;
      for (const w of matchKey(m[0]).split(" ").filter(Boolean)) if (!isGlue(w)) outside.push(w);
    }
    if (outside.length > 2) return no(`«${outside.slice(0, 6).join(" ")}» lies outside every chain: mark the whole chain (each route its own chain)`);
  }
  return { verdict: "ACCEPTED" as const, checker: MARKUP_CHECKER_VERSION, output: { marks: out } };
}

/** A whole sentence: what stands before it is a stop, or the start of a line of the book (a paragraph, a heading), and so it
 *  ends. A comma counts too, since the old books are lightly punctuated; brackets, the marks our texts put at a line's head
 *  (#, |, $) and page marks do not matter, and a line that only wraps («~~») is no new line. Where a paragraph has hardly a
 *  stop in it (fewer than one in sixty words), nothing shows where a sentence begins, and the agent's own cut stands. */
const STOP = /[.!؟?:؛;،,*]/, PASS = /[\s«»"'()\[\]{}﴾﴿#$|~-]/;
export function sentenceEdge(text: string, start: number, end: number): boolean {
  const newLine = (i: number) => text[i] === "\n" && text.slice(i + 1, i + 3) !== "~~";
  let a = start - 1, b = end, head = false, tail = false;
  for (; a >= 0; a--) {
    if (newLine(a)) { head = true; break; }
    const page = /(?:PageV\d+P\d+[A-Z]?|ms\d+)$/.exec(text.slice(Math.max(0, a - 24), a + 1)); if (page) { a -= page[0].length - 1; continue; }
    if (!PASS.test(text[a])) break;
  }
  for (; b < text.length; b++) {
    if (newLine(b)) { tail = true; break; }
    const page = /^(?:PageV\d+P\d+[A-Z]?|ms\d+)/.exec(text.slice(b, b + 24)); if (page) { b += page[0].length - 1; continue; }
    if (!PASS.test(text[b])) break;
  }
  const last = text.slice(start, end).trimEnd().replace(/[«»"'()\[\]{}﴾﴿-]+$/, "").slice(-1);
  if ((head || a < 0 || STOP.test(text[a])) && (tail || b >= text.length || STOP.test(text[b]) || STOP.test(last))) return true;
  let p = start, q = end; while (p > 0 && !newLine(p - 1)) p--; while (q < text.length && !newLine(q)) q++;
  const par = text.slice(p, q);
  return (par.match(/[.!؟?:؛;،,]/g)?.length ?? 0) * 60 < words(par).length;
}
/** Where a verse's second half begins, when `half` is the last words of the mark; 0 when it is not. */
function tailAt(text: string, m: Span, half: string): number {
  const all = words(text.slice(m.start, m.end)), want = words(half), from = all.length - want.length;
  return want.length > 1 && from > 1 && want.every((w, i) => all[from + i].key === w.key) ? m.start + all[from].start : 0;
}
/** «said»: words told twice in one narration are his where someone says them after his name; the agent gives only the words. */
function saidPlace(task: { text: string; lead?: string }, m: Span, all: Span[]): Span | null {
  const ws = words(task.text), i0 = ws.findIndex((w) => w.start === m.start), want = words(task.text.slice(m.start, m.end)); if (i0 < 0 || !want.length) return null;
  const fits = (at: number) => { const b = matchKey(`${task.lead ?? ""} ${task.text.slice(0, at)}`).split(" ").filter(Boolean); return SAYS.test(b.slice(-8).join(" ")) && PROPHET.test(b.slice(-40).join(" ")); };
  if (fits(m.start)) return null;
  for (let i = i0 + 1; i + want.length <= ws.length; i++) if (want.every((w, j) => ws[i + j].key === w.key) && fits(ws[i].start) && !all.some((o) => o !== m && o.start < ws[i + want.length - 1].end && ws[i].start < o.end)) return { start: ws[i].start, end: ws[i + want.length - 1].end };
  return null;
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
  for (const r of sameMarks(results)) for (const m of r.output?.marks ?? []) {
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
