// Settling work place by place (docs/PLAN-whole-project.md, part 1). An item (a page of the Quran's parsing, a poem) is
// read by several AIs, and what they say is compared for each place in it (a word, a line, a passage), not as a whole:
//
//   one      one AI read it
//   agreed   two AIs of different families say the same, or one says more and nothing contradicts
//   settled  two differed there, and a later AI, asked about that place alone, sides with one of them
//   both     a later AI finds both right (the grammarians allow two readings), and both are shown
//   open     they differ and nobody has settled it; the only places a third AI is asked about
//
// Three rules keep «two agreed» honest. Two copies of one company's AI make the same mistakes, so agreement needs two
// families. A vague answer («حرف») that fits both sides of a dispute backs neither. And «I cannot» is not an answer: it
// neither agrees nor disputes, so a line one AI gave up on waits for a second reader, not for a judge.

import { sameReading, irabKey, partsOf, sameMarks, sameMeanings, sameQuotes, nearKeys } from "./consensus.ts";
import { matchKey } from "./normalize.ts";
import { RECORD_KINDS, recordPlaces, relateRecords } from "./records.ts";
import { FORM_KINDS, formPlaces, relateForms } from "./forms.ts";
import { variantPlaces } from "./variants.ts";

/** The kinds settled this way: their readers work without seeing what others answered. Not here: `citation`, whose
 *  readers are shown what was already found and add to it, `oss` (a maintainer merges it) and the translated books. */
export const SETTLED = new Set(["meter", "irab", "verse", "scan", "harakat", "lemma", "gloss", "dictionary", "proverb", "evidence", "saj", "gist", "spell", "bio", "rijal", "wd", "author", "titlepage", "scanhead", "takhrij", "lost", "pacross", "wit",
  "structure", "isnad", "names", "purpose", "rhetoric", "said", "occasion", "quotedby", "difev", "record", "place", "sense", "first", "across", "nihaya", "sharh", "books", "nuzul", "source", "variant", "morph", ...Object.keys(RECORD_KINDS), ...Object.keys(FORM_KINDS)]);

export type State = "one" | "agreed" | "settled" | "both" | "open";
export interface Reading { owner: string; family: string | null; result: any; output: any }
/** A later AI's work on the open places alone: its answer for each, or two where both are right. */
export interface Third { owner: string; family: string | null; answers: Record<string, string[]> }
export interface Place { key: string; state: State; answers: string[]; owners: string[]; families: number; kin?: true }

/** The company behind a model's name, or null when the name says nothing (such work never makes two agree). */
export function familyOf(model: unknown): string | null {
  const s = String(model ?? "").toLowerCase();
  for (const [f, re] of [["claude", /claude|opus|sonnet|haiku|fable/], ["deepseek", /deepseek/], ["gpt", /gpt|codex|openai|\bo\d\b/], ["gemini", /gemini|gemma/], ["qwen", /qwen|qwq/],
    ["kimi", /kimi|moonshot/], ["glm", /\bglm|zhipu/], ["grok", /grok/], ["llama", /llama/], ["mistral", /mistral|mixtral|magistral/], ["allam", /allam/], ["jais", /jais/], ["falcon", /falcon/], ["fanar", /fanar/]] as const) if (re.test(s)) return f;
  return null;
}

// ---------- the places of an item, and what a reading says for each ----------

const SETS = new Set(["citation", "saj", "evidence", "proverb", "dictionary", "morph", "scan", "gist", "oss", "harakat", "spell"]);
/** Kinds whose answer for a passage is a yes or a no and the words that show it: the same yes with other words agrees. */
const PASSAGES = new Set(["occasion", "quotedby", "difev", "record", "place", "sense", "first", "across", "nihaya", "sharh", "books", "nuzul", "wit"]);
const MARKED = new Set(["structure", "isnad", "names", "purpose", "rhetoric", "said"]);
/** Kinds whose readers choose what to answer (which words are hard, which names they are sure of): what only one of them
 *  answered is no dispute, and does not keep the item waiting. */
