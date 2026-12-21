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

import { sameReading, irabKey, partsOf, sameMarks, sameQuotes } from "./consensus.ts";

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

const SETS = new Set(["citation", "saj", "evidence", "proverb", "dictionary", "morph", "scan", "gist", "oss", "harakat"]);
const MARKED = new Set(["structure", "isnad", "names", "purpose", "rhetoric", "said"]);
/** A word's parts as one text: «letters=role|case|place» joined by «+», which `relate` can read back. */
const wordAnswer = (w: any) => (w?.parts?.length ? w.parts : [w]).map((p: any) => `${letters(p?.t ?? p?.w ?? w?.w)}=${irabKey(p)}`).join("+");
const letters = (s: unknown) => String(s ?? "").replace(/ٱ/g, "ا").replace(/[^ء-غف-ي]/g, "");

export function placesOf(section: string, result: any, output: any): Map<string, string> {
  const m = new Map<string, string>();
  if (section === "irab" && Array.isArray(result?.lines)) {
    for (const l of result.lines) for (const half of ["sadr", "ajuz"]) (Array.isArray(l?.[half]) ? l[half] : []).forEach((w: any, i: number) => m.set(`${l.n}:${half}:${i}`, wordAnswer(w)));
    return m;
  }
  if (section === "meter" && Array.isArray(result?.lines)) {
    m.set("meter", String(result.meter ?? ""));
    for (const l of result.lines) m.set(String(l.n), l.unscannable ? "unscannable" : `${sameReading(l.sadr)}|${sameReading(l.ajuz)}`);
    return m;
  }
  for (const p of partsOf(section, result, output)) {
    const s = p.split(":");
    if (SETS.has(section)) m.set(p, "yes");
    else if (MARKED.has(section)) m.set(s.slice(1).join(":") || "none", s[0]);
    else if (section === "rijal" && s.length > 2) m.set(s.slice(0, 2).join(":"), s.slice(2).join(":"));
    else m.set(s[0], s.slice(1).join(":") || "yes");
  }
  return m;
}
/** «I cannot»: a line its reader could not scan. */
const passed = (a: string) => a === "unscannable";
/** Kinds where a reader finds things: what one found and another passed over is a difference to settle. */
const finds = (section: string) => SETS.has(section) || MARKED.has(section);

// ---------- how two answers for one place stand to each other ----------

/** same: one answer. finer: `b` says more than `a` (or the other way) and nothing in them contradicts. */
export type Relation = "same" | "finer" | "conflict";
const PARTICLE = /^(حرف|أداة|هاء السكت)/;
interface Tok { from: number; to: number; role: string; cs: string; place: string }
const toks = (s: string): Tok[] => { let at = 0; return s.split("+").map((p) => { const [t, k = ""] = p.split("="), [role = "", cs = "", place = ""] = k.split(":"), from = at; at += t.length; return { from, to: at, role, cs, place }; }); };

export function relate(section: string, a: string, b: string): Relation {
  if (a === b) return "same";
  if (section === "meter") return marksWithin(a, b) || marksWithin(b, a) ? "finer" : "conflict";
  if (section !== "irab") return "conflict";
  const A = toks(a), B = toks(b);
  for (const p of A) for (const q of B) {
    if (Math.min(p.to, q.to) <= Math.max(p.from, q.from)) continue;
    if (p.role === q.role && p.cs === q.cs && (p.place === q.place || !p.place || !q.place)) continue;
    // One left the word whole and gave it its main part's role; the other cut it («قَالُوا»: the verb, and the pronoun).
    const [big, cut] = p.to - p.from > q.to - q.from ? [p, B] : q.to - q.from > p.to - p.from ? [q, A] : [null, A];
    if (big) { const inside = cut.filter((x) => x.from >= big.from && x.to <= big.to); if (inside.length > 1 && inside.some((x) => x.role === big.role && (x.cs === big.cs || !x.cs || !big.cs))) continue; }
    // «حرف» says less than «حرف استئناف», and does not contradict it.
    if (PARTICLE.test(p.role) && PARTICLE.test(q.role) && (p.role === "حرف" || q.role === "حرف")) continue;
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
const detail = (s: string) => s.split("+").length * 40 + s.split("+").filter((p) => !/=حرف(:|$)/.test(p)).length * 20 + (s.match(/[ً-ْٰ]/g)?.length ?? 0) + Math.min(19, s.length / 20);

// ---------- settling ----------

/** `group` names the person behind an owner, so linked accounts count once. Each person's latest reading counts. */
export function settle(section: string, readings: Reading[], thirds: Third[] = [], group: (owner: string) => string = (o) => o): Place[] {
  const latest = new Map<string, Reading>();
  for (const r of sameQuotes(sameMarks(readings.map((r) => ({ ...r, section }))), section)) latest.set(group(r.owner), r);
  const read = [...latest].map(([who, r]) => ({ who, family: r.family, at: placesOf(section, r.result, r.output) })), keys = [...new Set(read.flatMap((r) => [...r.at.keys()]))];
  return keys.map((key) => {
    const said = read.flatMap((r) => { const a = r.at.get(key); return a !== undefined ? [{ who: r.who, family: r.family, a }] : finds(section) ? [{ who: r.who, family: r.family, a: "no" }] : []; });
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
