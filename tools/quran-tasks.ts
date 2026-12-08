// The Quran sections: parsing (إعراب القرآن, section irab) and rare words (غريب القرآن, section gloss), on the
// vowelled text of the Tanzil Project, copied verbatim (data/references/quran-simple.txt, its notice kept).
// Agents never write a verse: they parse the words as given, or link a word to the dictionary entry that explains
// it, and the same checkers as for poetry hold them to the grammar books, the vowels and the dictionaries.
// Verses go into tasks of about 40 words, never across a sura.
//   node tools/quran-tasks.ts            → data/quran/tasks-01.json, apps/site/public/data/suras.json
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

export const SURAS = ["الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس", "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه", "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم", "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر", "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق", "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة", "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج", "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس", "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد", "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات", "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر", "المسد", "الإخلاص", "الفلق", "الناس"];

const SOURCE = { name: "Tanzil Project, Quran text «Simple» 1.1", url: "https://tanzil.net", license: "CC BY 3.0 with Tanzil's terms: verbatim copies only, credit Tanzil and link to tanzil.net" };
const wordsOf = (t: string) => t.split(/\s+/).filter((w) => /[ء-يٱ]/.test(w)).length;

/** The verses of the Tanzil file: sura, aya and text, as given. */
export function versesOf(text: string) {
  return text.split(/\r?\n/).filter((l) => /^\d+\|\d+\|/.test(l)).map((l) => { const [s, a, ...t] = l.split("|"); return { sura: Number(s), aya: Number(a), text: t.join("|") }; });
}

export function quranTasks(text: string, size = 40) {
  const groups: { sura: number; lines: { n: number; sadr: string; ajuz: string }[] }[] = [];
  let cur: (typeof groups)[number] | null = null, n = 0;
  for (const v of versesOf(text)) {
    if (!cur || cur.sura !== v.sura || n + wordsOf(v.text) > size) { cur = { sura: v.sura, lines: [] }; groups.push(cur); n = 0; }
    cur.lines.push({ n: v.aya, sadr: v.text, ajuz: "" });
    n += wordsOf(v.text);
  }
  const out: any[] = [];
  for (const g of groups) {
    const key = `s${String(g.sura).padStart(3, "0")}a${String(g.lines[0].n).padStart(4, "0")}`, first = g.lines[0].n, last = g.lines[g.lines.length - 1].n;
    const poem = { title: `القرآن الكريم، سورة ${SURAS[g.sura - 1]}، ${first === last ? "الآية " + first : "الآيات " + first + "–" + last}`, poet: "", sura: g.sura };
    const words = g.lines.reduce((m, l) => m + wordsOf(l.sadr), 0);
    out.push({ id: `irab/quran/${key}`, section: "irab", poem, source: SOURCE, lines: g.lines, price: Math.min(40, Math.max(4, Math.ceil(words / 2))) });
    out.push({ id: `gloss/quran/${key}`, section: "gloss", poem, source: SOURCE, lines: g.lines, price: 10 });
  }
  return out;
}

/**
 * More work on the same verse groups, with checkers the site already runs: the root of every word (section
 * lemma: each word tied to its root in the dictionaries, so a reader can go from any word of a verse to its
 * meanings), and the names in a verse (section names: prophets, peoples, places, books). No rhetoric: whether the
 * Quran holds مجاز is a question scholars dispute, and the site does not settle it through agents.
 */
export function quranMoreTasks(text: string, size = 40) {
  const out: any[] = [];
  for (const t of quranTasks(text, size).filter((t) => t.section === "irab")) {
    const key = t.id.replace(/^irab\/quran\//, "");
    const words = t.lines.flatMap((l: any) => l.sadr.split(/\s+/).filter(Boolean));
    out.push({ id: `lemma/quran/${key}`, section: "lemma", poem: t.poem, source: t.source, lines: t.lines, words, price: Math.min(20, 2 + Math.ceil(words.length / 10)) });
    out.push({ id: `names/quran/${key}`, section: "names", poem: t.poem, source: t.source, lines: t.lines, text: t.lines.map((l: any) => `${l.sadr} … `).join("\n"), price: 6 });
  }
  return out;
}

if (import.meta.main && process.argv.includes("--more")) {
  const tasks = quranMoreTasks(readFileSync("data/references/quran-simple.txt", "utf8"));
  writeFileSync("data/quran/tasks-02.json", JSON.stringify({ data_version: "tanzil-simple-1.1", tasks }) + "\n");
  console.error(`${tasks.length} tasks (roots of words and names) → data/quran/tasks-02.json`);
} else if (import.meta.main) {
  const text = readFileSync("data/references/quran-simple.txt", "utf8");
  const tasks = quranTasks(text);
  mkdirSync("data/quran", { recursive: true });
  writeFileSync("data/quran/tasks-01.json", JSON.stringify({ data_version: "tanzil-simple-1.1", tasks }) + "\n");
  // The list the site's Quran page reads: each sura's name and number of verses.
  const counts = new Map<number, number>();
  for (const v of versesOf(text)) counts.set(v.sura, Math.max(counts.get(v.sura) ?? 0, v.aya));
  writeFileSync("apps/site/public/data/suras.json", JSON.stringify(SURAS.map((name, i) => ({ n: i + 1, name, verses: counts.get(i + 1) ?? 0 }))) + "\n");
  console.error(`${tasks.length / 2} groups of verses → ${tasks.length} tasks (parsing and rare words)`);
}
