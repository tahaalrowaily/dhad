// The shelf («الباب») of a scanned print, from its catalogue record: the library's subject headings first (the
// Bibliotheca Alexandrina's are Arabic, the American libraries' Library of Congress headings, BULAC's French), then
// the words of its title. A book neither places is «other» until data/scans/genres.json names its shelf by hand.
// The shelves are the text library's where it has one (diwans, hadith, Quran, dictionaries, and the books of
// literature, language and history), so a scan also shows on that shelf as a printed copy.
//   node tools/scan-genre.ts            → counts per shelf, and a sample of the books left «other»
import { existsSync, readFileSync } from "node:fs";

export const GENRES = [
  { id: "poetry", label: "الشعر والدواوين", shelf: "diwan" },
  { id: "quran", label: "التفسير وعلوم القرآن", shelf: "quran" },
  { id: "hadith", label: "الحديث وعلومه", shelf: "hadith" },
  { id: "fiqh", label: "الفقه وأصوله", shelf: "" },
  { id: "creed", label: "العقيدة والتصوف", shelf: "" },
  { id: "language", label: "اللغة والنحو والبلاغة", shelf: "book" },
  { id: "dictionary", label: "المعاجم", shelf: "dictionary" },
  { id: "history", label: "التاريخ والتراجم والرحلات", shelf: "book" },
  { id: "adab", label: "الأدب والقصص", shelf: "book" },
  { id: "science", label: "العلوم والطب", shelf: "" },
  { id: "philosophy", label: "الفلسفة والمنطق", shelf: "" },
  { id: "law", label: "القانون والإدارة", shelf: "" },
  { id: "periodical", label: "المجلات", shelf: "" },
  { id: "other", label: "أخرى", shelf: "" },
] as const;
export type Genre = (typeof GENRES)[number]["id"];

