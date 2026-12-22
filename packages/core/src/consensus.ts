// Community trust: many owners' agents may work the same item. Each accepted result is cut into parts
// (a line, a quotation, a piece of an entry, a word's tag, a form found), and the item's trust comes
// from how many different owners gave the same parts: one is a single piece of work, two agree, three
// or more are trusted. Results given after the item's work was public are counted apart, since they
// could have been copied.

import { morphFold } from "./morph.ts";
import { METERS, meterKey } from "./meters.ts";
import { matchKey } from "./normalize.ts";
import { noSpaces } from "./transcribe.ts";
import { carriesRoot } from "./dictionary.ts";
import { isFunctionWord } from "./lemma.ts";
import { RECORD_KINDS, recordPlaces } from "./records.ts";
import { FORM_KINDS, formPlaces } from "./forms.ts";
import { variantPlaces } from "./variants.ts";


export interface Contribution { owner: string; section: string; result: any; output: any; independent: boolean }

/**
 * Vowelled text as a key for comparing two owners' work: the same reading written another way gives the same key.
 * Marks in one order (a shadda before or after its vowel), ٱ (the wasla) as ا, the dagger alif and the small waw and
 * ya of the Quran's spelling («ٱللَّٰهِ», «وَحْدَهُۥ»), and the sukun and tatweel some agents leave out are folded away;
 * a different vowel (مُنْصِبُ, مُنْصِبِ) still differs.
 */
