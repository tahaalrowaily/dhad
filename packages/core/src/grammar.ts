// Grammar as code: the rules of الآجرومية (Ibn Ajurrum, d. 723) as tables, with the chapter each comes
// from, and the checker for the parsing section (الإعراب). An agent parses every word of a poem whose
// vowelling is already proven; the checker holds each tag to the rules and to the vowels on the page:
// a word called مرفوع بالضمة must end in a damma, a word after a preposition must be مخفوض, a نعت takes
// the case of the word it describes, a particle must be one the book lists for its work.
// Sources: data/grammar/README.md. Like the meter table, these rules wait for a grammarian's review.

import { tellFaults } from "./faults.ts";
import { stripMarks, matchKey } from "./normalize.ts";

export const IRAB_CHECKER_VERSION = "irab-0.8.0";

export type Case = "رفع" | "نصب" | "خفض" | "جزم" | "مبني" | "لا محل";
export type Sign = "ضمة" | "فتحة" | "كسرة" | "سكون" | "واو" | "ألف" | "ياء" | "نون" | "حذف النون" | "حذف" | "مقدرة" | "مبني";

/** باب معرفة علامات الإعراب: the signs each case may show. */
export const SIGNS: Record<"رفع" | "نصب" | "خفض" | "جزم", Sign[]> = {
  "رفع": ["ضمة", "واو", "ألف", "نون", "مقدرة"],
  "نصب": ["فتحة", "ألف", "كسرة", "ياء", "حذف النون", "مقدرة"],
  "خفض": ["كسرة", "ياء", "فتحة", "مقدرة"],
  "جزم": ["سكون", "حذف", "حذف النون"],
};

interface Role { kind: "noun" | "verb" | "particle"; cases: Case[]; of?: string[]; follows?: true; chapter: string }
const N = (cases: Case[], chapter: string, of?: string[], follows?: true): Role => ({ kind: "noun", cases, chapter, ...(of ? { of } : {}), ...(follows ? { follows } : {}) });
const P = (chapter: string): Role => ({ kind: "particle", cases: ["لا محل"], chapter });

/**
 * The roles a word may take, the cases each allows, and what the word it depends on ("of") must be.
 * A noun that is built (a pronoun, a demonstrative, a relative) takes "مبني" with its place ("place").
 */
export const ROLES: Record<string, Role> = {
  // باب مرفوعات الأسماء، الفاعل، المفعول الذي لم يسم فاعله، المبتدأ والخبر، العوامل الداخلة على المبتدأ والخبر
  "فاعل": N(["رفع"], "باب الفاعل", ["فعل ماض", "فعل مضارع", "فعل أمر"]),
  "نائب فاعل": N(["رفع"], "باب المفعول الذي لم يسم فاعله", ["فعل ماض", "فعل مضارع"]),
  "مبتدأ": N(["رفع"], "باب المبتدأ والخبر"),
  "خبر": N(["رفع"], "باب المبتدأ والخبر"),
  "اسم كان": N(["رفع"], "باب العوامل الداخلة على المبتدأ والخبر", ["فعل ناقص"]),
  "خبر كان": N(["نصب"], "باب العوامل الداخلة على المبتدأ والخبر", ["فعل ناقص"]),
  "اسم إن": N(["نصب"], "باب العوامل الداخلة على المبتدأ والخبر", ["حرف ناسخ"]),
  "خبر إن": N(["رفع"], "باب العوامل الداخلة على المبتدأ والخبر", ["حرف ناسخ"]),
  "مفعول أول": N(["نصب"], "باب العوامل الداخلة على المبتدأ والخبر (ظننت وأخواتها)", ["فعل ماض", "فعل مضارع", "فعل أمر"]),
  "مفعول ثان": N(["نصب"], "باب العوامل الداخلة على المبتدأ والخبر (ظننت وأخواتها)", ["فعل ماض", "فعل مضارع", "فعل أمر"]),
  // باب منصوبات الأسماء
  "مفعول به": N(["نصب"], "باب المفعول به", ["فعل ماض", "فعل مضارع", "فعل أمر", "فعل ناقص"]),
  "مفعول مطلق": N(["نصب"], "باب المصدر"),
  "ظرف": N(["نصب"], "باب ظرف الزمان وظرف المكان"),
  "حال": N(["نصب"], "باب الحال"),
  "تمييز": N(["نصب"], "باب التمييز"),
  "مستثنى": N(["نصب", "رفع", "خفض"], "باب الاستثناء"),
  "اسم لا": N(["نصب", "مبني"], "باب لا", ["حرف نفي"]),
  "منادى": N(["نصب", "مبني"], "باب المنادى", ["حرف نداء"]),
  "مفعول لأجله": N(["نصب"], "باب المفعول من أجله"),
  "مفعول معه": N(["نصب"], "باب المفعول معه"),
  // باب مخفوضات الأسماء
  "اسم مجرور": N(["خفض"], "باب مخفوضات الأسماء", ["حرف جر"]),
  "مضاف إليه": N(["خفض"], "باب مخفوضات الأسماء"),
  // التوابع: النعت، العطف، التوكيد، البدل
  "نعت": N(["رفع", "نصب", "خفض", "جزم"], "باب النعت", undefined, true),
  "معطوف": N(["رفع", "نصب", "خفض", "جزم"], "باب العطف", undefined, true),
  "توكيد": N(["رفع", "نصب", "خفض", "جزم"], "باب التوكيد", undefined, true),
  "بدل": N(["رفع", "نصب", "خفض", "جزم"], "باب البدل", undefined, true),
  // باب الأفعال
  "فعل ماض": { kind: "verb", cases: ["مبني"], chapter: "باب الأفعال" },
  "فعل أمر": { kind: "verb", cases: ["مبني"], chapter: "باب الأفعال" },
  "فعل مضارع": { kind: "verb", cases: ["رفع", "نصب", "جزم", "مبني"], chapter: "باب الأفعال" },
  "فعل ناقص": { kind: "verb", cases: ["مبني", "رفع", "نصب", "جزم"], chapter: "باب العوامل الداخلة على المبتدأ والخبر" },
  // الحروف
  "حرف جر": P("باب مخفوضات الأسماء"),
  "حرف جر زائد": P("الألفية: حروف الجر (زيادة الباء ومن واللام والكاف)"),
  "حرف نصب": P("باب الأفعال (النواصب)"),
  "حرف جزم": P("باب الأفعال (الجوازم)"),
  "حرف ناسخ": P("باب العوامل الداخلة على المبتدأ والخبر (إن وأخواتها)"),
  "حرف عطف": P("باب العطف"),
  "حرف نفي": P("باب لا"),
  "حرف نداء": P("باب المنادى"),
  "أداة استثناء": P("باب الاستثناء"),
  "حرف": P("أنواع الكلام"),
  // The meanings of particles the books of i'rab name, so a particle is never left as a bare «حرف» (أنواع الكلام).
  "حرف استئناف": P("معاني الحروف: الاستئناف"),
  "حرف حال": P("الألفية: الحال (واو الحال)"),
  "حرف استفهام": P("معاني الحروف: الاستفهام"),
  "حرف تحقيق": P("معاني الحروف: التحقيق"),
  "حرف استقبال": P("معاني الحروف: الاستقبال"),
  "حرف توكيد": P("معاني الحروف: التوكيد"),
  "حرف استدراك": P("معاني الحروف: الاستدراك"),
  "حرف جواب": P("معاني الحروف: الجواب"),
  "حرف رابط": P("معاني الحروف: الرابطة لجواب الشرط"),
  "حرف مفاجأة": P("معاني الحروف: المفاجأة"),
  "حرف ردع": P("معاني الحروف: الردع"),
  "حرف تنبيه": P("معاني الحروف: التنبيه"),
  "حرف مصدري": P("الألفية: الموصول (الحروف المصدرية)"),
  "حرف شرط": P("معاني الحروف: الشرط غير الجازم"),
  "حرف تفصيل": P("معاني الحروف: التفصيل"),
  "حرف تحضيض": P("معاني الحروف: التحضيض والعرض"),
  "حرف تفسير": P("معاني الحروف: التفسير"),
  "حرف زائد": P("معاني الحروف: الزيادة"),
  "حرف كاف": P("الألفية: إن وأخواتها (ما الكافة)"),
  "هاء السكت": P("الألفية: الوقف (هاء السكت)"),

  // From the Alfiyya of Ibn Malik (with Ibn Aqil's commentary): the chapters al-Ajurrumiyya does not have.
  "حرف مشبه بليس": P("الألفية: ما ولا ولات وإن المشبهات بليس"),
  "اسم ما": N(["رفع"], "الألفية: ما ولا ولات وإن المشبهات بليس", ["حرف مشبه بليس"]),
  "خبر ما": N(["نصب"], "الألفية: ما ولا ولات وإن المشبهات بليس", ["حرف مشبه بليس"]),
  "خبر لا": N(["رفع"], "الألفية: لا التي لنفي الجنس", ["حرف نفي"]),
  "فعل مقاربة": { kind: "verb", cases: ["مبني", "رفع", "نصب", "جزم"], chapter: "الألفية: أفعال المقاربة (كاد وأخواتها)" },
  "اسم كاد": N(["رفع"], "الألفية: أفعال المقاربة (كاد وأخواتها)", ["فعل مقاربة"]),
  "مفعول ثالث": N(["نصب"], "الألفية: أعلم وأرى", ["فعل ماض", "فعل مضارع", "فعل أمر"]),
  "فعل مدح أو ذم": { kind: "verb", cases: ["مبني"], chapter: "الألفية: نعم وبئس وما جرى مجراهما" },
  "مخصوص بالمدح أو الذم": N(["رفع"], "الألفية: نعم وبئس وما جرى مجراهما"),
  "اسم فعل": { kind: "verb", cases: ["مبني"], chapter: "الألفية: أسماء الأفعال والأصوات" },
  "منصوب على الإغراء أو التحذير": N(["نصب"], "الألفية: التحذير والإغراء"),
  "مندوب": N(["نصب", "مبني"], "الألفية: الندبة", ["حرف نداء"]),
};
// The verbs a فاعل or a مفعول به may belong to, with those the Alfiyya adds (نعم وبئس، أسماء الأفعال).
ROLES["فاعل"].of!.push("فعل مدح أو ذم", "اسم فعل");
ROLES["مفعول به"].of!.push("اسم فعل");

