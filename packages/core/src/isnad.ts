// Chains of narrators (الأسانيد) against Ibn Hajar's Taqrib al-Tahdhib: what the checker proves about a link from a
// name in a chain to a Taqrib entry, the narrator index the lookup and the baseline read, and the baseline itself.
//
//   rule 2  a linked name is in the entry's name part (the whole of it, up to the grade), its nickname or its kunya
//   rule 4  a narrator linked in a collection's chain has that collection's code in his entry
//   rule 5  «أبيه» is the father named in the previous narrator's entry; «جده» one step up (either reading)
//   rule 6  inside a chain, once the marked men and the words of transmission are taken away, at most two words remain
//   rule 7  a mark labelled "unnamed" holds one of a fixed list of words (رجل، شيخ، بعض أصحابه…)
// Which of two men of the same name, code and generation is meant is the one judgement left: it rests on agreement.

import { matchKey } from "./normalize.ts";
import { readTaqrib } from "./heritage.ts";

/** The Taqrib codes that place a narrator in each collection: its own, «ع» (all six) and «٤» (the four Sunan). */
export const COLLECTION_CODES: Record<string, string[]> = {
  bukhari: ["خ", "خت", "ع"],
  muslim: ["م", "ع"],
  abudawud: ["د", "ع", "4", "٤"],
  tirmidhi: ["ت", "ع", "4", "٤"],
  nasai: ["س", "ع", "4", "٤"],
  ibnmajah: ["ق", "ع", "4", "٤"],
};