export function sameReading(s: unknown): string {
  return String(s ?? "").normalize("NFC").replace(/ٱ/g, "ا").replace(/ى(?=[َُِّ])/g, "ي").replace(/[ٰۥۦْۡـ]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * A parsed part's role, case and place as a key. Conventions that say the same thing give the same key: a verb has no
 * place in i'rab (some agents wrote فتح or سكون there, others nothing); a particle has no case; and the first object of
 * a verb with two is its مفعول به. Real differences (عطف or استئناف, نعت or بدل) still differ.
 */
export function irabKey(p: any): string {
  const v = (x: unknown) => { const s = String(x ?? "").replace(/\s+/g, " ").trim(); return s === "لا محل" ? "" : s; };
  const role = v(p?.role), verb = /^(فعل|اسم فعل)/.test(role), particle = /^(حرف|أداة|هاء السكت)/.test(role);
  return `${role === "مفعول أول" ? "مفعول به" : role}:${particle ? "" : v(p?.case)}:${verb || particle ? "" : v(p?.place)}`;
}

/**
 * Two marks of one label that cover the same words are one mark, even where one agent took a word more («بأبي المغيث»,
 * «أبي المغيث»; «شمس هوت», «شمس هوت من فلك»): one holds the other, or they share half of all their letters. Each later
 * mark takes the place of the first it equals, so it counts with it. So does a chain begun at «وحماد» by one and at
 * «حماد» by the other, or a word earlier, and each man in it. One figure of one kind on some of the same words
 * («فما برح الوراد», «الوراد من كل منزع») is one figure, wherever each reader ended it.
 */
const cover = (a: number[], b: number[]) => { const n = Math.min(a[1], b[1]) - Math.max(a[0], b[0]); return n > 0 && (n === Math.min(a[1] - a[0], b[1] - b[0]) || n / (Math.max(a[1], b[1]) - Math.min(a[0], b[0])) >= 0.5); };
/** A name as it may stand in a text: «وخالد»، «لخالد»، «للبيهقي», «أبي بكر» are خالد, البيهقي, أبو بكر. */
const nameForms = (s: string) => { const w = s.replace(/(^| )(?:[وف]?[بل]?)اب[اي](?= )/g, "$1ابو"), out = new Set([w]); for (const x of [w, w.replace(/^[وف]/, "")]) for (const y of [x, x.replace(/^لل/, "ال"), x.replace(/^[بلك]/, "")]) if (y.split(" ")[0].length > 2) out.add(y); return out; };
export const sameName = (a: string, b: string) => { const B = nameForms(b); return [...nameForms(a)].some((x) => B.has(x)); };
export function sameMarks<T extends { output?: any; section?: string }>(items: T[]): T[] {
  const seen: any[] = [];
  return items.map((it) => {
    if (!Array.isArray(it.output?.marks) || it.section === "said") return it;
    const mine = new Set<any>();
    const m0: any[] = it.output.marks, marks = m0.map((m: any) => {
      if (!Number.isInteger(m.start) || (it.section !== "isnad" && (m.who || m.label === "chain" || m.label === "narrator"))) return m;
      const p = m.pair ? (m.pair[0] < m.start ? { ...m, start: m.pair[0], end: m.pair[1], pair: [m.start, m.end] } : m) : m;
      // A name is the same name wherever in the text each reader first marked it.
      const f = (p.name ? seen.find((s) => !mine.has(s) && s.label === p.label && s.name && sameName(s.name, p.name)) : undefined) ?? seen.find((s) => !mine.has(s) && s.label === p.label && !!s.pair === !!p.pair && (cover([s.start, s.end], [p.start, p.end]) || (it.section === "rhetoric" && !p.pair && Math.min(s.end, p.end) - Math.max(s.start, p.start) > 2)) && (!p.pair || cover(s.pair, p.pair)));
      if (f) { mine.add(f); return { ...p, start: f.start, end: f.end, ...(f.pair ? { pair: f.pair } : {}) }; }
      // One figure under two names («المنية أنشبت»: metaphor, metonymy) is one place with two answers, which a third can choose between.
      const other = (it.section === "rhetoric" || it.section === "names") && !p.pair ? seen.find((s) => !mine.has(s) && !s.pair && s.label !== p.label && cover([s.start, s.end], [p.start, p.end]) && !m0.some((x: any) => x.label === s.label && cover([s.start, s.end], [x.start, x.end]))) : undefined;
      if (other) { mine.add(other); return { ...p, start: other.start, end: other.end }; }
      seen.push(p); mine.add(p); return p;
    });
    return { ...it, output: { ...it.output, marks } };
  });
}

/** The kinds whose answer is a passage of a book, copied as the proof of a yes. (A title page's fields are compared as words.) */
const QUOTED = new Set(["occasion", "quotedby", "difev", "place", "sense", "first", "across", "nihaya", "sharh", "books", "nuzul", "wit"]);
/**
 * Two agents who say yes to the same passage and copy the same place of it give one answer, even where one began or
 * ended a few words away: the copies hold one another, or share half of their letters (the rule of sameMarks). Every
 * later copy takes the place of the first it equals. Measured on 2026-12-20: two models gave the same yes or no on
 * every passage but one, and «differed» in two of three only by such words.
 */
export function sameQuotes<T extends { output?: any; section?: string }>(items: T[], section?: string): T[] {
  const seen = new Map<string, any[]>();
  return items.map((it) => {
    const list = it.output?.links ? "links" : it.output?.passages ? "passages" : "";
    if (!list || !QUOTED.has(section ?? it.section ?? "") || !Array.isArray(it.output[list])) return it;
    return { ...it, output: { ...it.output, [list]: it.output[list].map((l: any) => {
      if (!Number.isInteger(l?.quote?.start)) return l;
      const k = `${l.source?.ref ?? ""}|${l.id}|${l.reading ?? ""}|${l.line ?? ""}`, at = seen.get(k) ?? [], f = at.find((q) => cover([q.start, q.end], [l.quote.start, l.quote.end]));
      if (f) return { ...l, quote: f };
      at.push(l.quote); seen.set(k, at); return l;
    }) } };
  });
}

const FILLER = new Set(["يقال", "قال", "قيل", "قوله", "قولك", "قولهم", "باب", "رجل", "شيء", "فلان", "جمع", "واحد", "معني", "غير", "كان"].map(matchKey));
/** The words of an explanation that carry its meaning: not the word explained, not «يقال», not particles. */
const meaningWords = (explain: string, root: string): Set<string> => {
  const out = new Set<string>(), strong = matchKey(root).replace(/[اويىءؤئ ]/g, "").length > 1; // «ألا» is in half the words
  for (const w of matchKey(explain).split(" ")) {
    const b = w.replace(/^(و|ف)?(ال|بال|لل|كال)?(?=...)/, "").replace(/(?<=...)(ها|هم|ات|ون|ين|ه|ا)$/, "");
    if (b.length > 1 && !isFunctionWord(w) && !FILLER.has(b) && !(strong && carriesRoot(w, root))) { out.add(b); const bones = b.replace(/^ت(?=...)/, "").replace(/(?<=...)ت$/, "").replace(/[اويىءؤئ]/g, ""); if (bones.length > 2) out.add("~" + bones); } // «السكون»، «سكن»
  }
  return out;
};
/**
 * One meaning told by two dictionaries is one answer, and the better for it: a later reader's gloss of the same word from
 * the same root, whose explanation shares a word of meaning with an earlier one, takes that one's entry in the
 * comparison. What each reader quoted stays in the result. Measured on 2026-12-22: of 141 words two readers both
 * explained, 61 were given the same entry and nearly all the rest the same meaning out of another dictionary.
 */
export function sameMeanings<T extends { result?: any; output?: any; section?: string }>(items: T[], section?: string): T[] {
  const seen = new Map<string, { root: string; entry: string; words: Set<string> }[]>();
  return items.map((it) => {
    if ((section ?? it.section) !== "gloss" || !Array.isArray(it.output?.glosses)) return it;
    const said = new Map((it.result?.glosses ?? []).map((g: any) => [`${g.n}:${g.half}:${g.i}`, String(g.explain ?? "")]));
    return { ...it, output: { ...it.output, glosses: it.output.glosses.map((g: any) => {
      const root = matchKey(g.root ?? "").replace(/ /g, "").replace(/[ويىءؤئ]/g, "ا"), words = meaningWords(said.get(g.key) as string ?? "", g.root ?? ""), at = seen.get(g.key) ?? [];
      const f = at.find((x) => x.entry === g.entry || (x.root === root && [...words].some((w) => x.words.has(w))));
      if (f) return { ...g, entry: f.entry };
      seen.set(g.key, [...at, { root, entry: g.entry, words }]); return g;
    }) } };
  });
}

/** The pieces of an entry cut into types, each by the words it holds: a bracket or a colon on either side is no difference. */
const pieces = (segs: any[]): string[] => {
  let at = 0; const out: string[] = [];
  for (const s of segs) { const n = matchKey(String(s?.text ?? "")).split(" ").filter(Boolean).length; if (n) out.push(`${s.type}@${at}-${at + n}`); at += n; }
  return out;
};

/** Kinds that cut a text into pieces, or mark clauses in it: the key ends in the piece's place, «sense@4-11», «120-160». */
const CUT_UP = new Set(["dictionary", "proverb", "saj"]);
const PLACE = /^(?:(\w+)@)?(\d+)-(\d+)$/;
/**
 * A piece begun or ended a word or two away is the same piece: of one type, and the shared part is at least half of the
 * two together. A clause of rhymed prose is known by the word it ends on. The later keys take the name of the first
 * they equal; the kinds that cut nothing up come back as they are.
 */
export function nearKeys(section: string, first: Iterable<string>, later: Iterable<string>): Map<string, string> {
  const out = new Map<string, string>(); if (!CUT_UP.has(section)) return out;
  const F = [...first], L = [...later], free = F.filter((k) => !L.includes(k)).map((k) => PLACE.exec(k)).filter((m) => !!m);
  for (const k of L) {
    const m = PLACE.exec(k); if (!m || F.includes(k)) continue;
    const share = (x: RegExpExecArray) => { const both = Math.min(+x[3], +m[3]) - Math.max(+x[2], +m[2]), all = Math.max(+x[3], +m[3]) - Math.min(+x[2], +m[2]); return section === "saj" ? (x[3] === m[3] ? 1 : 0) : both / all; };
    const best = free.filter((x) => x[1] === m[1] && share(x) >= 0.5).sort((x, y) => share(y) - share(x))[0];
    if (best) { out.set(k, best[0]); free.splice(free.indexOf(best), 1); }
  }
  return out;
}

/** A title page's field as it is compared: vowels, hamza forms, capitals and a loose «و» aside; a year by its number, a town by its name. */
const foldField = (field: string, s: string) => {
  const t = s.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/(^|\s)و\s+(?=[ء-ي])/g, "$1و").replace(/\s+/g, " ").trim().toLowerCase();
  if (field === "year") return (t.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/\d{3,4}/g) ?? [t]).join(" ");
  return field === "place" ? t.replace(/^(?:ب?(?:مدينه|بلده|محروسه) |ب(?=ال|مصر|بيروت|دمشق|بغداد|بولاق))/, "") : t;
};