const CHOSEN = new Set(["gloss", "rijal", "titlepage", "source", "saj"]);
/** A word's parts as one text: «letters=role|case|place» joined by «+», which `relate` can read back. */
export const wordAnswer = (w: any) => (w?.parts?.length ? w.parts : [w]).map((p: any) => `${letters(p?.t ?? p?.w ?? w?.w)}=${irabKey(p)}`).join("+");
export const letters = (s: unknown) => String(s ?? "").replace(/ٱ/g, "ا").replace(/[^ء-غف-ي]/g, "");

export function placesOf(section: string, result: any, output: any): Map<string, string> {
  const m = new Map<string, string>();
  if (RECORD_KINDS[section]) return recordPlaces(section, output);
  if (FORM_KINDS[section]) return formPlaces(section, output);
  if (section === "variant") return variantPlaces(output);
  if (section === "irab" && Array.isArray(result?.lines)) {
    for (const l of result.lines) for (const half of ["sadr", "ajuz"]) (Array.isArray(l?.[half]) ? l[half] : []).forEach((w: any, i: number) => m.set(`${l.n}:${half}:${i}`, wordAnswer(w)));
    return m;
  }
  if ((section === "meter" || section === "verse") && Array.isArray(result?.lines)) {
    if (section === "meter") m.set("meter", String(result.meter ?? ""));
    for (const l of result.lines) m.set(String(l.n), l.not_verse ? "prose" : l.unscannable ? "unscannable" : `${sameReading(l.sadr)}|${sameReading(l.ajuz)}`);
    return m;
  }
  if (section === "harakat" && !output?.plain) {
    (output?.lines ?? []).forEach((l: string, i: number) => l.split(/[ |]+/).filter(Boolean).forEach((w, k) => m.set(`${i}:${k}`, sameReading(w))));
    return m;
  }
  if (section === "evidence") {
    for (const v of output?.verses ?? []) { const [, ...rest] = partsOf(section, null, { verses: [{ ...v, refs: [] }] })[0].split(":"); m.set(`${v.start}-${v.end}`, rest.join(":")); for (const r of v.refs ?? []) m.set("ref:" + r, "yes"); }
    return m;
  }
  if (section === "gloss") { for (const g of output?.glosses ?? []) m.set(g.key, g.entry); return m; }
  if (section === "source") { for (const f of output?.found ?? []) m.set(f.key, "yes"); if (!m.size) m.set("none", "yes"); return m; }
  if (section === "author") { m.set("died", output?.unknown ? "unknown" : String(output?.died_ce)); if (!output?.unknown) m.set("free", output?.free ? "yes" : "no"); return m; }
  if (section === "isnad" && !output?.none) { for (const k of output?.marks ?? []) m.set(`${k.start}-${k.end}:${k.pair ?? ""}`, k.who ? `${k.label}=${k.who}` : k.label); return m; }
  if (section === "rijal") m.set("same", output?.same === false ? "no" : "yes");
  for (const p of partsOf(section, result, output)) {
    if (section === "rijal" && p === "other") continue;
    const s = p.split(":");
    if (SETS.has(section)) m.set(p, "yes");
    else if (MARKED.has(section)) m.set(s.slice(1).join(":") || "none", s[0]);
    else if (section === "rijal" && s.length > 2) m.set(s.slice(0, 2).join(":"), s.slice(2).join(":"));
    else m.set(s[0], s.slice(1).join(":") || "yes");
  }
  return m;
}
/** «I cannot»: a line its reader could not scan, an author whose years nobody found. */
const passed = (a: string) => a === "unscannable" || a === "unknown" || a === "unclear:";
/** Kinds where a reader finds things: what one found and another passed over is a difference to settle. */
const finds = (section: string) => (SETS.has(section) && section !== "saj") || MARKED.has(section) || section === "scanhead"; // rhymed prose one reader passed over is not denied: the program proved its rhyme