/** The particles the book lists for each work, by their letters (matchKey). */
const L = (s: string) => s.split(" ").map(matchKey);
export const PARTICLES: Record<string, string[]> = {
  "حرف جر زائد": L("ب من ل ك"),                                                     // «كفى بالله»، «هل من خالق»
  "حرف جر": L("من الى عن على في رب ب ك ل و ت منذ مذ حتى كي خلا عدا حاشا"),        // أنواع الكلام، باب مخفوضات الأسماء؛ الألفية: حروف الجر
  // «أَلَّا» and «لِـئَلَّا» are أنْ with لا: the nun of أنْ merged into the lam («أَلَّا تَعْبُدُوا»).
  "حرف نصب": L("ان لن اذن كي ل حتى ف و او الا ئلا الن كيلا لكيلا"),                                       // باب الأفعال: النواصب
  // The conditional nouns among them (مَن، ما، مهما…) keep a noun's role in their sentence and still make the verb مجزوم.
  "حرف جزم": L("لم لما الم الما ل لا ان ما من مهما اذما اي ايا متى ايان اين اينما انى حيثما كيفما اذا"), // الجوازم
  "حرف ناسخ": L("ان ان كان لكن ليت لعل"),                                          // إن وأخواتها
  "حرف عطف": L("و ف ثم او ام بل لا لكن حتى اما"),                                  // باب العطف
  "حرف نفي": L("لا ما لم لن ليس ان"),
  "حرف نداء": L("يا ايا هيا اي ا وا"),                                              // وا: الألفية، الندبة
  "أداة استثناء": L("الا لما غير سوى سوي سواء خلا عدا حاشا"),                          // «إِن كُلُّ نَفْسٍ لَّمَّا عَلَيْهَا حَافِظٌ»: لمّا is إلا
  "حرف مشبه بليس": L("ما لا لات ان"),                                               // الألفية: ما ولا ولات وإن
  "حرف استئناف": L("و ف ثم بل لكن حتى"),
  "حرف حال": L("و"),
  "حرف استفهام": L("ا هل"),
  "حرف تحقيق": L("قد"),
  "حرف استقبال": L("س سوف"),
  "حرف توكيد": L("ل ن"),                                                             // لام الابتداء والقسم، نون التوكيد
  "حرف استدراك": L("لكن"),
  "حرف جواب": L("نعم بلى اجل اي جير اذن"),
  "حرف رابط": L("ف اذا ل"),                                                          // الفاء الرابطة لجواب الشرط: «إِنْ تَزُرْنَا فَأَهْلًا»
  "حرف مفاجأة": L("اذا اذ"),                                                          // «خَرَجْتُ فَإِذَا الْأَسَدُ»
  "حرف ردع": L("كلا"),
  "حرف تنبيه": L("ها ه الا اما يا"),                                                  // «يَا لَيْتَ»: يا with no one called; «أَيُّهَ»: the ها the Quran writes without its alif
  "حرف مصدري": L("ان ما كي لو"),
  "حرف شرط": L("لو لولا لوما اما"),
  "حرف تفصيل": L("اما"),
  "حرف تحضيض": L("هلا الا لولا لوما"),
  "حرف تفسير": L("اي ان"),
  "حرف زائد": L("ما ان لا"),
  "حرف كاف": L("ما"),
  "هاء السكت": L("ه"),                                                              // «مَالِيَهْ»، «سُلْطَانِيَهْ»
};
/** كاد وأخواتها (الألفية: أفعال المقاربة), by root: كاد كرب أوشك عسى حرى اخلولق شرع أنشأ طفق أخذ جعل علق هب قام. */
export const KADA_ROOTS = L("كود كرب وشك عسي حري خلق شرع نشأ طفق أخذ جعل علق هبب قوم");
/** نعم وبئس وما جرى مجراهما: نعم، بئس، ساء، حبذا. */
export const MADH_ROOTS = L("نعم بأس سوء حبب");
/** كان وأخواتها and ظننت وأخواتها, by root (the verb must carry these letters). */
export const KANA_ROOTS = ["كون", "مسي", "صبح", "ضحي", "ظلل", "بيت", "صير", "ليس", "زيل", "فكك", "فتا", "برح", "دوم"];

