// The record engine: one checker for every kind whose answer is «what the book says here», taken down field by field.
// A task is a passage of a book we hold with a few places in it that the program found by their words («ولا تقل»، «لغة
// تميم»، «وقرأ … بالياء»). For each place the agent copies the fields the kind asks for, word for word from the passage,
// or says the place holds nothing of the kind. The program checks that every copied word stands in the passage near the
// place, that a year is the one written there, and that a choice is from its list. Agents copy what the book says; they
// never judge it, never correct it and never add to it, and no word of the Quran or of a hadith is ever written: what
// the page shows is cut from the book itself.
//
// The passage is cut from a text the site already holds (cut.ts), so a task costs a line in a file, not a row in the
// database (apps/api/src/made.ts). A kind joins by adding a rule here and its patterns in tools/made-cues.ts.

import { matchKey, lettersKey } from "./normalize.ts";
import { findQuote } from "./across.ts";
import { cutText, dropMarks, headWords } from "./cut.ts";

export const RECORD_CHECKER_VERSION = "records-0.2.0";
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: RECORD_CHECKER_VERSION });
const ws = (s: unknown) => matchKey(String(s ?? "")).split(" ").filter(Boolean);

/**
 * copy    words of the passage     list    several of them, each copied     one    a choice from `of`
 * year    a Hijri year the passage writes, in words or digits (its hundreds may be left out there)
 * verse   a verse's address, "sura:verse"     vowels    the word in the field `like`, its letters unchanged, vowelled
 * latin   words in Latin letters that stand in the passage
 */
export interface Field {
  t: "copy" | "list" | "one" | "year" | "verse" | "vowels" | "latin";
  need?: true;
  min?: number; max?: number;          // words (copy, and each of a list); a list holds up to `many`
  many?: number;
  of?: string[];
  like?: string;                       // vowels: the field whose word it vowels
  soft?: true;                         // two readers may copy other words here and both be right
  say: string;                         // for the agent
  ar: string;                          // the field's name on the site
}
export interface RecordRule {
  name: [ar: string, en: string];      // the kind's name on the site, and what it asks for in plain English
  fields: Record<string, Field>;
  near?: [number, number];             // letters before and after the place the copied words may stand in
  what: string;                        // the task in a line, for the agent
  no: string;                          // when the answer is "no"
}

const c = (min: number, max: number, say: string, ar: string, more: Partial<Field> = {}): Field => ({ t: "copy", min, max, say, ar, ...more });
const need = { need: true } as const, soft = { soft: true } as const;