/** A line of a diwan the program itself matched to the quoted verse: one reader finding it and another not is no dispute. */
const proven = (section: string, key: string) => section === "evidence" && key.startsWith("ref:");

// ---------- how two answers for one place stand to each other ----------

/** same: one answer. finer: `b` says more than `a` (or the other way) and nothing in them contradicts. */
export type Relation = "same" | "finer" | "conflict";
const PARTICLE = /^(حرف|أداة|هاء السكت)/;
interface Tok { from: number; to: number; t: string; role: string; cs: string; place: string }
const toks = (s: string): Tok[] => { let at = 0; return s.split("+").map((p) => { const [t, k = ""] = p.split("="), [role = "", cs = "", place = ""] = k.split(":"), from = at; at += t.length; return { from, to: at, t, role, cs, place }; }); };
/** Particles the grammar books give two names at once («لم: حرف نفي وجزم»، «أن: حرف مصدري ونصب»): either name is right. */
const NAMES: [RegExp, RegExp][] = [[/^(لم|لما)$/, /نفي|جزم/], [/^لن$/, /نفي|نصب/], [/^(أن|كي)$/, /مصدري|نصب/], [/^(إن|أن)$/, /ناسخ|توكيد/]];
/** One role says what the other says and more: «خبر» and «خبر إن»; the second object is an object. */
const within = (x: string, y: string) => (!PARTICLE.test(x) && (y.startsWith(x + " ") || x.startsWith(y + " "))) || (/^مفعول (به|ثان|ثالث)$/.test(x) && /^مفعول (به|ثان|ثالث)$/.test(y) && (x === "مفعول به" || y === "مفعول به"));
/** The endings a word is cut before («أنفق+تم»، not «أنفقت+م»). */
const ENDING = /^(تم|هم|كم|نا|ني|وا|ها|هما|كما|تما|هن|كن|تن)$/;

