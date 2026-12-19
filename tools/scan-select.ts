// Chooses which harvested scans (data/scans/harvest.json) join the site, by the site's rules (CHARTER.md):
//   1. Religious works only from the Sunni tradition: scripture, liturgy and doctrine of other faiths and schools
//      are left out; literature, history, language and science stay whoever wrote them.
//   2. Every author died by 1375 AH. archive.org names the author without dates, so the death year comes from
//      Wikidata (tools/scan-authors.ts): a book is kept when every human Wikidata finds under the author's name who
//      could have written it (born before the printing) died by 1375 AH. If one of them died later, or none has a
//      known death year, the book is held, not taken. A book printed by 1885 needs no check: its author would have
//      lived past 90 to die after 1375. data/scans/authors-checked.json settles a name by hand: the Wikidata item
//      the book's own content shows is its author.
//   3. One copy of a book: copies with the same title, author, year and press and the same number of pages
//      (within 3%) are one book scanned twice; the first is kept.
//   4. A print after PD_YEAR (1930 in 2026): everyone with rights in it died by 1364 AH (lateRule).
// Writes data/scans/items.json (the books already there, then the new ones) and data/scans/left-out.json (each
// book not taken, with the reason).
//   node tools/scan-select.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { institution, type Candidate } from "./scan-authors.ts";
import { headingDeath, PD_YEAR, ahEndCe } from "./scan-harvest.ts";
import { genreOf, genresByHand } from "./scan-genre.ts";
import { mostlyArabic } from "./scan-mixed.ts";

const ceToAh = (ce: number) => Math.round((ce - 622) * (365.2425 / 354.367));
const LAST_AH = 1375, NO_CHECK_BY = 1885, LATE_LAST_AH = 1364, CLASSICAL_BEFORE_AH = 1300;

/** Scripture, liturgy, sermons and doctrine outside the Sunni tradition, and tracts that defame a people. */
export const OTHER_RELIGION = /العهد الجديد|العهد القديم|الكتاب المقدس|الانجيل المقدس|الإنجيل المقدس|إنجيل سيدنا|انجيل سيدنا|سفر المزامير|التوراة السامرية|ترجمة التوراة|القداس|تاريخ الكنيسة|رسالة لاهوتية|سياحة المسيحى|سياحة المسيحي|امجاد مريم|أمجاد مريم|المجامع المارونية|تاريخ الاصلاح على ما اخترعه|البهائية|وسائل الشيعة|العظات الذهبية|^مواعظ$|مقالة فى الاسلام|مقالة في الإسلام|الذبائح التلمودية|حكماء صهيون|الآداب الماسونية|الاداب الماسونية/;
export const OTHER_SCHOOL_AUTHOR = /ابن المطهر الحلي|المحقق الحلي|الحر العاملي|الكلين[يى]|المجلس[يى]|ابن بابويه|الشهيد الثاني|كاشف الغطاء|البلاغ[يى]، محمد جواد|الخوانسار[يى]/;
/** Works read as literature but held in Shia scripture: left out too (the owner's decision, 2026-11-30). */
export const SHIA_SCRIPTURE = /نهج البلاغة|امالى السيد المرتضى|أمالي السيد المرتضى|امالي السيد المرتضى/;

