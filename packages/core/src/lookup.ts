// The roots a written word may come from, closest guess first, for finding its dictionary entries (GET /api/lookup), and
// the piece of a long entry that speaks of the word. Guesses are cheap: each is one key of an index, and only real roots answer.

import { matchKey } from "./normalize.ts";

/** Letters folded as dict_index.root_key has them (migration 0020): every hamza one letter, marks and tatweel gone. */
export const rootFold = (s: string) => matchKey(s.replace(/آ/g, "ءا").replace(/[أإؤئ]/g, "ء")).replace(/ /g, "").replace(/ى/g, "ي");

const FRONT = ["وال", "بال", "فال", "كال", "لل", "ال", "و", "ف", "ب", "ك", "ل"];
const BACK = ["ات", "ون", "ين", "ان", "اء", "ها", "هم", "ة", "ه", "كما", "هما", "كم", "كن", "هن", "نا", "ني", "ت", "ك", "ي", "وا", "ا"];
const MAX = 90;

export function lookupForms(raw: string): string[] {
  const w = rootFold(raw.trim().split(/\s+/)[0] ?? "");
  if (w.length < 2) return [];
  const forms = new Set<string>([w]), add = (f: string) => { if (f.length >= 2) forms.add(f); };
  // Twice, so stacked additions come off too («وبالقلم»: و, then بال).
  for (let pass = 0; pass < 2; pass++) for (const f of [...forms]) for (const p of FRONT) if (f.startsWith(p)) add(f.slice(p.length));
  for (let pass = 0; pass < 2; pass++) for (const f of [...forms]) for (const s of BACK) if (f.endsWith(s) && f.length - s.length >= (s.length > 1 && pass === 0 ? 2 : 3)) add(f.slice(0, -s.length));
  // The additions of the derived verbs: استـ (الاستخارة، أستقدرك), انـ, and the ت inside افتعل (اجتمع).
  for (const f of [...forms]) {
    const m = /^(?:ا|ء|م|ي|ت|ن)?ست(.{2,})$/.exec(f) ?? /^(?:ا|ء|م|ي|ت|ن)ن(.{3,})$/.exec(f); if (m) add(m[1]);
    const t = /^(?:ا|ء|م|ي|ت|ن)(.)ت(.{2,})$/.exec(f); if (t) add(t[1] + t[2]);
  }
  // The م of participles and places (مكتوب، مكتب), the present prefixes (يكتب) and the أ of plurals (أشجار), on longer words.
  for (const f of [...forms]) if (f.length >= 4) for (const p of ["م", "ي", "ت", "ن", "ء", "ا"]) if (f.startsWith(p)) add(f.slice(1));
  // Patterns with a long vowel inside (كتاب، كبير، رسول) drop it to give the root.
  for (const f of [...forms]) if (f.length >= 4) for (let k = 1; k < f.length - 1; k++) if ("اوي".includes(f[k])) add(f.slice(0, k) + f.slice(k + 1));
  // A weak root shows ا where its و or ي was: «خار» خير, «قال» قول, «دعا» دعو.
  for (const f of [...forms]) if (f.length === 3) { if (f[1] === "ا") { add(f[0] + "ي" + f[2]); add(f[0] + "و" + f[2]); } if (f[2] === "ا") { add(f.slice(0, 2) + "و"); add(f.slice(0, 2) + "ي"); } }
  // Doubled roots are written with two letters («مد» for مدد).
  for (const f of [...forms]) if (f.length === 2) forms.add(f + f[1]);
  // Roots have three letters, four at most: of the guesses that are not the word itself, those come first.
  const all = [...forms], near = (f: string) => (f.length === 3 ? 0 : f.length === 4 ? 1 : 2);
  return [w, ...all.slice(1).map((f, i) => ({ f, i })).sort((a, b) => Math.min(near(a.f), 1) - Math.min(near(b.f), 1) || a.i - b.i).map((x) => x.f)].slice(0, MAX);
}

/** Entries of the closest guesses, but not all of one root: a wrong guess («قلت» for «فقالت») must not hide the right one. */
export function pickEntries<T extends { root: string }>(hits: T[], most = 8, each = 3): T[] {
  const n = new Map<string, number>(), first: T[] = [], rest: T[] = [];
  for (const h of hits) { const c = n.get(h.root) ?? 0; n.set(h.root, c + 1); (c < each ? first : rest).push(h); }
  const got = new Set([...first, ...rest].slice(0, most));
  return hits.filter((h) => got.has(h));
}

/**
 * The piece of an entry that holds the word: from a few words before the first place the word stands (with or without
 * what is attached to it), at most `size` letters. An entry that does not hold it gives its opening.
 */
export function passageOf(text: string, raw: string, size = 420): string {
  if (text.length <= size) return text;
  const w = rootFold(raw.trim().split(/\s+/)[0] ?? ""), tries = [...new Set([w, ...FRONT.filter((p) => w.startsWith(p)).map((p) => w.slice(p.length))])].filter((x) => x.length >= 3);
  // One letter in, so that «أستقدرك» finds «واستقدر»; and without its pronoun.
  const stems = [...new Set(tries.flatMap((x) => [x, ...["ك", "ه", "ها", "هم", "كم", "نا", "ني", "ي", "ة", "ت"].filter((s) => x.endsWith(s) && x.length - s.length >= 4).map((s) => x.slice(0, -s.length))]).flatMap((x) => (/^[ءايتن]ست/.test(x) ? [x, x.slice(1)] : [x])))].sort((a, b) => b.length - a.length);
  const ws = [...text.matchAll(/\S+/g)].map((m) => ({ at: m.index!, k: rootFold(m[0]) }));
  for (const s of stems) {
    const i = ws.findIndex((x) => x.k.includes(s));
    if (i < 0) continue;
    const from = i < 6 ? 0 : ws[i - 5].at, end = Math.min(text.length, from + size), cut = end < text.length ? text.lastIndexOf(" ", end) : end;
    return (from ? "… " : "") + text.slice(from, cut > from ? cut : end) + (end < text.length ? " …" : "");
  }
  const cut = text.lastIndexOf(" ", size);
  return text.slice(0, cut > 0 ? cut : size) + " …";
}