export const RECORD_KINDS: Record<string, RecordRule> = {
  // ---------- the language ----------
  lahn: {
    name: ["لحن العامة وصوابه","take down a common mistake and its right form"],
    what: "The book says here how people get a word wrong and what is right (لحن العامة).",
    no: "the place gives no wrong form, or no right one, or the book is telling a story",
    fields: { right: c(1, 8, "the form the book calls right", "الصواب", need), wrong: c(1, 8, "the form it calls wrong", "الخطأ", need), why: c(1, 40, "its reason, if it gives one", "السبب", soft) },
  },
  dialect: {
    name: ["لغات القبائل","take down how a tribe says a word"],
    what: "The book says here how a tribe or the people of a land say a word, or what they mean by it (لغات القبائل).",
    no: "the place tells of no way of speaking (the tribe is named for another reason)",
    fields: { people: c(1, 6, "whose speech it is, as the book names them", "أصحاب اللغة", need), word: c(1, 6, "the word as they say it", "الكلمة", need), says: c(1, 40, "what the book says of it: its meaning, its sounds, its grammar", "ما قاله الكتاب", { ...need, ...soft }) },
  },
  loan: {
    name: ["الكلمات المعرّبة","take down a word taken from another tongue"],
    what: "The book says here that a word came into Arabic from another tongue (المعرّب والدخيل).",
    no: "the place speaks of no word taken from another tongue",
    fields: { word: c(1, 4, "the word", "الكلمة", need), from: { t: "one", of: ["فارسي", "رومي", "يوناني", "سرياني", "نبطي", "عبراني", "حبشي", "هندي", "تركي", "قبطي", "بربري", "أعجمي"], need: true, say: "the tongue the book names (أعجمي when it says only that the word is foreign)", ar: "اللسان" }, origin: c(1, 6, "the word in its first tongue, if the book gives it", "أصلها", soft), sense: c(1, 24, "its meaning, if given", "المعنى", soft) },
  },
  dabt: {
    name: ["ضبط الكلمات والأسماء","vowel a word as the book describes it"],
    what: "The book spells out in words how a name or a word is vowelled («بفتح أوله وسكون ثانيه»).",
    no: "the words describe no single word that stands in the passage",
    fields: { word: c(1, 4, "the word described, as the passage writes it", "الكلمة", need), says: c(1, 40, "the book's description of its vowels", "وصف الضبط", { ...need, ...soft }), vowelled: { t: "vowels", like: "word", need: true, say: "the same word with the vowels the book describes, its letters unchanged; leave a letter bare where the book says nothing and the rules do not settle it", ar: "مضبوطة" } },
  },
  plural: {
    name: ["المفرد والجمع","take down a word's plurals"],
    what: "The book gives here the plural of a word, or the singular of a plural.",
    no: "the place gives no singular with its plural",
    fields: { word: c(1, 3, "the singular", "المفرد", need), plurals: { t: "list", min: 1, max: 3, many: 12, need: true, say: "its plurals, each copied by itself", ar: "الجمع" } },
  },
  derive: {
    name: ["اشتقاق الكلمات","take down what a word is derived from"],
    what: "The book says here what a word is derived from (الاشتقاق).",
    no: "the place derives no word from another",
    fields: { word: c(1, 4, "the word", "الكلمة", need), from: c(1, 8, "what the book derives it from", "مشتقة من", need), why: c(1, 60, "how the book ties the two, if it says", "الصلة بينهما", soft) },
  },
  naming: {
    name: ["أسباب التسمية","take down why a thing has its name"],
    what: "The book says here why a person, a place or a thing has its name (سبب التسمية).",
    no: "the place gives no reason for a name",
    fields: { name: c(1, 6, "the name", "الاسم", need), why: c(1, 60, "the reason the book gives", "سبب التسمية", need) },
  },
  farq: {
    name: ["الفروق بين الكلمات","take down how two words differ"],
    what: "The book tells here two words or two things apart (الفروق).",
    no: "the place names no two things, or says nothing of how they differ",
    fields: { one: c(1, 6, "the first", "الأول", need), two: c(1, 6, "the second", "الثاني", need), differ: c(2, 140, "how the book tells them apart", "الفرق", need) },
  },
  term: {
    name: ["المصطلحات وتعريفاتها","take down a term and its definition"],
    what: "The book defines here a term of a science or a craft (المصطلحات وحدودها).",
    no: "the place defines nothing",
    fields: { term: c(1, 6, "the term", "المصطلح", need), means: c(1, 110, "its definition", "الحدّ", need), field: c(1, 6, "whose term it is, if the book says («عند النحاة»)", "عند من", soft) },
  },
  nahw: {
    name: ["أقوال النحويين","take down what a grammarian holds"],
    what: "The book reports here what a grammarian or a school of grammar holds (أقوال النحويين).",
    no: "the place names the grammarian and reports no view of his",
    fields: { who: c(1, 8, "who holds it", "صاحب القول", need), holds: c(1, 100, "the view, as the book reports it", "القول", need), about: c(1, 24, "what it is about, if the passage says", "المسألة", soft) },
  },
  khatt: {
    name: ["الخط والكتابة","take down what a book says of handwriting"],
    what: "The book speaks here of handwriting: a script, the shape of a letter, the pen and its cutting, ink, paper, a master of the craft (الخط والكتابة).",
    no: "the word stands there with another sense, or the book says nothing of the craft",
    fields: { thing: c(1, 6, "what it speaks of", "الشيء", need), kind: { t: "one", of: ["script", "letter", "pen", "ink", "paper", "tool", "rule", "scribe"], need: true, say: "what sort of thing it is", ar: "النوع" }, says: c(1, 110, "what the book says of it", "ما قاله الكتاب", { ...need, ...soft }) },
  },
  // ---------- the Quran ----------
  qiraa: {
    name: ["أوجه القراءات","take down how the Quran's readers read a word"],
    what: "The book reports here how a reader of the Quran reads a word (أوجه القراءات). Copy the book's own words only; never write a word of the Quran yourself.",
    no: "the place reports no reading",
    fields: { word: c(1, 10, "the word or words read, as the book writes them", "موضع القراءة", need), readers: { t: "list", min: 1, max: 8, many: 24, say: "who reads it so, each name copied by itself; left out where the book names nobody («وقرئ بالرفع»)", ar: "القارئ" }, how: c(1, 40, "how, in the book's words («بالياء»، «بضم الميم»)", "وجه القراءة", need), verse: { t: "verse", say: 'the verse\'s address "sura:verse", when you are sure of it', ar: "الآية" } },
  },
  waqf: {
    name: ["الوقف والابتداء","take down where a reciter may stop"],
    what: "The book says here where a reader of the Quran may stop, and what kind of stop it is (الوقف والابتداء). Copy the book's own words only; never write a word of the Quran yourself.",
    no: "the place names no stop",
    fields: { at: c(1, 8, "the words the stop falls on, as the book writes them", "موضع الوقف", need), kind: c(1, 5, "what the book calls it («تام»، «كاف»، «حسن»…)", "نوعه", need), by: c(1, 10, "who calls it so, if the book names someone («وقال أبو عمرو: كافٍ»); each one's word is a record of its own", "القائل"), why: c(1, 60, "its reason, or the condition it holds under («إن لم يوقف على ما قبله»), if given", "السبب", soft) },
  },
  tajwid: {
    name: ["أحكام التجويد","take down a rule of recitation"],
    what: "The book gives here a rule of reciting: where a letter comes from, what is merged, what is made clear, what is lengthened (التجويد).",
    no: "the place states no rule",
    fields: { letters: c(1, 14, "the letter or letters it is about, if the book names them", "الحروف"), rule: { t: "one", of: ["مخرج", "صفة", "إدغام", "إظهار", "إخفاء", "إقلاب", "إمالة", "تفخيم", "ترقيق", "مد", "غنة", "همز", "روم أو إشمام"], need: true, say: "what the rule is of", ar: "الباب" }, says: c(1, 110, "the rule in the book's words", "القاعدة", { ...need, ...soft }) },
  },
  // ---------- people and places ----------
  person: {
    name: ["تراجم الأعلام","take down a person's entry"],
    what: "Each place is the start of a person's entry in a book of lives. Take down who he or she was. No judgement of a narrator is asked for: leave out words like «ثقة» and «ضعيف».",
    no: "the entry is not about one person",
    near: [40, 3200],
    fields: { name: c(1, 24, "the name as the entry gives it at its start", "الاسم", need), known: c(1, 10, "the name he is known by, if the entry gives one", "المعروف بـ", soft), was: c(1, 14, "what he was, in the entry's words («شاعر»، «قاضي دمشق»)", "صفته", soft), from: c(1, 8, "the town or land the entry ties him to", "بلده", soft), born: { t: "year", say: "the Hijri year of birth, if the entry gives it, as a number (925)", ar: "المولد" }, died: { t: "year", say: "the Hijri year of death, if the entry gives it, as a number (925)", ar: "الوفاة" } },
  },
  town: {
    name: ["تعريف الأماكن","take down a place's entry"],
    what: "Each place is the start of a place's entry in a book of lands. Take down what it is and where.",
    no: "the entry is not about a place",
    near: [40, 3200],
    fields: { name: c(1, 6, "the place's name", "الموضع", need), kind: { t: "one", of: ["town", "village", "fortress", "region", "mountain", "valley", "water", "river", "sea", "island", "desert", "road", "building", "other"], need: true, say: "what the entry says it is", ar: "نوعه" }, where: c(1, 40, "the words that say where it lies, if the book says", "مكانه", soft), says: c(1, 40, "how its name is vowelled, if the entry spells it out", "ضبط الاسم", soft) },
  },
  distance: {
    name: ["المسافات بين الأماكن","take down how far two places are apart"],
    what: "The book gives here how far one place is from another (المسافات).",
    no: "the place gives no distance between two places",
    fields: { from: c(1, 8, "the first place", "من", need), to: c(1, 8, "the second place", "إلى", need), length: c(1, 10, "how far, in the book's words", "المسافة", need) },
  },
  nasab: {
    name: ["الأنساب","take down a parent and the children"],
    what: "The book gives here a parent and the children (الأنساب).",
    no: "the place names no parent with a child",
    fields: { parent: c(1, 12, "the father, or the mother where only she is named", "الوالد", need), children: { t: "list", min: 1, max: 12, many: 40, need: true, say: "the children, each name copied by itself", ar: "الأولاد" }, mother: c(1, 14, "the children's mother, if named", "أمهم", soft) },
  },
  event: {
    name: ["أحداث السنين","take down what happened in a year"],
    what: "The book tells here what happened in a year (أحداث السنين).",
    no: "the place tells of no event",
    fields: { what: c(2, 80, "the event in the book's words", "الحدث", need), kind: { t: "one", of: ["death", "birth", "battle", "rule", "journey", "building", "weather", "prices", "illness", "learning", "other"], need: true, say: "what sort of event", ar: "نوعه" }, who: c(1, 24, "the person it happened to, if one", "صاحبه", soft), where: c(1, 8, "where, if said", "المكان", soft), year: { t: "year", say: "the Hijri year, if the passage or the heading gives it, as a number (925)", ar: "السنة" } },
  },
  works: {
    name: ["مؤلفات العلماء","take down what a scholar wrote"],
    what: "The book lists here what a scholar wrote (مؤلفات العلماء).",
    no: "the place names no book with its author",
    near: [1400, 1800],
    fields: { author: c(1, 14, "the author, as the passage names him", "المؤلف", need), titles: { t: "list", min: 1, max: 18, many: 40, need: true, say: "the titles, each copied by itself, without «وله» and «كتاب»", ar: "كتبه" } },
  },
  kutub: {
    name: ["كتب ذكرتها الفهارس","take down a catalogue's entry of a book"],
    what: "Each place is the start of a book's entry in an old catalogue of books. Take down what it says of the book.",
    no: "the entry is not about one book",
    near: [40, 2600],
    fields: { title: c(1, 24, "the title", "الكتاب", need), author: c(1, 18, "its author, as the entry names him", "المؤلف", soft), died: { t: "year", say: "the Hijri year the entry gives for the author's death, as a number (925)", ar: "وفاة المؤلف" }, begins: c(2, 24, "its first words, if the entry gives them («أوله: …»)", "أوله", soft), about: c(1, 30, "what the entry says it is about, or how it is arranged", "موضوعه", soft) },
  },
  // ---------- speeches, letters, sayings ----------
  letter: {
    name: ["الخطب والرسائل","take down a speech or a letter"],
    what: "A speech or a letter may stand here (الخطب والرسائل). Say who gave or wrote it and to whom, and copy the words it opens and ends with; the site shows all that lies between.",
    no: "no words of a speech or a letter are given there",
    near: [900, 3600],
    fields: { kind: { t: "one", of: ["letter", "reply", "speech", "sermon", "will", "decree", "note"], need: true, say: "what it is", ar: "النوع" }, from: c(1, 12, "who wrote or spoke it", "صاحبها", need), to: c(1, 12, "to whom, if said", "إلى", soft), opens: c(3, 16, "its first words", "أولها", need), ends: c(3, 16, "its last words, when it ends inside the passage", "آخرها", {}), occasion: c(1, 60, "why it was written or given, if the book says", "المناسبة", soft) },
  },
  saying: {
    name: ["الأقوال والحكم","take down a saying and who said it"],
    what: "The book gives here a wise saying and who said it (الأقوال والحكم). The Prophet's words ﷺ and the Quran are not asked for here: answer \"no\" for them.",
    no: "no saying is given, or its words are the Prophet's ﷺ or the Quran's",
    fields: { who: c(1, 10, "who said it, as the book names him", "القائل"), says: c(2, 90, "the saying", "القول", need) },
  },
  // ---------- nature, healing, law ----------
  drug: {
    name: ["الأدوية القديمة","take down what an old book says a remedy does"],
    what: "An old book of medicine says here what a plant, a food or a stone does (الأدوية المفردة). It is history, not advice: copy what the book says.",
    no: "the place says nothing of what a simple drug does",
    near: [900, 900],
    fields: { drug: c(1, 6, "the plant, food or stone", "الدواء", need), nature: c(1, 14, "its nature, if given («حار في الثانية»)", "طبعه", soft), uses: { t: "list", min: 1, max: 16, many: 14, need: true, say: "what the book says it is good for, each use copied by itself", ar: "منافعه" } },
  },
  creature: {
    name: ["الحيوان والنبات","take down an animal or a plant"],
    what: "The book describes here an animal or a plant (الحيوان والنبات).",
    no: "the place describes no animal or plant",
    fields: { name: c(1, 5, "its name", "الاسم", need), kind: { t: "one", of: ["tree", "plant", "fruit", "bird", "fish", "snake", "insect", "beast", "other"], need: true, say: "what it is", ar: "نوعه" }, looks: c(1, 60, "what the book says of it", "وصفه", { ...need, ...soft }) },
  },
  fiqh: {
    name: ["أقوال الفقهاء","take down what a jurist holds"],
    what: "The book reports here what a jurist or a school of law holds (أقوال الفقهاء). Copy the report; never say which view is right.",
    no: "the place names the jurist and reports no view of his",
    fields: { who: c(1, 14, "who holds it", "صاحب القول", need), holds: c(1, 100, "the view, as the book reports it", "القول", need), matter: c(1, 40, "the question it answers, if the passage says", "المسألة", soft) },
  },
  maxim: {
    name: ["القواعد والضوابط","take down a general rule"],
    what: "The book states here a rule that many cases come under (القواعد والضوابط).",
    no: "the place states no general rule",
    fields: { maxim: c(2, 70, "the rule", "القاعدة", need), example: c(2, 90, "a case the book gives under it", "المثال", soft) },
  },
  // ---------- more of the language ----------
  opposite: {
    name: ["الأضداد والنقائض", "take down a word and its opposite"],
    what: "The book says here that one word is the opposite of another («نقيض»، «ضد»).",
    no: "no two opposite words are given there, or «ضد» has another meaning",
    fields: { word: c(1, 4, "the word explained", "الكلمة", need), against: c(1, 4, "its opposite, as the book names it", "ضدها", need) },
  },
  wazn: {
    name: ["أوزان الكلمات", "take down the pattern a word follows"],
    what: "The book says here which pattern or which better known word a word sounds like («على وزن»، «مثال»).",
    no: "the place speaks of no word's pattern (a poem's metre or a weight is meant)",
    fields: { word: c(1, 4, "the word", "الكلمة", need), like: c(1, 4, "the pattern or word it is likened to", "وزنها", need) },
  },
  gender: {
    name: ["المذكر والمؤنث", "take down whether a word is masculine or feminine"],
    what: "The book says here whether a word is masculine, feminine or both (المذكر والمؤنث).",
    no: "the place says this of no single word",
    fields: { word: c(1, 4, "the word", "الكلمة", need), is: { t: "one", of: ["masculine", "feminine", "both"], need: true, say: "what the book calls it", ar: "حكمها" }, says: c(1, 30, "the book's words on it", "ما قاله الكتاب", soft) },
  },
  taadi: {
    name: ["الأفعال وما تتعدى به", "take down how a verb takes its object"],
    what: "The book says here how a verb reaches its object: by itself, by a preposition, or not at all (اللازم والمتعدي).",
    no: "the place gives a rule of grammar and names no verb",
    fields: { verb: c(1, 4, "the verb", "الفعل", need), how: { t: "one", of: ["بنفسه", "بحرف", "بنفسه وبحرف", "إلى مفعولين", "لازم", "لازم ومتعد", "بالهمزة أو التضعيف"], need: true, say: "how it reaches its object («يتعدى بالهمزة»: the last)", ar: "تعديته" }, with: c(1, 3, "the preposition the book names", "الحرف", {}), says: c(1, 30, "the book's words on it", "ما قاله الكتاب", soft) },
  },
  mathal: {
    name: ["أمثال متفرقة في الكتب", "take down a proverb a book quotes"],
    what: "The book quotes a proverb here (الأمثال).",
    no: "no proverb is given there word for word",
    fields: { proverb: c(2, 18, "the proverb", "المثل", need), means: c(1, 50, "what it means or whom it is said of, as the book has it", "معناه", soft), from: c(1, 8, "who said it first, if the book says", "قائله", soft) },
  },
  measure: {
    name: ["المقادير والموازين", "take down how much an old measure is"],
    what: "The book says here how much an old weight, coin, measure or length is («الرطل»، «الصاع»، «الفرسخ»).",
    no: "the place counts things and measures no unit",
    fields: { unit: c(1, 5, "the unit", "الوحدة", need), equals: c(1, 24, "how much it is", "مقدارها", need), where: c(1, 6, "the land, the time or the people it holds for, if said", "عند", soft) },
  },
  coined: {
    name: ["مصطلحات حديثة وأصلها الأجنبي", "take down a modern term and the foreign word beside it"],
    what: "A writer of modern times gives an Arabic word here with the foreign word beside it in Latin letters (المصطلحات الحديثة).",
    no: "the Latin letters are a footnote, an address or a line in a foreign tongue, and no Arabic word stands for them",
    fields: { term: c(1, 6, "the Arabic word or words", "المصطلح", need), foreign: { t: "latin", min: 1, max: 6, need: true, say: "the foreign word as the passage writes it", ar: "الأصل الأجنبي" }, kind: { t: "one", of: ["term", "person", "place", "work", "other"], need: true, say: "a term of science or life, a person, a place, a book or work; a people, a god or anything else is other", ar: "النوع" }, means: c(1, 40, "what the writer says it is, if he says", "معناه", soft) },
  },
  // ---------- the Quran's commentators ----------
  tafsir: {
    name: ["أقوال المفسرين الأوائل", "take down what an early commentator said of a verse"],
    what: "One of the early commentators is quoted here on the Quran (ابن عباس، مجاهد، قتادة …). Take down who he is and what he said.",
    no: "the place gives no words of his on the verse, or he is handing down the Prophet's words",
    near: [500, 1100],
    fields: { who: c(1, 6, "the commentator", "المفسر", need), verse: { t: "verse", say: "the verse he explains, as sura:verse (\"2:255\"), when the passage tells which it is; its words are not copied", ar: "الآية" }, says: c(1, 60, "what he said", "قوله", need) },
  },
  wujuh: {
    name: ["وجوه الكلمات في القرآن", "take down one of a Quranic word's meanings"],
    what: "The book counts here the meanings one word has in the Quran (الوجوه والنظائر).",
    no: "the place counts something other than a word's meanings",
    near: [1400, 900],
    fields: { word: c(1, 4, "the word whose meanings are counted", "الكلمة", need), means: c(1, 12, "the meaning given at this place", "معناها هنا", need) },
  },
  // ---------- poets, tales, firsts, buildings, stars ----------
  sariqa: {
    name: ["ما أخذه شاعر عن شاعر", "take down which poet took a thought from which"],
    what: "The critic says here that a poet took a thought or a line from another (السرقات الشعرية).",
    no: "the place names no two poets",
    fields: { later: c(1, 8, "the poet who took it", "الآخذ", need), earlier: c(1, 8, "the poet he took it from, if he is named", "المأخوذ منه"), line: c(2, 12, "the first words of the later line", "أول بيته", soft) },
  },
  riddle: {
    name: ["الألغاز والأحاجي", "take down a riddle and its answer"],
    what: "The book has a riddle here (الألغاز والأحاجي).",
    no: "no riddle is given there, only the word",
    near: [500, 1500],
    fields: { opens: c(3, 16, "the riddle's first words", "أول اللغز", need), answer: c(1, 14, "its answer, if the book gives it", "حلّه", {}), who: c(1, 10, "who made it", "صاحبه", soft) },
  },
  tale: {
    name: ["الحكايات والقصص", "take down where a tale begins and ends"],
    what: "The book tells a tale here (الحكايات). Say where it begins and ends and whom it is about; the site shows all that lies between, for the young to read too.",
    no: "the place reports an opinion or a piece of news and tells no tale",
    near: [200, 3600],
    fields: { opens: c(3, 16, "its first words", "أولها", need), ends: c(3, 16, "its last words, when it ends inside the passage", "آخرها", {}), about: { t: "one", of: ["people", "kings", "animals", "jinn", "other"], need: true, say: "whom it is about", ar: "أبطالها" }, young: { t: "one", of: ["yes", "no"], need: true, say: "yes when a child of ten could read it with nothing unfit in it", ar: "تصلح للصغار" }, lesson: c(1, 40, "its lesson, if the book gives one", "العبرة", soft) },
  },
  synonym: {
    name: ["المترادفات", "take down words of one meaning"],
    what: "The book says here that two words or more mean the same (المترادفات).",
    no: "the place likens two uses of one word, or says nothing of a second word",
    fields: { word: c(1, 5, "the word", "الكلمة", need), same: { t: "list", min: 1, max: 5, many: 12, need: true, say: "the words the book gives the same meaning, each copied by itself", ar: "مثلها في المعنى" }, means: c(1, 20, "the meaning they share, if it is said", "المعنى", soft) },
  },
  idiom: {
    name: ["تعبيرات العرب", "take down an expression and what it means"],
    what: "The book gives here an expression the Arabs say, and what they mean by it (التعبيرات).",
    no: "the place explains a single word, or gives no expression",
    fields: { says: c(1, 18, "the expression, as the book writes it", "التعبير", need), means: c(1, 44, "what the book says it means or when it is said", "معناه", { ...need, ...soft }) },
  },
  usage: {
    name: ["قيود الاستعمال", "take down where a word may be used and where not"],
    what: "The book says here that a word is used only in one way, or never in another (قيود الاستعمال).",
    no: "the place sets no limit on how a word is used",
    fields: { word: c(1, 6, "the word", "الكلمة", need), rule: c(1, 50, "the limit, in the book's words", "القيد", need) },
  },
  shadh: {
    name: ["ما خرج عن القياس", "take down a form that breaks the rule"],
    what: "The book says here that a form of a word breaks the rule of the language (الشاذ والنادر).",
    no: "the place speaks of a rare reading of the Quran, a rare report or a rare thing, not of a word's form",
    fields: { form: c(1, 8, "the form that breaks the rule", "الصيغة", need), says: c(1, 40, "what the book says of it", "حكم الكتاب", { ...need, ...soft }), rule: c(1, 20, "the form the rule asks for, if it is given", "القياس", soft) },
  },
  ibdal: {
    name: ["الإبدال والقلب", "take down which letter of a word was changed for another"],
    what: "The book says here that a letter of a word came in place of another, or that its letters changed places (الإبدال والقلب).",
    no: "the place speaks of a change of meaning, or names no changed letter",
    fields: { word: c(1, 5, "the word as it is said", "الكلمة", need), was: c(1, 6, "what it was, or the letter that was changed", "أصلها", need), how: c(1, 44, "the change, in the book's words", "التغيير", { ...need, ...soft }) },
  },
  voice: {
    name: ["أسماء الأصوات", "take down the name of a sound"],
    what: "The book names here the sound of an animal or of a thing (أسماء الأصوات).",
    no: "the place names no sound («صوت» stands there for a voice or a vote)",
    fields: { sound: c(1, 5, "the name of the sound", "الصوت", need), of: c(1, 8, "whose sound it is, if the book says", "صوت ماذا") },
  },
  sort: {
    name: ["ضروب الأشياء", "take down a thing and what sort of thing it is"],
    what: "The book says here that a word names a sort of cloth, plant, food, bird, jewel, vessel… (ضروب الأشياء).",
    no: "the place speaks of ways and kinds in general and names no thing",
    fields: { word: c(1, 5, "the name of the thing", "الشيء", need), of: c(1, 8, "what it is a sort of", "ضرب من", need), says: c(1, 40, "what else the book says of it", "وصفه", soft) },
  },
  group: {
    name: ["أسماء الجماعات", "take down the name of a group"],
    what: "The book names here a group of people, animals or things (أسماء الجماعات).",
    no: "«جماعة» stands there for some people the story speaks of",
    fields: { word: c(1, 4, "the name of the group", "الاسم", need), of: c(1, 8, "a group of what", "جماعة ماذا", need), count: c(1, 14, "how many, if the book says", "العدد", soft) },
  },
  recited: {
    name: ["متى قيلت الأبيات", "take down who said some verses and on what occasion"],
    what: "The book gives here some verses and tells when they were said (مناسبة الأبيات).",
    no: "no verses follow, or nothing is told of when they were said",
    near: [700, 900],
    fields: { poet: c(1, 9, "who said them, if the passage or its heading names him", "الشاعر"), when: c(1, 70, "the occasion, in the book's words", "المناسبة", need), opens: c(2, 12, "the first words of the verses", "أول الأبيات", need) },
  },
  best: {
    name: ["أحسن ما قيل", "take down the verse a critic called the best of its kind"],
    what: "The book calls some verse here the best that was said of its subject (أحسن ما قيل).",
    no: "the praise is of a person, a thing or a verse of the Quran, not of a verse of poetry",
    near: [500, 700],
    fields: { about: c(1, 14, "best in what: the subject or the kind", "في ماذا", need), who: c(1, 10, "the poet, if he is named", "الشاعر", soft), opens: c(2, 12, "the first words of the verse", "أول البيت", need), judge: c(1, 10, "who judged so, if he is named", "الحكم لمن", soft) },
  },
  teacher: {
    name: ["شيوخ العلماء", "take down whom a scholar studied with and what"],
    what: "The book tells here with whom a scholar, a poet or a physician studied (الشيوخ). No judgement of anyone is asked for.",
    no: "nobody is named as a teacher there, or the words tell of hearing one report",
    near: [200, 900],
    fields: { teachers: { t: "list", min: 1, max: 10, many: 24, need: true, say: "his teachers, each name copied by itself", ar: "الشيوخ" }, studied: c(1, 16, "what he studied with them, if it is said", "ما درسه", soft), pupil: c(1, 20, "who studied, when he is named beside the place (the head of the entry already names him)", "الدارس", soft) },
  },
  laqab: {
    name: ["الألقاب والكنى", "take down the name a person is known by"],
    what: "The book says here by what name a person was known (الألقاب والكنى).",
    no: "the place names a town, a book or a thing",
    near: [260, 420],
    fields: { person: c(1, 26, "his name before it, as the book writes it", "الاسم", need), known: c(1, 7, "the name he is known by", "شهرته", need), why: c(1, 50, "why, if the book says", "السبب", soft) },
  },
  office: {
    name: ["المناصب والولايات", "take down a post a person held"],
    what: "The book says here that a person was given a post: a judge's seat, a school, a governorship, a ministry (المناصب والولايات).",
    no: "the words speak of the post in general, or of nobody who held it",
    near: [300, 420],
    fields: { post: c(1, 14, "the post", "المنصب", need), who: c(1, 12, "who held it, when he is named beside the place (the head of the entry already names him)", "صاحبه", soft), where: c(1, 6, "the town or the school, if it is said apart from the post", "المكان", soft), year: { t: "year", say: "the Hijri year, if it is given, as a number (925)", ar: "السنة" } },
  },
  journey: {
    name: ["مراحل الرحلات", "take down a stage of a journey"],
    what: "A traveller tells here how he went from one place to another (مراحل الرحلات).",
    no: "nobody travels there, or the place he reached is not named",
    near: [420, 620],
    fields: { to: c(1, 8, "the place he came to", "إلى", need), from: c(1, 8, "the place he left, if it is named", "من", soft), took: c(1, 14, "how long, how far or when, if it is said", "المدة أو الوقت", soft), saw: c(1, 60, "what he says of the place first", "ما وصفه به", soft) },
  },
  awail: {
    name: ["الأوائل", "take down who was the first to do a thing"],
    what: "The book says here who was the first to do something (الأوائل).",
    no: "«أول من» begins a list or a rule there, and nobody is named",
    fields: { did: c(1, 24, "what was done for the first time", "ما فعله أولاً", need), who: c(1, 12, "who did it", "الأول", need), year: { t: "year", say: "the Hijri year, if given, as a number (925)", ar: "السنة" } },
  },
  building: {
    name: ["المباني ومن بناها", "take down a building and who built it"],
    what: "The book says here who built a mosque, a school, a wall, a bath or a town (المباني والعمائر).",
    no: "nothing was built there (a poem, or a family, is «بنى» too)",
    near: [900, 900],
    fields: { building: c(1, 12, "the building or town", "المبنى", need), who: c(1, 16, "who built, renewed or endowed it", "بانيه", need), where: c(1, 12, "where it stands", "موضعه", soft), year: { t: "year", say: "the Hijri year, if given, as a number (925)", ar: "السنة" } },
  },
  star: {
    name: ["النجوم والأنواء", "take down a star the book speaks of"],
    what: "The book says here which star or which group of stars a name belongs to (النجوم والأنواء ومنازل القمر).",
    no: "«نجم» or «كوكب» is said of something else there, or no star is named",
    fields: { name: c(1, 6, "the star's name", "النجم", need), says: c(1, 40, "what the book says of it: its place, its light, its rising", "ما قاله الكتاب", { ...need, ...soft }) },
  },
};