/** The parts of one accepted result, each a short key; the same work gives the same keys. */
export function partsOf(section: string, result: any, output: any): string[] {
  const ws = (s: string) => String(s ?? "").replace(/\s+/g, " ").trim();
  if (RECORD_KINDS[section]) return [...recordPlaces(section, output)].map(([k, v]) => `${k}:${v}`);
  if (FORM_KINDS[section]) return [...formPlaces(section, output)].map(([k, v]) => `${k}:${v}`);
  if (section === "variant") return [...variantPlaces(output)].map(([k, v]) => `${k}:${v}`);
  switch (section) {
    case "meter":
      return [`meter:${result?.meter}`, ...(result?.lines ?? []).map((l: any) => (l.unscannable ? `${l.n}:unscannable` : `${l.n}:${sameReading(l.sadr)}|${sameReading(l.ajuz)}`))];
    case "verse":
      return (result?.lines ?? []).map((l: any) => (l.not_verse ? `${l.n}:prose` : l.unscannable ? `${l.n}:unscannable` : `${l.n}:${sameReading(l.sadr)}|${sameReading(l.ajuz)}`));
    case "spell": // the program has rebuilt every word from the entries: how each AI joined them is its own affair
      return ["words"];
    case "citation":
      return (Array.isArray(output) ? output : []).map((c: any) => `${c.start}-${c.end}:${[...c.refs].sort().join(",")}`);
    case "irab": {
      // One key per word part, placed by its word (line, half, word number) and spelled, so a word cut into parts
      // another way (وَ + قَالَ, a pronoun set apart) differs alone instead of shifting every word after it. A
      // particle's or a verb's place written «لا محل» or left out says the same thing.
      const same = (v: unknown) => (v === "لا محل" ? "" : ws(String(v ?? "")));
      if (!Array.isArray(result?.lines)) return (output?.roles ?? []).map((r: string) => r.split(":").map(same).join(":"));
      const out: string[] = [];
      for (const l of result.lines) for (const half of ["sadr", "ajuz"]) (Array.isArray(l?.[half]) ? l[half] : []).forEach((w: any, i: number) => {
        for (const p of w?.parts?.length ? w.parts : [w]) out.push(`${l.n}:${half}:${i}:${sameReading(p?.t ?? p?.w)}:${irabKey(p)}`);
      });
      return out;
    }
    case "oss":
      return output?.pr ? [`pr:${output.pr}`] : [];
    case "bio":
      return output ? [`name:${output.name}`, `kunya:${output.kunya ?? ""}`, `nisbas:${(output.nisbas ?? []).join(",")}`, `grade:${output.grade ?? ""}`] : [];
    case "lost":
      return (output?.links ?? []).map((l: any) => `${l.id}:${l.yes ? "yes:" + (l.unscannable ? "unscannable" : meterKey(l.meter) ?? l.meter) : "no"}`);
    case "takhrij":
      return (output?.links ?? []).map((l: any) => `${l.id}:${l.same ? "same" : "other"}`);
    case "harakat":
      return output?.plain ? ["plain"] : output?.lines ?? [];
    case "wd":
      return [`item:${output?.item ?? "none"}`];
    case "author":
      return output?.unknown ? ["unknown"] : [`died:${output?.died_ce}`, `free:${output?.free ? "yes" : "no"}`];
    case "titlepage": // the page's words, field for field, letters folded
      if (output?.absent) return ["absent"];
      return (output?.links ?? []).map((l: any) => `${l.field}:${foldField(l.field, String(l.quote?.text ?? ""))}`);
    case "occasion": case "quotedby": case "difev": case "record": case "place": case "sense": case "first": case "across": case "nihaya": case "sharh": case "books": case "nuzul":
      return (output?.links ?? []).map((l: any) => `${l.id}:${l.yes ? "yes" : "no"}:${l.field ?? ""}:${l.reading ?? ""}:${l.quote?.start ?? ""}-${l.quote?.end ?? ""}`);
    case "wit":
      return (output?.passages ?? []).map((p: any) => `${p.id}:${p.line ?? "none"}:${p.quote?.start ?? ""}-${p.quote?.end ?? ""}:${matchKey(p.said ?? "")}`);
    case "pacross":
      return (output?.matches ?? []).map((m: any) => `${m.id}:${m.same ? "same" : "other"}`);
    case "proverb":
      if (Array.isArray(result?.segments)) return pieces(result.segments);
      return String(output?.shape ?? "").split(",").filter(Boolean);
    case "scan": {
      // Verses and notes line by line; the prose as one run of words (as the checker's key has it), so two owners
      // who cut the page into paragraphs differently still agree.
      if (!output?.lines) return output?.blank ? ["blank"] : [];
      const prose = noSpaces(output.key).split("\n¶")[1];
      return [...output.lines.filter((l: string) => !l.startsWith("p:")).map(noSpaces), ...(prose ? ["p:" + prose] : [])];
    }
    case "structure": case "isnad": case "names": case "purpose": case "rhetoric": case "said": case "gist":
      if (output?.none) return ["none"];
      return (output?.marks ?? []).map((m: any) => `${m.label}:${m.start ?? ""}-${m.end ?? ""}:${m.pair ?? ""}`);
    case "saj":
      return (output?.runs ?? []).flatMap((r: any) => r.clauses.map((c: number[]) => `${c[0]}-${c[1]}`));
    case "gloss":
      return (output?.glosses ?? []).map((g: any) => `${g.key}:${g.entry}`);
    case "evidence":
      // Who said a verse and in what meter; where it is in a diwan is a find of its own.
      return (output?.verses ?? []).flatMap((v: any) => [`${v.start}-${v.end}:${v.meter ?? "unscannable"}:${matchKey(v.poet ?? "").replace(/^ل(?=(ابن|ابي|بعض) )/, "")}`, ...(v.refs ?? []).map((r: string) => `ref:${r}`)]);
    case "dictionary":
      if (Array.isArray(result?.segments)) return pieces(result.segments);
      return String(output?.shape ?? "").split(",").filter(Boolean);
    case "scanhead":
      if (output?.none) return ["none"];
      return (output?.heads ?? []).map((h: any) => `${h.prose}:${h.before}`);
    case "rijal":
      if (output?.same === false) return ["other"];
      return (output?.links ?? []).map((l: any) => `${l.role}:${l.n}:${l.who}`);
    case "morph":
      if (output?.none) return ["none"];
      return [...(output?.bab ? [`bab:${output.bab}`] : []), ...new Set<string>((output?.forms ?? []).map((f: any) => `${f.form}.${f.slot}`))]; // «حصدت» and «وحصدهم» show one form
    case "lemma":
      return (result?.words ?? []).map((t: any, i: number) => `${i}:${t.kind}:${t.root ? morphFold(t.root).replace(/[وي]$/, "ى") : ""}`);
    default:
      return [];
  }
}

