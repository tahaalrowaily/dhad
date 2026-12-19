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
  { id: "creed", label: "العقيدة والزهد والمواعظ", shelf: "" },
  { id: "language", label: "اللغة والنحو والبلاغة", shelf: "book" },
  { id: "dictionary", label: "المعاجم", shelf: "dictionary" },
  { id: "history", label: "التاريخ", shelf: "book" },
  { id: "biography", label: "السيرة والتراجم", shelf: "book" },
  { id: "travel", label: "الرحلات والجغرافيا", shelf: "book" },
  { id: "adab", label: "الأدب والقصص", shelf: "book" },
  { id: "encyclopedia", label: "الموسوعات والمقالات", shelf: "book" },
  { id: "philosophy", label: "الفلسفة والمنطق", shelf: "" },
  { id: "society", label: "التربية والمجتمع والاقتصاد", shelf: "" },
  { id: "law", label: "القانون والإدارة", shelf: "" },
  { id: "medicine", label: "الطب والصيدلة", shelf: "" },
  { id: "math", label: "الرياضيات والفلك", shelf: "" },
  { id: "science", label: "العلوم والزراعة", shelf: "" },
  { id: "periodical", label: "المجلات", shelf: "" },
  { id: "other", label: "أخرى", shelf: "" },
] as const;
export type Genre = (typeof GENRES)[number]["id"];