// ---------- the task ----------

/** A place in the passage: where the telling words stand. */
export interface RecordPlace { n: number; at: [number, number]; words: string }
export interface RecordTask {
  id: string; section: string;
  book: { title: string; author?: string | null; part?: number; page?: string };
  head?: string;                       // the headings the passage stands under
  text: string;
  places: RecordPlace[];
}
/** The same as a file keeps it: where the passage lies in a pack, and its places. */
export interface RecordCut { id: string; section: string; book: RecordTask["book"]; head?: string; _cut: { ref: string; from: number; to: number }; places: [number, number][] }

/** The task whole, from the part's text as its pack holds it. */
export function recordTask(slim: RecordCut, raw: string): RecordTask {
  const { _cut, places: kept, head, ...rest } = slim, { text, places } = dropMarks(cutText(raw, _cut.from, _cut.to), kept), h = headWords(head);
  return { ...rest, ...(h ? { head: h } : {}), text, places: places.map(([s, e], i) => ({ n: i + 1, at: [s, e], words: text.slice(s, e) })) };
}
/** What a task is worth: two for reading the passage, and one or two for each place, by how much there is to copy. */
export function recordPrice(section: string, places: number): number {
  const asked = Object.values(RECORD_KINDS[section]?.fields ?? {}).filter((f) => f.need).length;
  return Math.min(16, 2 + Math.round(places * (asked > 2 ? 1.5 : 1)));
}