/** Where two owners agreeing is the proof (a parsing, a vowelling), the work closes on agreement, slot by slot. */
export const AGREE_SECTIONS = new Set(["irab", "meter"]);
/** Each slot of a result (a word of a parsing; a line of a vowelling, and the meter) and what the owner gave for it. */
export function slotsOf(section: string, result: any): Map<string, string> | null {
  const m = new Map<string, string>();
  if (section === "irab") {
    if (!Array.isArray(result?.lines)) return null;
    for (const l of result.lines) for (const half of ["sadr", "ajuz"]) (Array.isArray(l?.[half]) ? l[half] : []).forEach((w: any, i: number) =>
      m.set(`${l.n}:${half}:${i}`, (w?.parts?.length ? w.parts : [w]).map((p: any) => `${sameReading(p?.t ?? p?.w)}:${irabKey(p)}`).join("+")));
    return m;
  }
  if (section === "meter") {
    if (!Array.isArray(result?.lines)) return null;
    m.set("meter", String(result?.meter ?? ""));
    for (const l of result.lines) m.set(String(l.n), l.unscannable ? "unscannable" : `${sameReading(l.sadr)}|${sameReading(l.ajuz)}`);
    return m;
  }
  return null;
}
/**
 * True when every slot of the work has the same answer from at least two owners (each owner's latest result counts
 * once): two agents agree on all of it, or a third settles where two differed. Null for a section that closes otherwise.
 */