/** "of": the index of the word this one depends on; "before" when that word is in the verse before the task. */
export interface IrabToken { t: string; role: string; case?: Case; sign?: Sign; place?: Case; of?: number | "before"; root?: string; rare?: string }
export interface IrabWord { w: string; parts?: IrabToken[]; role?: string; case?: Case; sign?: Sign; place?: Case; of?: number | "before"; root?: string; rare?: string }
export interface IrabTask { id: string; section: "irab"; lines: { n: number; sadr: string; ajuz: string }[] }
export interface IrabSubmission { task: string; lines: { n: number; sadr: IrabWord[]; ajuz: IrabWord[] }[] }

const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: IRAB_CHECKER_VERSION });
const DAMMA = /[ٌُ]/, FATHA = /[ًَ]/, KASRA = /[ٍِ]/, SUKUN = /ْ/;

/** The last letter of a token and the marks on it. */
function ending(t: string) {
  const s = t.replace(/ـ/g, "");
  let i = s.length - 1;
  let marks = "";
  while (i >= 0 && !/[ء-يٱ]/.test(s[i])) { marks = s[i] + marks; i--; }
  return { letter: s[i] ?? "", marks, letters: stripMarks(s).replace(/ٱ/g, "ا") };
}

/**
 * Words whose last letter the writing drops (المنقوص with tanween, and the Quran's «الداع»، «الجوار»، «يأت»،
 * «يدع»), without ال and without marks: their sign is مقدرة on the dropped letter. Add a word when a text needs it.
 */
const CUT_NOUNS = new Set(L("ات مستخف منته مستغن مبتغ مستعل مكتف مقتض معط بان جان رام ساع باك شاف كاف هاد واق باق دان ناج قاض زان وال عاد باغ فان راق حام جاز داع واد باد صال مهتد متعال تناد تلاق جوار غواش ليال ايد مفتر موص تراض ملاق مناد معتد مقتد جواب عال غاز ماض راض ساع راع قاص دواع معان نواح ثمان لاه ساه"));
const CUT_VERBS_YA = new Set(L("يات تات نات نبغ يسر يهد يوت يؤت تغن ننج يناد يقض"));
const CUT_VERBS_WAW = new Set(L("يدع تدع ندع سندع يمح"));
const bare = (t: string) => matchKey(stripMarks(t)).replace(/^ال/, "");

const JAZIM_NOUNS = new Set(L("من ما مهما اذما اي ايا متى ايان اين اينما انى حيثما كيفما"));
/** A conditional noun that makes its verb مجزوم while it is itself مبتدأ, مفعول به, ظرف…: «وَمَن يُضْلِلِ ٱللَّهُ». */
const jazimNoun = (h: Tok | undefined) => !!h && ROLES[h.role]?.kind === "noun" && JAZIM_NOUNS.has(matchKey(stripMarks(h.t)));

/**
 * A particle written merged into the next part of its word: أنْ in «أَلَّا» / «لِئَلَّا» (أَ + لَّا), whatever it is there (نصب,
 * the lightened أنّ, مصدرية, تفسيرية), and in «أَلَّن», «أَلَّوِ»; مِنْ and عَنْ in «مِمَّن»، «مِمَّا»، «عَمَّا»، «عَمَّ» (مِ + مَّن); the
 * conditional إنْ in «إِلَّا تَنفِرُوا», «إِمَّا يَأْتِيَنَّكُم» (إِ + لَّا); أَمْ in «أَمَّا يُشْرِكُونَ», «أَمَّنْ خَلَقَ» (أَ + مَّنْ).
 */
const AN = { keys: ["ا"], next: L("لا لن لو"), seat: /^[أاٱ]/ };
const MERGED: Record<string, { keys: string[]; next: string[]; seat?: RegExp }> = { "حرف نصب": { keys: ["ا", "ئ"], next: ["لا"] }, "حرف جر": { keys: ["م", "ع"], next: ["ما", "من", "م"] },
  "حرف ناسخ": AN, "حرف مصدري": AN, "حرف تفسير": AN, "حرف جزم": { keys: ["ا"], next: L("لا ما"), seat: /^إ/ }, "حرف عطف": { keys: ["ا"], next: L("ما من ماذا"), seat: /^أ/ } };
/**
 * Two particles written as one word, told from others of the same letters by the hamza: «أَلَّا» is أنْ with لا (أنْ is
 * نصب before a منصوب verb, and the lightened أنّ, a حرف ناسخ, before a مرفوع one: «أَلَّا يَرْجِعُ»); «إِلَّا» and «إِمَّا» are the
 * conditional إنْ with لا and ما («إِلَّا تَنفِرُوا يُعَذِّبْكُمْ»).
 */
