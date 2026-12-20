// Newspapers and magazines that readers uploaded to archive.org, for the transcription section: each issue is one
// scanned item, and the issues of one paper in one year show as one entry with the issues under it.
//   node tools/scan-press.ts --meta <meta.json> --pages <pages.json> --sizes <size.json> [--write]
// <meta.json> is { "<archive.org item>": { t: title, files: [the stem of each PDF] } }, <pages.json> is
// { "<item>\t<stem>": pages }, <size.json> is { "<item>": [width, …] }, the width of a page as archive.org shows it
// (half its scan): a paper under 1000 is asked for at full size. Without --write it only says what it would take.
// The rule is that of scan-papers.ts: only issues out by the end of PD_YEAR (public domain in the US). An issue's year
// and number are read from its file name; where a file name gives only the year the paper began, the years below were
// read from the front pages of its first and last issue (2026-12-20). Journals of other faiths and Shia journals are
// not in the table, nor a paper the site already holds. An issue scanned twice is taken once.
import { readFileSync, writeFileSync } from "node:fs";
import { PD_YEAR } from "./scan-harvest.ts";

export interface Issue { year?: number; month?: number; day?: number; no?: number; vol?: number }
interface Paper {
  /** The archive.org items, the best scan first. */ items: RegExp[];
  slug: string; title: string; place: string;
  /** The years shown, when the file names do not give the year an issue came out. */ years?: string | ((i: Issue, file: string) => string | null);
  /** A file of the item that is not this paper, or is on the site already. */ skip?: (i: Issue, file: string) => boolean;
  /** A file holds a year or more, not an issue. */ volumes?: boolean;
}

const byVolume = (zero: number) => (i: Issue) => i.vol ? `${zero + i.vol}-${zero + i.vol + 1}` : null;

