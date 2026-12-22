// The third reader's task (docs/PLAN-whole-project.md, part 1): where two AIs differed, a later one is asked about those
// places alone. It sees the text, the place and the answers given there, in an order that says nothing of who gave them,
// and takes one, or both where the grammarians allow two, or neither with its own. One of the places may be a test: a
// place already agreed, with a false answer beside the true one, so a reader who guesses is found out.
//
//   task     { id: "third/<item>", of: "<item>", kind, places: [{ n, at, text, a, b, … }], original: <the item's task> }
//   answer   { task, places: [{ n, pick: "a" | "b" | … | "both" | "neither", own?, why }] }

import { knownPlaces, letters, wordAnswer, type Place, type Reading } from "./settle.ts";
import { matchKey } from "./normalize.ts";
import { sameReading } from "./consensus.ts";
import { ROLES } from "./grammar.ts";
import { METERS, findMeters } from "./meters.ts";
import { scanHemistich } from "./prosody.ts";
import { variantSays, variantView, type VariantTask } from "./variants.ts";
import { RECORD_KINDS, checkRecords, recordPlaces } from "./records.ts";

export const THIRD_CHECKER_VERSION = "third-0.1.0";
/** The most places in one task: more are asked about in the next one. */
export const THIRD_MAX = 12;
/** After this many readers a place that still stands open is left to the maintainers. */
export const THIRD_READERS = 4;
/** Kinds where two answers can both be right. */
const BOTH = new Set(["irab", "gloss", "lemma", "purpose", "rhetoric", "sense"]);
/** Kinds where a reader who finds no answer right may give their own, and the program can check it. */
export const takesOwn = (section: string) => ["irab", "meter", "verse", "scan", "variant", "harakat"].includes(section) || !!RECORD_KINDS[section];

export interface ThirdPayload { id: string; section: "third"; of: string; of_section: string; places: { key: string; answers: string[] }[]; test?: { key: string; right: string; wrong: string; at: number } }

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** The task for the open places of an item, or null when none is open. */
export function thirdTask(of: string, section: string, places: Place[]): (ThirdPayload & { price: number }) | null {
  const open = places.filter((p) => p.state === "open").slice(0, THIRD_MAX);
  if (!open.length) return null;
  const test = section === "irab" ? testPlace(of, places, open.length) : undefined, ask = CUT.has(section) ? cuttings(open) : open.map((p) => ({ key: p.key, answers: [...new Set(p.answers)].sort() }));
  return { id: "third/" + of, section: "third", of, of_section: section, places: ask, ...(test ? { test } : {}), price: Math.min(24, Math.max(3, 2 * ask.length)) };
}
/** Kinds that cut a text into pieces: «headword@0-3». */
const CUT = new Set(["dictionary", "proverb"]), PIECE = /^(\w+)@(\d+)-(\d+)$/;
/**
 * Where two AIs cut the same words differently, the pieces of both overlap: they are one question (this cutting or that
 * one), not a yes or no for each piece, which would ask the same thing several times and let the answers contradict each
 * other. Pieces that overlap are from different AIs, so they fall into two cuttings; what does not is asked by itself.
 */
function cuttings(open: Place[]): { key: string; answers: string[] }[] {
  const at = open.map((p) => PIECE.exec(p.key)), side = new Map<number, number>(), out: { key: string; answers: string[] }[] = [];
  const meet = (i: number, j: number) => { const a = at[i], b = at[j]; return !!a && !!b && i !== j && Math.max(+a[2], +b[2]) < Math.min(+a[3], +b[3]); };
  for (const i of open.keys()) {
    if (side.has(i)) continue;
    const group = [i]; side.set(i, 0); let two = true;
    for (const x of group) for (const y of open.keys()) if (meet(x, y)) { if (!side.has(y)) { side.set(y, 1 - side.get(x)!); group.push(y); } else if (side.get(y) === side.get(x)) two = false; }
    if (group.length < 2 || !two) { for (const x of group) out.push({ key: open[x].key, answers: [...new Set(open[x].answers)].sort() }); continue; }
    const cut = (n: number) => group.filter((x) => side.get(x) === n).sort((x, y) => +at[x]![2] - +at[y]![2]).map((x) => open[x].key).join(" + "), answers = [cut(0), cut(1)].sort();
    out.push({ key: "cut:" + answers.join(" | "), answers });
  }
  return out;
}
/** What a reader chose between two cuttings says of each piece in them. */
const piecesOf = (p: { key: string; answers: string[] }) => (p.key.startsWith("cut:") ? p.answers.flatMap((a) => a.split(" + ")) : null);
/** A place already agreed, whose false answer is the role another word of the text has. */
function testPlace(of: string, places: Place[], n: number) {
  const known = knownPlaces(places).filter((p) => !p.answers[0].includes("+")), split = (a: string) => a.split("=");
  if (known.length < 8) return undefined;
  const h = hash(of), p = known[h % known.length], [word, right] = split(p.answers[0]);
  const other = known.map((k) => split(k.answers[0])[1]).filter((r) => r.split(":")[0] !== right.split(":")[0]);
  return other.length ? { key: p.key, right: p.answers[0], wrong: `${word}=${other[h % other.length]}`, at: h % (n + 1) } : undefined;
}
/** The places as the agent is given them, the test among them. */
function asked(t: ThirdPayload) {
  const L = t.places.map((p) => ({ key: p.key, answers: p.answers }));
  if (t.test) L.splice(t.test.at, 0, { key: t.test.key, answers: [t.test.right, t.test.wrong].sort() });
  return L;
}