const JOINED: Record<string, RegExp> = { "حرف ناسخ": /^أل\u0651ا$/, "حرف جزم": /^إ[لم]\u0651ا$/ };
const joined = (k: Tok) => !!JOINED[k.role]?.test(k.t.replace(/[^ء-يٱ\u0651]|ـ/g, ""));
/** A particle's letters, its hamza written on a ya after another hamza: «أَئِنَّا»، «أَئِن». */
const asListed = (list: string[], t: string) => list.includes(matchKey(t)) || list.includes(matchKey(t).replace(/^ئ/, "ا"));
/** A preposition that ends in the speaker's own ya, the two ya's written as one («إِلَيَّ»، «عَلَيَّ»، «فِيَّ»): its noun is in it. */
const ownPronoun = (k: Tok) => /ي$/.test(matchKey(k.t)) && /^(?=.*\u0651)(?=.*\u064E)/.test(ending(k.t).marks);
const mergedParticle = (k: Tok, toks: Tok[]) => { const m = MERGED[k.role], n = toks[k.idx + 1];
  return !!m && k.inWord && !!n && m.keys.includes(matchKey(k.t)) && m.next.includes(matchKey(n.t)) && (!m.seat || (m.seat.test(k.t) && /\u0651/.test(opening(n.t).marks))); };
/** The letters a sura opens with, which many leave as letters: «حرف» is their name («الم» is not أَلَمْ). */
const OPENERS = new Set(L("الم المص الر المر كهيعص طه طسم طس يس ص حم عسق ق ن"));
/** «إِذًا», إذن as the Quran writes it, told from إِذَا by its tanween: حرف جواب, or حرف نصب before a منصوب verb. */
const IDHAN = ["حرف جواب", "حرف نصب"];
const idhan = (t: string) => matchKey(t) === "اذا" && /\u064B/.test(t);

/** The first letter of a word and the marks on it. */
const opening = (t: string) => { const m = t.replace(/ـ/g, "").match(/^([ء-يٱ])([^ء-يٱ]*)/); return { letter: m?.[1] ?? "", marks: m?.[2] ?? "" }; };

/**
 * Does the token's written ending show this sign? next: the word after it, when it is a separate word. A sukun is
 * also shown by a bare last letter that merges into the next word (a shadda on its first letter: «نُمَكِّن لَّكُمْ»،
 * «يَلْهَث ذَّٰلِكَ»), or a bare nun the text leaves unmarked before the next word («يُؤْمِن بِآيَاتِ»); and by a kasra
 * taken to meet a hamzat al-wasl, two silent letters never meeting («يَشَإِ ٱللَّهُ»، «يُضْلِلِ ٱللَّهُ»). A bare م before a ب
 * is the same («يَحْكُم بِمَا»), and a bare nun before the pronoun attached to it («يَحْزُن» + «كَ»): "next" may be a part of
 * the same word. A verb whose last ya or waw is a letter of its own shows حذف after it («يَعْيَ», «يُحْيِ», «يُسَوِّ»).
 */
export function showsSign(t: string, sign: Sign, last: boolean, next?: string): boolean {
  const e = ending(t), L = e.letters;
  switch (sign) {
    case "ضمة": return DAMMA.test(e.marks);
    // The alif the rhyme lengthens a fatha into («رَسِيسَا», «نَوْفَلَا») is no part of the word: the fatha shows before it.
    case "فتحة": return FATHA.test(e.marks) || (/[اى]$/.test(L) && /ً/.test(t)) || (last && /\u064E\u0651?ا$/.test(t.normalize("NFC")));
    case "كسرة": return KASRA.test(e.marks);
    case "سكون": {
      if (SUKUN.test(e.marks) || (last && e.marks === "")) return true;
      if (next === undefined) return false;
      const o = opening(next);
      if (e.marks === "") return /ّ/.test(o.marks) || e.letter === "ن" || (e.letter === "م" && o.letter === "ب");
      return /^ِ$/.test(e.marks) && /^[اٱ]$/.test(o.letter) && !/[ًٌٍَُِ]/.test(o.marks);
    }
    case "واو": return /(ون|و|وا)$/.test(L);
    case "ألف": return /(ان|ا)$/.test(L);
    case "ياء": return /(ين|ي)$/.test(L);
    case "نون": return /ن$/.test(L);
    case "حذف النون": return /(وا|ا|ي)$/.test(L);
    case "حذف": return !/[اوىي]$/.test(L) || (/[وي]/.test(e.letter) && /[\u064E\u0650]/.test(e.marks) && (/\u0651/.test(e.marks) || /(\u0652|ا)[وي][^ء-ي]*$/.test(t)));
    case "مقدرة": return /[اوىي]$/.test(L) && !/[ًٌٍَُِ]/.test(e.marks) || /ي$/.test(L) || /ي\u064Eه\u0652$/.test(t); // مقصور، منقوص، ياء المتكلم، وهي قبل هاء السكت
    case "مبني": return true;
  }
}

/**
 * A مجزوم verb of a doubled root keeps its two last letters as one, with a fatha for the sukun («مَن يَرْتَدَّ», «لَا تُضَارَّ»), a
 * kasra before hamzat al-wasl or in a rhyme («يُشَاقِّ ٱللَّهَ»), or the damma of the pronoun after it («لَا يَضُرُّكُمْ»). Not
 * «يَتَوَلَّ», «يَتَزَكَّ»: their last letter is dropped, and the sign is حذف.
 */
function doubled(k: Tok, next?: string): boolean {
  const e = ending(k.t);
  if (!/\u0651/.test(e.marks) || /^[يتنأ]\u064Eت\u064E[ء-ي]\u064E[ء-ي][^ء-ي]*$/.test(k.t.normalize("NFC"))) return false;
  return /\u064E/.test(e.marks) || (/\u0650/.test(e.marks) && (k.last || (!!next && /^[اٱ]$/.test(opening(next).letter)))) || (/\u064F/.test(e.marks) && k.inWord);
}