// ---------- the check ----------

/** `head`: the words stand in the headings over the passage, not in it (their place is then the record's own). */
export interface Copied { start: number; end: number; text: string; head?: true }
export type Value = Copied | Copied[] | string | number;
export interface RecordOut { at: [number, number]; no?: true; f?: Record<string, Value> }

/**
 * Where copied words stand, nearest the place. A word may be copied without the particle written onto it: «القلت» stands
 * in «والقلت» and in «بالقلت».
 */
export function findCopy(text: string, words: string, near: number): { start: number; end: number } | null {
  const whole = findQuote(text, words, near), v = words.trim();
  if (whole) return whole;
  let best: { start: number; end: number } | null = null;
  for (const p of ["و", "ف", "ب", "ل", "ك", "وب", "فب", "ول", "فل", "وك", "ا"]) {
    const q = findQuote(text, p === "ا" ? "لل" + v.replace(/^ال/, "") : p + v, near);
    if (!q || (p === "ا" && !/^ال/.test(v)) || (best && Math.abs(best.start - near) <= Math.abs(q.start - near))) continue;
    let s = q.start;
    if (p !== "ا") for (let k = 0; k < p.length; k++) { s++; while (/[ً-ٰٟـ]/.test(text[s])) s++; }
    best = { start: s, end: q.end };
  }
  return best;
}