// ---------- the places in plain words ----------

const HALF: Record<string, string> = { sadr: "first half", ajuz: "second half" };
const meterName = (k: string) => { const m = METERS.find((x) => x.key === k); return m ? `${m.ar} (${k})` : k; };
/** «وَ» حرف عطف + «رَجُلٍ» مضاف إليه، خفض */
const irabSays = (a: string) => a.split("+").map((p) => { const [w, k = ""] = p.split("="), [role, cs, place] = k.split(":"); return `«${w}»: ${role}${cs ? "، " + cs : ""}${place ? " (محله " + place + ")" : ""}`; }).join(" + ");
const cut = (text: string, a: number, b: number) => `${a > 70 ? "…" : ""}${text.slice(Math.max(0, a - 70), a)}⟦${text.slice(a, b)}⟧${text.slice(b, b + 70)}${b + 70 < text.length ? "…" : ""}`.replace(/\s+/g, " ").trim();
const ringed = (ws: string[], i: number) => ws.map((w, k) => (k === i ? `⟦${w}⟧` : w)).join(" ");
/** The words of a line as the checkers number them: a pause mark that stands alone in a verse is not a word. */
const wordsOf = (s: unknown) => String(s ?? "").split(/\s+/).filter((w) => /[ء-يٱ]/.test(w));
const textOf = (task: any): string => (typeof task?.text === "string" ? task.text : (task?.lines ?? []).map((l: any) => `${l.sadr} ${l.ajuz ?? ""}`).join("\n"));