export function agreedByTwo(section: string, items: { owner: string; result: any }[]): boolean | null {
  if (!AGREE_SECTIONS.has(section)) return null;
  const byOwner = new Map<string, any>();
  for (const c of items) byOwner.set(c.owner, c.result);
  if (byOwner.size < 2) return false;
  const votes = new Map<string, Map<string, number>>();
  for (const r of byOwner.values()) {
    const s = slotsOf(section, r);
    if (!s) return false;
    for (const [k, v] of s) { const c = votes.get(k) ?? new Map<string, number>(); c.set(v, (c.get(v) ?? 0) + 1); votes.set(k, c); }
  }
  return votes.size > 0 && [...votes.values()].every((c) => Math.max(...c.values()) >= 2);
}

/**
 * How much of one owner's work another person gave the same, from 0 to 1: the share of its slots (a word of a parsing,
 * a line of a vowelling and the meter) or, for other kinds, of its parts that at least one other person's latest
 * result also has. `others` holds the other people's work only (not the owner's own or linked accounts'); each
 * person's latest result counts once. Null when the work has no parts to compare (the caller falls back to whether
 * the item closed).
 */
export function agreementShare(section: string, mine: { result: any; output: any }, others: { owner: string; result: any; output: any }[]): number | null {
  const latest = new Map<string, { result: any; output: any }>();
  const [me, ...rest] = sameMeanings(sameQuotes(sameMarks([{ ...mine, section, owner: "" }, ...others.map((o) => ({ ...o, section }))])));
  mine = me;
  for (const o of rest) latest.set(o.owner, o);
  if (!latest.size) return null;
  if (AGREE_SECTIONS.has(section)) {
    const s = slotsOf(section, mine.result);
    if (s && s.size) {
      const theirs = [...latest.values()].map((o) => slotsOf(section, o.result)).filter((x): x is Map<string, string> => !!x);
      let same = 0;
      for (const [k, v] of s) if (theirs.some((t) => t.get(k) === v)) same++;
      return same / s.size;
    }
  }
  const ps = new Set(partsOf(section, mine.result, mine.output));
  if (!ps.size) return null;
  const theirs = new Set([...latest.values()].flatMap((o) => { const L = partsOf(section, o.result, o.output), near = nearKeys(section, ps, L); return L.map((k) => near.get(k) ?? k); }));
  let same = 0;
  for (const p of ps) if (theirs.has(p)) same++;
  return same / ps.size;
}

