// The items of the form kinds (packages/core/src/forms.ts), in the shape tools/made-tasks.ts packs: the pages of open
// Arabic manuscripts, their last pages, and the words of today's dialects from Wiktionary.
//
//   node tools/made-forms.ts --mss <dir with openn/*.xml, wellcome/*.json, wellcome.json> --dialects <dir of *.jsonl> --out <dir>
//        --terms <wd.jsonl: Wikidata concepts with no Arabic name: {q, field, k: how many Wikipedias, en, d, fr?, de?}>
//       writes <out>/units/hand.jsonl, colophon.jsonl, amiya.jsonl and modern.jsonl; then: node tools/made-tasks.ts pack --out <out> …
//
// Libraries: the Wellcome Collection (Public Domain Mark or CC BY) and OPenn, «Manuscripts of the Muslim World» (Public
// Domain Mark). Left out, by title and subject: copies of the Quran, hadith, tafsir, creeds, prayers and devotions,
// books of the Sufis, divination, talismans and astrology, what is not Sunni, and other religions' books.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { matchKey } from "../packages/core/src/normalize.ts";
import { formPrice } from "../packages/core/src/forms.ts";

const OUT_AR = /قران|سوره|سور |مصحف|^(?:ال)?(?:جزء|جزو|نصف|ربع|ثمن|سبع|حزب)|دعا|دعوه|دعوات|ادعيه|عزيمه|عزايم|صلاه|صلوات|صلاوات|وظيفه|وظيفه|(?:^| )(?:ال)?(?:ورد|اوراد|راتب|حزب|احزاب)(?: |$)|خيرات|برده|بردا|مولد|موالد|طلسم|طلاسم|اوفاق|توفيق الاسما|(?:ال)?وفق |حروف|(?:ال)?رمل(?: |$)|قرعه|خواص|طهاطيل|روحاني|ارواح|تعبير|عباره|رويا|رءيا|منام|طالع|طوالع|مواليد|احكام النجوم|علم النجوم|علم نجوم|بروج|ابراج|نامه|حديث|احاديث|صحيح|سنن|شمايل|شمائل|شفا بتعريف|مشكاه|مصابيح|اسماء الله|اسما الله|اهل البيت|معراج|نبي|رسول|تفسير|تفاسير|تاويل|كشاف|عقيده|عقايد|عقائد|توحيد|كلام في|تصوف|صوفي|صوفيه|طريقه|مشيش|شاذلي|قادري|نقشبند|انسان كامل|فصوص|فتوحات|حكم ابن عطا|احياء علوم|كبريت احمر|جفر|زايرجه|سيميا|سحر|جن(?: |$)|شياطين|ساعات والايام|زهريه|انجيل|زبور|مزامير|توراه|كنيسه|مسيح|قداس|نكاح|باه(?: |$)|جماع|عشق|اماميه|شيعه|جعفري|اسماعيلي|دروز|حزن|مقتل|زياره|زيارات|عرفان|عارف|سلوك|سالكين|مريد|كنز الاسرار|سر الاسرار|اسماء|نجاه|احراز|حرز|فضايل|فضائل|مناقب|نبوي|عبارات|رياحين|جنه الامان|بركه|عاقبه|شاه قاسم| در |متنوعه|خطب|مواعظ|وعظ|بولس|قديس|(?:^| )القس |قسيس|نصارى|نصراني|يهود|نهج البلاغه|كلام مولانا/;
const OUT_EN = /qur|koran|prayer|invocation|incantation|magic|talisman|amulet|geomanc|divinat|occult|sufi|sufism|mystic|hadith|sermon|astrolog|exeges|prophet|devotion|jinn|demon|shi['’ʿʻ]?i|shiite|ismaili|twelver|zayd|druze|christian|bible|gospel|psalm|church|jew|hebrew|samarit|karait|syriac|coptic|bahai|babism|erotic|sexual|coitus|aphrodis|dream|numerolog|letter magic|names of god|doctrines|theolog|creed|litan|eulog|ode in praise|praise of|islam--customs|islam--anecdotes|islamic ethics|festival|nosair|nusayr|alawi|ghulat|esoteric/i;
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f\u02b0-\u02ff'’‘]/g, "");
const args = process.argv.slice(2), arg = (n: string) => args[args.indexOf(n) + 1];
const arabic = /[ء-ي]{2}/, tidy = (s: string) => s.replace(/[\u200c-\u200f\u202a-\u202e]/g, "").replace(/\s+/g, " ").trim();
const title = (s: string) => tidy(s).replace(/ڢ/g, "ف").replace(/ٿ/g, "ت").replace(/\s*(?:[Ff](?:ol)?\.?\s*)?\d+\s*[abrv]?(?:\.\d+)?\s*$/, "").replace(/[[\]]/g, "").replace(/\s*[.،؛:]\s*$/, "").trim();
const xml = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

interface Ms { id: string; book: Record<string, any>; pages: { photo: number; folio?: string; image: string }[]; last: string[]; url: string }
const out: Ms[] = [], left: Record<string, number> = {}, skip = (why: string) => { left[why] = (left[why] ?? 0) + 1; };

function wellcome(dir: string) {
  const works = new Map<string, any[]>();
  for (const w of JSON.parse(readFileSync(join(dir, "wellcome.json"), "utf8"))) { const b = /\/v2\/(\w+)/.exec(w.manifest ?? "")?.[1]; if (b) works.set(b, [...(works.get(b) ?? []), w]); }
  for (const [b, L] of works) {
    const file = L.map((w) => join(dir, "wellcome", w.id + ".json")).find(existsSync);
    if (!file) { skip("no record of the pages"); continue; }
    const m = JSON.parse(readFileSync(file, "utf8")), names = L.map((w) => title(w.title)), ar = names.find((t) => arabic.test(t)), about = JSON.stringify([L.map((w) => [w.title, w.subjects]), m.metadata?.filter((d: any) => /Subjects|Type/.test(d.label))]);
    if (!L.every((w) => /^(?:pdm|cc-by)$/.test(w.licence))) { skip("licence"); continue; }
    if (!ar) { skip("no Arabic title"); continue; }
    if (names.some((t) => OUT_AR.test(matchKey(t))) && !/جالينوس|بقراط/.test(ar) || OUT_EN.test(plain(about))) { skip("subject"); continue; }
    const C = (m.sequences?.[0]?.canvases ?? []).map((c: any) => ({ id: c.images?.[0]?.resource?.service?.["@id"], wide: c.width > c.height * 1.15 })).filter((c: any) => c.id);
    if (C.length < 6) { skip("too few pages"); continue; }
    const url = `https://wellcomecollection.org/works/${L[0].id}/items`, img = (c: any, region: string, w: number) => `${c.id}/${region}/${w},/0/default.jpg`;
    // A photograph of an opening is two pages, the right one first. The covers stand at either end.
    const pages = C.slice(2, -2).flatMap((c: any, i: number) => (c.wide ? [{ photo: i + 3, folio: "right", image: img(c, "pct:48,0,52,100", 1200) }, { photo: i + 3, folio: "left", image: img(c, "pct:0,0,52,100", 1200) }] : [{ photo: i + 3, image: img(c, "full", 1200) }]));
    const shelf = m.label && /MS/.test(m.label) ? tidy(m.label) : names.find((t) => /^MS/.test(t)) ?? b, made = m.metadata?.find((d: any) => /creation/.test(d.label))?.value;
    out.push({ id: "wellcome-" + b, url, pages, last: C.slice(-11, -1).map((c: any) => img(c, "full", 1600)), book: { title: ar, ...(L[0].by?.find((x: string) => arabic.test(x)) ? { author: tidy(L[0].by.find((x: string) => arabic.test(x))) } : {}), library: "مجموعة ويلكم في لندن", library_en: "Wellcome Collection, London", shelfmark: shelf, ...(typeof made === "string" ? { made: tidy(made) } : {}), licence: L[0].licence === "pdm" ? "Public Domain Mark" : "CC BY 4.0", url } });
  }
}
const REPO: Record<string, [string, string]> = { "0001": ["جامعة بنسلفانيا، مجموعة شوينبرغ", "University of Pennsylvania, Schoenberg Collection"], "0002": ["مكتبات جامعة بنسلفانيا", "University of Pennsylvania Libraries"], "0003": ["كلية برين مور", "Bryn Mawr College"], "0006": ["كلية هافرفورد", "Haverford College"], "0016": ["متحف جامعة بنسلفانيا", "Penn Museum"], "0023": ["المكتبة العامة الحرة في فيلادلفيا", "Free Library of Philadelphia"], "0032": ["مكتبات جامعة كولومبيا", "Columbia University Libraries"] };
function openn(dir: string) {
  for (const f of readdirSync(join(dir, "openn")).sort()) {
    const s = xml(readFileSync(join(dir, "openn", f), "utf8")), [, repo, ms] = /^(\d+)_(.+)\.xml$/.exec(f)!, all = (re: RegExp) => [...s.matchAll(re)].map((m) => tidy(m[1]));
    if (/mainLang="(\w+)"/.exec(s)?.[1] !== "ara") { skip("not Arabic"); continue; }
    const ar = all(/<title type="vernacular">([^<]+)/g).map(title).filter((t) => arabic.test(t)), en = all(/<title>([^<]+)/g).slice(1), terms = all(/<term[^>]*>([^<]+)/g);
    if (!ar.length) { skip("no Arabic title"); continue; }
    if (!/publicdomain|licenses\/by\//.test(s)) { skip("licence"); continue; }
    if (ar.some((t) => OUT_AR.test(matchKey(t))) || OUT_EN.test(plain([...en, ...terms].join(" | "))) || /shii|nusayr|nosair|alawi|esoteric|sufi|mystic|druze|ismaili|magic|talisman|divinat|astrolog/i.test(plain(all(/<summary>([^<]+)/g).join(" ")))) { skip("subject"); continue; }
    const home = REPO[repo] ?? (skip("repository " + repo), null);
    if (!home) continue;
    const base = `https://openn.library.upenn.edu/Data/${repo}/${ms}/data/`, S = [...s.matchAll(/<surface n="([^"]*)"[^>]*>([\s\S]*?)<\/surface>/g)].map((m, i) => ({ n: m[1], photo: i + 1, web: /url="(web\/[^"]+)"/.exec(m[2])?.[1] })).filter((x) => x.web && /^(?:p\.? ?)?\d+[a-z]?[rv]?(?:$| =)/.test(x.n));
    if (S.length < 6) { skip("too few pages"); continue; }
    const url = `https://openn.library.upenn.edu/Data/${repo}/html/${ms}.html`, made = all(/<origDate[^>]*>([^<]+)/g)[0], by = all(/<persName type="vernacular">([^<]+)/g).find((x) => arabic.test(x));
    out.push({ id: `openn-${repo}-${ms}`, url, pages: S.map((x) => ({ photo: x.photo, folio: x.n, image: base + x.web })), last: S.slice(-10).map((x) => base + x.web), book: { title: ar[0], ...(by ? { author: by.replace(/[،,]\s*$/, "") } : {}), library: home[0], library_en: home[1], shelfmark: all(/<idno type="call-number">([^<]+)/g)[0] ?? ms, ...(made ? { made } : {}), licence: "Public Domain Mark", url } });
  }
}

const DIALECTS: Record<string, [ar: string, en: string, id: string]> = {
  "Moroccan-Arabic": ["الدارجة المغربية", "Moroccan Arabic", "maghrib"], "Egyptian-Arabic": ["العامية المصرية", "Egyptian Arabic", "misr"], "Gulf-Arabic": ["عامية الخليج", "Gulf Arabic", "khalij"],
  "Hijazi-Arabic": ["العامية الحجازية", "Hijazi Arabic", "hijaz"], "South-Levantine-Arabic": ["عامية جنوب الشام", "South Levantine Arabic", "sham-janub"], "North-Levantine-Arabic": ["عامية شمال الشام", "North Levantine Arabic", "sham-shamal"], "Tunisian-Arabic": ["العامية التونسية", "Tunisian Arabic", "tunis"],
};
const RUDE = /vulgar|offensive|slur|ethnic|sex|intercourse|penis|vagina|vulva|testic|buttock|\bass\b|\barse|anus|breast|prostitut|whore|slut|bitch|bastard|fuck|shit|piss|feces|urin|semen|masturbat|homosex|gay|lesbian|erect|nipple|condom|wine|beer|liquor|drunk|god\b|allah|prophet|muhammad|jesus|quran|pray/i;
function dialects(dir: string): { work: string; book: any; units: any[] }[] {
  return Object.entries(DIALECTS).flatMap(([f, [ar, en, id]]) => {
    const file = join(dir, f + ".jsonl"); if (!existsSync(file)) return [];
    const by = new Map<string, any>();
    for (const l of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
      const j = JSON.parse(l), word = tidy(j.word ?? "");
      if (!/^[ء-يٱ-ۓً-ْ ]+$/.test(word) || word.split(" ").length > 3 || word.replace(/[^ء-ي]/g, "").length < 2 || /name|character|letter|symbol|affix|prefix|suffix|romanization|contraction|punct/.test(j.pos ?? "")) continue;
      const senses = (j.senses ?? []).filter((s: any) => !(s.form_of || s.alt_of || (s.tags ?? []).some((t: string) => /form-of|alt-of|vulgar|offensive|derogatory|slur/.test(t)) || /^(?:alternative|plural|feminine|masculine|dual|singular|synonym|misspelling|diminutive|verbal noun|active participle|passive participle)[a-z ]* of /i.test(s.glosses?.at(-1) ?? ""))), meaning = [...new Set(senses.flatMap((s: any) => s.glosses?.at(-1) ?? []).map(tidy))].filter((g: any) => g && g.length < 160) as string[];
      if (!meaning.length || RUDE.test(JSON.stringify([senses.map((s: any) => [s.glosses, s.tags])]))) continue;
      const sound = (j.sounds ?? []).find((s: any) => s.ipa)?.ipa ?? (j.forms ?? []).find((x: any) => x.tags?.includes("romanization"))?.form, k = word.replace(/[ً-ْ]/g, ""), had = by.get(k);
      if (had) { for (const g of meaning) if (!had.meaning.includes(g) && had.meaning.length < 6) had.meaning.push(g); continue; }
      by.set(k, { word, ...(sound ? { sound } : {}), dialect: ar, pos: j.pos, meaning: meaning.slice(0, 6), page_url: `https://en.wiktionary.org/wiki/${encodeURIComponent(k)}#${en.replace(/ /g, "_")}`, price: formPrice("amiya") });
    }
    return [{ work: "wiktionary-" + id, book: { title: ar, title_en: en, source: "Wiktionary, CC BY-SA 4.0" }, units: [...by.values()].sort((a, b) => a.word.localeCompare(b.word, "ar")) }];
  });
}

const FIELDS: Record<string, [ar: string, en: string]> = {
  discipline: ["العلوم والتخصصات", "branches of science"], medicine: ["الطب", "medicine"], mathematics: ["الرياضيات", "mathematics"], physics: ["الفيزياء", "physics"], chemistry: ["الكيمياء", "chemistry"],
  economy: ["الاقتصاد والإدارة", "economics and management"], computing: ["الحوسبة", "computing"], law: ["القانون", "law"], theory: ["المفاهيم والنظريات", "concepts and theories"], tools: ["الأدوات والمواد", "tools and materials"],
  method: ["الطرائق", "methods"], work: ["المهن", "occupations"], sport: ["الرياضات والألعاب", "sports and games"], nature: ["الأرض والطبيعة", "earth and nature"], language: ["علم اللغة", "linguistics"], art: ["الفنون والعمارة", "arts and architecture"],
};
/** Classes filed under another field, and classes of names, not of terms: cases of courts, programming languages, products, minerals, volcanoes, roads, paintings, music. */
const REFILE: Record<string, string> = { Q12812139: "theory", Q1799072: "method", Q2334719: "", Q83267: "", Q9143: "", Q1301371: "", Q207961: "", Q628523: "", Q189539: "", Q3695082: "", Q2424752: "", Q29048322: "", Q8072: "", Q271669: "", Q34442: "", Q43460564: "", Q7946: "", Q11629: "", Q11410: "", Q188451: "" };
/** Terms no Arabic page is asked for: other religions' rites, magic, bodies' private matters, and names of things sold. */
const NOT_ASKED = /theolog|religio|christ|cathol|church|bibl|judai|hebrew|hindu|buddh|jain\b|sikh|yog[ai]\b|deity|\bgods?\b|goddess|divin|astrolog|witch|occult|magic|tarot|homeopath|parapsych|spiritual|mystic|supersti|incarnat|shastra|bible|priest|monastic|liturg|ritual|islam|muslim|quran|prophet|cannabis|marijuana|alcohol|liquor|brew|casino|gambl|poker|betting|nazi|terror|ejacul|orgas|erotic|porn|fetish|bdsm|gender identity|transgender|queer|company|brand|trademark|video game|software (?:by|from)|developed by (?:google|microsoft|apple)/i;
function terms(file: string): { work: string; book: any; units: any[] }[] {
  const by = new Map<string, any[]>(), seen = new Set<string>();
  for (const x of readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).sort((a, b) => b.k - a.k || +a.q.slice(1) - +b.q.slice(1))) {
    const key = x.en.toLowerCase(), about = tidy(x.d), field = REFILE[x.class] ?? x.field; if (seen.has(key) || seen.has(x.q)) continue;
    // Three Wikipedias have an article on it; its name is words, not a code; its meaning says more than «human disease».
    if (x.k < 3 || !FIELDS[field] || !/^[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ0-9 ,'’/()–-]{2,70}$/.test(x.en) || /\d{2}|[A-Z]{3}/.test(x.en) || about.split(" ").length < 3 || NOT_ASKED.test(x.en + " | " + about) || RUDE.test(x.en + " | " + about)) continue;
    seen.add(key); seen.add(x.q); const others = Object.fromEntries((["fr", "de"] as const).filter((l) => x[l] && x[l].toLowerCase() !== key).map((l) => [l, x[l]]));
    (by.get(field) ?? by.set(field, []).get(field)!).push({ term: x.en, ...(Object.keys(others).length ? { others } : {}), about, page_url: "https://www.wikidata.org/wiki/" + x.q, price: formPrice("modern") });
  }
  return [...by].map(([f, units]) => ({ work: "wikidata-" + f, book: { title: FIELDS[f][0], title_en: FIELDS[f][1], source: "Wikidata, CC0" }, units }));
}

const to = join(arg("--out"), "units"); mkdirSync(to, { recursive: true });
const save = (kind: string, L: { work: string; book: any; units: any[] }[]) => { const M = L.filter((x) => x.units.length).sort((a, b) => a.work.localeCompare(b.work)); writeFileSync(join(to, kind + ".jsonl"), M.map((x) => JSON.stringify(x) + "\n").join("")); console.log(kind.padEnd(10), M.reduce((n, x) => n + x.units.length, 0), "tasks", M.length, "works"); };
if (args.includes("--mss")) {
  wellcome(arg("--mss")); openn(arg("--mss"));
  save("hand", out.map((m) => ({ work: m.id, book: m.book, units: m.pages.map((p) => ({ ...p, price: formPrice("hand") })) })));
  save("colophon", out.map((m) => ({ work: m.id, book: m.book, units: [{ images: m.last, viewer: m.url, price: formPrice("colophon") }] })));
  console.log("left out:", left);
}
if (args.includes("--dialects")) save("amiya", dialects(arg("--dialects")));
if (args.includes("--terms")) save("modern", terms(arg("--terms")));
