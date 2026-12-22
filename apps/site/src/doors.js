// The six doors: everything about Arabic has one place under one of them, and a new branch is one more line here.
import { N, count, esc, letter } from "./kit.js";
import { WK } from "./work-names.js";

const BOOKS = ["كتاب", "كتابان", "كتب", "كتاباً", "كتاب"], many = (n, a, b, c, d, e) => count(n, a, b, c, d, e);
const kinds = (C, k) => C.W.filter((w) => w.kind === k).length, sizes = (C, k) => C.W.filter((w) => w.kind === k).reduce((a, w) => a + w.size, 0);
/** B: [name, address or "" when it has not begun, what it holds: words, or a sum from the catalogue]. */
export const DOORS = [
  { k: "quran", t: "القرآن الكريم", h: "/quran", s: "النص كما في المصحف، ومعه تفسيره وإعرابه وكلماته", hand: "بالخط الكوفي", kinds: ["irab", "books", "nuzul", "qiraa", "waqf", "tajwid", "tafsir", "wujuh"], B: [
    ["السور", "/quran#suras", "١١٤ سورة"], ["التفسير", "/quran/1?v=tafsir", "١٦ تفسيراً"], ["الإعراب", "/quran/1?v=irab", "كلمةً كلمة"], ["معاني الكلمات", "/quran/1?v=words", "من كتب الغريب"], ["أسباب النزول", "/quran/93/1#nuzul", "من كتاب الواحدي"], ["القراءات", "/topics/qiraa", "من قرأ وكيف قرأ"], ["التجويد", "/topics/tajwid", "أحكامه بأمثلتها"], ["الوقف والابتداء", "/topics/waqf", "أين يقف القارئ"]] },
  { k: "hadith", t: "الحديث", h: "/hadith", s: "المتن والسند، ومن رواه، ومن شرحه", hand: "بخط النسخ", kinds: ["isnad", "said", "takhrij", "nihaya"], B: [
    ["كتب الحديث", "/hadith#books", (C) => many(sizes(C, "hadith"), "رواية", "روايتان", "روايات", "رواية")], ["الأسانيد", "/hadith/bukhari/1#sanad", "راوياً راوياً"], ["الرواة", "/narrators", "من تقريب التهذيب"], ["الشروح", "/hadith/bukhari/1", "وفوائد الحديث"], ["غريب الحديث", "/hadith/bukhari/1", "من كتب الغريب"], ["السيرة النبوية", ""]] },
  { k: "poetry", t: "الشعر", h: "/poetry", s: "من الجاهلية إلى عصر النهضة، بوزنه وشرحه", hand: "بخط النستعليق", kinds: ["meter", "purpose", "occasion", "sharh", "wit", "lost", "sariqa", "riddle"], B: [
    ["الدواوين", "/poetry#diwans", (C) => many(kinds(C, "diwan"), "ديوان", "ديوانان", "دواوين", "ديواناً", "ديوان")], ["الشعراء", "/poetry#ages", "بعصورهم"], ["البحور", "/meters", "١٦ بحراً"], ["شروح الشعر", "/poetry/mutanabbi-diwan/123", "بيتاً بيتاً"], ["الألغاز", "/topics/riddle", "وحلّها"], ["الموشحات والزجل", ""]] },
  { k: "books", t: "الكتب", h: "/books", s: "كتب التراث، وما طُبع منها قديماً، وما يُترجم إلى العربية", hand: "بخط أهل كانو في نيجيريا", kinds: ["translate", "compare", "terms", "scan", "harakat", "titlepage", "author", "record", "place", "difev", "source", "third", "citation", "structure", "gist", "verse", "saj", "quotedby", "proverb", "pacross", "letter", "saying", "works", "kutub", "maxim", "fiqh", "drug", "mathal", "tale", "awail", "hand", "colophon"], B: [
    ["كتب التراث", "/library?k=book", (C) => many(kinds(C, "book"), ...BOOKS)], ["المطبوعات القديمة", "/scans", (C) => many(kinds(C, "scan"), ...BOOKS)], ["كتب تُترجم", "/translations", (C, x) => (x?.shelf ? many(x.shelf, ...BOOKS) : "من كل لغة")], ["الأمثال", "/proverbs", (C) => many(sizes(C, "proverbs"), "مثل", "مثلان", "أمثال", "مثلاً", "مثل")], ["الصحف والمجلات", "/library?h=press", (C) => many(C.W.filter((w) => w.press).length, "عنوان", "عنوانان", "عناوين", "عنواناً", "عنوان")], ["كتب الأدب والقصص", "/library?h=adab", "ومقاماته"], ["الخطب والرسائل", "/topics/letter", "من قالها ولمن"], ["الحكايات", "/topics/tale", "من كتب الأدب والتاريخ"], ["المخطوطات", "/topics/hand", "خطوطها ومن نسخها"], ["كتب الأطفال", ""]] },
  { k: "lang", t: "اللغة", h: "/language", s: "الكلمة ومعناها وأصلها، وعلوم العربية كلها", hand: "بالخط الكوفي الحديث", kinds: ["gloss", "lemma", "rhetoric", "dictionary", "sense", "morph", "evidence", "first", "spell", "oss", "lahn", "dialect", "loan", "dabt", "plural", "derive", "naming", "farq", "term", "nahw", "khatt", "creature", "opposite", "wazn", "gender", "taadi", "measure", "coined", "star", "amiya"], B: [
    ["المعاجم", "/dictionaries", (C) => many(kinds(C, "dictionary"), "معجم", "معجمان", "معاجم", "معجماً", "معجم")], ["الجذور", "/word/%D8%B5%D8%A8%D8%B1", "كلمة وما اشتُق منها"], ["النحو والإعراب", "/quran/1?v=irab", "بالأمثلة"], ["العروض", "/meters", "أوزان الشعر"], ["كتب اللغة", "/library?h=language", "في النحو والصرف والبلاغة"], ["الإملاء", "/use#apps", "المدقق الإملائي"], ["التشكيل", "/use/vowels", "برامجه مقارنةً"], ["اللهجات", "/topics/dialect", "لغات القبائل والبلدان"], ["العامية", "/topics/amiya", "أصول كلماتها"], ["الخط العربي", "/topics/khatt", "حروفه وأقلامه"], ["المصطلحات الحديثة", "/topics/coined", "وأصلها الأجنبي"]] },
  { k: "people", t: "الناس والأماكن", h: "/authors", s: "من قال ومن روى ومن ألّف، ومتى عاش وأين", hand: "بخط الرقعة", kinds: ["names", "bio", "wd", "across", "rijal", "person", "nasab", "event", "town", "distance", "building"], B: [
    ["المؤلفون", "/authors#list", (C) => many(new Set(C.W.map((w) => w.who).filter(Boolean)).size, "مؤلف", "مؤلفان", "مؤلفين", "مؤلفاً", "مؤلف")], ["الشعراء", "/poetry#ages", "بدواوينهم"], ["الرواة", "/narrators", (C) => many(C.byId.get("bio/taqrib")?.size ?? 0, "راوٍ", "راويان", "رواة", "راوياً", "راوٍ")], ["القرون", "/authors#centuries", "أربعة عشر قرناً"], ["التراجم", "/topics/person", "المولد والوفاة واللقب"], ["الأنساب", "/topics/nasab", "من ولد من"], ["الأماكن", "/topics/town", "مدن وقرى وجبال"], ["أحداث السنين", "/topics/event", "سنةً بعد سنة"]] },
];
export const DOOR = Object.fromEntries(DOORS.map((d) => [d.k, d]));
/** The letter of a door on its colour. */
export const lt = (k) => `<span class="lt d-${k}">${letter(k)}</span>`;
/** The door a kind of text or work stands behind. */
const OF = { quran: "quran", hadith: "hadith", narrators: "people", diwan: "poetry", poem: "poetry", prose: "books", dict: "lang", dictionary: "lang", book: "books", scan: "books", proverb: "books", proverbs: "books", tr: "books" };
export const doorOf = (k) => OF[k] ?? DOORS.find((d) => d.kinds.includes(k))?.k ?? "books";
/** The branches of a door: those with something in them are links, and those not begun keep their place. */
export const branches = (d, C, x) => `<div class="brs">${d.B.map(([t, h, s]) => (h ? `<a href="${h}"><b>${t}</b><span>${typeof s === "function" ? s(C, x) : s}</span></a>` : `<span class="nyet"><i class="dt o" aria-hidden="true"></i><b>${t}</b></span>`)).join("")}</div>`;
/** The kinds of work under a door that have a name. */
export const jobsOf = (d) => d.kinds.filter((k) => WK[k]);
/** The head of a door's page, and of the pages that stand in its colour. o: { crumbs, title, say, more, cls, small } */
export const doorHead = (k, o) => `<header class="dh d-${k}${o.cls ? " " + o.cls : ""}"><div class="wrap">${letter(k)}${o.crumbs ?? ""}<h1${String(o.title).length > 34 ? ' class="lg"' : ""}>${o.title}</h1>${o.say ? `<p>${o.say}</p>` : ""}${o.more ?? ""}</div></header>`;
export { N, esc };
