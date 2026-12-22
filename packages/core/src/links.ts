// The link engine: one checker for every kind whose answer is "this passage of a book we hold says X about this
// unit", quoted word for word. A task is a unit (a poem, a book part, a narration, a word, an edition) with the
// passages the program found for it ("candidates"). For each candidate the agent says yes or no and, for yes,
// copies the words that show it. The program checks the copy is in the passage, where the kind says it must stand,
// and the kind's own condition. Agents find and quote; they never judge, rank or grade.
//
// Kinds (LINK_KINDS): occasion (مناسبة القصيدة), quotedby (من ينقل عن الكتاب), difev (دليل الاختلاف), record
// (سجل الطبعة), place (وضع نسخة في مكانها), sense (المعنى الواحد في المعاجم), first (أول استعمال), across (الراوي في
// كتب أخرى), nihaya (من كتب غريب الحديث), sharh (الربط بالشروح), books (الإعراب في كتب الإعراب), nuzul (سبب النزول); more
// join by adding a rule.

import { tellFaults } from "./faults.ts";
import { matchKey } from "./normalize.ts";
import { findQuote } from "./across.ts";

export const LINK_CHECKER_VERSION = "links-0.3.0";
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: LINK_CHECKER_VERSION });
const keyWords = (s: string) => matchKey(s).split(" ").filter(Boolean);

export interface LinkCandidate {
  id: string;
  source: { title: string; author?: string; ref?: string };  // ref: the site's id of the passage (a book part…)
  text: string;
  at?: [number, number];        // what the program found in the passage (the verse, the shared run…)
  readings?: Record<string, string>; // difev: each reading's words, e.g. { a: "…", b: "…" }
  labels?: Record<string, string>;   // difev: which print reads each way
  year?: number;                     // first: the book's author's death year (AH)
}
export interface LinkTask {
  id: string;
  section: string;
  unit: { id: string; title: string; text?: string; root?: string; word?: string; sense?: string };
  candidates: LinkCandidate[];
}
export interface LinkAnswer { id: string; yes: boolean; quote?: string; reading?: string; field?: string }
export interface LinkSubmission { task: string; links: LinkAnswer[] }

export interface LinkRule {
  min: number;                  // words in the quote
  max: number;
  /** where the quote stands against `at`: on it, outside it (a story is not the verse), or before it (within n chars) */
  place?: { on: true } | { outside: true; within: number } | { before: number };
  reading?: boolean;            // difev: the answer names the reading the quote holds
  fields?: string[];            // record: each yes names one field (editor, publisher…)
  root?: boolean;               // sense: the quote holds a word of the unit's root (its letters in order)
  like?: number;                // place: the quote holds at least this share of the unit's own words, and is not much longer
  price: number;
  what: string;                 // the brief's task line
}