const f = (s: string) => String(s ?? "").replace(/[ًٌٍَُِّْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

/** Subject headings, in order: the first that matches decides. */
const BY_SUBJECT: [Genre, RegExp][] = [
  ["dictionary", /dictionar|glossar|vocabular|lexico|قاموس|قواميس|معاجم|معجم|مفردات|dictionnaire/i],
  ["quran", /koran|qur.?[aā]n|tafs[iī]r|coran|القران|التفسير|تفسير|تجويد|القراءات|اعجاز/i],
  ["hadith", /hadith|ḥad[iī]th|sunnah|الحديث|السنه النبويه|مصطلح الحديث/i],
  ["fiqh", /islamic law|droit musulman|droit islamique|fiqh|hanaf|shafi|ma[lḷ]ik|hanbal|inheritance \(islamic|الفقه|فقه|اصول الفقه|الفتاوي|فتاوي|المواريث|الفرائض|العبادات/i],
  ["creed", /sufi|sufism|soufi|mysticism|islam -- doctrines|islamic theology|theolog|kalam|creeds|العقائد|العقيده|التوحيد|علم الكلام|التصوف|الصوفيه|الاخلاق الاسلاميه|الدعوات|ادعيه|الاوراد|المواعظ|الوعظ/i],
  ["poetry", /poetry|poems|poésie|po[eé]sie|qasidas|muʻallaq|mu'allaq|الشعر|شعر|قصائد|دواوين|الموشحات|الزجل|المعلقات/i],
  ["language", /arabic language|grammar|rhetoric|prosody|langue arabe|grammaire|اللغه العربيه|النحو|الصرف|البلاغه|العروض|البيان|البديع|الاعراب|الخط العربي/i],
  ["history", /history|histoire|biograph|travel|voyages|description and travel|geograph|genealog|chronolog|biographie|sira|caliph|التاريخ|تاريخ|تراجم|التراجم|السيره|سيره|الرحلات|رحلات|الجغرافيا|الانساب|طبقات|الخطط|الحروب/i],
  ["adab", /literature|fiction|tales|stories|proverbs|anecdotes|maqamat|drama|littérature|contes|proverbes|الادب|القصص|قصص|الروايات|الامثال|المقامات|المسرحيات|النوادر|الحكايات|الرسائل/i],
  ["law", /\blaw\b|laws|legislation|القانون|القوانين|التشريع|الاداره/i],
  ["philosophy", /philosophy|\blogic\b|philosophie|logique|الفلسفه|المنطق|علم الاجتماع/i],
  ["science", /medicine|medical|médecine|mathemat|arithmetic|algebra|geometry|astronom|astrolog|chemist|physic|science|agricultur|botan|zoolog|veterin|pharmac|surgery|anatomy|natural history|engineering|الطب|طب|الرياضيات|الحساب|الهندسه|الجبر|الفلك|الكيمياء|الطبيعه|العلوم|الزراعه|النبات|الحيوان|البيطره|الصيدله/i],
];

/** Title words (the title folded: no vowels, bare alif, ي for ى, ه for ة), when the subjects say nothing. */
const BY_TITLE: [Genre, RegExp][] = [
  ["dictionary", /(^| )(قاموس|القاموس|معجم|المعجم|لسان العرب|تاج العروس|الصحاح|مختار الصحاح|المصباح المنير|محيط المحيط|اقرب الموارد|اساس البلاغه)( |$)/],
  ["quran", /(^| )(تفسير|التفسير|القران|اعراب القران|التجويد|تجويد|القراءات|الاتقان في علوم القران|غريب القران|اسباب النزول|احكام القران)( |$)/],
  ["hadith", /(^| )(الاحاديث|احاديث|صحيح|سنن|مسند|الموطا|موطا|الاربعين|الاربعون|رياض الصالحين|مشكاه المصابيح|الترغيب والترهيب|فتح الباري|ارشاد الساري|الجامع الصغير|مصطلح الحديث|الحديث|نيل الاوطار|بلوغ المرام)( |$)/],
  ["fiqh", /(^| )(فقه|الفقه|الفتاوي|فتاوي|المدونه|مختصر خليل|حاشيه ابن عابدين|رد المحتار|الهدايه|المنهاج|الاحكام|المواريث|الفرائض|المناسك|الطهاره|الصلاه|الزكاه|اصول الفقه)( |$)/],
  ["creed", /(^| )(العقيده|عقيده|التوحيد|الكلام|التصوف|الحكم العطائيه|الاوراد|دلائل الخيرات|احياء علوم الدين|المولد|مولد|البرده|الطريقه|الطريق|السالكين|المريد)( |$)/],
  ["poetry", /(^| )(ديوان|الديوان|قصيده|القصيده|قصائد|المعلقات|ارجوزه|الموشحات|اللاميه|الشعر|شعر)( |$)/],
  ["language", /(^| )(النحو|نحو|الصرف|صرف|الاجروميه|الالفيه|الفيه|شرح ابن عقيل|قطر الندي|شذور الذهب|مغني اللبيب|البلاغه|البيان|المعاني|البديع|العروض|الاعراب|الانشاء|الاملاء|اللغه|قواعد)( |$)/],
  ["history", /(^| )(الصحابه|تمييز الصحابه|المغرب في ذكر|تاريخ|التاريخ|سيره|السيره|طبقات|وفيات|رحله|الرحله|الخطط|اخبار|تراجم|ترجمه|مناقب|فتوح|الدوله|ملوك|الخلفاء|انساب|جغرافيه|جغرافيا|تقويم البلدان)( |$)/],
  ["adab", /(^| )(مقامات|المقامات|الف ليله|كليله ودمنه|الاغاني|العقد الفريد|قصه|القصه|روايه|حكايه|نوادر|النوادر|امثال|الامثال|الادب|ادب|رسائل|الرسائل|المستطرف|سمير|مسامره|فكاهه)( |$)/],
  ["law", /(^| )(قانون|القانون|القوانين|لائحه|اللائحه|اللوائح|تقرير|المحاماه|المرافعات|العقوبات|الدستور)( |$)/],
  ["philosophy", /(^| )(المنطق|منطق|الفلسفه|فلسفه|ايساغوجي|ايساغوجى|الحكمه|الحكيمين|الاجتماع|اخوان الصفا)( |$)/],
  ["science", /(^| )(التفاضل|التكامل|البول|طب|الطب|الطبيه|حساب|الحساب|هندسه|الهندسه|الجبر|فلك|الفلك|الهيئه|زراعه|الزراعه|كيمياء|الكيمياء|الطبيعيات|التشريح|الصحه|الامراض|علاج|الادويه|المساحه|الجغرافيه الطبيعيه)( |$)/],
];

export function genreOf(book: { id: string; title: string; catalog_title?: string; subjects?: string[]; poet?: string }, byHand: Record<string, Genre> = {}): Genre {
  if (byHand[book.id]) return byHand[book.id];
  if (book.poet) return "poetry";
  const subj = (book.subjects ?? []).map(f);
  // Magazines and newspapers (المقتطف، المقتبس، الجنان): a shelf of their own.
  if (/^(المقتطف|المقتبس|الجنان|مجله|مجلة|جريده|جريدة)(،|\s|$)/.test(String(book.title).trim()) || subj.some((s) => /periodicals|newspapers|magazines|الدوريات|المجلات|الصحف/i.test(s))) return "periodical";
  for (const [g, re] of BY_SUBJECT) if (subj.some((s) => re.test(s))) return g;
  const t = " " + f(book.title).replace(/[^ء-ي ]/g, " ").replace(/\s+/g, " ").trim().replace(/(^| )كتاب /, " ") + " ";
  for (const [g, re] of BY_TITLE) if (re.test(t)) return g;
  // A romanized catalogue title (Toronto's lost its long vowels and dotted letters: «Dwn Amad al-Kwn»): its words'
  // consonants, matched as skeletons («dwn» is diwan, «tfsr» tafsir).
  const words = String(book.catalog_title ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[ʻʼʿʾ'`]/g, "")
    .split(/[^a-z]+/).map((w) => w.replace(/^(al|wa|bi|li|fi)-?/, "").replace(/[aeiou]/g, "")).filter(Boolean);
  const has = (...sk: string[]) => words.some((w) => sk.includes(w));
  if (has("dwn", "qsdh", "qsd", "mllqt", "mlqt", "rjzh")) return "poetry";
  if (has("tfsr", "qrn", "tjwd", "qrt")) return "quran";
  if (has("hdth", "shh", "snn", "msnd", "mwt", "arbn", "rbn")) return "hadith";
  if (has("fqh", "ftw", "frd", "mwrth")) return "fiqh";
  if (has("tswwf", "tsawwf", "twhd", "aqdh", "qdh", "wrd", "mwld", "brdh")) return "creed";
  if (has("qms", "mjm", "lsn")) return "dictionary";
  if (has("nhw", "srf", "blghh", "blgh", "jrrmyh", "lfyh")) return "language";
  if (has("trkh", "srh", "srt", "tbqt", "bqt", "rhlh", "rhlt", "khbr", "wfyt", "trjm", "mnqb", "ftwh", "nsb")) return "history";
  if (has("mqmt", "db", "qsh", "qss", "hkyh", "mthl", "nwdr")) return "adab";
  if (has("mntq", "flsfh", "hkmh")) return "philosophy";
  if (has("tbb", "hsb", "hndsh", "zrh", "kmy", "tshrh", "dwyh")) return "science";
  if (has("qnn")) return "law";
  return "other";
}

export function genresByHand(): Record<string, Genre> {
  const p = "data/scans/genres.json";
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")).genres : {};
}

if (import.meta.main) {
  const items = JSON.parse(readFileSync("data/scans/items.json", "utf8")).items as any[];
  const harvest = new Map((JSON.parse(readFileSync("data/scans/harvest.json", "utf8")).books as any[]).map((b) => [b.id, b]));
  const hand = genresByHand(), n = new Map<string, number>(), other: string[] = [];
  for (const it of items) {
    const g = genreOf({ ...harvest.get(it.id), ...it }, hand);
    n.set(g, (n.get(g) ?? 0) + 1);
    if (g === "other") other.push(`${it.id} ${it.title}`);
  }
  for (const g of GENRES) console.log(String(n.get(g.id) ?? 0).padStart(5), g.id, g.label);
  console.log(other.sort(() => Math.random() - 0.5).slice(0, 40).join("\n"));
}
