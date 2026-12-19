// Community trust: many owners' agents may work the same item. Each accepted result is cut into parts
// (a line, a quotation, a piece of an entry, a word's tag, a form found), and the item's trust comes
// from how many different owners gave the same parts: one is a single piece of work, two agree, three
// or more are trusted. Results given after the item's work was public are counted apart, since they
// could have been copied.

import { morphFold } from "./morph.ts";
import { METERS } from "./meters.ts";


export interface Contribution { owner: string; section: string; result: any; output: any; independent: boolean }

/**
 * Vowelled text as a key for comparing two owners' work: the same reading written another way gives the same key.
 * Marks in one order (a shadda before or after its vowel), ٱ (the wasla) as ا, the dagger alif and the small waw and
 * ya of the Quran's spelling («ٱللَّٰهِ», «وَحْدَهُۥ»), and the sukun and tatweel some agents leave out are folded away;
 * a different vowel (مُنْصِبُ, مُنْصِبِ) still differs.
 */
export function sameReading(s: unknown): string {
  return String(s ?? "").normalize("NFC").replace(/ٱ/g, "ا").replace(/[ٰۥۦْۡـ]/g, "").replace(/\s+/g, " ").trim();
}

/** The parts of one accepted result, each a short key; the same work gives the same keys. */
export function partsOf(section: string, result: any, output: any): string[] {
  const ws = (s: string) => String(s ?? "").replace(/\s+/g, " ").trim();
  switch (section) {
    case "meter":
      return [`meter:${result?.meter}`, ...(result?.lines ?? []).map((l: any) => (l.unscannable ? `${l.n}:unscannable` : `${l.n}:${sameReading(l.sadr)}|${sameReading(l.ajuz)}`))];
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
        for (const p of w?.parts?.length ? w.parts : [w]) out.push(`${l.n}:${half}:${i}:${ws(p?.t ?? p?.w)}:${ws(p?.role)}:${same(p?.case)}:${same(p?.place)}`);
      });
      return out;
    }
    case "oss":
      return output?.pr ? [`pr:${output.pr}`] : [];
    case "bio":
      return output ? [`name:${output.name}`, `kunya:${output.kunya ?? ""}`, `nisbas:${(output.nisbas ?? []).join(",")}`, `grade:${output.grade ?? ""}`] : [];
    case "lost":
      return (output?.links ?? []).map((l: any) => `${l.id}:${l.yes ? "yes:" + l.meter : "no"}`);
    case "takhrij":
      return (output?.links ?? []).map((l: any) => `${l.id}:${l.same ? "same" : "other"}`);
    case "harakat":
      return output?.plain ? ["plain"] : output?.lines ?? [];
    case "wd":
      return [`item:${output?.item ?? "none"}`];
    case "author":
      return output?.unknown ? ["unknown"] : [`died:${output?.died_ce}`, `free:${output?.free ? "yes" : "no"}`];
    case "titlepage": // the page's words, field for field, letters folded
      return (output?.links ?? []).map((l: any) => `${l.field}:${String(l.quote?.text ?? "").replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim()}`);
    case "occasion": case "quotedby": case "difev": case "record": case "place": case "sense": case "first": case "across": case "nihaya": case "sharh": case "books":
      return (output?.links ?? []).map((l: any) => `${l.id}:${l.yes ? "yes" : "no"}:${l.field ?? ""}:${l.reading ?? ""}:${l.quote?.start ?? ""}-${l.quote?.end ?? ""}`);
    case "wit":
      return (output?.passages ?? []).map((p: any) => `${p.id}:${p.line ?? "none"}:${p.quote?.start ?? ""}-${p.quote?.end ?? ""}:${p.said ?? ""}`);
    case "pacross":
      return (output?.matches ?? []).map((m: any) => `${m.id}:${m.same ? "same" : "other"}`);
    case "proverb":
      return String(output?.shape ?? "").split(",").filter(Boolean);
    case "scan": {
      // Verses and notes line by line; the prose as one run of words (as the checker's key has it), so two owners
      // who cut the page into paragraphs differently still agree.
      if (!output?.lines) return output?.blank ? ["blank"] : [];
      const prose = String(output.key ?? "").split("\n¶")[1];
      return [...output.lines.filter((l: string) => !l.startsWith("p:")), ...(prose ? ["p:" + prose] : [])];
    }
    case "structure": case "isnad": case "names": case "purpose": case "rhetoric": case "said":
      return (output?.marks ?? []).map((m: any) => `${m.label}:${m.start ?? ""}-${m.end ?? ""}:${m.pair ?? ""}`);
    case "saj":
      return (output?.runs ?? []).flatMap((r: any) => r.clauses.map((c: number[]) => `${c[0]}-${c[1]}`));
    case "gloss":
      return (output?.glosses ?? []).map((g: any) => `${g.key}:${g.entry}`);
    case "evidence":
      return (output?.verses ?? []).map((v: any) => `${v.start}-${v.end}:${v.meter ?? "unscannable"}:${v.poet ?? ""}:${[...(v.refs ?? [])].sort().join(",")}`);
    case "dictionary":
      return String(output?.shape ?? "").split(",").filter(Boolean);
    case "morph":
      return [...(output?.bab ? [`bab:${output.bab}`] : []), ...(output?.forms ?? []).map((f: any) => f.key)];
    case "lemma":
      return (result?.words ?? []).map((t: any, i: number) => `${i}:${t.kind}:${t.root ? morphFold(t.root) : ""}`);
    default:
      return [];
  }
}