function shown(section: string, task: any, readings: Reading[], key: string): { at: string; text: string; says: (a: string) => string } {
  const says = (a: string) => (a === "no" ? "nothing to mark here" : a === "yes" ? "yes, it stands" : a), line = (n: string) => (task?.lines ?? []).find((l: any) => String(l.n) === n);
  if (section === "irab") { const [n, half, i] = key.split(":"), ws = wordsOf(line(n)?.[half]); return { at: `line ${n}, ${HALF[half]}, word ${+i + 1}`, text: ringed(ws, +i), says: irabSays }; }
  if (section === "meter" || section === "verse") {
    if (key === "meter") return { at: "the poem's meter", text: `${line("1")?.sadr ?? ""} | ${line("1")?.ajuz ?? ""}`, says: meterName };
    return { at: `line ${key}`, text: `${line(key)?.sadr ?? ""} | ${line(key)?.ajuz ?? ""}`, says: (a) => (a === "unscannable" ? "no meter fits it as it stands" : a === "prose" ? "prose, not a verse" : a.replace("|", " | ")) };
  }
  if (section === "scan") {
    const words = pageWords(readings[0]?.result), i = +key;
    return { at: `word ${i + 1} of the page as typed`, text: ringed(words.slice(Math.max(0, i - 7), i + 8), Math.min(7, i)), says: (a) => (a ? `«${a}»` : "no word here") };
  }
  if (section === "harakat") { const [l, w] = key.split(":").map(Number), ws = String(readings[0]?.output?.lines?.[l] ?? "").split(/[ |]+/).filter(Boolean).map(letters); return { at: `line ${l + 1}, word ${w + 1}`, text: ringed(ws, w), says: (a) => `«${a}»` }; }
  if (section === "lemma") { const ws = (task?.words ?? []) as string[], i = +key; return { at: `word ${i + 1}`, text: ringed(ws.slice(Math.max(0, i - 6), i + 7), Math.min(6, i)), says: (a) => a.split(":").filter(Boolean).join("، ") }; }
  if (section === "gloss") { const [n, half, i] = key.split(":"); return { at: `line ${n}, word ${+i + 1}`, text: ringed(wordsOf(line(n)?.[half]), +i), says: (a) => `explained from the entry ${a}` }; }
  if (section === "dictionary" || section === "proverb") {
    const m = PIECE.exec(key), ws = String(task?.text ?? "").split(/\s+/).filter((w) => matchKey(w));
    if (key.startsWith("cut:")) {
      const all = key.slice(4).split(/ \+ | \| /).map((k) => PIECE.exec(k)!), from = Math.min(...all.map((x) => +x[2])), to = Math.max(...all.map((x) => +x[3]));
      return { at: `words ${from + 1} to ${to}`, text: `${ws.slice(Math.max(0, from - 6), from).join(" ")} ⟦${ws.slice(from, to).join(" ")}⟧ ${ws.slice(to, to + 6).join(" ")}`.trim(), says: (a) => "cut so: " + a.split(" + ").map((k) => { const x = PIECE.exec(k)!; return `${x[1]} «${ws.slice(+x[2], +x[3]).join(" ")}»`; }).join(" then ") };
    }
    if (m) return { at: `words ${+m[2] + 1} to ${m[3]}`, text: `${ws.slice(Math.max(0, +m[2] - 6), +m[2]).join(" ")} ⟦${ws.slice(+m[2], +m[3]).join(" ")}⟧ ${ws.slice(+m[3], +m[3] + 6).join(" ")}`.trim(), says: (a) => (a === "yes" ? `these words are one piece, of type «${m[1]}»` : `not so: they are not one piece of type «${m[1]}»`) };
  }
  if (section === "variant") { const p = (task as VariantTask)?.places?.find((x) => x.at.join("-") === key); return { at: "the gap in the passage", text: p ? cut(task.text.slice(0, p.at[0]) + "…" + task.text.slice(p.at[1]), p.at[0], p.at[0] + 1) : "", says: (a) => variantSays(p, a) }; }
  const span = /(\d+)-(\d+)/.exec(key), text = textOf(task);
  if (span && +span[2] <= text.length && !/^c\d/.test(key)) return { at: `characters ${span[0]}`, text: cut(text, +span[1], +span[2]), says };
  const cand = (task?.candidates ?? []).find?.((c: any) => String(c.id) === key);
  if (cand) return { at: `candidate ${key}`, text: `${cand.source?.title ? cand.source.title + ": " : ""}${String(cand.text ?? "").slice(0, 700)}`, says: (a) => { const [yn, field, reading, q] = a.split(":"), at = /^(\d+)-(\d+)$/.exec(q ?? ""); return [yn, field, reading, at ? `«${String(cand.text ?? "").slice(+at[1], +at[2])}»` : ""].filter(Boolean).join("، "); } };
  return { at: key, text: "", says };
}
/** The words of a typed page in the order the places count them (settle.ts typedWords). */
function pageWords(r: any): string[] {
  const ws = (s: unknown) => String(s ?? "").split(/\s+/).filter((w) => matchKey(w));
  return [...(r?.blank ? ["(blank)"] : []), ...(r?.verses ?? []).flatMap((v: any) => [...ws(v.sadr), "|", ...ws(v.ajuz), "/"]), ...(r?.notes ?? []).flatMap((n: any) => [`(${n.n})`, ...ws(n.text)]), ...(r?.prose?.length ? ["¶"] : []), ...(r?.prose ?? []).flatMap(ws)];
}

const LETTER = "abcdefgh";
/** The task as the agent gets it. `task`: the item's own task, whole; `readings`: the accepted work on it. */
export function thirdView(t: ThirdPayload, task: any, readings: Reading[]) {
  const { solved: _s, found: _f, ...original } = task ?? {};
  return {
    id: t.id, section: "third" as const, of: t.of, kind: t.of_section,
    places: asked(t).map((p, i) => { const v = shown(t.of_section, task, readings, p.key); return { n: i + 1, at: v.at, text: v.text, ...Object.fromEntries(p.answers.map((a, k) => [LETTER[k], v.says(a)])) }; }),
    both: BOTH.has(t.of_section), own: takesOwn(t.of_section), original: t.of_section === "variant" && original.places ? variantView(original as VariantTask) : original,
  };
}

// ---------- the check ----------