/** A مقدرة on a letter the writing drops: «عِبَادِ» (ياء المتكلم), «هَادٍ», «الدَّاعِ», «يَوْمَ يَأْتِ», «يَدْعُ الدَّاعِ». */
function hiddenOnDropped(k: Tok, c: Case, toks: Tok[]): boolean {
  const e = ending(k.t), kind = ROLES[k.role]?.kind;
  if (kind === "verb") return c === "رفع" && ((KASRA.test(e.marks) && CUT_VERBS_YA.has(bare(k.t))) || (DAMMA.test(e.marks) && CUT_VERBS_WAW.has(bare(k.t))));
  if (kind !== "noun" || !KASRA.test(e.marks)) return false;
  if (CUT_NOUNS.has(bare(k.t)) && c !== "نصب") return true;
  // ياء المتكلم as a part of its own («مَالِ» + «يَ»): the kasra before it is for the ya.
  if ((c === "رفع" || c === "نصب") && k.inWord && matchKey(toks[k.idx + 1]?.t ?? "") === "ي") return true;
  // ياء المتكلم dropped, its kasra left: no ال, no tanween, and nothing else completes the noun. In خفض the kasra shows.
  return (c === "رفع" || c === "نصب") && !/ٍ/.test(e.marks) && !/^(ال|ٱل)/.test(stripMarks(k.t)) && !toks.some((x) => x.role === "مضاف إليه" && x.of === k.idx);
}

/** After an extra preposition the word shows the preposition's kasra, and its own sign is مقدرة: «كَفَىٰ بِاللَّهِ». */
const afterExtra = (k: Tok, toks: Tok[]) => toks[k.idx - 1]?.role === "حرف جر زائد";

/**
 * A noun that does its verb's work (إعمال المصدر واسم الفاعل واسم المفعول) and so may take a فاعل, a نائب فاعل or a
 * مفعول به: a passive participle for نائب فاعل («مَّجْمُوعٌ لَّهُ النَّاسُ»); else a participle by its shape, or a masdar
 * completed by its doer or with tanween («مَّقْتِكُمْ أَنفُسَكُمْ»، «إِطْعَامٌ … يَتِيمًا»).
 */
function actsAsVerb(head: Tok, role: string, k: Tok, toks: Tok[]): boolean {
  if (ROLES[head.role]?.kind !== "noun" || head.case === "مبني" || head.idx >= k.idx) return false;
  const w = bare(head.t), participle = /^م.{2,}/.test(w), doer = /^.ا../.test(w);
  if (role === "نائب فاعل") return participle;
  if (role !== "فاعل" && role !== "مفعول به") return false;
  return participle || doer || /[ًٌٍ]/.test(head.t) || toks.some((x) => x.role === "مضاف إليه" && x.of === head.idx && x.idx < k.idx);
}

/** A present verb with the nun of women or of emphasis: at its end («يَضْرِبْنَ», «يَغُرَّنَّ», «لَنَسْفَعًا»), or in the part after it («يُرْضِعْ» + «نَ»). */
const withNun = (k: Tok, toks: Tok[]) => /(ن[\u064E\u0650]?\u0651|[\u0652يو]ن\u064E|\u064Eن\u0652|\u064Bا?|ا\u064B)$/.test(k.t.normalize("NFC").replace(/ـ/g, ""))
  || (k.inWord && bare(toks[k.idx + 1]?.t ?? "") === "ن" && !/^ن\u0650$/.test(toks[k.idx + 1].t));

type Tok = IrabToken & { line: number; half: "sadr" | "ajuz"; idx: number; last: boolean; inWord: boolean };

/**
 * A word cut in the wrong place, as a reason, or null. Two agents who parse «قُلْنَا» alike must cut it alike: at the
 * letters (قُلْ + نَا), never inside the pronoun (قُلْنَ + ا), and never with the pronoun left in the verb (قَالُوا). On
 * 2026-12-20 this was most of what was left between agents who agreed on everything else. Strict checks only.
 */
export function badCut(parts: IrabToken[]): string | null {
  for (const [i, p] of parts.entries()) {
    const t = p.t.normalize("NFC"), b = bare(t), before = parts[i - 1];
    if (parts.length > 1 && !/[\p{L}]/u.test(t)) return "a part without a letter";
    if (parts.length > 1 && /^[ً-ْٰ]/.test(t)) return `«${t}» begins with a mark: a letter's vowels stay with it, in the part before`;
    if (before && b === "م" && /[كهت]$/.test(bare(before.t))) return "the م belongs to its pronoun: cut «كُمْ», «هُمْ», «تُمْ» whole";
    if (before && b === "ا" && /ْنَ$/.test(before.t.normalize("NFC"))) return "cut the pronoun «نَا» whole: «قُلْ» + «نَا» (only after a doubled ن is it cut «إِنَّ» + «ا», «مِنَّ» + «ا», «كُنَّ» + «ا»)";
    if (before && b === "ي" && /نِ$/.test(before.t) && /^(فعل|حرف ناسخ)/.test(before.role)) return "the ن before the ي goes with it: cut «نِي» whole";
    const end = /^(فعل ماض|فعل ناقص|فعل مقاربة)$/.test(p.role) && p.case === "مبني" ? PRONOUN_PAST : p.role === "فعل أمر" ? PRONOUN_ORDER : null;
    if (end?.test(t)) return `«${t}» holds its pronoun: the attached pronoun is a part of its own («قَالُ» + «وا», «قُلْ» + «تُ», «جَعَلْ» + «نَا»)`;
  }
  return null;
}
const PRONOUN_PAST = /(ُو[ُِ]?ا|َو[ُِْ]?ا|ْت[َُِ]|نت[َُِ]|[ْن]تُمُ?ْ?|[ْن]تُنَّ|ْنَا|نَّا|نَّا|ْنَ)$/;
const PRONOUN_ORDER = /(ُو[ُِ]?ا|َو[ُِْ]?ا|ْنَا|ْنَ)$/;

/**
 * A place that is right though the rules here do not know it: the agent says why ("rare": the rule and who gives it), the
 * answer is accepted, and the place is kept in the output ("rare"). It is trusted only when another AI, who did not see
 * it, answers the same. Before 0.8.0 such work was refused, and some agents changed a right answer until it passed.
 * Only for what a rule may have missed (an ending, a list of particles or roots, a head, a case taken by place), never
 * for a word miscopied, a part cut wrong, or a case its role cannot have.
 */
export const RARE_MOST = 3;
const RARE_HINT = `. If you are sure a word is right as you gave it and this rule is what falls short, do not change it: send the same answer with "rare": "<the rule, and the book or scholar that gives it>" on that word (at most ${RARE_MOST} words). It is accepted, and another AI must give the same.`;