export const PAPERS: Paper[] = [
  // Egypt
  { items: [/^1885-0134$/], slug: "al-qahira", title: "جريدة القاهرة", place: "القاهرة", years: "1885-1888" },
  { items: [/^arabic-abonaddara-newspaper$/], slug: "abu-naddara", title: "جريدة أبو نظارة", place: "باريس", years: (i) => i.vol ? String(1876 + i.vol) : null,
    skip: (i) => [1879, 1880, 1881, 1884, 1888].includes(1876 + (i.vol ?? 0)) },
  { items: [/^1888-2-11-12$/], slug: "at-tawaddud", title: "مجلة التودد", place: "باريس", years: "1888-1898" },
  { items: [/^1881-206$/], slug: "al-watan", title: "جريدة الوطن", place: "القاهرة", years: "1881-1883" },
  { items: [/^1-01_20261120$/], slug: "rawdat-al-madaris", title: "مجلة روضة المدارس المصرية", place: "القاهرة", years: byVolume(1869) },
  { items: [/^1896-\d+(_202512)?$/], slug: "al-mushir", title: "جريدة المشير", place: "القاهرة", years: "1896", volumes: true, skip: (_, f) => !f.includes("السمير") },
  { items: [/^AlhocoucMagazine_15-\d+$/], slug: "al-huquq", title: "مجلة الحقوق المصرية", place: "القاهرة", years: "1900" },
  { items: [/^1886-01$/], slug: "al-huquq", title: "مجلة الحقوق المصرية", place: "القاهرة", volumes: true, years: (i) => i.vol ? String(1885 + i.vol) : null },
  { items: [/^al-Jawaeb$/], slug: "al-jawaib", title: "جريدة الجوائب", place: "إسطنبول", years: "1861-1884", volumes: true },
  { items: [/^1861-846$/], slug: "al-jawaib", title: "جريدة الجوائب", place: "إسطنبول", years: "1861-1884" },
  { items: [/^1876-02$/], slug: "mirat-al-ahwal", title: "جريدة مرآة الأحوال", place: "لندن", years: "1876-1877" },
  { items: [/^1887-2_202607$/], slug: "ash-shifa", title: "مجلة الشفاء", place: "القاهرة", volumes: true, years: (i) => i.vol ? String(1885 + i.vol) : null },
  { items: [/^1889-1-2-1889$/], slug: "al-haqaiq", title: "مجلة الحقائق", place: "ووكنغ، إنجلترا", volumes: true },
  { items: [/^1892-1-04-05$/], slug: "diya-al-khafiqayn", title: "مجلة ضياء الخافقين", place: "لندن" },
  { items: [/^1894-3$/], slug: "al-qada", title: "مجلة القضاء", place: "القاهرة", volumes: true, years: (i) => i.vol ? String(1893 + i.vol) : null },
  { items: [/^1900-01$/], slug: "al-miftah", title: "مجلة المفتاح", place: "القاهرة", volumes: true, skip: (i) => i.year! < 1904 },
  { items: [/^almuftah-1900$/], slug: "al-miftah", title: "مجلة المفتاح", place: "القاهرة", skip: () => true },
  { items: [/^1901-4$/], slug: "ad-diya", title: "مجلة الضياء", place: "القاهرة", volumes: true, skip: (i) => i.year === 1901 },
  { items: [/^1909_20260727$/], slug: "al-jins-al-latif", title: "مجلة الجنس اللطيف", place: "القاهرة", volumes: true },
  { items: [/^irkmony04$/], slug: "al-hidaya", title: "مجلة الهداية", place: "القاهرة", volumes: true, years: (_, f) => ({ "03": "1912", "04": "1913" })[f] ?? null },
  { items: [/^elshandawily109\d\d$/], slug: "al-masrah", title: "مجلة المسرح", place: "القاهرة", years: "1925-1927" },
  { items: [/^1928-02$/, /^1927-11-25$/], slug: "misr-al-haditha", title: "مجلة مصر الحديثة المصورة", place: "القاهرة" },
  { items: [/^al-lataif-al-musawara$/, /^elltaef-elmoswara$/, /^7-1917-117$/], slug: "al-lataif", title: "مجلة اللطائف المصورة", place: "القاهرة" },
  { items: [/^1930-1_202607$/], slug: "al-majalla-al-jadida", title: "المجلة الجديدة", place: "القاهرة", volumes: true },
  { items: [/^8-8-9-10-1925$/], slug: "rawdat-al-balabil", title: "مجلة روضة البلابل", place: "القاهرة" },
  { items: [/^1938-9-1$/], slug: "al-qadaiyya", title: "الجريدة القضائية", place: "القاهرة", volumes: true, skip: (i) => (i.vol ?? 1) > 1 },
  { items: [/^alshabab-1924-1930$/], slug: "ash-shura", title: "جريدة الشورى", place: "القاهرة" },
  { items: [/^al-helal$/], slug: "al-hilal", title: "مجلة الهلال", place: "القاهرة", volumes: true, skip: (i) => i.year! < 1902 },
  { items: [/^1921_20260726$/], slug: "al-liwa-al-misri", title: "جريدة اللواء المصري", place: "القاهرة", volumes: true },
  { items: [/^251895$/], slug: "al-waqai", title: "جريدة الوقائع المصرية", place: "القاهرة" },
  { items: [/^1898-1_202607$/], slug: "al-mawsuat", title: "مجلة الموسوعات", place: "القاهرة", volumes: true },
  { items: [/^1897_20251207$/], slug: "ajyal", title: "مجلة أجيال المصرية", place: "القاهرة", volumes: true },
  { items: [/^1896_20210913$/], slug: "al-muayyad", title: "جريدة المؤيد", place: "القاهرة", volumes: true },
  { items: [/^1905_20221012$/], slug: "al-muhit", title: "مجلة المحيط", place: "القاهرة" },
  { items: [/^1920_20210625(_202106|_20210625)?$/], slug: "al-muhamah", title: "مجلة المحاماة", place: "القاهرة", volumes: true },
  { items: [/^1881_20250404$/], slug: "at-tankit", title: "مجلة التنكيت والتبكيت", place: "الإسكندرية", volumes: true },
  { items: [/^1886-3-157$/], slug: "al-ilam", title: "جريدة الإعلام", place: "القاهرة" },
  { items: [/^1883-2-1$/], slug: "al-watani-al-misri", title: "جريدة الوطني المصري", place: "القاهرة" },
  { items: [/^1886_20260727$/], slug: "al-lataif-1886", title: "مجلة اللطائف", place: "القاهرة", volumes: true },
  { items: [/^1892_20260727$/], slug: "al-faraid", title: "مجلة الفرائد", place: "القاهرة", volumes: true },
  { items: [/^1903-4$/], slug: "as-sihhiyya", title: "المجلة الصحية", place: "القاهرة" },
  { items: [/^1926_20221008_202210$/], slug: "al-madrasa-al-khidiwiyya", title: "مجلة المدرسة الخديوية", place: "القاهرة" },
  { items: [/^1-1929-1$/, /^2-1930-2$/], slug: "ash-shubban", title: "مجلة الشبان المسلمين", place: "القاهرة", volumes: true },
  // Algeria and Tunisia
  { items: [/^1894-4116$/], slug: "al-mubashshir", title: "جريدة المبشر", place: "الجزائر", years: "1894-1899" },
  { items: [/^1925_20250709$/], slug: "al-muntaqid", title: "جريدة المنتقد", place: "قسنطينة", volumes: true },
  { items: [/^1860-5-001$/], slug: "ar-raid-at-tunisi", title: "جريدة الرائد التونسي", place: "تونس", years: byVolume(1859) },
  { items: [/^alhadhera-altonisia-\d+$/], slug: "al-hadira", title: "جريدة الحاضرة", place: "تونس" },
  { items: [/^ez-zohra-altonisia-\d+$/], slug: "az-zahra-tunis", title: "جريدة الزهرة", place: "تونس" },
  { items: [/^altaqadom-altonisia-1907-1908$/], slug: "at-taqaddum-tunis", title: "جريدة التقدم", place: "تونس" },
  { items: [/^el-ouazir-altonisia-\d+$/], slug: "al-wazir", title: "جريدة الوزير", place: "تونس" },
  { items: [/^en-nadim-altonisia-\d+$/], slug: "an-nadim", title: "جريدة النديم", place: "تونس" },
  { items: [/^alitihad-altonisia-1920-1923$/], slug: "al-ittihad-tunis", title: "جريدة الاتحاد", place: "تونس" },
  { items: [/^alqairawan-1920-1924$/], slug: "al-qayrawan", title: "جريدة القيروان", place: "القيروان" },
  { items: [/^n-01-09-09-1921$/], slug: "al-burhan", title: "جريدة البرهان", place: "تونس" },
  { items: [/^jahjooh-altonisia$/], slug: "jahjuh", title: "جريدة جحجوح", place: "تونس" },
  // Palestine, Jordan, Syria, Lebanon
  { items: [/^1911_20250520$/, /^19\d\d_2025052[01](_202505)?$/], slug: "filastin", title: "جريدة فلسطين", place: "يافا", volumes: true, skip: (_, f) => !f.includes("فلسطين") },
  { items: [/^lissanularab-1921-1925$/], slug: "lisan-al-arab", title: "جريدة لسان العرب", place: "القدس" },
  { items: [/^meraatalsherk-1919-1929$/], slug: "mirat-ash-sharq", title: "جريدة مرآة الشرق", place: "القدس" },
  { items: [/^1912-0629$/], slug: "al-quds", title: "جريدة القدس", place: "القدس" },
  { items: [/^alquds-1909-1912$/], slug: "al-quds", title: "جريدة القدس", place: "القدس" },
  { items: [/^makdes-1920-1924$/], slug: "bayt-al-maqdis", title: "جريدة بيت المقدس", place: "القدس" },
  { items: [/^qudsalsharif-1920$/], slug: "al-quds-ash-sharif", title: "جريدة القدس الشريف", place: "القدس" },
  { items: [/^mounadi-1912-1913$/], slug: "al-munadi", title: "جريدة المنادي", place: "القدس" },
  { items: [/^1910-1002_202411$/], slug: "an-nafais", title: "مجلة النفائس العصرية", place: "القدس" },
  { items: [/^darmualimeen-1922-1925$/], slug: "dar-al-muallimin", title: "مجلة دار المعلمين", place: "القدس" },
  { items: [/^doostoor-1910-1911$/], slug: "ad-dustur", title: "مجلة الدستور", place: "القدس" },
  { items: [/^manhal-1913$/], slug: "al-manhal", title: "مجلة المنهل", place: "القدس" },
  { items: [/^baridalyaum-1920$/], slug: "barid-al-yawm", title: "جريدة بريد اليوم", place: "القدس" },
  { items: [/^baytlahem-1920-1921$/], slug: "bayt-lahm", title: "مجلة بيت لحم", place: "بيت لحم" },
  { items: [/^yarmuk-1925-1930$/], slug: "al-yarmuk", title: "جريدة اليرموك", place: "حيفا" },
  { items: [/^1927-0915$/], slug: "ittihad-al-ummal", title: "جريدة اتحاد العمال", place: "القدس" },
  { items: [/^haifa-1924-1925$/], slug: "hayfa", title: "مجلة حيفا", place: "حيفا" },
  { items: [/^zouhour-1927-1930$/], slug: "az-zuhur-hayfa", title: "مجلة الزهور الفلسطينية", place: "حيفا" },
  { items: [/^zaharatjamil-1921-1922$/], slug: "zahrat-al-jamil", title: "مجلة زهرة الجميل", place: "حيفا" },
  { items: [/^1922-0502$/], slug: "az-zahra-hayfa", title: "مجلة الزهرة", place: "حيفا" },
  { items: [/^1925-0801$/], slug: "al-huquq-yafa", title: "مجلة الحقوق الفلسطينية", place: "يافا" },
  { items: [/^altabl-1921-1924$/], slug: "at-tabl", title: "جريدة الطبل", place: "حيفا" },
  { items: [/^jazeera-1925-1927$/], slug: "al-jazira", title: "جريدة الجزيرة", place: "يافا" },
  { items: [/^iqdam-1929-1930$/], slug: "al-iqdam", title: "جريدة الإقدام", place: "يافا" },
  { items: [/^ittihadarabi-1925-1927$/], slug: "al-ittihad-al-arabi", title: "جريدة الاتحاد العربي", place: "طولكرم" },
  { items: [/^20241126_20241126_1101$/], slug: "al-ilan", title: "جريدة الإعلان", place: "القدس" },
  { items: [/^almaad-1928$/], slug: "al-maad", title: "جريدة المعاد", place: "فلسطين" },
  { items: [/^alnahda-1929-1930$/], slug: "an-nahda", title: "جريدة النهضة", place: "حيفا" },
  { items: [/^nashrayafa-1924$/], slug: "nashrat-yafa", title: "النشرة التجارية لغرفة تجارة يافا", place: "يافا" },
  { items: [/^majallahaifa-1925$/], slug: "majallat-ghurfat-hayfa", title: "المجلة التجارية لغرفة تجارة حيفا", place: "حيفا" },
  { items: [/^sikahadeed-1924$/], slug: "as-sikka", title: "مجلة السكة الحديد والبريد", place: "فلسطين" },
  { items: [/^1909-11-05-2-052$/], slug: "jirab-al-kurdi", title: "جريدة جراب الكردي", place: "حيفا" },
  { items: [/^1867_20260729$/], slug: "ghadir-al-furat", title: "جريدة غدير الفرات", place: "حلب", volumes: true },
  { items: [/^1919_20250330$/, /^1920_20250330$/], slug: "al-asima", title: "جريدة العاصمة", place: "دمشق", volumes: true },
  { items: [/^1920_20260727$/], slug: "anwar-al-fayha", title: "مجلة أنوار الفيحاء", place: "دمشق", volumes: true },
  { items: [/^1878-2-07$/], slug: "an-nahla", title: "مجلة النحلة", place: "لندن" },
  { items: [/^Thamarat_Elfonon$/], slug: "thamarat-al-funun", title: "جريدة ثمرات الفنون", place: "بيروت", volumes: true, skip: (i) => !i.year },
  { items: [/^\d+_20240508(_20240508.*|_202405)?$/], slug: "lisan-al-hal", title: "جريدة لسان الحال", place: "بيروت", volumes: true,
    years: (_, f) => ({ 1: "1877", 2: "1878", 3: "1879", 4: "1880-1881", 5: "1882", 6: "1883", 8: "1885" } as Record<string, string>)[f.match(/(\d+)\s*$/)?.[1] ?? ""] ?? null },
  { items: [/^0002-2-july-1910-june-1911$/], slug: "al-hasna", title: "مجلة الحسناء", place: "بيروت", volumes: true },
  { items: [/^0007-rabi-al-awwal-rabi-al-thani-1327-ah$/], slug: "rawdat-al-maarif", title: "مجلة روضة المعارف", place: "بيروت", years: "1908-1909" },
  { items: [/^feb-01-1911-al-balagh/, /^1911-\d+$/], slug: "al-balagh", title: "جريدة البلاغ", place: "بيروت" },
  // Iraq, Arabia
  { items: [/^ar413alarb01$/, /^ar413alarb02$/], slug: "lughat-al-arab", title: "مجلة لغة العرب", place: "بغداد", volumes: true, skip: (i) => i.year! < 1913 },
  { items: [/^ar432various03$/], slug: "al-lisan", title: "مجلة اللسان", place: "بغداد", years: "1920-1921", volumes: true },
  { items: [/^ar432various05$/], slug: "layla", title: "مجلة ليلى", place: "بغداد", years: "1923-1924", volumes: true },
  { items: [/^1920-3799$/], slug: "al-falah", title: "جريدة الفلاح", place: "مكة المكرمة", years: "1920" },
  { items: [/^1915-bsb-00108551$/], slug: "al-jihad", title: "جريدة الجهاد", place: "برلين", volumes: true },
  // The Americas
  { items: [/^kawkab-amirka-\d+(_2)?$/], slug: "kawkab-amirka", title: "جريدة كوكب أميركا", place: "نيويورك" },
  { items: [/^1913-1-06$/], slug: "al-funun", title: "مجلة الفنون", place: "نيويورك", years: (i) => i.vol === 1 ? "1913-1914" : i.vol ? `${1914 + i.vol}-${1915 + i.vol}` : null },
];

