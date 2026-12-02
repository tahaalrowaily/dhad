// Section: the spell checker (Hunspell). One task is a group of attested words that share a stem; the agent
// writes them as Hunspell entries ("stem/FLAGS") against the site's fixed affix file (SPELL_AFF below, also
// published as data/spell/ar-dhad.aff). The program expands every entry exactly as Hunspell would and checks
// that the entries rebuild every word of the group, and produce none of the group's known misspellings.
// Accepted entries are joined into data/spell/ar-dhad.dic, a word list office tools and browsers can load.

export const SPELL_CHECKER = "spell-0.1.0";

/**
 * The affix file. Flags: A conjunctions and prepositions (و ف ب ك ل and pairs), D the article (ال with و ف ب ك
 * ل), C و and ف alone (for verbs and particles), V the present-tense prefixes (ي ت ن أ, with و ف س ل), F the
 * feminine endings (ة ات), T a stem ending in ة with its plural, dual and pronouns (ته تها …), M the sound
 * plurals and the dual (ون ين ان), P the attached pronouns (ه ها هم … ي نا), W the past-tense endings
 * (ت تم وا …), I the present-tense endings (ون ين ان وا ن ا), N the accusative alif (كتابا).
 * Prefix and suffix combine where both say Y; the article (D) does not take a suffix, so «الكتابه» is never made.
 */
export const SPELL_AFF = `# Arabic affixes for the «ضاد» word list (dhadproject.org). Vowel marks are not written.
SET UTF-8
FLAG UTF-8
TRY اليمونتبرهعكدسفقحجشصطخزضغثظذءأإآؤئةى
WORDCHARS ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي

PFX A Y 14
PFX A 0 و .
PFX A 0 ف .
PFX A 0 ب .
PFX A 0 ك .
PFX A 0 ل .
PFX A 0 وب .
PFX A 0 فب .
PFX A 0 ول .
PFX A 0 فل .
PFX A 0 وك .
PFX A 0 فك .
PFX A 0 أب .
PFX A 0 أف .
PFX A 0 أو .

PFX D N 14
PFX D 0 ال .
PFX D 0 وال .
PFX D 0 فال .
PFX D 0 بال .
PFX D 0 كال .
PFX D 0 لل .
PFX D 0 وبال .
PFX D 0 فبال .
PFX D 0 وكال .
PFX D 0 فكال .
PFX D 0 ولل .
PFX D 0 فلل .
PFX D 0 أبال .
PFX D 0 أفال .

PFX C Y 2
PFX C 0 و .
PFX C 0 ف .

PFX V Y 28
PFX V 0 ي .
PFX V 0 ت .
PFX V 0 ن .
PFX V 0 أ .
PFX V 0 وي .
PFX V 0 وت .
PFX V 0 ون .
PFX V 0 وأ .
PFX V 0 في .
PFX V 0 فت .
PFX V 0 فن .
PFX V 0 فأ .
PFX V 0 سي .
PFX V 0 ست .
PFX V 0 سن .
PFX V 0 سأ .
PFX V 0 وسي .
PFX V 0 وست .
PFX V 0 وسن .
PFX V 0 وسأ .
PFX V 0 لي .
PFX V 0 لت .
PFX V 0 لن .
PFX V 0 لأ .
PFX V 0 ولي .
PFX V 0 فلي .
PFX V 0 ولت .
PFX V 0 فلت .

SFX F Y 2
SFX F 0 ة .
SFX F 0 ات .

SFX T Y 15
SFX T ة ات ة
SFX T ة تان ة
SFX T ة تين ة
SFX T ة ته ة
SFX T ة تها ة
SFX T ة تهما ة
SFX T ة تهم ة
SFX T ة تهن ة
SFX T ة تك ة
SFX T ة تكما ة
SFX T ة تكم ة
SFX T ة تكن ة
SFX T ة تي ة
SFX T ة تنا ة
SFX T ة تا ة

SFX M Y 5
SFX M 0 ون .
SFX M 0 ين .
SFX M 0 ان .
SFX M 0 و .
SFX M 0 ي .

SFX P Y 11
SFX P 0 ه .
SFX P 0 ها .
SFX P 0 هما .
SFX P 0 هم .
SFX P 0 هن .
SFX P 0 ك .
SFX P 0 كما .
SFX P 0 كم .
SFX P 0 كن .
SFX P 0 ي .
SFX P 0 نا .

SFX W Y 9
SFX W 0 ت .
SFX W 0 تا .
SFX W 0 تما .
SFX W 0 تم .
SFX W 0 تن .
SFX W 0 نا .
SFX W 0 وا .
SFX W 0 ا .
SFX W 0 ن .

SFX I Y 6
SFX I 0 ون .
SFX I 0 ين .
SFX I 0 ان .
SFX I 0 وا .
SFX I 0 ن .
SFX I 0 ا .

SFX N Y 1
SFX N 0 ا [^اىةء]
`;

interface Rule { strip: string; add: string; cond: RegExp }
interface Affix { kind: "PFX" | "SFX"; cross: boolean; rules: Rule[] }