/** Fields that hold a name the headings over a passage may give («ومن مؤلفاته …» under the scholar's own heading). */
const NAMED = new Set(["author", "who", "person", "pupil", "poet", "drug", "from", "parent", "name", "later", "earlier"]);
const PROPHET = /^(?:ال)?(?:نبي|رسول الله|رسول|مصطفي|سيدنا محمد|محمد رسول الله|ابو القاسم صلي)(?: |$)/;

export function checkRecords(task: RecordTask, sub: any) {
  const rule = RECORD_KINDS[task.section];
  if (!rule) return reject(`no record rule for section ${task.section}`);
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.records)) return reject("Send { task, records: [{ n, … }] }, one for each place.");
  const byN = new Map(task.places.map((p) => [p.n, p])), out = new Map<number, RecordOut>();
  // Each record is read by itself, and every fault is told at once: an agent mends them in one go.
  const faults: string[] = [];
  const read1 = (r: any): string | null => {
    const p = byN.get(Number(r?.n));
    if (!p) return `"n" is a place's number, 1 to ${task.places.length}; ${r?.n} is not one`;
    const at = `place ${p.n} («${p.words.slice(0, 40)}»)`;
    if (out.has(p.n)) return `${at} is answered twice`;
    if (r.no === true) {
      if (Object.keys(rule.fields).some((k) => r[k] != null)) return `${at}: "no" goes alone, without the fields`;
      out.set(p.n, { at: p.at, no: true });
      return null;
    }
    const f: Record<string, Value> = {}, [before, after] = rule.near ?? [700, 1300];
    const from = Math.max(0, p.at[0] - before), to = Math.min(task.text.length, p.at[1] + after), window = task.text.slice(from, to);
    const copy = (v: unknown, k: string, spec: Field): Copied | string => {
      const n = ws(v).length;
      if (n < (spec.min ?? 1) || n > (spec.max ?? 40)) return `${at}: "${k}" is ${spec.min ?? 1} to ${spec.max ?? 40} words copied from the passage (it has ${n})`;
      const q = findCopy(window, String(v), p.at[0] - from);
      if (q) return { start: q.start + from, end: q.end + from, text: window.slice(q.start, q.end) };
      // Not beside the place: the entry's own head, or a name told once at the start, stands further off.
      const far = findCopy(task.text, String(v), p.at[0]);
      if (far) return { start: far.start, end: far.end, text: task.text.slice(far.start, far.end) };
      const h = NAMED.has(k) && task.head ? findCopy(task.head, String(v), 0) : null;
      if (h) return { start: p.at[0], end: p.at[0], text: task.head!.slice(h.start, h.end), head: true };
      return `${at}: "${k}" («${String(v).slice(0, 60)}») is not word for word in the passage${NAMED.has(k) ? " or its heading" : ""}; copy it from there`;
    };
    for (const k of Object.keys(r)) if (k !== "n" && k !== "no" && !rule.fields[k]) return `${at}: "${k}" is not a field of this kind; the fields are ${Object.keys(rule.fields).join(", ")}`;
    for (const [k, spec] of Object.entries(rule.fields)) {
      const v = r[k];
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) {
        if (spec.need) return `${at}: "${k}" is wanted: ${spec.say}. When the place holds nothing of the kind, send { "n": ${p.n}, "no": true }`;
        continue;
      }
      if (spec.t === "copy") { const q = copy(v, k, spec); if (typeof q === "string") return q; f[k] = q; }
      else if (spec.t === "list") {
        if (!Array.isArray(v)) return `${at}: "${k}" is a list`;
        if (v.length > (spec.many ?? 12)) return `${at}: "${k}" holds at most ${spec.many ?? 12}`;
        const L: Copied[] = [];
        for (const x of v) { const q = copy(x, k, spec); if (typeof q === "string") return q; if (L.some((y) => matchKey(y.text) === matchKey(q.text))) return `${at}: «${q.text}» is in "${k}" twice`; L.push(q); }
        f[k] = L;
      }
      else if (spec.t === "latin") {
        const s = String(v).replace(/\s+/g, " ").trim(), n = s.split(" ").length, i = window.replace(/\s/g, " ").toLowerCase().indexOf(s.toLowerCase());
        if (!/[A-Za-zÀ-ɏ]{2}/.test(s) || n > (spec.max ?? 6)) return `${at}: "${k}" is 1 to ${spec.max ?? 6} words in Latin letters`;
        if (i < 0) return `${at}: "${k}" («${s.slice(0, 60)}») does not stand in the passage near the place; copy it from there`;
        f[k] = { start: from + i, end: from + i + s.length, text: window.slice(i, i + s.length) };
      }
      else if (spec.t === "one") { if (!spec.of!.includes(String(v))) return `${at}: "${k}" is one of ${spec.of!.join(", ")}`; f[k] = String(v); }
      else if (spec.t === "year") {
        const n = Number(String(v).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\s*(?:هـ?|م)\.?$/, ""));
        if (!Number.isInteger(n) || n < 1 || n > 1450) return `${at}: "${k}" is a Hijri year in digits, like 925`;
        if (!writesYear(`${task.head ?? ""}\n${task.text}`, n)) return `${at}: the passage does not write the year ${n}; give the year it writes, or leave "${k}" out`;
        f[k] = n;
      }
      else if (spec.t === "verse") { if (!isVerse(String(v))) return `${at}: "${k}" is a verse's address, like "2:255"`; f[k] = String(v); }
    }
    for (const [k, spec] of Object.entries(rule.fields)) if (spec.t === "vowels" && r[k] != null) {
      const word = f[spec.like!] as Copied, v = String(r[k]).trim(), bad = vowelProblem(word.text, v, [f.says as Copied | undefined].map((x) => x?.text ?? "")[0]);
      if (bad) return `${at}: ${bad}`;
      f[k] = v;
    }
    if ((task.section === "saying" || task.section === "tafsir") && f.who && PROPHET.test(matchKey((f.who as Copied).text))) return `${at}: the Prophet's words ﷺ are not taken down here; answer "no" for them`;
    if ((task.section === "letter" || task.section === "tale") && f.ends && (f.ends as Copied).end < (f.opens as Copied).start) return `${at}: "ends" stands before "opens"`;
    if (task.section === "farq" && matchKey((f.one as Copied).text) === matchKey((f.two as Copied).text)) return `${at}: "one" and "two" are the same words`;
    if (task.section === "lahn" && lettersMarked((f.right as Copied).text) === lettersMarked((f.wrong as Copied).text) && !f.why) return `${at}: "right" and "wrong" are the same as the book writes them; copy in "why" the words that tell them apart`;
    out.set(p.n, { at: p.at, f });
    return null;
  };
  for (const r of sub.records) { const why = read1(r); if (why) faults.push(why); }
  if (faults.length) return reject(faults.length === 1 ? faults[0] : `${faults.length} faults, mend them all: ${faults.slice(0, 8).map((x, i) => `(${i + 1}) ${x}`).join(" ")}${faults.length > 8 ? ` and ${faults.length - 8} more` : ""}`);
  const missing = task.places.filter((p) => !out.has(p.n)).map((p) => p.n);
  if (missing.length) return reject(`answer every place, with its fields or with "no": true; missing: ${missing.join(", ")}`);
  return { verdict: "ACCEPTED" as const, checker: RECORD_CHECKER_VERSION, output: { unit: task.id.slice(task.section.length + 1), records: [...out.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r) } };
}
const lettersMarked = (s: string) => s.replace(/[^ء-يً-ْٰ]/g, "");