const f = (s: string) => String(s ?? "").replace(/[ًٌٍَُِّْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

/** Subject headings, in order: the first that matches decides. */
const BY_SUBJECT: [Genre, RegExp][] = [
  ["dictionary", /dictionar|glossar|vocabular|lexico|قاموس|قواميس|معاجم|معجم|مفردات|dictionnaire/i],
  ["encyclopedia", /encyclop|دوائر المعارف|دائره المعارف/i],
  ["quran", /koran|qur.?[aā]n|tafs[iī]r|coran|القران|التفسير|تفسير|تجويد|القراءات|اعجاز/i],
  ["hadith", /hadith|ḥad[iī]th|sunnah|الحديث|السنه النبويه|مصطلح الحديث/i],
  ["fiqh", /الاحكام السلطانيه|islamic law|droit musulman|droit islamique|fiqh|hanaf|shafi|ma[lḷ]ik|hanbal|inheritance \(islamic|الفقه|فقه|اصول الفقه|الفتاوي|فتاوي|المواريث|الفرائض|العبادات/i],
  ["creed", /sufi|sufism|soufi|mysticism|islam -- doctrines|islamic theology|theolog|kalam|creeds|العقائد|العقيده|التوحيد|علم الكلام|التصوف|الصوفيه|الاخلاق الاسلاميه|الدعوات|ادعيه|الاوراد|المواعظ|الوعظ/i],
  ["poetry", /poetry|poems|poésie|po[eé]sie|qasidas|muʻallaq|mu'allaq|الشعر|شعر|قصائد|دواوين|الموشحات|الزجل|المعلقات/i],
  ["language", /arabic language|grammar|rhetoric|prosody|langue arabe|grammaire|اللغه العربيه|النحو|الصرف|البلاغه|العروض|البيان|البديع|الاعراب|الخط العربي/i],
  ["biography", /biograph|biographie|genealog|^sira|s[iī]rah|Mu.?ammad, Prophet|companions of the prophet|تراجم|التراجم|السيره|سيره|الصحابه|التابعون|الانساب|طبقات|مناقب/i],
  ["travel", /travel|voyages|description and travel|geograph|g[eé]ographie|الرحلات|رحلات|الجغرافيا|جغرافيه|البلدان|المسالك/i],
  ["history", /history|histoire|chronolog|caliph|التاريخ|تاريخ|الخطط|الحروب|الحضاره الاسلاميه|الفتوحات|الغزوات/i],
  ["adab", /literature|fiction|tales|stories|proverbs|anecdotes|maqamat|drama|littérature|contes|proverbes|الادب|القصص|قصص|الروايات|الامثال|المقامات|المسرحيات|النوادر|الحكايات|الرسائل/i],
  ["law", /\blaw\b|laws|legislation|القانون|القوانين|قانون|التشريع|الاداره/i],
  ["philosophy", /philosophy|\blogic\b|philosophie|logique|الفلسفه|المنطق/i],
  ["society", /education|[eé]ducation|pedagog|women|femmes|sociolog|social|economi|politic|civiliz|ethics|التربيه|التعليم|المراه|النساء|الاجتماع|الاقتصاد|السياسه|الاخلاق|الحضاره/i],
  ["medicine", /medicine|medical|médecine|materia medica|pharmac|surgery|anatomy|veterin|hygiene|الطب|طب|العلاج|الادويه|العقاقير|النباتات الطبيه|التشريح|جسم الانسان|الصحه|البيطره|الصيدله/i],
  ["math", /mathemat|arithmetic|algebra|geometry|astronom|astrolog|calendar|الرياضيات|الحساب|الهندسه|الجبر|الفلك|التوقيت|الميقات|المساحه/i],
  ["science", /chemist|physic|science|agricultur|botan|zoolog|natural history|engineering|الكيمياء|الطبيعه|الفيزياء|الضوء|العلوم|الزراعه|النبات|الحيوان/i],
  // Collected essays: their shelf only when no other heading places the book.
  ["encyclopedia", /المقالات العربيه|^essays|collected works/i],
];

/** Title words (the title folded: no vowels, bare alif, ي for ى, ه for ة), when the subjects say nothing. */
const BY_TITLE: [Genre, RegExp][] = [
  ["dictionary", /(^| )(قاموس|القاموس|معجم|المعجم|لسان العرب|تاج العروس|الصحاح|مختار الصحاح|المصباح المنير|محيط المحيط|اقرب الموارد|اساس البلاغه)( |$)/],
  ["quran", /(^| )(تفسير|التفسير|القران|اعراب القران|التجويد|تجويد|القراءات|الاتقان في علوم القران|غريب القران|اسباب النزول|احكام القران)( |$)/],
  ["hadith", /(^| )(الاحاديث|احاديث|صحيح|سنن|مسند|الموطا|موطا|الاربعين|الاربعون|رياض الصالحين|مشكاه المصابيح|الترغيب والترهيب|فتح الباري|ارشاد الساري|الجامع الصغير|مصطلح الحديث|الحديث|نيل الاوطار|بلوغ المرام)( |$)/],
  ["fiqh", /(^| )(فقه|الفقه|الفتاوي|فتاوي|المدونه|مختصر خليل|حاشيه ابن عابدين|رد المحتار|الهدايه|المنهاج|الاحكام|المواريث|الفرائض|المناسك|الطهاره|الصلاه|الزكاه|اصول الفقه)( |$)/],
  ["creed", /(^| )(العقيده|عقيده|التوحيد|الكلام|التصوف|الحكم العطائيه|الاوراد|دلائل الخيرات|احياء علوم الدين|المولد|مولد|البرده|الطريقه|الطريق|السالكين|المريد)( |$)/],
  ["poetry", /(^| )(ديوان|الديوان|قصيده|القصيده|قصائد|المعلقات|ارجوزه|الموشحات|اللاميه|الشعر|شعر)( |$)/],
  ["language", /(^| )(تلخيص المفتاح|مفتاح العلوم|المطول|مختصر المعاني|النحو|نحو|الصرف|صرف|الاجروميه|الالفيه|الفيه|شرح ابن عقيل|قطر الندي|شذور الذهب|مغني اللبيب|البلاغه|البيان|المعاني|البديع|العروض|الاعراب|الانشاء|الاملاء|اللغه|قواعد)( |$)/],
  ["encyclopedia", /(^| )(دائره المعارف|دايره المعارف|المقالات|مقالات|صبح الاعشي|نهايه الارب|مفيد العلوم|مفتاح السعاده)( |$)/],
  ["biography", /(^| )(الصحابه|تمييز الصحابه|الاستيعاب|اسد الغابه|الاصابه|سيره|السيره|السير|طبقات|وفيات|تراجم|ترجمه|مناقب|انساب|الانساب|حياه|الاعلام)( |$)/],
  ["travel", /(^| )(رحله|الرحله|رحلات|الرحلات|جغرافيه|جغرافيا|الجغرافيا|تقويم البلدان|المسالك|الممالك|البلدان|وصف)( |$)/],
  ["history", /(^| )(المغرب في ذكر|تاريخ|التاريخ|التواريخ|الخطط|اخبار|فتوح|الدوله|ملوك|الخلفاء|العبر|مقدمه ابن خلدون|المقدمه|نفح الطيب)( |$)/],
  ["adab", /(^| )(مقامات|المقامات|الف ليله|ليله وليله|دمعه وابتسامه|كليله ودمنه|الاغاني|العقد الفريد|قصه|القصه|روايه|حكايه|نوادر|النوادر|امثال|الامثال|الادب|ادب|رسائل|الرسائل|المستطرف|سمير|مسامره|فكاهه)( |$)/],
  ["medicine", /(^| )(القانون في الطب|طب|الطب|الطبيه|الاطباء|البول|التشريح|المشرحين|الصحه|الامراض|علاج|العلاج|معالجات|الادويه|الاغذيه|العقاقير)( |$)/],
  ["law", /(^| )(قانون|القانون|القوانين|لائحه|اللائحه|اللوائح|تقرير|المحاماه|المرافعات|العقوبات|الدستور)( |$)/],
  ["philosophy", /(^| )(المنطق|منطق|الفلسفه|فلسفه|ايساغوجي|ايساغوجى|الحكمه|الحكيمين|اخوان الصفا|اثولوجيا)( |$)/],
  ["society", /(^| )(التربيه|تربيه|التعليم|المراه|النساء|النسائيات|المدنيه|الاجتماع|الاقتصاد|السياسه|الاخلاق|حقوق|الحضاره|نصيحه الملوك)( |$)/],
  ["math", /(^| )(التفاضل|التكامل|حساب|الحساب|هندسه|الهندسه|الهندسيه|الجبر|فلك|الفلك|الفلكيه|الهيئه|المساحه|المثلثات|الميقات)( |$)/],
  ["science", /(^| )(زراعه|الزراعه|كيمياء|الكيمياء|الطبيعيات|الطبيعه|الحيوان|النبات|المعادن|الكهرباء|النشوء والارتقاء|الجغرافيه الطبيعيه)( |$)/],
];

/** The last look at a title no other rule placed: the old books' own ways of naming themselves. */
const BY_WORDING: [Genre, RegExp][] = [
  // «من حديث فلان»، «الجزء الثاني من فوائد…»، «مجلس من أمالي…»، «مشيخة…»: the small collections of the narrators.
  ["hadith", /( )(حديث|امالي|املاء|مشيخه|المشيخه|مسلسلات|المسلسلات|السباعيات|السداسيات|خماسيات|ثلاثيات|عشاريات|الخلعيات|الغيلانيات|الثقفيات|الحربيات|الطيوريات|العوالي|عوالي|زوائد|الموضوعات|الموضوعه|موضوعات|المرفوعه|المخرجه|سماعات|الزهري|الشمائل|شمائل|الاجزاء|معجم الشيوخ|المجازات النبويه|باحاديث|المسانيد|مستخرج|المراسيل|الرواه|سؤالات|ثبت|اتصال الروايه|الجامع الصحيح)( )| (جزء|اجزاء|مجلس|مجلسان|مجالس|المجلس|منتقي|المنتقي|المنتقاه|الفوائد المنتخبه|فوائد ابي|فوائد ابن|نسخه ابي|نسخه ابن|نسخه الزبير) |رجال.*يحيي بن معين|الجرح والتعديل|تهذيب التهذيب|ميزان الاعتدال/],
  ["quran", /كلام ربنا|محاسن التاويل|( )(التاويل|التنزيل|المصحف|المصاحف|الايات|السور|الناسخ والمنسوخ|الوحي|قراءه ابي|قراءه نافع)( )/],
  ["creed", /( )(القبور|الموت|الموتي|الاموات|المصاب|الساعه|الادعيه|المحبين|الراغبين|الغافلين|الاخره|القيامه|الجنه|النار|الملائكه|الجن|التوبه|التوكل|الزهد|الورع|الاخلاص|الصبر|الشكر|الدعاء|دعاء|الاذكار|الذكر|المواعظ|مواعظ|الوعظ|البدع|السنه|الرقائق|الاعتقاد|اعتقاد|الايمان|الاعتصام|النبوات|الباطنيه|القضاء والقدر|فصوص|الجاهليه|العارفين|الاوليا|الاولياء|الصوفيه|الوهابيه|المهدي|الاسماء الحسني|الصليب|المبشرين|المنن|الفاتحه|الصلوات|الصلواه|الحكم|القدسيه|القدر|الشفاعه|الوسيله|الكرامات|الغوث|السلف|النصاري|الكنائس|الرقاق|البكاء|الحزن|التهجد|قيام الليل|محاسبه|النفس والهوي|اليقين|الرضا|الرحمه)( )/],
  ["fiqh", /( )(حكم|احكام|الجهاد|الاوقاف|الوقف|المساجد|المسائل|مسائل|مساله|فتيا|الحج|الحاج|الصيام|صيام|الصوم|رمضان|الزواج|النكاح|الطلاق|الاجماع|الاختلاف|اختلاف|الخلاف|المذهب|مذهب|الشافعي|الحنفيه|المالكيه|الحنابله|التحليل|الاموال|الخراج|البيوع|الربا|القضاه|القاضي|الاذان|الجمعه|التراويح|الوضوء|المياه|الدخان|هلال|الشهور|الاشربه|الاضحيه|الحسبه|الام|الامام والماموم|الاصول|المستصفي|الموافقات|مرشد الحيران)( )/],
  ["biography", /( )(فضائل|فضل|الاشراف|نسب|الشيوخ|بالترجمه|السلطانيه|الوفيات|النبلاء|الحفاظ|الاوائل|المصطفي|الرسول|سيد المرسلين|المواهب اللدنيه|بطل|مشهد الحسين|قبائل|الائمه|الخلفا|اعلام|الازهار في|الاعيان)( )/],
  ["travel", /( )(الجبال|الامكنه|البلاد|المغرب وارض|مراه الحرمين|الحرمين|المتحف|دليل|الافاق)( )/],
  ["history", /( )(مروج|الاخبار|اخبار|خلافه|فتح|المساله الشرقيه|المسئله الشرقيه|الملل|الدول|القرامطه|الشام|مصر|بغداد|دمشق|المدينه|مكه|بني اميه|الاندلس|التونسيه|الاثار|الحوادث|الوقائع|المقتل|مقتل|الفتن|المبتدا|البدايه)( )/],
  ["philosophy", /( )(الشفاء|الاشارات والتنبيهات|النجاه|الدهريين|المذهب المادي|وفلسفته|حي بن يقظان|العقل|الجدل|البرهان في المنطق|سر الاسرار)( )/],
  ["medicine", /( )(حفظ صحه|الصحه|الابدان|الاسعاف الاولي|الاسعافات|الترياق|الباه|البيطره|الامراض|الحميات|الاسنان|العيون في الطب)( )/],
  ["math", /( )(المقاييس|المكاييل|المناظر|الاسطرلاب|الكواكب|النجوم|الانواء|الازمنه)( )/],
  ["science", /( )(الذباب|الخيل|الابل|الجواهر|الاحجار|الطير|الحشرات|المتيورولوجيا|الجويه|المغناطيسي|النخل|الفلاحه|الصناعه|العلم الحديث)( )/],
  ["poetry", /( )(اشعار|الشوقيات|الاوديه|شاعر|الشعراء|القوافي|الاقحوان)( )/],
  ["language", /( )(الخطيب|الخطابه|اللسان|الاتباع|الحروف|محيط البستاني|الكتبه|الكتابه|اللحن|يلحن|دره الغواص|الاضداد|الفصيح|اعراب|الالفاظ|العربيه|الاملاء|الخط|المثلث|المقصور|اسماء الكتب|كشف الظنون|فهرست|الفهرست)( )/],
  ["adab", /( )(المتكسره|الغرام|العشاق|الغزلان|المخلاه|المقامه|الاداب|اداب|الذوق|السلوه|سلوه|سلوان|الظرف|البخلاء|الاذكياء|الحمقي|المحاسن|روايه|مطارحات|الصبابه|الحب|العاشقين|قصص|زيدون|نسيم الصبا|الحسناء|الهيام)( )/],
  ["society", /( )(نجاح|النجاح|تقدم|الصبيان|النصيحه|السلطان|العمال|الامه|الامم|الحريم|الموسيقي|الاسلاميه|الملوك|الوزراء|الشباب|البنات|الزوجه)( )/],
];

export function genreOf(book: { id: string; title: string; catalog_title?: string; subjects?: string[]; poet?: string }, byHand: Record<string, Genre> = {}): Genre {
  if (byHand[book.id]) return byHand[book.id];
  if (book.poet) return "poetry";
  // «العصر الحديث» in a heading is the modern age («مصر--تاريخ--العصر الحديث»), not hadith.
  const subj = (book.subjects ?? []).map(f).map((s) => s.replace(/العصر الحديث/g, "العصر المعاصر"));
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
  if (has("srh", "srt", "tbqt", "bqt", "wfyt", "trjm", "mnqb", "nsb", "styb", "sbh")) return "biography";
  if (has("rhlh", "rhlt", "mslk", "mmlk", "bldn", "jghrfy", "jghrfyh")) return "travel";
  if (has("trkh", "khbr", "ftwh") || /prol[eé]gom|annales|histoire|chronic|\bhistory\b/.test(String(book.catalog_title ?? "").toLowerCase())) return "history";
  if (has("mqmt", "db", "qsh", "qss", "hkyh", "mthl", "nwdr") || /\bnacht\b|\bnights\b|mille et une/.test(String(book.catalog_title ?? "").toLowerCase())) return "adab";
  if (has("mqlt", "mqlh")) return "encyclopedia";
  if (has("mntq", "flsfh", "hkmh")) return "philosophy";
  if (has("trbyh", "nsyt", "mdnyh", "qtsd", "sysh")) return "society";
  if (has("tbb", "tbby", "tbbyh", "tshrh", "dwyh", "dwy", "ghdhyh")) return "medicine";
  if (has("hsb", "hndsh", "jbr", "flk", "hyh")) return "math";
  if (has("zrh", "kmy")) return "science";
  if (has("qnn")) return "law";
  for (const [g, re] of BY_WORDING) if (re.test(t)) return g;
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