/** Reads the PFX and SFX classes of a Hunspell affix file (the subset this site's file uses). */
export function parseAff(text: string): Map<string, Affix> {
  const out = new Map<string, Affix>();
  for (const line of text.split(/\r?\n/)) {
    const p = line.trim().split(/\s+/);
    if (p[0] !== "PFX" && p[0] !== "SFX") continue;
    const kind = p[0] as "PFX" | "SFX", flag = p[1];
    if (p.length === 4 && (p[2] === "Y" || p[2] === "N")) { out.set(flag, { kind, cross: p[2] === "Y", rules: [] }); continue; }
    const a = out.get(flag);
    if (!a || p.length < 5) continue;
    const strip = p[2] === "0" ? "" : p[2], add = p[3] === "0" ? "" : p[3], c = p[4] === "." ? "" : p[4];
    a.rules.push({ strip, add, cond: kind === "PFX" ? new RegExp("^" + (c || "")) : new RegExp((c || "") + "$") });
  }
  return out;
}

const applySfx = (w: string, r: Rule) => (r.cond.test(w) && w.endsWith(r.strip) ? w.slice(0, w.length - r.strip.length) + r.add : null);
const applyPfx = (w: string, r: Rule) => (r.cond.test(w) && w.startsWith(r.strip) ? r.add + w.slice(r.strip.length) : null);

/** Every form a dictionary entry gives: the stem, each prefix, each suffix, and prefix with suffix where both allow it. */
export function expandEntry(entry: string, aff: Map<string, Affix>): string[] {
  const [stem, flags = ""] = entry.split("/");
  const forms = new Set<string>([stem]);
  const fs = [...flags].map((f) => [f, aff.get(f)] as const).filter((x): x is readonly [string, Affix] => !!x[1]);
  const sfx: { form: string; cross: boolean }[] = [];
  for (const [, a] of fs) if (a.kind === "SFX") for (const r of a.rules) { const w = applySfx(stem, r); if (w) { forms.add(w); sfx.push({ form: w, cross: a.cross }); } }
  for (const [, a] of fs) if (a.kind === "PFX") for (const r of a.rules) {
    const w = applyPfx(stem, r);
    if (!w) continue;
    forms.add(w);
    if (a.cross) for (const s of sfx) if (s.cross) { const ws = applyPfx(s.form, r); if (ws) forms.add(ws); }
  }
  return [...forms];
}

export interface SpellTask { id: string; section: "spell"; aff: string; words: string[]; misspellings: string[] }
export interface SpellSubmission { task: string; entries: string[] }

const ARABIC = /^[ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي]+$/;

export function checkSpellSubmission(task: SpellTask, sub: SpellSubmission, affText = SPELL_AFF) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: SPELL_CHECKER });
  if (!sub || sub.task !== task.id) return no(`Send { task: "${task.id}", entries: ["stem/FLAGS", ...] }.`);
  if (!Array.isArray(sub.entries) || !sub.entries.length) return no("entries must be a list of Hunspell entries, such as \"كتاب/ADP\".");
  if (sub.entries.length > task.words.length) return no(`At most ${task.words.length} entries: no more than the words of the task (each word on its own is the longest answer).`);
  const aff = parseAff(affText);
  const seen = new Set<string>();
  for (const e of sub.entries) {
    if (typeof e !== "string") return no("Every entry is a string.");
    const [stem, flags = "", extra] = e.split("/");
    if (extra !== undefined) return no(`«${e}»: one / at most.`);
    if (!ARABIC.test(stem) || stem.length < 1) return no(`«${e}»: the stem must be Arabic letters only, with no vowel marks.`);
    for (const f of flags) if (!aff.has(f)) return no(`«${e}»: flag ${f} is not in the affix file (flags: ${[...aff.keys()].join(" ")}).`);
    if (new Set(flags).size !== flags.length) return no(`«${e}»: a flag is repeated.`);
    if (seen.has(e)) return no(`«${e}» is listed twice.`);
    seen.add(e);
  }
  const made = new Set<string>();
  for (const e of sub.entries) for (const w of expandEntry(e, aff)) made.add(w);
  const missing = task.words.filter((w) => !made.has(w));
  if (missing.length) return no(`${missing.length} words of the task are not made by the entries: ${missing.slice(0, 8).join("، ")}${missing.length > 8 ? "…" : ""}.`);
  const wrong = task.misspellings.filter((w) => made.has(w));
  if (wrong.length) return no(`The entries make ${wrong.length} known misspellings: ${wrong.slice(0, 8).join("، ")}${wrong.length > 8 ? "…" : ""}. Use other flags for those stems, or list their words as they are.`);
  return { verdict: "ACCEPTED" as const, checker: SPELL_CHECKER, output: { entries: sub.entries.length, words: task.words.length, forms: made.size } };
}

/** The usual misspellings of a word: ة for ه and back, ى for ي and back, and the hamza seats. */
export function misspellingsOf(w: string): string[] {
  const out = new Set<string>();
  const last = w.slice(-1), head = w.slice(0, -1);
  if (last === "ة") out.add(head + "ه");
  if (last === "ه" && w.length > 2) out.add(head + "ة");
  if (last === "ى") out.add(head + "ي");
  if (last === "ي" && w.length > 2) out.add(head + "ى");
  if (/^[أإ]/.test(w)) out.add("ا" + w.slice(1));
  if (/^ا/.test(w) && w.length > 3 && !w.startsWith("ال")) { out.add("أ" + w.slice(1)); out.add("إ" + w.slice(1)); }
  for (let i = 1; i < w.length - 1; i++) {
    if (w[i] === "ئ") out.add(w.slice(0, i) + "ء" + w.slice(i + 1));
    if (w[i] === "ؤ") out.add(w.slice(0, i) + "ء" + w.slice(i + 1));
  }
  out.delete(w);
  return [...out];
}
