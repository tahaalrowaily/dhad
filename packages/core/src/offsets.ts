// An agent copies the words it means; the place where they stand is the program's to find. Quotations, verses, rhymed
// clauses and marks may come with "text" in place of "start" and "end": the first run of the same words (vowels and line
// breaks aside) after the one before it, else anywhere in the text. Used by the CLI and by the server alike, so an agent
// that sends its work straight to the API needs no counting either.
//
// The words are looked for as the text spells them first («على» is not «علي»), then with the letters folded. A word the
// text writes with و ف ب ل ك before it («وَزَيْدٌ») may be given without them: the place then starts after them.
import { matchKey, stripMarks } from "./normalize.ts";
import { words } from "./baseline.ts";
import { MARKUP } from "./markup.ts";

/** Kinds whose answers name places in the task's text. */
const PLACED = new Set(["citation", "evidence", "saj", ...Object.keys(MARKUP)]);

/** The submission with every "text" turned into its place. Throws, in words for the agent, where the words are not there. */
export function fillOffsets(sub: any, text: string): any {
  const ws = words(text), keys = ws.map((w) => w.key), plain = (s: string) => stripMarks(s).replace(/ـ/g, "");
  const raws = ws.map((w) => plain(text.slice(w.start, w.end)));
  const at = (L: string[], want: string[], from: number) => { for (let i = from; i + want.length <= L.length; i++) if (want.every((k, j) => L[i + j] === k)) return i; return -1; };
  /** The first word stands with a particle written on to it. */
  const joined = (want: string[], from: number) => { for (let i = from; i + want.length <= keys.length; i++) if (keys[i].endsWith(want[0]) && /^[وف]?[بلك]?$/.test(keys[i].slice(0, -want[0].length)) && want.every((k, j) => !j || keys[i + j] === k)) return i; return -1; };
  /** Where the letters after the first n of a word start. */
  const past = (i: number, n: number) => { let p = ws[i].start; for (let k = 0; k < n; p++) if (/[ء-يٱ]/.test(text[p])) k++; while (/[\u064B-\u065F\u0670]/.test(text[p])) p++; return p; };
  let after = 0, chainEnd = -1;
  const list = (L: any[], keepOn = false) => {
    if (!keepOn) { after = 0; chainEnd = -1; }
    return L.map((c: any) => {
      if (!c || typeof c !== "object" || (typeof c.start === "number" && typeof c.end === "number")) return c;
      if (!c.text) throw new Error('Each one needs its words in "text", copied from the task (or its start and end).');
      const said = String(c.text), want = matchKey(said).split(" ").filter(Boolean), raw = words(said).map((w) => plain(said.slice(w.start, w.end)));
      let i = -1, start = -1;
      // A chain, then its men: they are looked for inside it, and the next chain after it.
      if (c.label === "chain" && chainEnd > after) after = chainEnd;
      // A man with a و written on to him («وزائدة») is met inside his chain before a bare namesake after it.
      if (want.length && c.label !== "chain" && chainEnd > after) {
        const inside = (k: number) => (k >= 0 && k + want.length <= chainEnd ? k : -1);
        i = raw.length === want.length ? inside(at(raws, raw, after)) : -1; if (i < 0) i = inside(at(keys, want, after));
        if (i < 0 && (want.length > 1 || want[0].length > 2) && (i = inside(joined(want, after))) >= 0) start = past(i, keys[i].length - want[0].length);
      }
      if (want.length && i < 0) {
        for (const from of [after, 0]) { if (i < 0 && raw.length === want.length) i = at(raws, raw, from); if (i < 0) i = at(keys, want, from); }
        for (const from of [after, 0]) if (i < 0 && (want.length > 1 || want[0].length > 2) && (i = joined(want, from)) >= 0) start = past(i, keys[i].length - want[0].length);
      }
      if (i < 0) throw new Error(`These words are not in the text as written: «${said.slice(0, 120)}». Copy them from the task.`);
      after = c.label === "chain" ? i : i + want.length;
      if (c.label === "chain") chainEnd = i + want.length;
      const { text: _, ...rest } = c;
      return { ...rest, start: start < 0 ? ws[i].start : start, end: ws[i + want.length - 1].end };
    });
  };
  if (Array.isArray(sub?.marks)) return { ...sub, marks: list(sub.marks).map((m: any, i: number) => (sub.marks[i]?.pair ? { ...m, pair: list([sub.marks[i].pair])[0] } : m)) };
  // Runs of rhymed prose follow one another: each is looked for after the one before it.
  if (Array.isArray(sub?.runs)) return { ...sub, runs: sub.runs.map((r: any) => (Array.isArray(r?.clauses) ? { ...r, clauses: list(r.clauses, true) } : r)) };
  if (Array.isArray(sub?.claims)) return { ...sub, claims: list(sub.claims) };
  if (Array.isArray(sub?.verses)) return { ...sub, verses: list(sub.verses) };
  return sub;
}
/** The same for a task of any kind: a kind whose answers name no places is returned as it is. */
export function withPlaces(task: { section: string; text?: string }, sub: any): { sub: any } | { problem: string } {
  if (!PLACED.has(task.section) || typeof task.text !== "string") return { sub };
  try { return { sub: fillOffsets(sub, task.text) }; } catch (e) { return { problem: (e as Error).message }; }
}