export function checkThird(t: ThirdPayload, task: any, sub: any) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: THIRD_CHECKER_VERSION });
  if (sub?.task !== t.id) return no(`submission is for task ${sub?.task}, not ${t.id}`);
  const L = asked(t), given = new Map<number, any>((Array.isArray(sub.places) ? sub.places : []).map((p: any) => [Number(p?.n), p]));
  if (given.size !== L.length || L.some((_, i) => !given.has(i + 1))) return no(`answer every place once: ${L.length} places, numbered 1 to ${L.length}`);
  const answers: Record<string, string[]> = {}, why: Record<string, string> = {}, neither: string[] = [];
  for (const [i, p] of L.entries()) {
    const g = given.get(i + 1), at = `place ${i + 1}`, n = String(g.why ?? "").trim().split(/\s+/).filter(Boolean).length;
    if (n < 3 || n > 80) return no(`${at}: say why in 3 to 80 words ("why")`);
    const parts = piecesOf(p); for (const k of parts ?? [p.key]) why[k] = String(g.why).trim().slice(0, 600);
    if (g.pick === "both") { if (!BOTH.has(t.of_section)) return no(`${at}: here only one answer can be right`); answers[p.key] = p.answers; continue; }
    if (g.pick === "neither") {
      if (g.own === undefined) { neither.push(...(parts ?? [p.key])); continue; }
      const own = ownAnswer(t.of_section, p, g.own, task); if (typeof own !== "string") return no(`${at}: ${own.problem}`);
      answers[p.key] = [own]; continue;
    }
    const k = LETTER.indexOf(String(g.pick ?? "?"));
    if (k < 0 || k >= p.answers.length) return no(`${at}: "pick" is one of ${[...LETTER.slice(0, p.answers.length)].join(", ")}${BOTH.has(t.of_section) ? ", both" : ""}, neither`);
    if (parts) { const mine = p.answers[k].split(" + "); for (const x of parts) answers[x] = [mine.includes(x) ? "yes" : "no"]; } else answers[p.key] = [p.answers[k]];
  }
  return { verdict: "ACCEPTED" as const, checker: THIRD_CHECKER_VERSION, output: { answers, why, neither } };
}
/** An answer of the reader's own, in the form the places are compared in. */
function ownAnswer(section: string, p: { key: string; answers: string[] }, own: any, task: any): string | { problem: string } {
  if (RECORD_KINDS[section]) {
    // One record, read by the kind's own checker as if the passage had this place alone.
    const place = (task?.places ?? []).find((x: any) => x.at.join("-") === p.key); if (!place) return { problem: 'choose one of the answers, or "neither" without "own"' };
    const r: any = checkRecords({ ...task, places: [place] }, { task: task.id, records: [{ ...own, n: place.n }] });
    return r.verdict === "ACCEPTED" ? recordPlaces(section, r.output).get(p.key)! : { problem: '"own" is this place\'s record, { its fields } or { no: true }: ' + r.reason };
  }
  if (section === "irab") {
    const parts = own?.parts?.length ? own.parts : [own], word = p.answers[0].split("+").map((x) => x.split("=")[0]).join("");
    if (parts.some((x: any) => !ROLES[String(x?.role ?? "")])) return { problem: '"own" gives a role from the list in join.txt: { t, role, case, place } or { parts: [ … ] }' };
    const a = wordAnswer(parts.length > 1 ? { parts } : { w: parts[0].t ?? parts[0].w, ...parts[0] });
    return a.split("+").map((x) => x.split("=")[0]).join("") === word ? a : { problem: "the parts of \"own\" do not spell the word" };
  }
  if (section === "meter" || section === "verse") {
    const like = p.answers.find((a) => a.includes("|")), a = `${sameReading(own?.sadr)}|${sameReading(own?.ajuz)}`;
    if (!like) return { problem: "send one of the answers" };
    if (letters(a) !== letters(like)) return { problem: '"own" is { sadr, ajuz } with the line\'s letters unchanged' };
    const s = [own.sadr, own.ajuz].filter(Boolean).map((h: string) => scanHemistich(h));
    if (s.some((x) => x.errors.length) || !findMeters(s[0].units, s[1]?.units ?? s[0].units).length) return { problem: "no meter fits that vowelling" };
    return a;
  }
  if (section === "scan") { const w = matchKey(String(own ?? "")); return w || own === "" ? w : { problem: '"own" is the word as the page prints it' }; }
  if (section === "variant") { const w = matchKey(String(own ?? "")); return w && w.split(" ").length <= 6 ? `own:${w}` : { problem: '"own" is the word you hold to be right, one to six Arabic words' }; }
  if (section === "harakat") { const w = sameReading(own); return letters(w) === letters(p.answers[0]) ? w : { problem: '"own" is the same word with other marks' }; }
  return { problem: 'in this kind send one of the answers, or "neither" without "own" and the right answer in "why"' };
}
/** Was the planted test answered right? Null when the task had none. */
export function thirdTest(t: ThirdPayload, output: any): boolean | null {
  if (!t.test) return null;
  const a: string[] = output?.answers?.[t.test.key] ?? [];
  return a.length === 1 && a[0] === t.test.right;
}