export function relate(section: string, a: string, b: string): Relation {
  if (a === b) return "same";
  if (RECORD_KINDS[section]) return relateRecords(section, a, b);
  if (FORM_KINDS[section]) return relateForms(a, b);
  if (section === "meter" || section === "verse" || section === "harakat") return marksWithin(a, b) || marksWithin(b, a) ? "finer" : "conflict";
  // The same yes shown by another place of the passage is the same yes.
  if (PASSAGES.has(section)) { const bare = (s: string) => s.split(":").map((x) => (/^\d*-\d*$/.test(x) ? "" : x)).join(":"); return bare(a) === bare(b) ? "finer" : "conflict"; }
  // A title page: one copied the field with more of what stands beside it (a rank, a quarter of the town, the volume). «شرح ديوان …» is another book than the diwan.
  if (section === "titlepage") { const [s, l] = a.length < b.length ? [a, b] : [b, a]; return l.startsWith(s + " ") || (l.endsWith(" " + s) || l.endsWith(" ب" + s) ? !/(?:^| )(?:شرح|مختصر|حاشيه|تلخيص|تهذيب|ذيل|فهرس|نقد|مفتاح|تعليق|منتخب)/.test(l.slice(0, -s.length)) : false) ? "finer" : "conflict"; }
  // A name marked, and the same name marked and linked to its entry.
  if (section === "isnad") return a.split("=")[0] === b.split("=")[0] && (!a.includes("=") || !b.includes("=")) ? "finer" : "conflict";
  if (section !== "irab") return "conflict";
  const A = toks(a), B = toks(b), alike = (p: Tok, q: Tok) => (p.role === q.role || within(p.role, q.role)) && p.cs === q.cs && (p.place === q.place || !p.place || !q.place);
  // The same parts with the same roles, cut a letter earlier or later («أنفق+تم»، «أنفقت+م»).
  if (A.length === B.length && A.every((p, i) => alike(p, B[i]) || (p.role === "حرف" && PARTICLE.test(B[i].role)) || (B[i].role === "حرف" && PARTICLE.test(p.role)))) return "finer";
  for (const p of A) for (const q of B) {
    if (Math.min(p.to, q.to) <= Math.max(p.from, q.from)) continue;
    if (alike(p, q)) continue;
    // One left the word whole and gave it its main part's role; the other cut it («قَالُوا»: the verb, and the pronoun).
    const [big, cut] = p.to - p.from > q.to - q.from ? [p, B] : q.to - q.from > p.to - p.from ? [q, A] : [null, A];
    if (big) { const inside = cut.filter((x) => x.from >= big.from && x.to <= big.to); if (inside.length > 1 && inside.some((x) => (x.role === big.role && (x.cs === big.cs || !x.cs || !big.cs)) || (big.role === "حرف" && PARTICLE.test(x.role)))) continue; }
    // «حرف» says less than «حرف استئناف», and does not contradict it.
    if (PARTICLE.test(p.role) && PARTICLE.test(q.role) && (p.role === "حرف" || q.role === "حرف" || NAMES.some(([w, r]) => w.test(p.t) && r.test(p.role) && r.test(q.role)))) continue;
    return "conflict";
  }
  return "finer";
}
/** Every mark of `a` is in `b`, on the same letters: `b` only writes more of them. */
function marksWithin(a: string, b: string) {
  const cut = (s: string) => { const o: [string, string][] = []; for (const c of s) if (/[ً-ْٰ]/.test(c)) { if (o.length) o[o.length - 1][1] += c; } else o.push([c, ""]); return o; };
  const A = cut(a), B = cut(b);
  return A.length === B.length && A.every(([c, m], i) => c === B[i][0] && [...m].every((x) => B[i][1].includes(x)));
}
/** Of answers that do not contradict, the one that says most. */
const fullest = (L: string[]) => [...L].sort((x, y) => detail(y) - detail(x))[0];
const detail = (s: string) => s.split("+").filter((p, i) => i && ENDING.test(p.split("=")[0])).length * 5 + s.split("+").length * 40 + s.split("+").filter((p) => !/=حرف(:|$)/.test(p)).length * 20 + (s.match(/[ً-ْٰ]/g)?.length ?? 0) + Math.min(19, s.length / 20);

// ---------- settling ----------

/** Each person's latest reading, and what it says for each place. */
function readAt(section: string, readings: Reading[], group: (owner: string) => string) {
  const latest = new Map<string, Reading>();
  for (const r of sameMeanings(sameQuotes(sameMarks(readings.map((r) => ({ ...r, section }))), section), section)) latest.set(group(r.owner), r);
  const L = [...latest], typed = section === "scan" ? typedPlaces(L.map(([, r]) => r)) : null;
  const read = L.map(([who, r], i) => ({ who, family: r.family, at: typed ? typed[i] : placesOf(section, r.result, r.output) }));
  for (const [i, r] of read.entries()) for (const e of read.slice(0, i)) for (const [k, to] of nearKeys(section, e.at.keys(), r.at.keys())) { r.at.set(to, r.at.get(k)!); r.at.delete(k); }
  let keys = [...new Set(read.flatMap((r) => [...r.at.keys()]))];
  // «There is nothing here» is not a place of its own once a reader found something: each thing found is.
  if (finds(section) && keys.length > 1) keys = keys.filter((k) => k !== "none" && k !== "plain" && k !== "blank");
  return { read, keys, latest: L.map(([, r]) => r) };
}