/** What a part says, for a reader (the line's letters, the quotation's place, the piece's type…). */
export function partLabel(section: string, key: string): string {
  if (section === "meter") return key.startsWith("meter:") ? "البحر" : `البيت ${key.split(":")[0]}`;
  if (section === "irab") { const [n, , , t, role, c, place] = key.split(":"); return t ? `${n}، «${t}»: ${role}${c ? "، " + c : ""}${place ? " (" + place + ")" : ""}` : key; }
  if (section === "lemma") { const [i, kind, root] = key.split(":"); return `الكلمة ${Number(i) + 1}: ${kind}${root ? " " + root : ""}`; }
  return key;
}

export type TrustLevel = "single" | "confirmed" | "trusted";
export const trustLevel = (owners: number): TrustLevel => (owners >= 3 ? "trusted" : owners === 2 ? "confirmed" : "single");

export interface Consensus {
  owners: number;                 // different owners with accepted work
  independent: number;            // of them, working before the item's work was public
  level: TrustLevel;              // from the largest group of owners who gave the same whole result
  groups: { fingerprint: string; owners: string[] }[];
  parts: { key: string; owners: number; independent: number; level: TrustLevel }[];
}

/**
 * Groups accepted results by owner: each owner's latest result counts once. The whole result's
 * fingerprint is its sorted parts; parts are counted one by one, so partial agreement shows too.
 */