const fold = (s: string) => String(s ?? "").replace(/[‎‏"«»\[\]().]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/^كتاب\s+/, "").replace(/\s+/g, " ").trim();

/** Given names so common that a name made of them alone («حسن، إبراهيم», «محمد عمر») points to no one person. */
const COMMON = new Set("محمد احمد أحمد علي على حسن حسين ابراهيم إبراهيم اسماعيل إسماعيل يحيى محمود سيد السيد مصطفى عثمان عمر يوسف خليل كامل فريد نجيب رشيد كمال فكري فكرى توفيق عطيه عطية حنا مرقص دياب ذاكر زكي زكى ذكي ذكى امين أمين صالح سليم شفيق صابر شكري شكرى منصور ادريس إدريس فوزي فوزى عبد العزيز الحميد الرحمن السلام الجواد الله محمدي".split(" "));
export function tooCommon(creator: string): boolean {
  const words = creator.replace(/[‎‏"«»\[\]().،,]/g, " ").split(/\s+/).filter(Boolean);
  return words.length > 0 && words.length <= 3 && words.every((w) => COMMON.has(w));
}

/**
 * The title shown on the site, in Arabic. archive.org often adds the editor's European title («… = Book of
 * religions») or gives only that; a magazine issue is catalogued in English («Al Muqtataf issue-60 Year-1922»).
 * The Arabic part is kept, a magazine gets its Arabic name, and data/scans/titles.json names the rest.
 */
export function arabicTitle(id: string, title: string, names: Record<string, string> = {}): string {
  const ar = (s: string) => s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  if (names[id]) return names[id];
  const m = /^Al (Muqtataf|Muqtabas) issue-(\d+)(?:-(\d))?.*?Year-(\d{4})/i.exec(title);
  if (m) return ar(`${m[1].toLowerCase() === "muqtataf" ? "المقتطف" : "المقتبس"}، المجلد ${m[2]}${m[3] ? `، الجزء ${m[3]}` : ""}، سنة ${m[4]}`);
  let t = title.split(/\s=\s/)[0];
  if (!/[ء-ي]/.test(t)) t = title;
  t = t.replace(/\s+merged$/i, "").replace(/[A-Za-zÀ-ÿ'’`][A-Za-zÀ-ÿ'’`\-.,;:()\d\s]*/g, " ").replace(/\s+/g, " ").trim().replace(/[\s\u200e\u200f؛،,;:\/\-–]+$/, "").trim();
  return /[ء-ي]/.test(t) ? t : title;
}

export interface Verdict { take: boolean; reason: string; died?: number; qid?: string }

/** The author rule for one book. */
export function authorRule(book: { author: string; year: string }, found: Candidate[][] | undefined, checked: Record<string, { qid: string; died_ce: number; rights?: string }>): Verdict {
  const y = Number(book.year);
  if (checked[book.author]) {
    const c = checked[book.author], d = ceToAh(c.died_ce);
    if (d > LAST_AH) return { take: false, reason: `author died ${d} AH` };
    // The death year and the item are shown as the author's: not when they are the translator's or the editor's (`rights`), nor before the Hijra.
    return { take: true, reason: "checked by hand", ...(c.rights || d <= 0 ? {} : { died: d }), ...(c.rights || !c.qid ? {} : { qid: c.qid }) };
  }
  if (y <= NO_CHECK_BY) return { take: true, reason: `printed ${y}` };
  if (institution(book.author)) return { take: false, reason: "no author named (a press or a body)" };
  if (!found?.length) return { take: false, reason: "author's death year not found" };
  if (tooCommon(book.author)) return { take: false, reason: "name too common to tell who wrote it" };
  let died = 0, qid: string | undefined, unsure = false;
  for (const people of found) {
    // Who could have written it: born at least ten years before the printing, or (birth unknown) died within
    // ninety years of it. Someone with no dates at all says nothing.
    const could = people.filter((c) => (c.born !== null ? c.born <= y - 10 : c.died !== null && c.died - y <= 90));
    const later = could.find((c) => (c.died !== null && ceToAh(c.died) > LAST_AH) || (c.died === null && c.born !== null && c.born >= 1850));
    if (later) return { take: false, reason: `a person of this name on Wikidata (${later.qid}, ${later.label}) ${later.died ? "died " + ceToAh(later.died) + " AH" : "has no death year"}` };
    const dead = could.filter((c) => c.died !== null);
    if (!dead.length) return { take: false, reason: "author's death year not found" };
    // The death year is shown only when the people found agree on it (one person, or namesakes of one age):
    // otherwise the book is still taken, since all of them died by 1375, but no year is claimed.
    const ds = dead.map((c) => ceToAh(c.died!)), d = Math.max(...ds);
    if (d - Math.min(...ds) > 3) unsure = true;
    else if (d > died) { died = d; qid = dead.length === 1 ? dead[0].qid : undefined; }
  }
  return unsure ? { take: true, reason: "Wikidata (namesakes all died by 1375)" } : { take: true, reason: "Wikidata", died, qid };
}

// ---- The library scans (Toronto, McGill, Columbia, BULAC…): their catalogue records say more than the
// Bibliotheca Alexandrina's, in Latin letters.

/**
 * Library subject headings (LC, BnF) of the scripture, liturgy, preaching and doctrine of other faiths and schools.
 * Only works OF them: a Sunni refutation («Islam -- Relations -- Christianity», «Shiites -- Controversial
 * literature») or a history (of the Druze, of Freemasonry) stays, like every history.
 */
const OTHER_RELIGION_SUBJECT = /^Bible\b|^Bibles\b|Church history|Christian heresies|^Christianity -- (Prayers|Doctrines)|^Christians -- Prayers|Prayer -- Christianity|^Maronites|^Melchites|Ahmadiyya|Liturg|Catholic Church|Maronite Church|Coptic Church|Orthodox Eastern Church|Eastern churches|Christian literature|Christian life|Christian saints|Hymns|Catechisms|^Sermons, (Arabic|Syriac)|^Sermons -- Catholic|Theology, Doctrinal|Jesus Christ|Psalters|Mass\b|Sh[iī][ʻʿ']?ah -- Doctrines|Shiites -- Doctrines|Imamites|Ismailites -- Doctrines|Ism[aā][ʻʿ']?[iī]l[iī]s -- Doctrines|Bahai Faith|Babism|Druzes? -- Doctrines|Talmud|Judaism -- (Liturgy|Doctrines)|Jewish (theology|philosophy|religious)|Samaritans -- Religion|Église catholique|Liturgie|Chiisme -- Doctrines/i;
const PERSIAN_TURKISH = /-(?:i|yi|[ʼ'’]i) [a-zʻʿʼ'āīū]|\bül-|ü['’]r-|\bve\b|n[aā]m[ae]h\b|ı|[ۀپچگژ]/i;
const EUROPEAN_TITLE = /(^|[\s(,;:])(the|of|and|met|van|uit|een|les|des|du|et|la|le|und|der|die|das|von|aus|mit|über|nach|traité|histoire|cum|ex|quae|sive|in|on|for|zur|zum|ein|eine|de)(?=$|[\s),;:.])/i;
/** Latin catalogue titles that are scripture or liturgy of another faith. */
const OTHER_RELIGION_LATIN = /^(Kit[aā]b )?(al-)?(Kit[aā]b al-muqaddas|Inj[iī]l|[ʻʿ']?ahd al-(jad[iī]d|qad[iī]m)|Maz[aā]m[iī]r|Asf[aā]r M[uū]s[aá])|psalter|catechism|\bbible\b|\bliturg|\bevangeli|christian (doctrine|prayer)|prayers for christians|[ʻʿ']?ahd al-jad[iī]d/i;
const OTHER_SCHOOL_LATIN = /Kulayn|Majlis[iī],|[ḤH]ill[iī],|Ibn B[aā]bawayh|Fay[dḍ] al-K[aā]sh|al-Muf[iī]d|Murta[dḍ][aáā], al-Shar[iī]f|Shar[iī]f al-Murta|[ʻʿ']?[ĀA]mil[iī],|Khumayn|[ṬT]abris[iī]|[ṬT][uū]s[iī], Mu[hḥ]ammad ibn al-[ḤH]asan|Ibn Shahr[aā]sh|A[tṭ]+a?fayyish|Am[ae]d, Ghul[aā]m|A[tṭ]fiy[aā]sh|Ibn [ṬT]?[aā]?w[uū]s,|Ibn ws, Ra/i;
// Many library scans carry no subject headings, so the Arabic title tells: a church, its clergy, saints, liturgy or
// scripture (folded spelling: ه for ة, ي for ى, bare alif).
const OTHER_RELIGION_TITLE = /الكنيسه|الكنائس|كنيسه|الكهنوت|القديس|قديسين|(^| )مار |الموارنه|المارونيه|الملكيين|الكاثوليك|الارثوذكس|اساقفه|الاسقف|البطريرك|بطريركي|الحبر الاعظم|الورديه|الليترجي|ليترجي|القداس|الانجيل|العهد الجديد|العهد القديم|المسيح|الحرب الروحيه|الرهبان|الرهبنه|اليسوعيين|التعليم المسيحي|التوراه|المزامير/;
// Jewish and Christian authors of religious works, by their catalogue heading; and a Jesuit's sermons.
const OTHER_RELIGION_AUTHOR = /Saadia|Sa[ʻʿ']?adyah|Caspi, Joseph|Japheth ben|Maimonides|Bar[- ]Hebraeus|اليسوعي|الباتري/;
// A Muslim's reply to Christians or missionaries («الجواب الصحيح لمن بدل دين المسيح») is not their religious work.
const REPLY_TO_OTHERS = /الرد علي|رد علي|تخجيل|بدل دين|المبشرين|اظهار الحق/;
export function otherReligion(b: { title: string; catalog_title?: string; subjects?: string[]; creators?: string[]; author?: string; source?: string }): boolean {
  const f = (s: string) => s.replace(/[ً-ْ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  if ((b.subjects ?? []).some((s) => OTHER_RELIGION_SUBJECT.test(f(s))) || OTHER_RELIGION_LATIN.test(b.catalog_title ?? "") || (b.creators ?? []).some((c) => OTHER_SCHOOL_LATIN.test(c.normalize("NFC")))) return true;
  // The title and author rules are for the library scans, many without subject headings (the Bibliotheca
  // Alexandrina's have them, and its author field can be a press: «مطبعة الآباء اليسوعيين»).
  if (!b.source || b.source === "bibalex" || REPLY_TO_OTHERS.test(f(b.title))) return false;
  return OTHER_RELIGION_TITLE.test(f(b.title)) || [b.author ?? "", ...(b.creators ?? [])].some((c) => !/مطبع/.test(c) && OTHER_RELIGION_AUTHOR.test(c));
}

/** A manuscript (or a calligraphy sheet) among the library scans: the site takes printed books. */
export const manuscript = (b: { id: string; title: string; catalog_title?: string; subjects?: string[]; collections?: string[] }) =>
  /^MS\.|[_-]MS|calligraphy/i.test(b.id) || [...(b.subjects ?? []), ...(b.collections ?? []), b.catalog_title ?? "", b.title].some((s) => /manuscript|manuscrit|مخطوط|calligraph/i.test(s));

const LANGS: Record<string, string> = { lat: "Latin", fre: "French", eng: "English", ger: "German", per: "Persian", tur: "Turkish", ota: "Ottoman Turkish", urd: "Urdu", syc: "Syriac", syr: "Syriac", heb: "Hebrew", ita: "Italian", spa: "Spanish", dut: "Dutch", dan: "Danish", rus: "Russian", gre: "Greek", grc: "Greek", swe: "Swedish", mal: "Malayalam", guj: "Gujarati", hin: "Hindi", ber: "Berber", mul: "several languages", und: "an undetermined language" };

/**
 * The people who may be an author (tools/scan-authors.ts): everyone Wikidata finds under the name, and for a single
 * author the Library of Congress headings of that name, with their dates. All of them who could have written the
 * book count. Wikidata's stricter `namesakes` are not used: a longer name can be the same man («صبرى، محمد» is
 * «محمد صبري السوربوني», who died 1398 AH), so only more people may be added, never fewer.
 */
function whoBears(a: { candidates: Candidate[][]; namesakes?: Candidate[][]; lc?: Candidate[] } | undefined): Candidate[][] | undefined {
  if (!a) return undefined;
  const parts = a.candidates;
  return a.lc?.length && parts.length === 1 ? [[...parts[0], ...a.lc]] : parts;
}

/** A creator that is a press, a government office or a body, in Latin letters. */
const bodyLatin = (c: string) => /ma[tṭ]ba[ʻʿ']?a|\bpress\b|printing|society|ministry|government|\bEgypt\.|library|committee|jam[ʻʿ']?[iī]yah|wiz[aā]rat|ni[zẓ][aā]rat|universit|d[aā]r al-|\bcouncil\b|Imprimerie|Librairie/i.test(c);

/**
 * The author rule for a library scan. Its catalogue heading gives each person's dates as the library's authority
 * record has them («Muṣṭafá Kāmil, 1874-1908»): every person named must have died by 1375 AH. A person the heading
 * gives no death year for is looked up on Wikidata by the Arabic name the record gives (as for the Bibliotheca
 * Alexandrina's books), or settled by hand in authors-checked.json; a book printed by 1885 needs no check.
 */
export function libraryAuthorRule(b: any, found: { candidates: Candidate[][]; namesakes?: Candidate[][]; lc?: Candidate[] } | undefined, checked: Record<string, { qid: string; died_ce: number; rights?: string }>): Verdict {
  const y = Number(b.year);
  if (checked[b.author]) return authorRule(b, undefined, checked);
  // A heading in Arabic letters beside one in Latin letters is the same person's parallel form («فيروزابادي: محمد ابن يعقوب.»).
  const latin = (b.creators ?? []).some((c: string) => /[A-Za-z]/.test(c));
  const people = (b.creators ?? []).filter((c: string) => !bodyLatin(c) && !institution(c) && !/^(anonymous|unknown|anon\.?)$/i.test(c.trim()) && (!latin || /[A-Za-z]/.test(c)));
  const deaths = people.map((c: string) => headingDeath(c));
  const late = deaths.find((d: number | null) => d !== null && ceToAh(d) > LAST_AH);
  if (late) return { take: false, reason: `author died ${ceToAh(late)} AH (catalogue heading)` };
  const died = deaths[0] ? ceToAh(deaths[0]) : undefined;
  if (y <= NO_CHECK_BY) return { take: true, reason: `printed ${y}`, ...(died ? { died } : {}) };
  if (!people.length) return { take: false, reason: "no author named (a press or a body)" };
  if (deaths.every((d: number | null) => d !== null)) return { take: true, reason: "catalogue heading", died };
  if (people.length === 1 && /[؀-ۿ]/.test(b.author)) return authorRule(b, whoBears(found), checked);
  return { take: false, reason: "author's death year not found" };
}

/** The last print year taken without the author's death year (the owner's decision, 2026-12-19). */
export const OLD_PRINT = 1900;
/** Shelves where the tradition of the work has to be known: a book there needs an author known to be Sunni. */
const FAITH = new Set(["quran", "hadith", "fiqh", "creed"]);
/** Charms, letter magic and divination: no shelf of the library holds them. */
const CHARMS = /الاوفاق|السيميا|الجفر|الزايرج|طلسم|طلاسم|الرمل(?=$| )|علم الحرف|استخراج الفال|تسخير الجن/;
/**
 * A print dated to 1900 whose author's death year is not known. It has been out of copyright in the US since long
 * ago (95 years from printing), so it is taken, but not when it is a religious work, or may be one (no shelf found
 * for it): its author is not known, so neither is its tradition.
 */
export function oldPrintRule(b: { title: string; year: string; ah?: string; date?: string }, v: Verdict, genre: string | null | undefined): Verdict {
  if (!/^(author's death year not found|no author named|name too common)/.test(v.reason) || !(Number(b.year) >= 1700 && Number(b.year) <= OLD_PRINT)) return v;
  // «1900?» is the cataloguer's guess for an undated book; with a Hijri year beside it, it is read from the book.
  if (/\d\?/.test(b.date ?? "") && !/\b1[23]\d\d\b/.test(b.date ?? "")) return { take: false, reason: `${v.reason}; its date is a guess («${b.date}»)` };
  // A library writes 1900 for a book of the twentieth century with no date («19--»): without its Hijri year it is no date.
  if (Number(b.year) === OLD_PRINT && !b.ah && !/\b1[23]\d\d\b/.test(b.date ?? "")) return { take: false, reason: `${v.reason}; «1900» stands for a book without a date` };
  const t = b.title.replace(/[ً-ْ]/g, "").replace(/[أإآ]/g, "ا");
  if (CHARMS.test(t)) return { take: false, reason: "charms and letter magic" };
  if (!genre || genre === "other") return { take: false, reason: `${v.reason}; printed by ${OLD_PRINT}, but its subject is not known, so it may be a religious work of an unknown author` };
  if (FAITH.has(genre)) return { take: false, reason: `${v.reason}; printed by ${OLD_PRINT}, but a religious work is taken only of an author known to be Sunni` };
  return { take: true, reason: `printed by ${OLD_PRINT}; ${v.reason}` };
}

/**
 * A print of 1901 to PD_YEAR with no person named as its author: a journal, a law, a report, a catalogue, a folk
 * tale. Its term runs from its printing, not from a death. Each is taken by hand (data/scans/bodies-checked.json,
 * by its id), since a title alone does not tell a religious work of an unknown author from the others.
 */
export function bodyRule(b: { id: string; year: string }, v: Verdict, bodies: Record<string, string>): Verdict {
  if (v.take || !bodies[b.id] || !(Number(b.year) > OLD_PRINT && Number(b.year) <= PD_YEAR)) return v;
  return { take: true, reason: `no person named as its author, printed by ${PD_YEAR}: ${bodies[b.id]}` };
}

/** A catalogue with no author named puts the printer in its place, or «د.ن» (no publisher): neither wrote the book. */
export const printerAsAuthor = (a: string) => /^\[?(ال)?مطبعة? |^\[?د\. ?ن|^\[?المكتبة ال|^شركة |^(E\. ?J\. )?Brill|^Anonymous/i.test(a.trim());

/** A print after PD_YEAR (1930 in 2026): still under copyright in the US unless its rights ran out at home before 1996. */
export function printedLate(b: { year: string; ah?: string }): boolean {
  return b.ah ? ahEndCe(Number(b.ah)) > PD_YEAR + 1 : Number(b.year) > PD_YEAR;
}

/** Foreign authors whose books are Arabic translations (the translator is not named): Butler, Le Bon, Arnold, Crabitès, Mez, Zweig, Gorky, Ameer Ali, Nöldeke. */
const TRANSLATED = /بتلر|لوبون|كرابيتيس|متز، آدم|زفايج|جوركى|غوركي|على، سيد امير|علي، سيد أمير|نولدكه|Arnold, Thomas|Butler, Alfred|Le Bon|Crabit|Mez, Adam|Zweig|Gorky|Gorkii|Ameer Ali|N[oö]ldeke/;
/**
 * The rule for a print after PD_YEAR, on top of the author rule: everyone who holds rights in it died by 1364 AH
 * (1945). Such a book is free under life + 70 years everywhere, and in the US too: the Arab countries' laws gave
 * life + 50, so its rights had run out at home before 1996 and the US did not restore them. The rights holders are
 * the author and, for an author of the past (died before 1300 AH), the editor or translator of the edition: archive.org's
 * Bibliotheca Alexandrina records never name them, so those books are held; a library record that names them with
 * their dates can pass.
 */
export function lateRule(b: { source?: string; creators?: string[]; author?: string; title?: string; year?: string }, v: Verdict): Verdict {
  if (!v.take) return v;
  const after = `printed after ${PD_YEAR}`;
  if (!v.died) return { take: false, reason: `${after}: the author's death year is not certain` };
  if (v.died > LATE_LAST_AH) return { take: false, reason: `${after}, and the author died ${v.died} AH: such a print is taken only when everyone with rights in it died by ${LATE_LAST_AH} AH (1945)` };
  const latin = (b.creators ?? []).some((c) => /[A-Za-z]/.test(c));
  const others = (b.creators ?? []).slice(1).filter((c) => !bodyLatin(c) && !institution(c) && (!latin || /[A-Za-z]/.test(c)));
  const deaths = others.map((c) => headingDeath(c));
  if (deaths.some((d) => d === null || ceToAh(d) > LATE_LAST_AH)) return { take: false, reason: `${after}: an editor or translator named in the catalogue died after ${LATE_LAST_AH} AH or has no dates` };
  // The editor must be a modern person: other authors of the past named beside the author (a commentary, a work bound
  // in: ACO's records of Majma' al-Zawa'id name Ibn Hajar and al-'Iraqi) are not the edition's editor.
  const modern = deaths.filter((d) => d !== null && ceToAh(d) >= CLASSICAL_BEFORE_AH);
  if (v.died < CLASSICAL_BEFORE_AH && !modern.length) return { take: false, reason: `${after}, of an author of the past: the edition's editor is not named, and may hold rights in it` };
  // A work written in another language: its Arabic translator holds rights in the translation, and is not named.
  if (TRANSLATED.test(`${b.author ?? ""} ${(b.creators ?? []).join(" ")}`) || /تعريب|ترجمة|ترجمه|نقله الى العربيه|نقله إلى العربية|للمستشرق/.test(b.title ?? ""))
    return { take: false, reason: `${after}: a translation, whose translator is not named and may hold rights in it` };
  // Printed more than 40 years after a modern author's death: the death year may be a namesake's (Ahmed Vefik, who
  // died in 1891, did not write on the League of Nations in 1937), or an editor not named prepared the book.
  if (v.died >= CLASSICAL_BEFORE_AH && Number(b.year) - ahEndCe(v.died) > 40) return { take: false, reason: `${after}, more than 40 years after the author's death (${v.died} AH): the death year may be a namesake's, or an editor not named prepared it` };
  return { ...v, reason: v.reason + `; ${after}, everyone with rights in it died by ${LATE_LAST_AH} AH` };
}

/** Keys that find one printing in two libraries: the Arabic title's first three words with the year, or the Latin catalogue title's. */
function printKeys(b: { title: string; catalog_title?: string; year: string }): string[] {
  const keys: string[] = [];
  const ar = fold(b.title).replace(/[^ء-ي ]/g, " ").replace(/(^| )(ال)?(كتاب|الجزء|جزء|المجلد) /g, " ").split(/\s+/).filter(Boolean);
  if (ar.length >= 2) keys.push("ar|" + ar.slice(0, 3).join(" ") + "|" + b.year);
  const lat = String(b.catalog_title ?? "").normalize("NFD").replace(/[^a-z ]/gi, "").toLowerCase().split(/\s+/).filter((w) => w.length > 1 && !/^(kitab|al|wa|fi|ila|min)$/.test(w));
  if (lat.length >= 2) keys.push("la|" + lat.slice(0, 4).join(" ") + "|" + b.year);
  return keys;
}

if (import.meta.main) {
  const harvest = JSON.parse(readFileSync("data/scans/harvest.json", "utf8")).books as any[];
  const found = JSON.parse(readFileSync("data/scans/authors.json", "utf8")).authors as Record<string, { candidates: Candidate[][]; namesakes?: Candidate[][]; lc?: Candidate[] }>;
  const checked = existsSync("data/scans/authors-checked.json") ? JSON.parse(readFileSync("data/scans/authors-checked.json", "utf8")).authors : {};
  // Prints catalogued with a second language, measured in three places (tools/scan-mixed.ts): one that is mostly Arabic is taken.
  const mixedSamples = existsSync("data/scans/mixed.json") ? JSON.parse(readFileSync("data/scans/mixed.json", "utf8")).books : {};
  const bodies = existsSync("data/scans/bodies-checked.json") ? JSON.parse(readFileSync("data/scans/bodies-checked.json", "utf8")).books as Record<string, string> : {};
  const seen = existsSync("data/scans/copies.json") ? JSON.parse(readFileSync("data/scans/copies.json", "utf8")).copies as Record<string, { copy_of: string }> : {};
  const heldOut = existsSync("data/scans/held-out.json") ? JSON.parse(readFileSync("data/scans/held-out.json", "utf8")).books as Record<string, string> : {};
  const names = existsSync("data/scans/titles.json") ? JSON.parse(readFileSync("data/scans/titles.json", "utf8")).titles as Record<string, string> : {};
  // The author in Arabic where the catalogue writes it in Latin letters only (same file, read from the title page or the romanization).
  const authorsAr = existsSync("data/scans/titles.json") ? (JSON.parse(readFileSync("data/scans/titles.json", "utf8")).authors ?? {}) as Record<string, string> : {};
  // The year of a volume where the catalogue gives the whole set the year it began (al-Manar), read from its own pages.
  const years = existsSync("data/scans/titles.json") ? (JSON.parse(readFileSync("data/scans/titles.json", "utf8")).years ?? {}) as Record<string, string> : {};
  const current = JSON.parse(readFileSync("data/scans/items.json", "utf8"));
  const have = new Set((current.items as any[]).map((x) => x.id));
  const hand = genresByHand();
  const left: { id: string; title: string; author: string; year: string; reason: string }[] = [];
  const out = (b: any, reason: string) => left.push({ id: b.id, title: b.title, author: b.author, year: b.year, reason });
  const lang = existsSync("data/scans/lang.json") ? JSON.parse(readFileSync("data/scans/lang.json", "utf8")).books as Record<string, { verdict: string } | null> : {};
  const taken: any[] = [], copies = new Map<string, any[]>(), unsampled: string[] = [];
  // One copy across libraries: the same title (its first three words), the same year and the same number of pages
  // (within 4%) in two collections is one printing scanned twice. The books already taken come first.
  const prints = new Map<string, any[]>();
  const addPrint = (b: any) => { for (const k of printKeys(b)) prints.set(k, [...(prints.get(k) ?? []), b]); };
  // The books already taken count as the first copy of their printing, so a rerun does not take a second copy.
  const harvested = new Map(harvest.map((b) => [b.id, b]));
  for (const it of current.items as any[]) addPrint({ ...harvested.get(it.id), ...it });
  for (const it of current.items as any[]) {
    const b = harvested.get(it.id);
    if (!b) continue;
    const k = [fold(b.title), fold(b.author), b.year, fold(b.press)].join("|");
    copies.set(k, [...(copies.get(k) ?? []), b]);
  }
  for (const b of harvest) {
    if (have.has(b.id)) continue;
    const lib = b.source && b.source !== "bibalex";
    if (lib && manuscript(b)) { out(b, "a manuscript, not a print"); continue; }
    // «no linguistic content» and «not applicable» (ACO's second language field when empty) name no other language.
    const arabicOrNone = /^(ara|arabic|zxx|no linguistic content|not applicable)$/;
    const mixed = mostlyArabic(mixedSamples[b.id]);
    if (lib && !mixed && b.languages?.some((l: string) => !arabicOrNone.test(l))) { out(b, `catalogued as Arabic and ${b.languages.filter((l: string) => !arabicOrNone.test(l)).map((l: string) => LANGS[l] ?? l).join(", ")}: not wholly Arabic`); continue; }
    if (OTHER_RELIGION.test(b.title) || OTHER_SCHOOL_AUTHOR.test(b.author) || otherReligion(b)) { out(b, "religious work outside the Sunni tradition"); continue; }
    if (SHIA_SCRIPTURE.test(b.title) || /nahj al-bal[aā]gh/i.test(b.catalog_title ?? "")) { out(b, "held in Shia scripture, though read as literature (left out by the owner's decision)"); continue; }
    const twinPrint = printKeys(b).flatMap((k) => prints.get(k) ?? []).find((x) => x.id !== b.id && Math.abs(x.pages - b.pages) <= Math.max(4, 0.04 * x.pages) && (x.source ?? "bibalex") !== (b.source ?? "bibalex"));
    if (twinPrint) { out(b, `a second copy of ${twinPrint.id} (another library's scan of the same printing)`); continue; }
    const key = [fold(b.title), fold(b.author), b.year, fold(b.press)].join("|");
    // A copy checked by eye still counts as a copy of the book, so a further scan of it is found as one too.
    if (seen[b.id]) { out(b, `a second copy of ${seen[b.id].copy_of} (checked by eye)`); copies.set(key, [...(copies.get(key) ?? []), b]); continue; }
    if (heldOut[b.id]) { out(b, heldOut[b.id]); copies.set(key, [...(copies.get(key) ?? []), b]); continue; }
    // Within one library's own scans, books of one printing are its volumes (BULAC.RES.MON.8.181, …182): a library
    // scans its copy once, unless the catalogue names the same volume twice (Toronto's Lisan al-Arab 15-16).
    const twin = (copies.get(key) ?? []).find((x) => (!lib || (b.volume && x.volume === b.volume)) && Math.abs(x.pages - b.pages) <= Math.max(2, 0.03 * x.pages));
    if (twin) { out(b, `a second copy of ${twin.id}`); continue; }
    // A Digital Library of India scan is taken only as a print of one OpenITI work (tools/scan-dli.ts), whose
    // catalogue gives the author's death year; the work has passed the author and religion rules there.
    let v: Verdict = b.source === "dli" ? { take: true, reason: `a print of ${b.work} (OpenITI)`, died: b.died }
      : lib ? libraryAuthorRule(b, found[b.author], checked) : authorRule(b, whoBears(found[b.author]), checked);
    if (!v.take) v = oldPrintRule(b, v, hand[b.id] ?? b.work_genre ?? genreOf({ ...b, title: names[b.id] ?? b.title }, hand));
    v = bodyRule({ ...b, year: years[b.id] ?? b.year }, v, bodies);
    if (!v.take) { out(b, v.reason); continue; }
    if (printedLate(b)) { const w = lateRule(b, v); if (!w.take) { out(b, w.reason); continue; } }
    // The site types Arabic: a book whose OCR reads Latin letters, or Persian, Ottoman Turkish or Urdu words, is
    // left out (tools/scan-lang.ts samples the books that pass every other rule).
    // An Arabic Collections Online volume has no OCR to sample: its catalogue's language (Arabic alone, checked
    // above) and its Arabic title stand for it, with the Persian and Turkish title test below.
    const aco = /^aco/.test(b.source ?? "");
    if (aco && !/[ء-ي]/.test(names[b.id] ?? b.title)) { out(b, "no Arabic title in the catalogue: a European-language book, or one not yet named in titles.json"); continue; }
    if (!aco && !mixed && !(b.id in lang)) { unsampled.push(b.id); out(b, "waiting for the language sample (tools/scan-lang.ts)"); continue; }
    if (!aco && !mixed && lang[b.id] === null) { out(b, "no OCR text on archive.org to check its language"); continue; }
    if (!aco && !mixed && lang[b.id]?.verdict === "latin") { out(b, "its OCR reads Latin letters: a European book, or one with a translation beside the Arabic"); continue; }
    if (!aco && lang[b.id]?.verdict === "persian") { out(b, "its OCR reads Persian, Ottoman Turkish or Urdu words, not Arabic"); continue; }
    // archive.org read some library scans with Arabic OCR only, so a page in Latin letters or in Persian comes out as
    // Arabic letters and passes the sample. Their catalogue titles tell: a Persian or Turkish title (izafet «-i»,
    // «ül-», «-nāmah», «ۀ»), or a European one where the sample holds almost none of the commonest Arabic words
    // (above 0.0105 the European editions of Arabic texts: Wright, Kratchkovsky, Gildemeister).
    if (lib && PERSIAN_TURKISH.test((b.catalog_title ?? "").normalize("NFC") + " " + b.title)) { out(b, "a Persian or Ottoman Turkish book (its catalogue title), not Arabic"); continue; }
    if (lib && !aco && !/[ء-ي]/.test(b.title) && EUROPEAN_TITLE.test(b.catalog_title ?? b.title) && (lang[b.id] as any)?.common <= 0.0105) { out(b, "a European-language book: its catalogue title is European and its OCR holds few Arabic words"); continue; }
    copies.set(key, [...(copies.get(key) ?? []), b]);
    addPrint(b);
    const title = lib ? names[b.id] ?? b.title.replace(/[\s؛،,;:\/]+$/, "") : arabicTitle(b.id, b.title, names);
    taken.push({ id: b.id, title, ...(title !== (b.catalog_title ?? b.title) ? { catalog_title: b.catalog_title ?? b.title } : {}), author: authorsAr[b.id] ?? (printerAsAuthor(b.author) ? "" : b.author), ...(authorsAr[b.id] && authorsAr[b.id] !== b.author ? { catalog_author: b.author } : {}), year: years[b.id] ?? b.year, press: b.press, pages: b.pages,
      ...(v.died ? { died: v.died } : {}), ...(v.qid ? { wikidata: v.qid } : {}), ...(lib ? { source: b.source } : {}), ...(b.volume ? { volume: b.volume } : {}) });
  }
  writeFileSync("data/cache/scans/would-take.json", JSON.stringify(unsampled));
  // An Arabic title given by hand later still reaches a book taken before (titles.json).
  for (const it of current.items as any[]) if (names[it.id] && it.title !== names[it.id]) { it.catalog_title ??= it.title; it.title = names[it.id]; }
  for (const it of current.items as any[]) if (it.id in authorsAr && it.author !== authorsAr[it.id]) { it.catalog_author ??= it.author; it.author = authorsAr[it.id]; }
  // Prints added by hand (data/scans/added.json): ones the harvest cannot list, such as a volume inside a larger
  // archive.org item (`ia` the item, `sub` the volume's files), each checked against the same rules by hand.
  const added = existsSync("data/scans/added.json") ? JSON.parse(readFileSync("data/scans/added.json", "utf8")).items as any[] : [];
  for (const a of added) if (!have.has(a.id) && !taken.some((x) => x.id === a.id)) taken.push(a);
  // Every book's shelf (tools/scan-genre.ts). One already on a shelf stays there: the harvest no longer holds what placed some of them.
  const byId = new Map(harvest.map((b) => [b.id, b]));
  for (const it of [...current.items, ...taken]) it.genre = hand[it.id] ?? byId.get(it.id)?.work_genre ?? (it.genre && it.genre !== "other" ? it.genre : undefined) ?? genreOf({ ...byId.get(it.id), ...it }, hand);
  const { items: _, ...rest } = current;
  writeFileSync("data/scans/items.json", "{\n" + Object.entries(rest).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") +
    ' "items": [\n' + [...current.items, ...taken].map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]\n}\n");
  writeFileSync("data/scans/left-out.json", JSON.stringify({ about: "Harvested scans not taken (tools/scan-select.ts), each with the reason.", books: left }, null, 1) + "\n");
  const why = new Map<string, number>();
  for (const l of left) { const k = l.reason.replace(/\(Q\d+.*?\)/, "(…)").replace(/\d+ AH/, "N AH").replace(/of \S+/, "of …").replace(/Arabic and .*:/, "Arabic and another language:"); why.set(k, (why.get(k) ?? 0) + 1); }
  console.error(`${taken.length} books taken (${taken.reduce((n, b) => n + b.pages, 0)} pages); ${left.length} left out:`);
  for (const [k, n] of [...why].sort((a, b) => b[1] - a[1])) console.error(`  ${n}  ${k}`);
}