/** Checks one parsed poem against its proven vowelling and the book's rules. */
/**
 * opts.strict (new work, and the CLI before sending): a particle with a named meaning must be given it («حرف عطف»,
 * «حرف استئناف»…), never the bare «حرف», so two agents compare like with like. Results accepted before stay valid:
 * the re-checks run without it.
 * opts.as: the checker a report was refused by («irab-0.5.0»). The rules for new work that came after it are not held
 * against it: a report used to stay refused by rules nobody had been told of when it was sent.
 */
export interface IrabOptions { strict?: boolean; as?: string }
const STRICT_SINCE = { naming: 4, cutting: 7, built: 8 };
export function checkIrabSubmission(task: IrabTask, sub: IrabSubmission, opts: IrabOptions = {}) {
  const asked = Number(/^irab-0\.(\d+)/.exec(opts.as ?? "")?.[1] ?? Infinity), strict = (rule: keyof typeof STRICT_SINCE) => !!opts.strict && asked >= STRICT_SINCE[rule];
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.lines)) return reject("Send { task, lines: [{ n, sadr: [...], ajuz: [...] }] }.");
  const byN = new Map(sub.lines.map((l) => [l.n, l]));
  const toks: Tok[] = [], faults: string[] = [];
  for (const line of task.lines) {
    const got = byN.get(line.n);
    if (!got) { faults.push(`line ${line.n} is missing`); continue; }
    for (const half of ["sadr", "ajuz"] as const) {
      // A token with no letter (a pause sign of the Quran's text, «ۛ») is not a word to parse.
      const words = line[half].split(/\s+/).filter((w) => /[ء-يٱ]/.test(w)), parsed = got[half];
      if (!words.length && parsed == null) continue; // a verse of the Quran has no second half
      if (!Array.isArray(parsed) || parsed.length !== words.length) { faults.push(`line ${line.n} ${half}: give one entry for each of its ${words.length} words`); continue; }
      parsed.forEach((w, i) => { try {
        if (String(w?.w).normalize("NFC") !== words[i].normalize("NFC")) throw new Error(`line ${line.n} ${half} word ${i + 1}: «${w?.w}» is not «${words[i]}» as vowelled (copy the word with its vowels)`);
        const parts: IrabToken[] = w.parts?.length ? w.parts : [{ t: w.w, role: w.role!, case: w.case, sign: w.sign, place: w.place, of: w.of, root: w.root }];
        if (parts.map((p) => p.t).join("").normalize("NFC") !== w.w.normalize("NFC")) throw new Error(`line ${line.n} ${half} word ${i + 1}: its parts do not spell «${w.w}»`);
        const cut = strict("cutting") ? badCut(parts) : null;
        if (cut) throw new Error(`line ${line.n} ${half} word ${i + 1}, «${w.w}»: ${cut}`);
        parts.forEach((p, j) => toks.push({ ...p, line: line.n, half, idx: toks.length, last: i === words.length - 1 && j === parts.length - 1, inWord: j < parts.length - 1 }));
      } catch (e) { faults.push((e as Error).message); } });
    }
  }
  if (faults.length) return reject(tellFaults(faults));
  // A rule the word may be an exception to: a fault, or a place kept as rare when the agent says why.
  const rare: { i: number; t: string; role: string; rule: string; why: string }[] = [];
  let doubted = false;
  const doubt = (k: Tok, why: string) => {
    if (k.rare === undefined) { faults.push(why); doubted = true; return; }
    const said = typeof k.rare === "string" ? k.rare.replace(/\s+/g, " ").trim() : "";
    if (said.length < 15 || said.length > 400) { faults.push(`${why} ("rare" needs the rule and who gives it, 15 to 400 letters)`); return; }
    if (!rare.some((x) => x.i === k.idx)) rare.push({ i: k.idx, t: k.t, role: k.role, rule: why, why: said });
  };
  // A root left out, or one that has a role of its own, is a fault; a root the lists do not have may be a rare one («ارتدّ بصيرًا»، «غدا»، «راح»).
  const rootFault = (k: Tok, why: string) => { if (k.root && !(k.role === "فعل ناقص" && KADA_ROOTS.includes(matchKey(k.root)))) doubt(k, why); else faults.push(why); };
  // "of" counts tokens from the start of the poem (0-based), in reading order.
  for (const k of toks) {
    const at = `line ${k.line} ${k.half}, «${k.t}»`;
    const r = ROLES[k.role];
    if (!r) { faults.push(`${at}: unknown role «${k.role}» (one of: ${Object.keys(ROLES).join("، ")})`); continue; }
    const c = k.case ?? (r.kind === "particle" ? "لا محل" : undefined);
    // Any noun may be built (a pronoun, a demonstrative, a relative): then its place is checked instead.
    if (!c || !(r.cases.includes(c) || (r.kind === "noun" && c === "مبني"))) { faults.push(`${at}: a ${k.role} is ${r.cases.join(" or ")}, not ${c ?? "unstated"} (${r.chapter})`); continue; }
    if (r.kind === "particle") {
      const list = PARTICLES[k.role];
      if (idhan(k.t) && strict("built") && !IDHAN.includes(k.role)) { doubt(k, `${at}: «إِذًا» is إذن with its nun written as tanween, not إِذَا: its role is ${IDHAN.join(", or ")} before a منصوب verb`); continue; }
      if (list && !asListed(list, k.t) && !mergedParticle(k, toks) && !joined(k) && !(idhan(k.t) && IDHAN.includes(k.role))) { doubt(k, k.role === "حرف شرط" && /^[أإئ]?[أإائ]?[نن]$/.test(matchKey(k.t)) ? `${at}: «${k.t}» of a condition gives its verbs جزم: its role here is «حرف جزم»` : `${at}: «${k.t}» is not one of the book's ${k.role} (${r.chapter})`); continue; }
      if (strict("naming") && k.role === "حرف" && !(OPENERS.has(matchKey(k.t)) && !k.inWord && toks[k.idx - 1]?.line !== k.line)) {
        const named = idhan(k.t) ? IDHAN : Object.keys(PARTICLES).filter((n) => PARTICLES[n].includes(matchKey(k.t)) || mergedParticle({ ...k, role: n }, toks));
        if (named.length) { faults.push(`${at}: name what the particle does here instead of the bare «حرف»: one of ${named.join("، ")}`); continue; }
      }
      continue;
    }
    if (c === "مبني") {
      if (strict("built") && (k.role === "فعل مضارع" || (/^فعل (ناقص|مقاربة)$/.test(k.role) && /^[يتن]/.test(bare(k.t)))) && !withNun(k, toks)) { doubt(k, `${at}: a present verb is مبني only with نون النسوة or نون التوكيد; here it is رفع, نصب or جزم (باب الأفعال)`); continue; }
      if (r.kind === "noun" && !k.place) { faults.push(`${at}: a built word needs its place ("place": رفع, نصب or خفض)`); continue; }
      if (k.place && r.kind === "noun" && !r.cases.includes(k.place) && !r.follows && !(k.role === "منادى" || k.role === "اسم لا")) { faults.push(`${at}: a ${k.role} stands in ${r.cases.join(" or ")}, not ${k.place}`); continue; }
    } else {
      if (c === "جزم" && r.kind === "noun") { faults.push(`${at}: a noun is never مجزوم (باب الإعراب)`); continue; }
      if (c !== "لا محل" && (!k.sign || !SIGNS[c as "رفع"].includes(k.sign))) { faults.push(`${at}: ${c} shows one of ${SIGNS[c as "رفع"].join("، ")}, not ${k.sign ?? "nothing"} (باب معرفة علامات الإعراب)`); continue; }
      const after = toks[k.idx + 1], next = after && after.line === k.line && after.half === k.half ? after.t : undefined;
      const shown = !k.sign || showsSign(k.t, k.sign, k.last, next)
        || (k.sign === "مقدرة" && (hiddenOnDropped(k, c, toks) || (afterExtra(k, toks) && c !== "خفض" && (showsSign(k.t, "كسرة", k.last) || showsSign(k.t, "ياء", k.last) || showsSign(k.t, "فتحة", k.last)))))
        // Before the ya of the speaker («غَنَمِ» + «ي») the kasra is the ya's: the case is مقدرة.
        || (k.sign === "مقدرة" && k.inWord && /^ي/.test(stripMarks(toks[k.idx + 1]?.t ?? "")) && showsSign(k.t, "كسرة", false))
        // «تَكُ» for «تَكُنْ»: جزم by the sukun of the nun that was dropped.
        || (c === "جزم" && k.sign === "سكون" && r.kind === "verb" && doubled(k, next))
        || (c === "جزم" && k.sign === "سكون" && /^[تيأن]\u064Eكُ$/.test(k.t.normalize("NFC")))
        // واو الجماعة before a pronoun is written without its alif: «يَتَمَنَّوْهُ».
        || (k.sign === "حذف النون" && k.inWord && /و$/.test(ending(k.t).letters));
      if (!shown && afterExtra(k, toks)) { doubt(k, `${at}: after an extra preposition (حرف جر زائد) the word shows a kasra, so its sign is مقدرة, not ${k.sign}`); continue; }
      const extra = toks[k.idx - 1]?.role === "حرف جر" && PARTICLES["حرف جر زائد"].includes(matchKey(toks[k.idx - 1].t)) && c !== "خفض" ? " (if the preposition before it is extra, as in «كَفَىٰ بِاللَّهِ», give the preposition the role حرف جر زائد and this word the sign مقدرة)" : "";
      if (!shown) { doubt(k, `${at}: its ending does not show a ${k.sign}; the proven vowelling is «${k.t}»${extra}`); continue; }
      if (c === "نصب" && k.sign === "كسرة" && !/[اآ]ت$/.test(ending(k.t).letters)) { doubt(k, `${at}: نصب by كسرة is only for a sound feminine plural (…ات)`); continue; }
      if (c === "خفض" && k.sign === "فتحة" && (/^(ال|ٱل)/.test(stripMarks(k.t)) || /[ًٌٍ]/.test(k.t))) { doubt(k, `${at}: خفض by فتحة is only for a diptote, without ال or tanween`); continue; }
    }
    // The word it depends on may be in the verse before the task («وَاخْتِلَافِ» after «خَلْقِكُمْ»): "of": "before",
    // only in the task's first line. Its case cannot be compared then.
    const before = k.of === "before";
    // A verb of a later line may carry on a chain begun there, when no particle in the task could be the one meant: «حَتَّىٰ تَفْجُرَ … أَوْ تَكُونَ … أَوْ يَكُونَ … أَوْ تَرْقَىٰ».
    const chain = r.kind === "verb" && (c === "نصب" || c === "جزم") && toks[k.idx - 1]?.role === "حرف عطف" && !toks.some((x) => x.idx < k.idx && x.role === `حرف ${c}`);
    if (before && k.line !== toks[0].line && !chain) { faults.push(`${at}: "of": "before" is only for a word in the first line whose word is in the verse before the task, or a منصوب or مجزوم verb joined by a حرف عطف to one there`); continue; }
    const head = typeof k.of === "number" ? toks[k.of] : undefined;
    if (typeof k.of === "number" && (!head || k.of === k.idx)) { faults.push(`${at}: "of" points to no other word`); continue; }
    if (k.of !== undefined && !before && typeof k.of !== "number") { faults.push(`${at}: "of" is a word's index, or "before"`); continue; }
    // A call may leave its particle out («رَبَّنَا»), but one that is written is named.
    const called = k.role === "منادى" && k.of === undefined && toks[k.idx - 1]?.role !== "حرف نداء";
    if (r.of && !head && !called && !before) { faults.push(`${at}: a ${k.role} needs "of": the word it depends on (${r.of.join(" / ")})`); continue; }
    if (r.of && head && !r.of.includes(head.role) && !actsAsVerb(head, k.role, k, toks)) { doubt(k, `${at}: a ${k.role} depends on a ${r.of.join(" / ")}, not a ${head.role}${head.role === "فعل مقاربة" ? "; the noun of كاد وأخواتها is «اسم كاد»" : ""}`); continue; }
    if (r.follows && !before) {
      if (!head) { faults.push(`${at}: a ${k.role} needs "of": the word it follows`); continue; }
      const hc = head.case === "مبني" ? head.place : head.case, mine = c === "مبني" ? k.place : c;
      // What follows a منادى built on a damma may take its wording (رفع) or its place (نصب): «يَا أَيُّهَا النَّبِيُّ».
      const byWording = head.role === "منادى" && head.case === "مبني" && mine === "رفع";
      if (hc && mine && hc !== mine && !byWording && !(head.role === "اسم لا" && mine === "رفع")) { doubt(k, `${at}: a ${k.role} takes the case of «${head.t}» (${hc}), not ${mine}`); continue; }
    }
    if (k.role === "اسم مجرور" && head && head.idx > k.idx) { faults.push(`${at}: the preposition comes before its noun`); continue; }
    if (k.role === "مضاف إليه" && !before && (!head || ROLES[head.role]?.kind !== "noun" || head.idx >= k.idx)) { faults.push(`${at}: a مضاف إليه needs "of": the noun before it that it completes`); continue; }
    if (k.role === "فعل مضارع" || k.role === "فعل ناقص") {
      const prev = toks[k.idx - 1];
      if (c === "نصب" && !before && !(head && head.role === "حرف نصب")) { doubt(k, `${at}: a منصوب present verb needs "of": its particle (حرف نصب)`); continue; }
      // مجزوم after a جازم, or in answer to a command (جواب الطلب: «قفا نبكِ»).
      if (c === "جزم" && !before && !(head && (head.role === "حرف جزم" || head.role === "فعل أمر" || jazimNoun(head)))) { doubt(k, `${at}: a مجزوم present verb needs "of": its particle (حرف جزم), a conditional noun («مَن»، «مَا»، «مَتَى»…), or the command it answers (فعل أمر)`); continue; }
      if (c === "رفع" && prev && (prev.role === "حرف نصب" || prev.role === "حرف جزم") && k.of === undefined) { doubt(k, `${at}: it follows a ${prev.role}, so it is not مرفوع`); continue; }
    }
    if (k.role === "فعل ناقص" && !KANA_ROOTS.includes(matchKey(k.root ?? ""))) { rootFault(k, KADA_ROOTS.includes(matchKey(k.root ?? "")) ? `${at}: كاد وأخواتها have a role of their own, «فعل مقاربة»` : `${at}: give its root ("root"), one of كان وأخواتها: ${KANA_ROOTS.join("، ")}`); continue; }
    if (k.role === "فعل مقاربة" && !KADA_ROOTS.includes(matchKey(k.root ?? ""))) { rootFault(k, `${at}: give its root ("root"), one of كاد وأخواتها: ${KADA_ROOTS.join("، ")} (الألفية: أفعال المقاربة)`); continue; }
    if (k.role === "فعل مدح أو ذم" && !MADH_ROOTS.includes(matchKey(k.root ?? ""))) { rootFault(k, `${at}: give its root ("root"), one of نعم وبئس وأخواتهما: ${MADH_ROOTS.join("، ")}`); continue; }
    if (k.role === "فعل مقاربة" && c === "نصب" && !before && !(head && head.role === "حرف نصب")) { doubt(k, `${at}: a منصوب present verb needs "of": its particle (حرف نصب)`); continue; }
    if (k.role === "فعل مقاربة" && c === "جزم" && !before && !(head && head.role === "حرف جزم")) { doubt(k, `${at}: a مجزوم present verb needs "of": its particle (حرف جزم)`); continue; }
  }
  // A noun right after a preposition is مخفوض.
  for (const k of toks) {
    if (k.role !== "حرف جر" || ownPronoun(k)) continue;
    const next = toks[k.idx + 1];
    if (next && ROLES[next.role]?.kind === "noun" && next.role !== "اسم مجرور" && (next.case === "مبني" ? next.place : next.case) !== "خفض")
      { doubt(next, `line ${next.line} ${next.half}, «${next.t}»: it follows the preposition «${k.t}», so it is مخفوض (اسم مجرور)`); continue; }
  }
  if (faults.length) return reject(tellFaults(faults) + (doubted ? RARE_HINT : ""));
  if (rare.length > RARE_MOST) return reject(`${rare.length} words are marked "rare": at most ${RARE_MOST} in one task. Look at them again: ${rare.map((x) => `«${x.t}»`).join("، ")}.`);
  return { verdict: "ACCEPTED" as const, checker: IRAB_CHECKER_VERSION, output: { tokens: toks.length, roles: toks.map((k) => `${k.line}:${k.half}:${k.idx}:${k.role}:${k.case ?? ""}:${k.place ?? ""}`), ...(rare.length ? { rare } : {}) } };
}