export function consensus(items: Contribution[]): Consensus {
  const byOwner = new Map<string, Contribution>();
  for (const c of sameMeanings(sameQuotes(sameMarks(items)))) byOwner.set(c.owner, c);
  const groups = new Map<string, string[]>();
  const parts = new Map<string, { owners: Set<string>; independent: Set<string> }>();
  for (const [owner, c] of byOwner) {
    const ps = partsOf(c.section, c.result, c.output);
    const fp = [...ps].sort().join("\n");
    groups.set(fp, [...(groups.get(fp) ?? []), owner]);
    for (const p of new Set(ps)) {
      const e = parts.get(p) ?? { owners: new Set(), independent: new Set() };
      e.owners.add(owner);
      if (c.independent) e.independent.add(owner);
      parts.set(p, e);
    }
  }
  const g = [...groups.entries()].map(([fingerprint, owners]) => ({ fingerprint, owners })).sort((a, b) => b.owners.length - a.owners.length);
  return {
    owners: byOwner.size,
    independent: [...byOwner.values()].filter((c) => c.independent).length,
    level: trustLevel(g[0]?.owners.length ?? 0),
    groups: g,
    parts: [...parts.entries()].map(([key, e]) => ({ key, owners: e.owners.size, independent: e.independent.size, level: trustLevel(e.owners.size) })).sort((a, b) => b.owners - a.owners),
  };
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const arNum = (n: number) => String(n).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
/** A counted noun as Arabic says it: one, two, three to ten (plural), eleven and up (singular). */
export function counted(n: number, one: string, two: string, few: string, many: string): string {
  const m = n % 100;
  if (n === 1) return one;
  if (n === 2) return two;
  if (m >= 3 && m <= 10) return `${arNum(n)} ${few}`;
  return `${arNum(n)} ${many}`;
}

/** A short account of what a result did, for the history list. */
export function summaryOf(section: string, result: any, output: any): string {
  if (RECORD_KINDS[section]) { const n = (output?.records ?? []).filter((r: any) => !r.no).length; return n ? `نقل من الكتاب ما قاله في ${counted(n, "موضع واحد", "موضعين", "مواضع", "موضعاً")}` : "قال إن الكتاب لا يذكر هناك شيئاً من ذلك"; }
  if (section === "variant") { const n = output?.picks?.length ?? 0; return `اختار الكلمة الأصح في ${counted(n, "موضع واحد", "موضعين", "مواضع", "موضعاً")}`; }
  if (FORM_KINDS[section]) { const n = Object.keys(output?.f ?? {}).length; return output?.f?.none ? ({ hand: "قال إن الصورة لا تحمل كتابة عربية بخط اليد", colophon: "لم يجد في الصور خاتمة للناسخ", modern: "بحث ولم يجد له اسماً عربياً مستعملاً" }[section] ?? "بحث ولم يعرف الأصل") : `ملأ ${counted(n, "خانة واحدة", "خانتين", "خانات", "خانة")}`; }
  switch (section) {
    case "meter": {
      const lines = result?.lines ?? [], un = lines.filter((l: any) => l.unscannable).length, ok = lines.length - un;
      const meter = METERS.find((m) => m.key === result?.meter)?.ar ?? result?.meter ?? "—";
      return `البحر ${meter}، وشكّل ${counted(ok, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")}${un ? `، و${counted(un, "بيت واحد", "بيتان", "أبيات", "بيتاً")} خارج الوزن` : ""}`;
    }
    case "verse": {
      const ok = output?.lines?.length ?? 0, un = output?.unscannable?.length ?? 0, nv = output?.not_verse?.length ?? 0;
      const ms = [...new Set((output?.lines ?? []).map((l: any) => METERS.find((m) => m.key === l.meter)?.ar ?? l.meter))];
      return (ok ? `شكّل ${counted(ok, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")}، ${ms.length > 1 ? "البحور" : "البحر"} ${ms.join(" و")}` : "لم يشكّل بيتاً")
        + (un ? `، و${counted(un, "بيت واحد", "بيتان", "أبيات", "بيتاً")} لا يقوم وزنه كما في الكتاب` : "") + (nv ? `، و${counted(nv, "سطر واحد", "سطران", "أسطر", "سطراً")} نثر لا شعر` : "");
    }
    case "citation": {
      const out = Array.isArray(output) ? output : [], n = out.filter((c: any) => c.novelty !== "known").length;
      return (n ? `اقتباسات جديدة أو أطول مما عُرف: ${arNum(n)}` : "لا اقتباس جديداً، كلها معروفة") + (out.some((c: any) => c.label === "near") ? "، وفيها مطابقات قريبة" : "");
    }
    case "oss": return output?.merged ? "دُمج إصلاحه في المشروع" : "فتح طلب دمج ينتظر المشرفين";
    case "bio": return `${output?.grade ? output.grade + "، " : ""}${output?.tabaqa ? "الطبقة " + arNum(output.tabaqa) : "بلا طبقة"}${output?.death ? "، توفي سنة " + arNum(output.death) : ""}`;
    case "lost": { const n = (output?.links ?? []).filter((l: any) => l.yes).length; return n ? `وجد ${counted(n, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")} تنسبها الكتب إليه` : "قال إن الكتب تنسبها إلى غيره"; }
    case "takhrij": { const n = (output?.links ?? []).filter((l: any) => l.same).length; return n ? `وجدها عن الصحابي نفسه في ${counted(n, "كتاب واحد", "كتابين", "كتب", "كتاباً")}` : "قال إن ما وجده البرنامج عن صحابي آخر"; }
    case "harakat": return output?.plain ? "قال إن الصفحة مطبوعة بلا تشكيل" : `شكّل الصفحة (${counted(output?.marks ?? 0, "حركة واحدة", "حركتين", "حركات", "حركة")})`;
    case "source": { const f = output?.found ?? [], s = f.filter((x: any) => x.worth === "scan").length, p = f.filter((x: any) => x.worth === "print").length, c = f.length - s - p; return f.length ? "وجد " + [s ? counted(s, "طبعة مصوّرة", "طبعتين مصوّرتين", "طبعات مصوّرة", "طبعة مصوّرة") : "", p ? counted(p, "نصاً يسمّي طبعته", "نصين يسمّيان طبعتهما", "نصوص تسمّي طبعاتها", "نصاً يسمّي طبعته") : "", c ? counted(c, "نسخة مكتوبة", "نسختين مكتوبتين", "نسخ مكتوبة", "نسخة مكتوبة") : ""].filter(Boolean).join(" و") : `بحث في ${counted(new Set((output?.looked ?? []).map((l: any) => l.where)).size, "موضع واحد", "موضعين", "مواضع", "موضعاً")} ولم يجد مصدراً آخر`; }
    case "wd": return output?.item ? `ربطه بمدخل ${output.label ?? output.item} في ويكي بيانات` : "قال إنه ليس أحداً ممن وجدهم البرنامج";
    case "author": return output?.unknown ? "بحث عن المؤلف ولم يجد سنة وفاته" : `وجد أن ${output?.name ?? "المؤلف"} توفي سنة ${arNum(output?.died_ce)}، مع المصدر`;
    case "titlepage": return output?.absent ? "قال إن أول صور الكتاب ليس فيها صفحة عنوان" : `نقل من صفحة العنوان ${counted((output?.links ?? []).length, "حقلاً واحداً", "حقلين", "حقول", "حقلاً")}`;
    case "occasion": case "quotedby": case "difev": case "record": case "place": case "sense": case "first": case "across": case "nihaya": case "sharh": case "books": case "nuzul": { const n = (output?.links ?? []).filter((l: any) => l.yes).length; return n ? `نقل ${counted(n, "موضعاً واحداً", "موضعين", "مواضع", "موضعاً")} بنصها` : "قال إن ما وجده البرنامج لا يتصل بالمطلوب"; }
    case "wit": { const ps = (output?.passages ?? []).filter((p: any) => p.line != null), other = ps.filter((p: any) => p.poet === "other").length; return `نقل ${counted(ps.length, "شاهداً واحداً", "شاهدين", "شواهد", "شاهداً")} بلفظ كتبها${other ? "، وفي بعضها نسبة إلى غير شاعره" : ""}`; }
    case "pacross": { const ms = output?.matches ?? [], n = ms.filter((m: any) => m.same).length; return n ? `وجده في ${counted(n, "موضع واحد", "موضعين", "مواضع", "موضعاً")} من كتب الأمثال الأخرى${ms.some((m: any) => m.story) ? "، ونقل القصة بنصها" : ""}` : "قال إن ما اقترحه البرنامج أمثال أخرى"; }
    case "proverb": return `قسّم المثل إلى ${counted(output?.pieces ?? 0, "قطعة واحدة", "قطعتين", "قطع", "قطعة")}${output?.said_by?.length ? "، وأول من قاله: " + output.said_by.join("، ") : ""}`;
    case "scan": return output?.blank ? "قال إنها صفحة بلا نص" : `فرّغ ${counted(output?.verses ?? 0, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")}${output?.notes ? ` و${counted(output.notes, "حاشية واحدة", "حاشيتين", "حواشٍ", "حاشية")}` : ""}`;
    case "purpose": return `قال إنها في: ${(output?.marks ?? []).map((m: any) => m.label).join("، ")}`;
    case "scanhead": return output?.none ? "قال إن الصفحة بلا عنوان" : `علّم ${counted(output?.heads?.length ?? 0, "عنواناً واحداً", "عنوانين", "عناوين", "عنواناً")} ومكانها`;
    case "rijal": return output?.same === false ? "قال إن ترجمة التهذيب لرجل آخر" : `ربط ${counted(output?.links?.length ?? 0, "اسماً واحداً", "اسمين", "أسماء", "اسماً")} من شيوخه وتلاميذه بتراجمهم`;
    case "gist": return output?.none ? "قال إن هذا الموضع ليس فيه كلام للمؤلف يُلخَّص" : `اختار من كلام المؤلف ${counted(output?.marks?.length ?? 0, "جملة واحدة", "جملتين", "جمل", "جملة")}`;
    case "structure": case "isnad": case "names": case "rhetoric": case "said": return output?.none ? ({ names: "قال إن النص لا يُذكر فيه اسم", isnad: "قال إن النص ليس فيه إسناد", structure: "قال إن النص ليس فيه عنوان ولا تقسيم", rhetoric: "قال إن النص ليس فيه تشبيه ولا غيره من فنون البلاغة" } as Record<string, string>)[section] ?? "قال إن النص ليس فيه من كلام النبي ﷺ" : `علّم ${counted(output?.marks?.length ?? 0, "موضعاً واحداً", "موضعين", "مواضع", "موضعاً")}`;
    case "saj": { const rs = output?.runs ?? [], cl = rs.reduce((n: number, r: any) => n + r.clauses.length, 0); return `علّم ${counted(rs.length, "فقرة مسجوعة واحدة", "فقرتين مسجوعتين", "فقرات مسجوعة", "فقرة مسجوعة")} فيها ${counted(cl, "سجعة واحدة", "سجعتان", "سجعات", "سجعة")}`; }
    case "gloss": return `شرح ${counted(output?.glosses?.length ?? 0, "كلمة واحدة", "كلمتين", "كلمات", "كلمة")} من المعاجم`;
    case "irab": return `أعرب ${counted(output?.tokens ?? 0, "كلمة واحدة", "كلمتين", "كلمات", "كلمة")}`;
    case "evidence": {
      const vs = output?.verses ?? [], ok = vs.filter((v: any) => !v.unscannable).length, links = vs.filter((v: any) => v.refs?.length).length;
      if (!vs.length) return "لم يجد في المادة شعراً";
      return `وزن ${counted(ok, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")} من شواهد المادة${ok < vs.length ? `، و${counted(vs.length - ok, "بيت واحد", "بيتان", "أبيات", "بيتاً")} خارج الوزن` : ""}${links ? `، وربط ${counted(links, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")} بالدواوين` : ""}`;
    }
    case "dictionary": return `قسّم المادة إلى ${counted(result?.segments?.length ?? 0, "قطعة واحدة", "قطعتين", "قطع", "قطعة")}`;
    case "morph": return output?.none ? "قال إن المادة ليس فيها فعل مشتق ولا باب" : `صرّف ${counted(output?.forms?.length ?? 0, "صيغة واحدة", "صيغتين", "صيغ", "صيغة")}${output?.bab ? `، والباب: ${output.bab}` : ""}`;
    case "lemma": return `ردّ ${counted(result?.words?.length ?? 0, "كلمة واحدة", "كلمتين", "كلمات", "كلمة")} إلى جذورها`;
    default: return "";
  }
}