/** A word of a typed page: where it stands in the typing (a verse's half, a note, a paragraph), and the word as compared. */
interface Typed { at: (string | number)[]; start: number; end: number; key: string; raw: string }
function typedWords(r: any): Typed[] {
  const out: Typed[] = [], add = (at: (string | number)[], s: unknown) => { for (const m of String(s ?? "").matchAll(/\S+/g)) { const key = matchKey(m[0]).replace(/ /g, ""); if (key) out.push({ at, start: m.index, end: m.index + m[0].length, key, raw: m[0] }); } };
  const mark = (key: string) => out.push({ at: [], start: 0, end: 0, key, raw: key });
  if (r?.blank) mark("(blank)");
  (r?.verses ?? []).forEach((v: any, i: number) => { add(["verses", i, "sadr"], v.sadr); mark("|"); add(["verses", i, "ajuz"], v.ajuz); mark("/"); });
  (r?.notes ?? []).forEach((n: any, i: number) => { mark("#" + n.n); add(["notes", i, "text"], n.text); });
  if (r?.prose?.length) mark("¶"); // paragraphs are not compared: the words are, whatever the paragraphs
  (r?.prose ?? []).forEach((p: any, i: number) => add(["prose", i], p));
  return out;
}
/** Every typing of a page, laid word against word over the first one: the key is the word's place in the first. */
function typedPlaces(readings: Reading[]): Map<string, string>[] {
  const frame = typedWords(readings[0]?.result).map((w) => w.key);
  return readings.map((r, i) => { const m = new Map(frame.map((w, k) => [String(k), w])); if (i) for (const [k, v] of layOver(frame, typedWords(r.result).map((w) => w.key))) m.set(String(k), v); return m; });
}
/** What `b` has at each word of `a` where they differ, in the words of `say`. Spaces are no difference: «و بابه» is «وبابه». */
export function layOver(a: string[], b: string[], say: string[] = b): Map<number, string> {
  const out = new Map<number, string>();
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e), S = say.slice(s, b.length - e), n = A.length, m = B.length;
  if (!n && !m) return out;
  const W = m + 1, L = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * W + j] = A[i] === B[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
  const run = (i0: number, i1: number, j0: number, j1: number) => {
    const x = A.slice(i0, i1), z = B.slice(j0, j1), y = S.slice(j0, j1);
    if (x.join("") === z.join("")) return;
    if (!x.length) { const k = Math.max(0, s + i0 - 1); out.set(k, `${out.get(k) ?? a[k] ?? ""} ${y.join(" ")}`.trim()); return; }
    if (x.length === y.length) return x.forEach((w, k) => { if (w !== z[k]) out.set(s + i0 + k, y[k]); });
    x.forEach((_, k) => out.set(s + i0 + k, k ? "" : y.join(" ")));
  };
  let i = 0, j = 0, i0 = 0, j0 = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { run(i0, i, j0, j); i++; j++; i0 = i; j0 = j; }
    else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) i++; else j++;
  }
  run(i0, n, j0, m);
  return out;
}

/** Where an item stands: closed when every place is agreed, settled or both; what waits for a second reader; what is in dispute. */
export interface Standing { places: Place[]; closed: boolean; waiting: number; open: string[]; readers: number }
export function standingOf(section: string, readings: Reading[], thirds: Third[] = [], group: (owner: string) => string = (o) => o): Standing {
  const places = settle(section, readings, thirds, group), readers = new Set(readings.map((r) => group(r.owner))).size;
  const two = new Set(readings.map((r) => r.family).filter(Boolean)).size > 1 && readers > 1, met = CHOSEN.has(section) && two;
  const waiting = met ? 0 : places.filter((p) => p.state === "one" && !(two && proven(section, p.key))).length, open = openPlaces(places);
  // Two readers who both found nothing agree on it, when they are of two families.
  const nothing = !places.length && new Set(readings.map((r) => r.family).filter(Boolean)).size > 1 && readers > 1;
  return { places, closed: nothing || (places.length > 0 && !waiting && !open.length), waiting: places.length ? waiting : nothing ? 0 : 1, open, readers };
}
/** How many places stand at each state, for a page to show. */
export const tally = (p: Place[]) => p.reduce((n, x) => { n[x.state]++; return n; }, { one: 0, agreed: 0, settled: 0, both: 0, open: 0 } as Record<State, number>);

/**
 * One reading to show: the reader whose words stand in most places, with every other place as it was agreed or settled.
 * For the kinds shown whole (a vowelling, a parsing, a typed page); the others count each mark or passage by itself.
 */