const digits = (s: string) => s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660));
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "de"];

/** What a file name says of an issue: its date, its number, the year of the paper's life (السنة). */
export function readName(name: string): Issue {
  const s = digits(name.split("/").pop()!).replace(/\u200e|\u2068|\u2069/g, ""), out: Issue = {};
  const at = (y: string, m?: string, d?: string) => {
    out.year = Number(y);
    if (m && Number(m) >= 1 && Number(m) <= 12) { out.month = Number(m); if (d && Number(d) >= 1 && Number(d) <= 31) out.day = Number(d); }
  };
  let m: RegExpMatchArray | null;
  if ((m = s.match(/(?<!\d)(1[89]\d\d)[-_ ](\d\d)[-_ ]?(\d\d)(?!\d)/))) at(m[1], m[2], m[3]);
  else if ((m = s.match(/(?<!\d)(\d\d?)-(\d\d?)-(1[89]\d\d)(?!\d)/))) at(m[3], m[2], m[1]);
  else if ((m = s.match(/(?<!\d)(\d\d?)[ _]([a-z]{3})[a-z]*[ _](1[89]\d\d)/i)) && month(m[2])) at(m[3], month(m[2]), m[1]);
  else if ((m = s.match(/\b([a-z]{3})[a-z]*[ ,]+(\d\d?)[ ,]+(1[89]\d\d)/i)) && month(m[1])) at(m[3], month(m[1]), m[2]);
  else if ((m = s.match(/(?<!\d)(1[89]\d\d)-(\d{1,3})(?!\d)/))) { out.year = Number(m[1]); out.no = Number(m[2]); }
  else { const all = [...s.matchAll(/(?<!\d)(1[89]\d\d)(?!\d)/g)]; if (all.length) out.year = Number(all.at(-1)![1]); }
  if ((m = s.match(/(?:العدد|عدد|N°|No\.?|#)[ _-]*(\d+)/i))) out.no = Number(m[1]);
  else if ((m = s.match(/^Kawkab-Amirka,(\d+),/))) out.no = Number(m[1]);
  if ((m = s.match(/السنة[ _]*(\d+)/))) out.vol = Number(m[1]);
  else if ((m = s.match(/^(?:جريدة أبو نظارة )?(\d\d?)-(\d\d?)$/))) { out.vol = Number(m[1]); out.no = Number(m[2]); }
  else if ((m = s.match(/^AlhocoucMagazine_(\d+)-(\d+)$/))) { out.vol = Number(m[1]); out.no = Number(m[2]); }
  else if ((m = s.match(/مكة المكرمة 1920م_(\d+)$/))) delete out.no;
  return out;
}
const month = (w: string) => { const i = MONTHS.findIndex((x) => w.toLowerCase().startsWith(x)); return i < 0 ? "" : String(i + 1); };

const two = (n: number) => String(n).padStart(2, "0");

export function pressItems(meta: Record<string, { t: string; files: string[] }>, pages: Record<string, number>, sizes: Record<string, number[]> = {}, have: Set<string> = new Set()) {
  const out: any[] = [], left: Record<string, number> = {}, ids = new Set<string>();
  const drop = (why: string) => { left[why] = (left[why] ?? 0) + 1; };
  for (const p of PAPERS) {
    const seen = new Set<string>();
    for (const re of p.items) for (const item of Object.keys(meta).filter((id) => re.test(id)).sort()) for (const stem of meta[item].files) {
      const name = stem.split("/").pop()!, i = readName(name);
      if (p.skip?.(i, name)) { drop("another paper, or on the site already"); continue; }
      const years = typeof p.years === "function" ? p.years(i, name) : p.years ?? (i.year ? String(i.year) : null);
      if (!years) { drop("no year"); continue; }
      if (Number(years.slice(-4)) > PD_YEAR) { drop(`after ${PD_YEAR}`); continue; }
      const n = pages[`${item}\t${stem}`];
      if (!n) { drop("no page count"); continue; }
      // The Palestinian papers («name-1923-0301») keep a page that says «Issue No. … Missing» in the place of a lost issue.
      if (n === 1 && /-\d{4}-\d{4}$/.test(name)) { drop("a slip for a lost issue"); continue; }
      if (have.has(item)) { drop("another paper, or on the site already"); continue; }
      // One issue is one number in one year, or one day; a volume is its file.
      const day = i.day ? `${i.year}-${two(i.month!)}-${two(i.day)}` : "", first = p.volumes ? `file ${years} ${i.vol ?? ""} ${name}` : day || (i.no ? `no ${years} ${i.no}` : `file ${name}`);
      if (seen.has(first)) { drop("the same issue twice"); continue; }
      seen.add(first);
      // «<archive.org item>~<issue>»: the item first, as the scan page links it, then the issue's number (after the
      // year of the paper's life, when numbers begin again each year), or its day, or a volume's place in the item.
      const no = String(i.no).padStart(4, "0"), label = p.volumes ? `v${two(i.vol ?? meta[item].files.indexOf(stem) + 1)}` : i.no ? (i.vol ? `${two(i.vol)}-${no}` : no) : day || `v${two(meta[item].files.indexOf(stem) + 1)}`;
      let id = `${item}~${label}`;
      for (let k = 2, base = id; ids.has(id); k++) id = `${base}-${k}`;
      ids.add(id);
      out.push({ id, ia: item, sub: stem, ...(sizes[item]?.[0] >= 1000 ? {} : { full: true }), source: "archive", title: p.title, author: "", year: years, press: p.place, pages: n,
        ...(i.no && !p.volumes ? { issue: i.no } : {}), ...(day ? { date: day } : {}), genre: "periodical", paper: p.slug });
    }
  }
  return { items: out, left };
}

if (import.meta.main) {
  const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ""; };
  if (!arg("--meta") || !arg("--pages") || !arg("--sizes")) { console.error("usage: node tools/scan-press.ts --meta <meta.json> --pages <pages.json> --sizes <size.json> [--write]"); process.exit(1); }
  const file = "data/scans/items.json", cur = JSON.parse(readFileSync(file, "utf8")), { items: old, ...rest } = cur as { items: any[] };
  const mine = (x: any) => x.source === "archive" && x.paper;
  const { items, left } = pressItems(JSON.parse(readFileSync(arg("--meta"), "utf8")), JSON.parse(readFileSync(arg("--pages"), "utf8")), JSON.parse(readFileSync(arg("--sizes"), "utf8")), new Set(old.filter((x) => !mine(x)).map((x) => x.ia ?? x.id)));
  const by = new Map<string, any[]>();
  for (const x of items) by.set(`${x.title} (${x.press})`, [...(by.get(`${x.title} (${x.press})`) ?? []), x]);
  for (const [t, l] of by) console.log(`${l.length} issues, ${l.reduce((n, x) => n + x.pages, 0)} pages: ${t}, ${l.map((x) => x.year).sort()[0]} … ${l.map((x) => x.year).sort().at(-1)}`);
  console.log(`${items.length} issues of ${by.size} papers, ${items.reduce((n, x) => n + x.pages, 0)} pages; left out: ${JSON.stringify(left)}`);
  if (process.argv.includes("--write")) {
    const all = [...old.filter((x) => !mine(x)), ...items];
    writeFileSync(file, "{\n" + Object.entries(rest).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") +
      ' "items": [\n' + all.map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]\n}\n");
  }
}