/** checkIrabSubmission throws on a word mismatch; this wraps it as a verdict. */
export function checkIrab(task: IrabTask, sub: IrabSubmission, opts: IrabOptions = {}) {
  try { return checkIrabSubmission(task, sub, opts); } catch (e) { return reject(String((e as Error).message)); }
}

/** The parsing task for a poem whose vowelling was accepted: its scanned lines, as vowelled. */
export function irabTaskFrom(meterTaskId: string, poem: unknown, result: any, output: any) {
  const scanned = new Set((output?.lines ?? []).map((l: any) => l.n));
  const lines = (result?.lines ?? []).filter((l: any) => scanned.has(l.n) && l.sadr && l.ajuz).map((l: any) => ({ n: l.n, sadr: l.sadr.trim(), ajuz: l.ajuz.trim() }));
  if (!lines.length) return null;
  return { id: meterTaskId.replace(/^meter\//, "irab/"), section: "irab" as const, meter: meterTaskId, poem, lines, price: Math.min(40, 2 * lines.length) };
}

const PARTICIPLE: Record<string, string> = { "رفع": "مرفوع", "نصب": "منصوب", "خفض": "مخفوض", "جزم": "مجزوم" };
const HIDDEN: Record<string, string> = { "رفع": "بضمة مقدرة", "نصب": "بفتحة مقدرة", "خفض": "بكسرة مقدرة", "جزم": "بسكون مقدر" };
const BY: Record<string, string> = { "ضمة": "بالضمة", "فتحة": "بالفتحة", "كسرة": "بالكسرة", "سكون": "بالسكون", "واو": "بالواو", "ألف": "بالألف", "ياء": "بالياء", "نون": "بثبوت النون", "حذف النون": "بحذف النون", "حذف": "بحذف حرف العلة" };
/** A word's case as a parser says it: «مرفوع بالضمة»، «منصوب بفتحة مقدرة»، «مبني في محل خفض». */
export function irabWords(c: string, sign?: string, place?: string): string {
  if (c === "مبني") return place ? `مبني في محل ${place}` : "مبني";
  return `${PARTICIPLE[c] ?? c}${sign ? " " + (sign === "مقدرة" ? HIDDEN[c] : BY[sign] ?? sign) : ""}`;
}