export function agreedReading(section: string, readings: Reading[], places: Place[], group: (owner: string) => string = (o) => o): { result: any; output: any } | null {
  if (!readings.length) return null;
  const { read, latest } = readAt(section, readings, group), at = new Map(places.map((p) => [p.key, p]));
  const fits = (i: number, p: Place) => { const a = read[i].at.get(p.key); return a !== undefined && relate(section, a, p.answers[0]) === "same"; };
  const score = read.map((_, i) => places.filter((p) => p.state !== "open" && fits(i, p)).length), best = score.reduce((b, n, i) => (n >= score[b] ? i : b), 0);
  const base = latest[best];
  if (read.length < 2 || !["meter", "irab", "verse", "scan"].includes(section)) return { result: base.result, output: base.output };
  const result = structuredClone(base.result), output = structuredClone(base.output), wrong = places.filter((p) => p.state !== "open" && !fits(best, p));
  const from = (p: Place) => latest[read.findIndex((_, i) => fits(i, p))];
  if (section === "irab") for (const p of wrong) {
    const [n, half, i] = p.key.split(":"), src = from(p)?.result?.lines?.find((l: any) => String(l.n) === n)?.[half]?.[+i], line = result?.lines?.find((l: any) => String(l.n) === n);
    if (src && line?.[half]) line[half][+i] = src;
  }
  if (section === "meter" || section === "verse") for (const p of wrong) {
    const src = from(p); if (!src) continue;
    if (p.key === "meter") { result.meter = src.result.meter; continue; }
    const put = (list: any[] | undefined, other: any[] | undefined) => { const i = list?.findIndex((l) => String(l.n) === p.key) ?? -1, o = other?.find((l) => String(l.n) === p.key); if (!list) return; if (i >= 0) { if (o) list[i] = o; else list.splice(i, 1); } else if (o) list.push(o); };
    put(result.lines, src.result.lines); put(output?.lines, src.output?.lines); put(output?.unscannable, src.output?.unscannable); put(output?.not_verse, src.output?.not_verse);
  }
  if (section === "scan" && wrong.length) return agreedScan(latest, places, read.map((r) => r.at));
  return { result, output };
}
/** A page's places count the first typing's words, so what was agreed is written over that typing, word by word, in the
 *  spelling of a reader who typed it so (the places themselves are compared with hamzas and dots folded). */
function agreedScan(latest: Reading[], places: Place[], at: Map<string, string>[]) {
  const words = typedWords(latest[0].result), keys = words.map((w) => w.key), result = structuredClone(latest[0].result);
  const typedBy = latest.map((r) => { const L = typedWords(r.result); return layOver(keys, L.map((w) => w.key), L.map((w) => w.raw)); });
  for (const p of [...places].sort((x, y) => +y.key - +x.key)) {
    const w = words[+p.key]; if (!w?.at.length || p.state === "open" || p.answers[0] === w.key) continue;
    const by = at.findIndex((m) => m.get(p.key) === p.answers[0]), raw = by > 0 ? typedBy[by].get(+p.key) ?? p.answers[0] : p.answers[0];
    const box = w.at.length === 3 ? result[w.at[0]][w.at[1]] : result[w.at[0]], k = w.at.at(-1)!;
    box[k] = (box[k].slice(0, w.start) + raw + box[k].slice(w.end)).replace(/ {2,}/g, " ").trim();
  }
  return { result, output: latest[0].output };
}