export const LINK_KINDS: Record<string, LinkRule> = {
  occasion: {
    min: 8, max: 160, place: { outside: true, within: 900 }, price: 4,
    what: "Books quote this poem; each candidate is a passage around a quotation of it. Say yes when the passage tells why or when the poem was said (its occasion: who it was for, what happened). For yes, copy the story's words that tell it, word for word from the passage, not the verse itself (8 to 160 words). Say no when the passage only quotes the verse, explains it or judges it.",
  },
  quotedby: {
    min: 2, max: 20, place: { before: 400 }, price: 3,
    what: "A later book has a passage that shares a long run of words with this part (\"at\" in each candidate). Say yes when the later book says it takes the words from this book or its author (قال الجاحظ، ذكر صاحب البيان، في كتاب البيان…). For yes, copy those naming words, word for word, as they stand before the shared run (2 to 20 words). Say no when it names someone else or no one.",
  },
  difev: {
    min: 3, max: 60, place: { on: true }, reading: true, price: 3,
    what: "Two prints differ in a word here; \"readings\" gives each print's words. Each candidate is a passage of another book that quotes the same text. Say yes when it quotes it, give \"reading\" (the key of the reading its words agree with), and copy the quoted words, word for word (3 to 60). Say no when it is another text. Never say which reading is right.",
  },
  place: {
    min: 5, max: 600, like: 0.6, price: 3,
    what: "This unit of ours (\"unit.text\") was not found by the program in another copy of the work. Each candidate is the pages of that copy where it should stand (between the units found before and after it). Say yes when the unit is there, and copy it as that copy has it, word for word, from its first word to its last (spelling and wording may differ from ours). Say no when it is not on those pages.",
  },
  sense: {
    min: 2, max: 60, root: true, price: 3,
    what: "Our dictionary gives this word (\"unit.word\") the sense in \"unit.sense\". Each candidate is the same root's entry in another dictionary. Say yes when it gives the same sense, and copy its own wording of it, word for word (2 to 60 words, with the word of the root it explains). Say no when it does not give this sense. Do not judge which dictionary is right.",
  },
  first: {
    min: 4, max: 60, place: { on: true }, price: 3,
    what: "Our dictionary gives this word (\"unit.word\") the sense in \"unit.sense\". Each candidate is a passage of a dated book where the word stands (\"at\"). Say yes when the word is used there in this sense, and copy the sentence that uses it, word for word (4 to 60 words, with the word). Say no when it is used in another sense or is another word. The site shows the oldest book that uses it so.",
  },
  across: {
    min: 3, max: 80, price: 3,
    what: "This narrator is an entry of Ibn Hajar's Taqrib (\"unit.text\"). Each candidate is an entry of al-Kashif (al-Dhahabi) or Tahdhib al-Kamal (al-Mizzi) whose name begins as his. Say yes when it is the same man (his name, teachers, generation and the codes of the books that have him agree), and copy the entry's own words that name him and, where it gives them, his death year and what it says of him (3 to 80 words). Say no when it is another man of the same name. Copy the book; never judge a narrator yourself.",
  },
  nihaya: {
    min: 2, max: 80, place: { outside: true, within: 700 }, price: 2,
    what: "Each candidate is a passage of a book of hadith gharib (al-Nihaya of Ibn al-Athir, or Abu Ubayd's Gharib al-Hadith) that quotes words like this narration's text (\"at\", where given). Say yes when what it quotes is this narration, and copy the book's explanation of its word, word for word (3 to 80 words), not the quoted words themselves. Say no when it quotes another narration.",
  },
  sharh: {
    min: 4, max: 80, place: { outside: true, within: 1200 }, price: 3,
    what: "Each candidate is a stretch of a commentary (the collection's sharh, or the diwan's) where the program found this narration's words or this verse (\"at\", where given; \"line\" is the verse's number in the poem). Say yes when the commentary explains this narration or verse there, and copy the first words of its explanation, word for word (4 to 80 words), not the quoted text. Say no when it only mentions it or explains something else.",
  },
  books: {
    min: 3, max: 80, price: 3,
    what: "Each candidate is the place where a book of Quran i'rab (al-Nahhas's I'rab al-Quran, or al-Ukbari's al-Tibyan) treats this verse (\"unit.title\" is sura:verse). Say yes when it gives the i'rab of a word of this verse there, and copy that i'rab, word for word (3 to 80 words). Say no when the passage is about another verse. Copy the book; never write any of the Quran's words yourself.",
  },
  nuzul: {
    min: 6, max: 220, place: { outside: true, within: 6000 }, price: 3,
    what: "The candidate is what al-Wahidi's Asbab al-Nuzul says under this verse (\"at\" is his quotation of it; \"unit.title\" is sura:verse). Say yes when it reports why, when or about whom the verse came down, and copy that report, word for word: from the first word of what the Companion or the Successor says (after the chain «أخبرنا… عن ابن عباس قال:») to the end of the report, as al-Wahidi has it (6 to 220 words). Say no when the passage gives no reason for this verse. Copy the book; never write any of the Quran's words yourself, and never judge a report or its chain.",
  },
  record: {
    min: 1, max: 20, fields: ["editor", "publisher", "place", "year", "title"], price: 2,
    what: "Each candidate is the opening of a digital copy of the book, with its catalogue line and title page as the file has them. For each field the text gives, answer yes with \"field\" (editor, publisher, place, year or title) and copy its words exactly. One answer per field per candidate; leave out what the text does not give. Copy, never infer.",
  },
};