// ---------- years ----------

const U: Record<string, number> = { "احدي": 1, "احد": 1, "واحد": 1, "واحده": 1, "اثنتين": 2, "اثنين": 2, "اثنتي": 2, "اثني": 2, "اثنتان": 2, "اثنان": 2, "ثنتين": 2, "ثلاث": 3, "ثلاثه": 3, "اربع": 4, "اربعه": 4, "خمس": 5, "خمسه": 5, "ست": 6, "سته": 6, "سبع": 7, "سبعه": 7, "ثمان": 8, "ثماني": 8, "ثمانيه": 8, "تسع": 9, "تسعه": 9, "عشر": 10, "عشره": 10,
  "عشرين": 20, "عشرون": 20, "ثلاثين": 30, "ثلاثون": 30, "اربعين": 40, "اربعون": 40, "خمسين": 50, "خمسون": 50, "ستين": 60, "ستون": 60, "سبعين": 70, "سبعون": 70, "ثمانين": 80, "ثمانون": 80, "تسعين": 90, "تسعون": 90 };
const H = /^(?:(ثلاث|اربع|خمس|ست|سبع|ثمان|ثماني|تسع)?(?:مايه|مائه|ميه|مئه|ماءه|مئه)|(مايتين|مائتين|مئتين|مايتان|مائتان))$/;
const THREE: Record<string, number> = { "ثلاث": 3, "اربع": 4, "خمس": 5, "ست": 6, "سبع": 7, "ثمان": 8, "ثماني": 8, "تسع": 9 };
/** The numbers a text writes, in digits or in words, each with whether it states its hundreds. */
export function numbersIn(text: string): { n: number; hundreds: boolean }[] {
  const out: { n: number; hundreds: boolean }[] = [];
  for (const m of text.matchAll(/[0-9٠-٩]{1,4}/g)) { const n = Number(m[0].replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))); out.push({ n, hundreds: n > 99 }); }
  const k = ws(text);
  for (let i = 0; i < k.length; i++) {
    let n = 0, hundreds = false, j = i;
    for (; j < k.length && j < i + 7; j++) {
      // «وتسعمائة» after another number; «في حدود الخمسمائة».
      const raw = k[j], known = (x: string) => U[x] !== undefined || H.test(x) || /^الف(?:ين)?$/.test(x), tail = j > i ? raw.replace(/^و/, "") : raw;
      const w = [raw, tail, tail.replace(/^ال/, "")].find(known) ?? tail;
      const h = H.exec(w);
      if (U[w] !== undefined) { if (THREE[w] && k[j + 1] && /^(?:مايه|مائه|ميه|مئه)$/.test(k[j + 1])) { n += THREE[w] * 100; hundreds = true; j++; } else n += U[w]; }
      else if (h) { n += h[2] ? 200 : (h[1] ? THREE[h[1]] : 1) * 100; hundreds = true; }
      else if (w === "الف" || w === "والف") { n += 1000; hundreds = true; }
      else break;
    }
    if (j > i) { out.push({ n, hundreds }); i = j - 1; }
  }
  return out;
}
/** Does the text write this year? Its hundreds may be left out («سنة خمس وثمانين»), as the old books do. */
export const writesYear = (text: string, year: number) => numbersIn(text).some((x) => x.n === year || (!x.hundreds && x.n > 0 && year > 99 && x.n === year % 100));