/** Where two owners agreeing is the proof (a parsing, a vowelling), the work closes on agreement, slot by slot. */
export const AGREE_SECTIONS = new Set(["irab", "meter"]);
/** Each slot of a result (a word of a parsing; a line of a vowelling, and the meter) and what the owner gave for it. */
export function slotsOf(section: string, result: any): Map<string, string> | null {
  const m = new Map<string, string>(), same = (v: unknown) => (v === "لا محل" ? "" : String(v ?? "").trim());
  if (section === "irab") {
    if (!Array.isArray(result?.lines)) return null;
    for (const l of result.lines) for (const half of ["sadr", "ajuz"]) (Array.isArray(l?.[half]) ? l[half] : []).forEach((w: any, i: number) =>
      m.set(`${l.n}:${half}:${i}`, (w?.parts?.length ? w.parts : [w]).map((p: any) => `${sameReading(p?.t ?? p?.w)}:${String(p?.role ?? "").trim()}:${same(p?.case)}:${same(p?.place)}`).join("+")));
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
  for (const o of others) latest.set(o.owner, o);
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
  const theirs = new Set([...latest.values()].flatMap((o) => partsOf(section, o.result, o.output)));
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
  for (const c of items) byOwner.set(c.owner, c);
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
    case "wd": return output?.item ? `ربطه بمدخل ${output.label ?? output.item} في ويكي بيانات` : "قال إنه ليس أحداً ممن وجدهم البرنامج";
    case "author": return output?.unknown ? "بحث عن المؤلف ولم يجد سنة وفاته" : `وجد أن ${output?.name ?? "المؤلف"} توفي سنة ${arNum(output?.died_ce)}، مع المصدر`;
    case "titlepage": return `نقل من صفحة العنوان ${counted((output?.links ?? []).length, "حقلاً واحداً", "حقلين", "حقول", "حقلاً")}`;
    case "occasion": case "quotedby": case "difev": case "record": case "place": case "sense": case "first": case "across": case "nihaya": case "sharh": case "books": { const n = (output?.links ?? []).filter((l: any) => l.yes).length; return n ? `نقل ${counted(n, "موضعاً واحداً", "موضعين", "مواضع", "موضعاً")} بنصها` : "قال إن ما وجده البرنامج لا يتصل بالمطلوب"; }
    case "wit": { const ps = (output?.passages ?? []).filter((p: any) => p.line != null), other = ps.filter((p: any) => p.poet === "other").length; return `نقل ${counted(ps.length, "شاهداً واحداً", "شاهدين", "شواهد", "شاهداً")} بلفظ كتبها${other ? "، وفي بعضها نسبة إلى غير شاعره" : ""}`; }
    case "pacross": { const ms = output?.matches ?? [], n = ms.filter((m: any) => m.same).length; return n ? `وجده في ${counted(n, "موضع واحد", "موضعين", "مواضع", "موضعاً")} من كتب الأمثال الأخرى${ms.some((m: any) => m.story) ? "، ونقل القصة بنصها" : ""}` : "قال إن ما اقترحه البرنامج أمثال أخرى"; }
    case "proverb": return `قسّم المثل إلى ${counted(output?.pieces ?? 0, "قطعة واحدة", "قطعتين", "قطع", "قطعة")}${output?.said_by?.length ? "، وأول من قاله: " + output.said_by.join("، ") : ""}`;
    case "scan": return output?.blank ? "قال إنها صفحة بلا نص" : `فرّغ ${counted(output?.verses ?? 0, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")}${output?.notes ? ` و${counted(output.notes, "حاشية واحدة", "حاشيتين", "حواشٍ", "حاشية")}` : ""}`;
    case "purpose": return `قال إنها في: ${(output?.marks ?? []).map((m: any) => m.label).join("، ")}`;
    case "structure": case "isnad": case "names": case "rhetoric": case "said": return `علّم ${counted(output?.marks?.length ?? 0, "موضعاً واحداً", "موضعين", "مواضع", "موضعاً")}`;
    case "saj": { const rs = output?.runs ?? [], cl = rs.reduce((n: number, r: any) => n + r.clauses.length, 0); return `علّم ${counted(rs.length, "فقرة مسجوعة واحدة", "فقرتين مسجوعتين", "فقرات مسجوعة", "فقرة مسجوعة")} فيها ${counted(cl, "سجعة واحدة", "سجعتان", "سجعات", "سجعة")}`; }
    case "gloss": return `شرح ${counted(output?.glosses?.length ?? 0, "كلمة واحدة", "كلمتين", "كلمات", "كلمة")} من المعاجم`;
    case "irab": return `أعرب ${counted(output?.tokens ?? 0, "كلمة واحدة", "كلمتين", "كلمات", "كلمة")}`;
    case "evidence": {
      const vs = output?.verses ?? [], ok = vs.filter((v: any) => !v.unscannable).length, links = vs.filter((v: any) => v.refs?.length).length;
      if (!vs.length) return "لم يجد في المادة شعراً";
      return `وزن ${counted(ok, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")} من شواهد المادة${ok < vs.length ? `، و${counted(vs.length - ok, "بيت واحد", "بيتان", "أبيات", "بيتاً")} خارج الوزن` : ""}${links ? `، وربط ${counted(links, "بيتاً واحداً", "بيتين", "أبيات", "بيتاً")} بالدواوين` : ""}`;
    }
    case "dictionary": return `قسّم المادة إلى ${counted(result?.segments?.length ?? 0, "قطعة واحدة", "قطعتين", "قطع", "قطعة")}`;
    case "morph": return `صرّف ${counted(output?.forms?.length ?? 0, "صيغة واحدة", "صيغتين", "صيغ", "صيغة")}${output?.bab ? `، والباب: ${output.bab}` : ""}`;
    case "lemma": return `ردّ ${counted(result?.words?.length ?? 0, "كلمة واحدة", "كلمتين", "كلمات", "كلمة")} إلى جذورها`;
    default: return "";
  }
}