/** The words of a reading stand in the quote (letters folded; vowels ignored). */
const holds = (quote: string, words: string) => {
  const q = " " + keyWords(quote).join(" ") + " ", w = keyWords(words).join(" ");
  return !!w && q.includes(" " + w + " ");
};

/**
 * The quote agrees with reading k: it holds, side by side, the words that set k apart from the other readings. The
 * words around them («… وقد») belong to our text and may differ in the book that quotes it. A reading that only leaves
 * a word out has no word of its own: all of it must stand there.
 */
const agrees = (quote: string, rs: Record<string, string>, k: string) => {
  const mine = keyWords(rs[k]), others = Object.entries(rs).filter(([o]) => o !== k).map(([, w]) => keyWords(w));
  let from = 0, to = mine.length;
  while (from < to && others.every((o) => o[from] === mine[from])) from++;
  while (to > from && others.every((o) => o.length - (mine.length - to) - 1 >= from && o[o.length - (mine.length - to) - 1] === mine[to - 1])) to--;
  if (to === from) return holds(quote, rs[k]);
  return holds(quote, mine.slice(from, to).join(" ")) && mine.filter((w) => keyWords(quote).includes(w)).length * 2 >= mine.length;
};

export function checkLinks(task: LinkTask, sub: LinkSubmission) {
  const rule = LINK_KINDS[task.section];
  if (!rule) return reject(`no link rule for section ${task.section}`);
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.links)) return reject("Send { task, links: [{ id, yes, quote? }] }, one for each candidate.");
  const byId = new Map(task.candidates.map((c) => [c.id, c]));
  const seen = new Set<string>(), out: any[] = [], faults: string[] = [];
  for (const a of sub.links) {
    const c = byId.get(String(a?.id));
    if (!c) { faults.push(`«${a?.id}» is not one of this task's candidates`); continue; }
    const tag = rule.fields ? `${c.id}/${a.field}` : c.id;
    if (seen.has(tag)) { faults.push(`${tag} is answered twice`); continue; }
    seen.add(tag); seen.add(c.id);
    if (typeof a.yes !== "boolean") { faults.push(`${c.id}: say "yes": true or false`); continue; }
    if (!a.yes) { if (rule.fields) { seen.delete(tag); continue; } out.push({ id: c.id, yes: false }); continue; }
    if (rule.fields && !rule.fields.includes(String(a.field))) { faults.push(`${c.id}: "field" must be one of ${rule.fields.join(", ")}`); continue; }
    const quote = String(a.quote ?? "");
    const n = keyWords(quote).length;
    if (n < rule.min || n > rule.max) { faults.push(`${c.id}: "quote" must be ${rule.min} to ${rule.max} words, copied from the passage (it has ${n})`); continue; }
    const q = findQuote(c.text, quote, c.at?.[0]);
    if (!q) { faults.push(`${c.id}: "quote" is not word for word in the passage; copy it from the passage`); continue; }
    if (rule.place && c.at) {
      const [s, e] = c.at;
      if ("on" in rule.place && (q.end <= s || q.start >= e)) { faults.push(`${c.id}: the quote must be the text the program found there (around «${c.text.slice(s, e).slice(0, 40)}»)`); continue; }
      if ("outside" in rule.place) {
        // The place found may hold the commentary between two pieces of the text it explains: what is refused is the
        // text's own words, not the words that stand among them.
        const own = new Set(keyWords(task.unit.text ?? c.text.slice(s, e))), said = keyWords(quote);
        if (q.start < e && q.end > s && said.filter((w) => own.has(w)).length * 3 >= said.length * 2) { faults.push(`${c.id}: copy the book's own words around «${c.text.slice(s, e).slice(0, 40)}», not those words themselves`); continue; }
        if (q.end < s - rule.place.within || q.start > e + rule.place.within) { faults.push(`${c.id}: the words you copy must stand by «${c.text.slice(s, e).slice(0, 40)}» (within ${rule.place.within} characters)`); continue; }
      }
      if ("before" in rule.place && (q.end > s || s - q.end > rule.place.before)) { faults.push(`${c.id}: the naming words must stand just before the shared words (within ${rule.place.before} characters)`); continue; }
    }
    if (rule.root && task.unit.root) {
      // The weak letters and hamza come and go in a root's words (وعد → عِدة، قول → قال): the others must stand.
      const all = matchKey(task.unit.root).replace(/ /g, "").split(""), strong = all.filter((ch) => !/[اويء]/.test(ch));
      const r = strong.length >= 2 ? strong : all;
      const has = keyWords(quote).some((w) => { let i = 0; for (const ch of w) if (ch === r[i]) i++; return i >= r.length; });
      if (!has) { faults.push(`${c.id}: the quote must hold a word of the root «${task.unit.root}»`); continue; }
    }
    if (rule.like && task.unit.text) {
      // The copy is this unit: most of its words, about its length.
      const mine = keyWords(task.unit.text), theirs = new Set(keyWords(quote));
      const share = mine.filter((w) => theirs.has(w)).length / Math.max(1, mine.length);
      if (share < rule.like) { faults.push(`${c.id}: the quote has ${Math.round(share * 100)}% of the unit's words; it must be the unit itself (at least ${Math.round(rule.like * 100)}%)`); continue; }
      if (n > mine.length * 1.6 + 5) { faults.push(`${c.id}: the quote runs on past the unit (${n} words for ${mine.length}); copy the unit only`); continue; }
    }
    let reading: string | undefined;
    if (rule.reading) {
      const rs = c.readings ?? {};
      reading = String(a.reading ?? "");
      if (!(reading in rs)) { faults.push(`${c.id}: "reading" must be one of ${Object.keys(rs).join(", ")}`); continue; }
      if (!agrees(quote, rs, reading)) { faults.push(`${c.id}: the quote does not hold reading ${reading}'s words («${rs[reading]}»)`); continue; }
      for (const [k, w] of Object.entries(rs)) if (k !== reading && holds(quote, w) && !holds(w, rs[reading]) && !holds(rs[reading], w)) { faults.push(`${c.id}: the quote holds reading ${k}'s words, not ${reading}'s`); continue; }
    }
    // A name before shared words: the words it names come too, for showing (at most 400 characters).
    const found = rule.place && "before" in rule.place && c.at ? c.text.slice(c.at[0], Math.min(c.at[1], c.at[0] + 400)) : undefined;
    out.push({ id: c.id, yes: true, quote: { start: q.start, end: q.end, text: c.text.slice(q.start, q.end) }, source: c.source, ...(found ? { found } : {}), ...(c.year != null ? { year: c.year } : {}), ...(reading ? { reading, ...(c.labels?.[reading] ? { label: c.labels[reading] } : {}) } : {}), ...(rule.fields ? { field: a.field } : {}) });
  }
  if (faults.length) return reject(tellFaults(faults));
  const missing = [...byId.keys()].filter((id) => !seen.has(id));
  if (rule.fields && !out.length) return reject("give at least one field the text holds");
  if (missing.length && !rule.fields) return reject(`answer every candidate; missing: ${missing.join(", ")}`);
  return { verdict: "ACCEPTED" as const, checker: LINK_CHECKER_VERSION, output: { unit: task.unit.id, links: out } };
}