/** The collection a task's chain comes from (isnad/hadith/<collection>/…), or null for a book part. */
export const chainCollection = (taskId: string) => (/^isnad\/hadith\/([a-z]+)\//.exec(taskId)?.[1] ?? null);

// The grade opens the part of an entry after the name; the generation and the death year come after it.
const GRADE = /^(ثقه|صدوق|مقبول|مستور|مجهول|ضعيف|متروك|متهم|كذاب|صحابي|ثبت|حافظ|امام|فقيه|عابد|زاهد|لين|اختلط|يدلس|رمي|تكلم|فيه|من(?= (الاولي|الثانيه|الثالثه|الرابعه|الخامسه|السادسه|السابعه|الثامنه|التاسعه|العاشره|الحاديه|الثانيه|كبار|صغار|اوساط))|مات|له صحبه)$/;

/** The words of an entry's name part: everything before the grade (or the generation, or the death year). */
export function namePart(entry: string): string[] {
  const ws = matchKey(entry).split(" ");
  for (let i = 1; i < ws.length; i++) {
    if (GRADE.test(ws[i]) || (ws[i] === "من" && /^(الاولي|الثانيه|الثالثه|الرابعه|الخامسه|السادسه|السابعه|الثامنه|التاسعه|العاشره|الحاديه|كبار|صغار|اوساط)/.test(ws[i + 1] ?? "")) || (ws[i] === "له" && ws[i + 1] === "صحبه")) return ws.slice(0, i);
    if (i >= 60) return ws.slice(0, i);
  }
  return ws;
}

// Words of a name that say nothing alone (ابن، أبو، عبد…).
const PARTICLE = /^(ابن|بن|بنت|ابو|ابي|ابا|ام|عبد|ال)$/;
const named = (s: string) => matchKey(s).split(" ").filter((w) => w.length > 2 && !PARTICLE.test(w));

const inHead = (head: string, w: string): boolean => head.includes(" " + w + " ") || head.includes(" ال" + w + " ") || (w.startsWith("ال") && head.includes(" " + w.slice(2) + " ")) ||
  // «سمعت أنسا»، «أن أبا سعيد»: a name in the accusative.
  (w.length > 3 && w.endsWith("ا") && !w.endsWith("اا") && head.includes(" " + w.slice(0, -1) + " "));
// A nisba (العقدي، الأويسي) the entry spells another way, or leaves out, is forgiven once another word matches.
// Told apart in the written word, before ى and ي become one: «التيمي» is a nisba, «المثنى» is not.
const nisbasOf = (raw: string) => new Set(raw.split(/\s+/).filter((w) => /^[وف]?[اأ]ل\S{2,}ي$/.test(w)).map((w) => matchKey(w)));
const wordsIn = (ws: string[], head: string, nis: Set<string>) => {
  const miss = ws.filter((w) => !inHead(head, w));
  return !miss.length || (miss.length === 1 && ws.length > 1 && nis.has(miss[0]));
};

/** Rule 2: every word of the name (beyond ابن، أبو، عبد) is in the entry's name part; one nisba may differ. */
export function nameInEntry(words: string, entry: string): boolean {
  // «أبي وهو عبد الله بن المثنى», «أبيه علي»: the kin word before the name says who he is to the man before, not his name.
  const span = words.replace(/^\s*(?:و|ف)?(?:أبي|أبيه|أبوه|ابنه|ابنته|أخيه|أخوه|أخي|جده|جدي|عمه|عمي|خاله|مولاه|زوجته|امرأته)\s+(?:و?هو\s+|و?هي\s+|يعني\s+)?(?=\S)/, "");
  const ws = named(span), name = " " + namePart(entry).join(" ") + " ";
  if (!ws.length) return false;
  if (wordsIn(ws, name, nisbasOf(span))) return true;
  // «وزائدة»: the و that joins him to the man before is no letter of his name.
  const bare = span.trim().replace(/^[وف](?=\S{3})/, ""), bs = named(bare);
  return bare !== span.trim() && !!bs.length && wordsIn(bs, name, nisbasOf(bare));
}

/** A first name from a run of words: one word, or two for عبد X / أبو X / ابن X. */
const firstOf = (ws: string[]) => (ws.length > 1 && /^(عبد|ابو|ابي|ابا|ابن)$/.test(ws[0]) ? ws.slice(0, 2).join(" ") : ws[0] ?? "");
/** The entry's own first name, then its father's, grandfather's… as the «بن» chain gives them. */
export function lineage(entry: string): string[] {
  const parts = namePart(entry).join(" ").split(/ (?:بن|بنت|ابن) /);
  return parts.map((p) => firstOf(p.split(" ").filter(Boolean)));
}

/** Kin words that stand for a narrator named in the chain just before them. */
export const KIN: Record<string, "father" | "grandfather" | "other"> = {
  ابيه: "father", ابي: "father", جده: "grandfather", جدي: "grandfather", عمه: "other", عمي: "other", خاله: "other", امه: "other", امي: "other", جدته: "other", اخيه: "other", اخي: "other", مولاه: "other",
};
export const kinOf = (span: string) => KIN[matchKey(span).replace(/^(عن|و|ف) ?/, "")] ?? null;

const same = (a: string, b: string) => !!a && !!b && (a === b || a === "ال" + b || b === "ال" + a);
/**
 * Rule 5: «أبيه» linked to `kinEntry` must have the first name the previous narrator's entry gives his father; «جده»
 * the name one or two steps up (the pronoun may be read either way: «عمرو بن شعيب عن أبيه عن جده»). A father
 * the entry names by his kunya (… بن أبي بكر) matches an entry that holds that kunya.
 */
export function kinFits(kind: "father" | "grandfather" | "other", prevEntry: string, kinEntry: string): boolean {
  if (kind === "other") return true;
  const up = lineage(prevEntry), own = lineage(kinEntry)[0], kinHead = " " + namePart(kinEntry).join(" ") + " ";
  const wanted = kind === "father" ? [up[1]] : [up[1], up[2]];
  return wanted.some((w) => !!w && (same(w, own) || (/^(ابي|ابو|ابا) /.test(w) && kinHead.includes(" ابو " + w.split(" ")[1] + " "))));
}

/**
 * The generation for the chain rules, as the bio checker reads it (readTaqrib, bio-0.2.0): «من الثالثة», «من كبار
 * العاشرة», «رأس الطبقة العاشرة»; a Companion («له صحبة»، «صحابي») is of the first, a man of both eras (مخضرم) of the second.
 */
export const generationOf = (entry: string): number | null => readTaqrib(entry).tabaqa;

/** Rule 4: the entry's codes place him in the collection (no rule where the Taqrib has no code for it). */
export function inCollection(entry: string, collection: string | null): boolean {
  const want = collection ? COLLECTION_CODES[collection] : null;
  if (!want) return true;
  return readTaqrib(entry).books.some((b) => want.includes(b));
}

// Rule 6: the words a chain may hold besides its men. A leading و or ف joins them to what came before.
const GLUE = new Set(("حدثنا حدثني حدثناه حدثنيه اخبرنا اخبرني اخبرناه انبانا انباني نبانا ثنا نا انا سمعت سمعنا سمع سمعه سمعا سمعته " +
  "عن قال قالت قالا قالوا يقول تقول يقولان يحدث تحدث يحدثه يحدثان حدثه حدثها حدثهم حدثته اخبره اخبرها اخبرهم اخبرته اخبرتني ان انه انها انهم انهما " +
  "ح كلاهما جميعا نحوه نحوها مثله بمثله بنحوه بهذا بهذه هذا الاسناد الحديث يعني يرفعه رفعه مرفوعا موقوفا قراءه عليه وانا اسمع اسمع " +
  "انشدنا انشدني انشده انشد كتب الي ناولني اجازه اجازنا اجازني بقراءتي لفظه املاء حفظه كتابه ذكر " +
  "رضي الله عنه عنها عنهما عنهم صلي عليه وسلم رسول النبي امير المؤمنين قلت قلنا له لي لنا في هو").split(" "));
export const isGlue = (w: string) => GLUE.has(w) || (/^[وف]/.test(w) && GLUE.has(w.slice(1)));
// «الله» after عبد / عبيد is a name (عبد الله، عبيد الله), not the glue of «رضي الله عنه».
// «ابن علية»: after ابن the word is a name, though it reads like the «عليه» of «صلى الله عليه».
const glueAfter = (w: string, prev: string) => isGlue(w) && !(w === "الله" && /^[وف]?(عبد|عبيد)$/.test(prev)) && !/^[وف]?(ابن|بن)$/.test(prev);

/** Rule 7: what an "unnamed" mark may hold. */
const UNNAMED = /^(رجل|رجلا|رجلان|رجلين|رجال|شيخ|شيخا|اشياخ|امراه|امراه|نسوه|بعض|من|غير|الثقه|ثقه|فلان|اناس|ناس|عمن|اهل|اصحابنا|اصحابه|اخ|جار|مولي|اخر|اخرون|اخرين|غيره|غيرهما|غيرهم|جماعه|عده|ثقتان|ثقتين|ثقات|صاحب|صاحبه|غلام|شاب|اعرابي|اعرابيه|شيوخ|مشيخه|واحد)( |$)/;
export const isUnnamed = (span: string) => { const k = matchKey(span).replace(/^[وف](?=(?:اخر|اخرون|اخرين|غيره|غيرهما|غيرهم|رجل|شيخ|جماعه|بعض)(?: |$))/, ""); return !!k && k.split(" ").length <= 5 && UNNAMED.test(k); };

/** The words of a chain left when its marks and the words of transmission are taken out (rule 6). */
export function leftover(text: string, chain: { start: number; end: number }, marks: { start: number; end: number }[]): string[] {
  const out: string[] = [];
  for (const m of text.slice(chain.start, chain.end).matchAll(/\S+/g)) {
    const s = chain.start + m.index!, e = s + m[0].length;
    if (marks.some((x) => x.start < e && s < x.end)) continue;
    for (const w of matchKey(m[0]).split(" ").filter(Boolean)) if (!isGlue(w)) out.push(w);
  }
  return out;
}

// ---------- The narrator index (lookup and baseline) ----------

export interface Narrator { id: string; name: string; key: string; nick: string[]; kunya: string[]; codes: string[]; tabaqa: number | null; death: number | null }

/** One Taqrib entry as the index keeps it: the name part, nicknames and kunyas found inside it, codes, generation. */
export function narratorOf(id: string, entry: string): Narrator {
  const ws = namePart(entry), r = readTaqrib(entry);
  const nick: string[] = [], kunya: string[] = [];
  for (let i = 0; i < ws.length; i++) {
    if (/^(الملقب|لقبه|يلقب|ويلقب|ويقال|المعروف|يعرف|ويعرف)$/.test(ws[i]) && ws[i + 1]) nick.push(ws[i + 1] === "له" || ws[i + 1] === "ب" ? ws[i + 2] ?? "" : ws[i + 1]);
    if (/^(ابو|ام)$/.test(ws[i]) && ws[i + 1] && i > 0) kunya.push(ws[i] + " " + ws[i + 1]);
  }
  // Where readTaqrib found no generation it left the year as written («مات سنة خمس وعشرين»); Ibn Hajar's rule by
  // the generation read here gives the century (الزهري, «من رءوس الطبقة الرابعة»: 125).
  const tabaqa = generationOf(entry);
  const death = r.death !== null && r.tabaqa === null && tabaqa !== null && r.death < 100 ? r.death + (tabaqa <= 2 ? 0 : tabaqa <= 8 ? 100 : 200) : r.death;
  return { id, name: entry.trim().split(/\s+/).slice(0, 12).join(" "), key: ws.join(" "), nick: nick.filter(Boolean), kunya, codes: r.books, tabaqa, death };
}

/** A name's «بن» chain as first names: «يحيى بن سعيد الأنصاري» → [يحيي، سعيد]. A first part of more than three words
 * («عكرمة أبو عبد الله مولى ابن عباس») is no name chain. */
const chainOf = (key: string) => {
  const parts = key.split(/ (?:بن|بنت|ابن) /);
  return parts[0].split(" ").length > 3 ? [firstOf(parts[0].split(" "))] : parts.map((p) => firstOf(p.split(" ").filter(Boolean)));
};
const kunyaKey = (s: string) => s.replace(/^(ابي|ابا) /, "ابو ");
/**
 * The short names the chains use most for one well-known man (a nisba, «ابن X», a kunya): the entry put first in the
 * hint. Only the ranking: the checker still holds a link to the rules, whatever this list says.
 */
const KNOWN_AS: Record<string, string> = {
  الزهري: "6296", "ابن شهاب": "6296", "بن شهاب": "6296", "ابن عمر": "3490", "بن عمر": "3490", "ابن عباس": "3409", "بن عباس": "3409",
  "ابن مسعود": "3613", "بن مسعود": "3613", "ابو موسي": "3542", "ابي موسي": "3542", الاعمش: "2615", الاوزاعي: "3967", الثوري: "2445",
  "ابن عيينه": "2451", "بن عيينه": "2451", "ابن جريج": "4193", "بن جريج": "4193", "ابن المبارك": "3570", "بن المبارك": "3570",
  "ابن وهب": "3694", "بن وهب": "3694", "ابن ابي ذئب": "6082", "بن ابي ذئب": "6082", "ابن سيرين": "5947", "بن سيرين": "5947",
  "ابن المنكدر": "6327", "بن المنكدر": "6327", "ابن عون": "3519", "بن عون": "3519", الاعرج: "4033", "ابو الزناد": "3302", "ابي الزناد": "3302",
  "ابو الزبير": "6291", "ابي الزبير": "6291", "ابو سعيد الخدري": "2253", "ابي سعيد الخدري": "2253", "ابو سعيد": "2253", "ابي سعيد": "2253",
  "ابو اسحاق": "5065", "ابي اسحاق": "5065", "ابو بكر": "3467", "ابي بكر": "3467", "ابو بكر الصديق": "3467", الشعبي: "3092",
  مالك: "6425", نافع: "7086", عائشه: "8633", انس: "0565", انسا: "0565", ايوب: "0605", معمر: "6809", "ابو هريره": "8426", "ابي هريره": "8426", "ابن عليه": "0416", "بن عليه": "0416", "ابن المسيب": "2396", "بن المسيب": "2396", قتاده: "5518", مجاهد: "6481", "ابو عوانه": "7407", "ابي عوانه": "7407",
};
const FIRSTS = new WeakMap<Narrator[], Set<string>>();
/** The first words of the index's names (one word each: يونس، معمر، إسماعيل), for splitting «و»-joined men. */
function firstNames(index: Narrator[]) {
  let s = FIRSTS.get(index);
  if (!s) { s = new Set(index.map((n) => n.key.split(" ")[0]).filter((w) => w.length > 2 && !PARTICLE.test(w))); FIRSTS.set(index, s); }
  return s;
}

/**
 * The entries a name may be: all its words (beyond ابن، أبو، عبد; one nisba may differ) in the name part, filtered by
 * the collection's codes, ranked: the name's «بن» chain opening the entry («ابن عباس»: the father's place), then a
 * nickname or kunya, then the name anywhere. Generations: a man is not of a later generation than his student (the
 * man who heard from him), nor of an earlier one than his teacher.
 */
export function findNarrators(index: Narrator[], q: string, o: { collection?: string | null; teacher?: Narrator | null; student?: { tabaqa: number | null } | null; limit?: number } = {}): Narrator[] {
  const ws = named(q), full = matchKey(q), son = /^(ابن|بن) /.test(full);
  if (!ws.length) return [];
  // The name without the nisbas around it, for its «بن» chain: «الحميدي عبد الله بن الزبير» → عبد الله بن الزبير.
  const nis = nisbasOf(q);
  const bare = full.replace(/^(ابن|بن) /, "").split(" ").filter((w, i, a) => !(nis.has(w) && (i === 0 || i === a.length - 1) && a.length > 1)).join(" ");
  const want = o.collection ? COLLECTION_CODES[o.collection] : null;
  const hits = index.filter((n) => (!want || n.codes.some((c) => want.includes(c))) && wordsIn(ws, " " + n.key + " ", nis));
  // «سمعت أنسا»: a one-word name in the accusative.
  if (!hits.length && /^\S+ا$/.test(full) && full.length > 3) return findNarrators(index, full.slice(0, -1), o);
  const ql = chainOf(bare), known = KNOWN_AS[full];
  const score = (n: Narrator) => {
    let s = known && n.id.endsWith("/" + known) ? -300 : 0;
    const el = chainOf(n.key);
    if (son) {
      // «ابن عباس» is a man whose father is عباس; «ابن شهاب» may be a forefather further up.
      if (el[1] === ql[0]) s -= 100; else if (el.slice(2).includes(ql[0])) s -= 40;
    } else if (ql.every((x, i) => el[i] === x)) s -= 100;
    if (n.nick.includes(bare) || n.kunya.includes(kunyaKey(bare))) s -= 80;
    if ((" " + n.key + " ").includes(" " + bare + " ")) s -= 20;
    // «الحميدي عبد الله بن الزبير»: the nisba the chain gives tells the man from his namesakes.
    for (const x of nis) if ((" " + n.key + " ").includes(" " + x + " ")) s -= 30;
    if (n.codes.includes("ع")) s -= 5;
    const st = o.student?.tabaqa ?? null, tt = o.teacher?.tabaqa ?? null;
    if (st != null && n.tabaqa != null) s += n.tabaqa > st ? 60 : Math.max(0, st - n.tabaqa - 2) * 4;
    if (tt != null && n.tabaqa != null) s += n.tabaqa < tt ? 60 : Math.abs(n.tabaqa - tt - 1) * 5;
    return s + n.key.split(" ").length / 10;
  };
  return hits.sort((a, b) => score(a) - score(b)).slice(0, o.limit ?? 12);
}

/**
 * The baseline proposal for a chain: it is cut at the words of transmission, each run of name words gets the entries
 * that pass rules 2 and 4, ranked against the man before it (his student). It stops at «النبي» / «رسول الله»: what
 * follows is the matn. A hint for the agent; it never counts as an owner's work.
 */
export function proposeChain(text: string, index: Narrator[], collection: string | null) {
  const runs: { text: string; start: number; end: number; joined?: boolean }[] = [];
  let cur: { start: number; end: number; joined?: boolean } | null = null;
  const firsts = firstNames(index), toks = [...text.matchAll(/\S+/g)];
  const close = () => { if (cur) runs.push({ ...cur, text: text.slice(cur.start, cur.end) }); cur = null; };
  let prev = "";
  for (const [i, m] of toks.entries()) {
    const w = matchKey(m[0]), s = m.index!, e = s + m[0].length, next = matchKey(toks[i + 1]?.[0] ?? "");
    if (/^[وف]?(النبي|رسول)$/.test(w)) break;
    // «عائشة أم المؤمنين»: the title is no part of the name.
    const glue = !w || w.split(" ").every((x) => glueAfter(x, prev)) || (w === "ام" && next === "المؤمنين");
    prev = w;
    if (glue) { close(); continue; }
    // «يونس ومعمر»: a word that is «و» and a known first name (and no name itself, like وهب) opens a new man.
    if (cur && /^و/.test(w) && !firsts.has(w) && firsts.has(w.slice(1))) { close(); cur = { start: s + 1, end: e, joined: true }; continue; }
    cur = cur ? { ...cur, end: e } : { start: s, end: e };
  }
  close();
  // The compiler's own teachers are of the 10th or 11th generation.
  let student: { tabaqa: number | null } | null = collection ? { tabaqa: 11 } : null, before = student;
  return runs.map(({ joined, ...r }) => {
    const kin = kinOf(r.text), unnamed = isUnnamed(r.text);
    if (joined) student = before; // «يونس ومعمر عن الزهري»: both heard from the same man, and the same man heard from both
    const found = kin || unnamed ? [] : findNarrators(index, r.text, { collection, student, limit: 5 });
    before = student;
    if (found[0]) student = found[0];
    const candidates = found.map((n) => ({ who: n.id, name: n.name, tabaqa: n.tabaqa, death: n.death, codes: n.codes.join(" ") }));
    return { ...r, ...(kin ? { kin } : {}), ...(unnamed ? { unnamed: true } : {}), candidates };
  });
}

type Mark = { label: string; start: number; end: number; who?: string };
/** The men of each marked chain in order, those joined by «و» («يونس ومعمر») in one group: they heard from the same man. */
function chainGroups(text: string, marks: Mark[]): Mark[][][] {
  return marks.filter((m) => m.label === "chain").map((c) => {
    const men = marks.filter((m) => (m.label === "narrator" || m.label === "unnamed") && c.start <= m.start && m.end <= c.end).sort((a, b) => a.start - b.start);
    const groups: Mark[][] = [];
    for (const m of men) {
      const prev = groups.at(-1)?.at(-1);
      if (prev && matchKey(text.slice(prev.end, m.start)).trim() === "و") groups.at(-1)!.push(m); else groups.push([m]);
    }
    return groups;
  });
}

/**
 * Who heard from whom in one owner's accepted marks of a chain: each linked man and the linked man next up the chain
 * (his teacher). An unnamed man breaks the link: the men on either side of him did not hear from each other.
 */
export function chainEdges(text: string, marks: Mark[]): { student: string; teacher: string }[] {
  const out = new Map<string, { student: string; teacher: string }>();
  for (const groups of chainGroups(text, marks))
    for (let i = 1; i < groups.length; i++)
      for (const s of groups[i - 1]) for (const t of groups[i])
        if (s.who && t.who && s.who !== t.who) out.set(s.who + ">" + t.who, { student: s.who, teacher: t.who });
  return [...out.values()];
}

/**
 * The men of a chain as the owners marked them: each span, how many owners marked it, and the entries they linked
 * it to, the one most owners gave first. A link three owners agree on is trusted.
 */
export function chainMen(text: string, results: { owner: string; output: any }[]) {
  const by = new Map<string, { label: string; start: number; end: number; owners: Set<string>; who: Map<string, Set<string>> }>();
  for (const r of results) for (const m of (r.output?.marks ?? []) as Mark[]) {
    if (m.label !== "narrator" && m.label !== "unnamed") continue;
    const k = `${m.start}-${m.end}`, e = by.get(k) ?? { label: m.label, start: m.start, end: m.end, owners: new Set<string>(), who: new Map<string, Set<string>>() };
    e.owners.add(r.owner);
    if (m.label === "unnamed") e.label = "unnamed";
    if (m.who) e.who.set(m.who, (e.who.get(m.who) ?? new Set<string>()).add(r.owner));
    by.set(k, e);
  }
  return [...by.values()].sort((a, b) => a.start - b.start).map((e) => ({
    label: e.label, start: e.start, end: e.end, text: text.slice(e.start, e.end), owners: e.owners.size,
    links: [...e.who].map(([who, o]) => ({ who, owners: o.size })).sort((a, b) => b.owners - a.owners),
  }));
}