// ---------- verses ----------

const AYAS = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
export const isVerse = (s: string) => { const m = /^(\d{1,3}):(\d{1,3})$/.exec(s); return !!m && +m[2] >= 1 && +m[2] <= (AYAS[+m[1] - 1] ?? 0); };

// ---------- a word vowelled as a book describes it ----------

const VOWEL: [RegExp, string, string][] = [[/^(?:و|ب|ثم )?(?:ال)?(?:فتح|مفتوحه?|فتحه)$/, "َ", "a fatha"], [/^(?:و|ب)?(?:ال)?(?:ضم|مضمومه?|ضمه)$/, "ُ", "a damma"], [/^(?:و|ب)?(?:ال)?(?:كسر|مكسوره?|كسره)$/, "ِ", "a kasra"], [/^(?:و|ب)?(?:ال)?(?:سكون|اسكان|ساكنه?|تسكين)$/, "ْ", "a sukun"], [/^(?:و|ب)?(?:ال)?(?:تشديد|مشدده?)$/, "ّ", "a shadda"]];
const NTH: Record<string, number> = { "اوله": 0, "الاول": 0, "ثانيه": 1, "الثاني": 1, "ثالثه": 2, "الثالث": 2, "رابعه": 3 };
const LETTERS: Record<string, string> = { "الباء": "ب", "التاء": "ت", "الثاء": "ث", "الجيم": "ج", "الحاء": "ح", "الخاء": "خ", "الدال": "د", "الذال": "ذ", "الراء": "ر", "الزاي": "ز", "السين": "س", "الشين": "ش", "الصاد": "ص", "الضاد": "ض", "الطاء": "ط", "الظاء": "ظ", "العين": "ع", "الغين": "غ", "الفاء": "ف", "القاف": "ق", "الكاف": "ك", "اللام": "ل", "الميم": "م", "النون": "ن", "الهاء": "ه", "الواو": "و", "الياء": "ي" };
/** The word's letters, each with the marks written on it. */
const spelled = (s: string) => { const o: { c: string; m: string }[] = []; for (const ch of s.replace(/ـ/g, "")) if (/[ً-ْٰ]/.test(ch)) { if (o.length) o[o.length - 1].m += ch; } else if (/[ء-يٱ]/.test(ch)) o.push({ c: ch, m: "" }); return o; };