/** `group` names the person behind an owner, so linked accounts count once. Each person's latest reading counts. */
export function settle(section: string, readings: Reading[], thirds: Third[] = [], group: (owner: string) => string = (o) => o): Place[] {
  const { read, keys } = readAt(section, readings, group);
  const places = keys.map((key): Place => {
    const said = read.flatMap((r) => { const a = r.at.get(key); return a !== undefined ? [{ who: r.who, family: r.family, a }] : finds(section) && !proven(section, key) ? [{ who: r.who, family: r.family, a: "no" }] : []; });
    const tried = said.filter((v) => !passed(v.a)), votes = tried.length ? tried : said;
    const later = thirds.filter((t) => t.answers[key]?.length && !votes.some((v) => v.who === group(t.owner)));
    const sides = sidesOf(section, votes), owners = votes.map((v) => v.who);
    const place = (state: State, answers: string[], families: number, kin?: true): Place => ({ key, state, answers, owners: [...owners, ...later.map((t) => group(t.owner))], families, ...(kin ? { kin } : {}) });
    const wide = (s: Side) => new Set(s.votes.map((v) => v.family).filter(Boolean)).size;
    if (sides.length < 2) { const s = sides[0], n = wide(s); return s.votes.length < 2 ? place("one", [s.answer], n) : n > 1 ? place("agreed", [s.answer], n) : place("one", [s.answer], n, true); }
    // They differ: only a later reader, asked about this place alone, settles it.
    const both = later.find((t) => sides.filter((s) => t.answers[key].some((a) => relate(section, a, s.answer) !== "conflict")).length > 1);
    if (both) return place("both", sides.map((s) => s.answer), sides.length);
    const all = sidesOf(section, [...votes, ...later.map((t) => ({ who: group(t.owner), family: t.family, a: t.answers[key][0] }))]).sort((x, y) => y.votes.length - x.votes.length);
    if (all[0].votes.length > (all[1]?.votes.length ?? 0) && all[0].votes.length > 1 && wide(all[0]) > 1) return place("settled", [all[0].answer], wide(all[0]));
    return place("open", all.map((s) => s.answer), all.length);
  });
  // A form agreed to be empty (a page with no writing on it) has nothing left to ask, whatever one reader wrote in it.
  const none = FORM_KINDS[section] && places.find((p) => p.key === "none" && p.state !== "one" && p.state !== "open" && (p.answers[0] === "yes" || p.answers[0] === "unknown"));
  return none ? [none] : places;
}

interface Vote { who: string; family: string | null; a: string }
interface Side { answer: string; votes: Vote[] }
/** The sides of a place: answers that do not contradict stand together; one that fits two sides backs neither. */
function sidesOf(section: string, votes: Vote[]): Side[] {
  const clear: Vote[][] = [], rest: Vote[] = [], fits = (v: Vote, s: Vote[]) => s.every((x) => relate(section, v.a, x.a) !== "conflict");
  const vague = (v: Vote) => { const others = votes.filter((x) => x !== v && relate(section, v.a, x.a) !== "conflict"); return others.some((x, i) => others.slice(i + 1).some((y) => relate(section, x.a, y.a) === "conflict")); };
  for (const v of votes) { if (vague(v)) { rest.push(v); continue; } const s = clear.find((c) => fits(v, c)); if (s) s.push(v); else clear.push([v]); }
  if (!clear.length) clear.push(rest);
  return clear.map((s) => ({ answer: fullest(s.map((v) => v.a)), votes: s }));
}

/** The places a third AI is asked about. */
export const openPlaces = (p: Place[]) => p.filter((x) => x.state === "open").map((x) => x.key);
/** The places whose answer is known well enough to test another AI with, without telling it. */
export const knownPlaces = (p: Place[]) => p.filter((x) => x.state === "agreed" || x.state === "settled");
/** An item can be a hidden test once this many of its places are known. */
export const TEST_PLACES = 8;
/** How a reading does on the known places: right, or in conflict with what is known (saying less is not a mistake). */
export function testReading(section: string, known: Place[], r: { result: any; output: any }): { asked: number; right: number } {
  const at = placesOf(section, r.result, r.output); let right = 0;
  for (const k of known) { const a = at.get(k.key) ?? (finds(section) ? "no" : undefined); if (a !== undefined && relate(section, a, k.answers[0]) !== "conflict") right++; }
  return { asked: known.length, right };
}