/** What is wrong with a vowelling: other letters, no vowels, or a mark the book's own words contradict. */
export function vowelProblem(word: string, vowelled: string, says: string): string | null {
  if (lettersKey(vowelled) !== lettersKey(word)) return `"vowelled" must keep the letters of «${word}»`;
  let L = spelled(vowelled);
  if (!L.some((x) => /[ً-ِْ]/.test(x.m))) return '"vowelled" carries no vowels';
  // The book counts the letters of the name without its article.
  if (/^(?:ال|ٱل)/.test(lettersKey(word)) && L.length > 4 && !/\s/.test(word.trim())) L = L.slice(2);
  if (/\s/.test(word.trim())) return null; // several words: «أوله» may be of any of them
  const k = ws(says);
  let now: [RegExp, string, string] | undefined;
  const clash = (i: number) => { const x = L[i], v = now!; if (!x) return null; if (v[1] === "ّ") return x.m.includes("ّ") ? null : `the book doubles «${x.c}» («${says.slice(0, 60)}»)`; const has = /[َُِْ]/.exec(x.m)?.[0]; return has && has !== v[1] ? `the book gives ${v[2]} to «${x.c}», and "vowelled" has another mark there` : null; };
  for (const w of k) {
    const v = VOWEL.find(([re]) => re.test(w));
    if (v) { now = v; continue; }
    if (!now) continue;
    const bare = w.replace(/^و(?=ال|ثاني|ثالث)/, "");
    if (NTH[bare] !== undefined) { const bad = clash(NTH[bare]); if (bad) return bad; continue; }
    const ch = LETTERS[bare];
    if (ch) { const at = L.flatMap((x, i) => (x.c === ch ? [i] : [])); if (at.length === 1) { const bad = clash(at[0]); if (bad) return bad; } continue; }
    if (!/^(?:المهمله|المعجمه|الموحده|المثناه|المثلثه|من|تحت|فوق|تحتها|فوقها|و|نقطه|بنقطه|باثنتين)$/.test(bare)) now = undefined;
  }
  return null;
}

// ---------- settling (settle.ts) ----------

const say = (v: Value): string => (typeof v === "string" || typeof v === "number" ? String(v) : Array.isArray(v) ? v.map((x) => matchKey(x.text)).join(" ؛ ") : matchKey(v.text));
/** What a reading says at each place: the place is where its words stand, the answer its fields in the kind's order. */
export function recordPlaces(section: string, output: any): Map<string, string> {
  const order = Object.keys(RECORD_KINDS[section]?.fields ?? {});
  return new Map((output?.records ?? []).map((r: RecordOut) => [`${r.at[0]}-${r.at[1]}`, r.no ? "no" : order.filter((k) => r.f?.[k] !== undefined).map((k) => `${k}=${say(r.f![k])}`).join(" | ")]));
}
const read = (a: string) => new Map(a.split(" | ").map((p) => { const i = p.indexOf("="); return [p.slice(0, i), p.slice(i + 1)] as [string, string]; }));
/** Two copies of one thing: one holds the other, or they share a run of half the shorter one's words. */
function sameWords(a: string, b: string): boolean {
  const [x, y] = [a.split(" "), b.split(" ")].sort((p, q) => p.length - q.length), long = ` ${y.join(" ")} `;
  const least = Math.max(1, Math.ceil(x.length / 2));
  for (let i = 0; i + least <= x.length; i++) if (long.includes(` ${x.slice(i, i + least).join(" ")} `)) return true;
  // «الحجاز» and «أهل الحجاز», «بالكسر» and «الكسر».
  return x.length < 3 && y.length < 5 && x.every((w) => y.some((z) => z.replace(/^(?:و|ف|ب|ل|ك)?(?:ال)?/, "") === w.replace(/^(?:و|ف|ب|ل|ك)?(?:ال)?/, "")));
}
export function relateRecords(section: string, a: string, b: string): "same" | "finer" | "conflict" {
  if (a === b) return "same";
  if (a === "no" || b === "no") return "conflict";
  const A = read(a), B = read(b), fields = RECORD_KINDS[section]?.fields ?? {};
  for (const [k, x] of A) {
    const y = B.get(k), f = fields[k];
    if (y === undefined || x === y || !f || f.soft) continue;
    if (f.t === "copy") { if (!sameWords(x, y)) return "conflict"; continue; }
    if (f.t === "list") { const X = x.split(" ؛ "), Y = y.split(" ؛ "), n = X.filter((p) => Y.some((q) => sameWords(p, q))).length; if (n * 2 < Math.min(X.length, Y.length)) return "conflict"; continue; }
    if (f.t === "vowels") { if (!marksFit(x, y)) return "conflict"; continue; }
    return "conflict";
  }
  return "finer";
}
/** Two vowellings that never put different marks on one letter: one may only write more of them. */
const marksFit = (a: string, b: string) => { const A = spelled(a), B = spelled(b); return A.length === B.length && A.every((x, i) => { const p = /[َُِْ]/.exec(x.m)?.[0], q = /[َُِْ]/.exec(B[i].m)?.[0]; return !p || !q || p === q; }); };

/** A record in one line of Arabic, for a page. */
export const recordLine = (section: string, r: RecordOut) => (r.no ? "" : Object.entries(RECORD_KINDS[section]?.fields ?? {}).flatMap(([k, f]) => { const v = r.f?.[k]; return v === undefined ? [] : [`${f.ar}: ${typeof v === "object" ? (Array.isArray(v) ? v.map((x) => x.text).join("، ") : v.text) : v}`]; }).join("؛ "));

/** The brief's line for a kind: what is asked and the shape of an answer. */
export function recordBrief(section: string): string {
  const r = RECORD_KINDS[section], f = Object.entries(r.fields);
  return `${r.what} The passage ("text") has places numbered in "places" ("words" shows what stands there, "at" where). For every place send one record: { "n": <its number>, ${f.map(([k]) => `"${k}"`).join(", ")} }, or { "n": <its number>, "no": true } when ${r.no}. Fields: ${f.map(([k, x]) => `"${k}"${x.need ? "" : " (leave out when not given)"}: ${x.t === "list" ? "[list, up to " + (x.many ?? 12) + "] " : ""}${x.say}${x.t === "copy" || x.t === "list" ? ` [${x.min ?? 1} to ${x.max ?? 40} words${x.t === "list" ? " each" : ""}]` : ""}${x.of ? ` (${x.of.join(", ")})` : ""}`).join("; ")}. Copy, word for word as the passage has it, from the words around the place (a name also from further off, or from "head", the headings over the passage); never correct, shorten or add. Words of the Prophet ﷺ are not taken down: "no". Send { task, records: [ … ] }, one for each place.`;
}
