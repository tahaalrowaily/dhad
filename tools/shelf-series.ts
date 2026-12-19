// Volumes and issues: one Arabic name for a series serves all its books (docs/PLAN-more-books.md).
// splitTitle("The Atlantic Monthly, Volume 05, No. 28, February, 1860 A Magazine…")
//   → { base: "The Atlantic Monthly", more: "المجلد 5، العدد 28، فبراير 1860" }
// A title with no number of a volume comes back whole, `more` empty.

const ORD = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر", "الخامس عشر", "السادس عشر", "السابع عشر", "الثامن عشر", "التاسع عشر", "العشرون"];
const FEM = ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة"];
const WORDS: Record<string, number> = { one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5, six: 6, sixth: 6, seven: 7, seventh: 7, eight: 8, eighth: 8, nine: 9, ninth: 9, ten: 10, tenth: 10, premier: 1, "première": 1, "deuxième": 2, "troisième": 3, "quatrième": 4, "cinquième": 5, "sixième": 6, erster: 1, zweiter: 2, dritter: 3, vierter: 4, primo: 1, secondo: 2, terzo: 3, quarto: 4, quinto: 5, primero: 1, segundo: 2, tercero: 3, primeiro: 1, terceiro: 3 };
const MONTHS: [RegExp, string][] = [
  [/^(?:jan|janv|jän)/i, "يناير"], [/^(?:feb|f[ée]v)/i, "فبراير"], [/^(?:mar(?!i)|m[äa]r[sz])/i, "مارس"], [/^(?:apr|avr)/i, "أبريل"], [/^(?:may|mai)/i, "مايو"], [/^(?:jun|juin)/i, "يونيو"],
  [/^(?:jul|juil)/i, "يوليو"], [/^(?:aug|ao[ûu]t)/i, "أغسطس"], [/^sep/i, "سبتمبر"], [/^(?:oct|okt)/i, "أكتوبر"], [/^nov/i, "نوفمبر"], [/^(?:dec|d[ée]c|dez)/i, "ديسمبر"]];
const MON = "(?:Jan|Janv|Jän|Feb|F[ée]v|Mar|M[äa]r|Apr|Avr|May|Mai|Jun|Juin|Jul|Juil|Aug|Ao[ûu]t|Sep|Sept|Oct|Okt|Nov|Dec|D[ée]c|Dez)[a-zäéû]*\\.?";

/** 5, 05, V, five → 5. */
export function numberOf(s: string): number | null {
  const t = s.replace(/[.,]$/, "").trim();
  if (/^\d+$/.test(t)) return Number(t);
  if (WORDS[t.toLowerCase()]) return WORDS[t.toLowerCase()];
  if (!/^[IVXLC]+$/i.test(t)) return null;
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 }, d = [...t.toUpperCase()].map((c) => v[c]);
  return d.reduce((a, x, i) => a + (x < (d[i + 1] ?? 0) ? -x : x), 0);
}
const ordinal = (word: string, n: number, fem = false) => { const w = (fem ? FEM : ORD)[n]; return w ? `${word} ${w}` : `${word} ${n}`; };

const N = "(\\d+|[IVXLC]+|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|premier|deuxième|troisième|quatrième|primo|secondo|terzo|quarto|primero|segundo|tercero|primeiro|terceiro|erster|zweiter|dritter|vierter)\\b\\.?";
const KIND: [string, string, string][] = [
  ["vol", `(?:Vols?|Volumes?|Volumen|Tom[eo]?|T|Bd|Band|B[äa]nd|Deel|nide|k[öo]tet|Teil|Theil|Osa)\\b\\.?`, "الجزء"],
  ["no", `(?:Nos?|Number|Num[ée]ro|N[ºo°]|Nr|Issue|Heft)\\.?`, "العدد"],
  ["part", `(?:Parts?|Partie|Parte|Pt)\\b\\.?`, "القسم"],
  ["book", `(?:Book|Livre|Libro|Buch)\\b\\.?`, "الكتاب"],
  ["series", `(?:Series|S[ée]rie)\\b\\.?`, "السلسلة"],
];

export function dateOf(s: string): string {
  const y = /\b(1[5-9]\d\d)\b/.exec(s)?.[1], m = new RegExp(`(?:(\\d{1,2})(?:er|st|nd|rd|th|\\.)? )?(?:de )?\\b(${MON})(?: ?[-–—] ?(${MON}))?,? ?(?:(\\d{1,2})(?:st|nd|rd|th)?,? )?(?:de )?(?:1[5-9]\\d\\d)`, "i").exec(s);
  if (!y || !m) return "";
  const ar = (x: string) => MONTHS.find(([re]) => re.test(x))?.[1] ?? "", day = m[1] ?? m[4];
  return [day ? Number(day) : "", ar(m[2]) + (m[3] ? `–${ar(m[3])}` : ""), y].filter(Boolean).join(" ");
}

export function splitTitle(title: string): { base: string; more: string; tail: string } {
  const t = title.replace(/\s*:?\s*\$[a-z]\s*/g, ": ").replace(/\s+/g, " ").trim(), got: { k: string; n: number; n2: number | null; at: number; end: number; w: string }[] = [];
  for (const [k, word, ar] of KIND) {
    const m = new RegExp(`(?:^|[\\s,;:.(\\[—–-])${word} ?${N}(?:(?: ?[-–&] ?| (?:and|to|et|und) )${N})?`, "i").exec(t)
      ?? (k === "vol" || k === "part" || k === "series" ? new RegExp(`(?:^|[\\s,;:(\\[—–-])(?:the )?(\\d+|first|second|third|fourth|fifth|sixth|premier|première|deuxième|troisième|quatrième|cinquième|erster|zweiter|dritter|vierter)(?:st|nd|rd|th|\\.)? (?:${word})()`, "i").exec(t) : null);
    if (!m || m.index === 0) continue;
    const n = numberOf(m[1]); if (n === null || (k !== "no" && n > 400)) continue;
    got.push({ k, n, n2: m[2] ? numberOf(m[2]) : null, at: m.index, end: m.index + m[0].length, w: ar });
  }
  if (!got.length) return { base: t, more: "", tail: "" };
  got.sort((a, b) => a.at - b.at);
  const issue = got.some((g) => g.k === "no"), at = got[0].at;
  let base = t.slice(0, at), tail = t.slice(Math.max(...got.map((g) => g.end))).replace(/^ ?[)\]]?\s*[([]?(?:of|de|di|von|in) ?(?:\d+|[IVXL]+)[)\]]?\s*/i, "").replace(/^[\s.,:;()[\]—–-]+/, "");
  if (base.replace(/[^\p{L}]/gu, "").length < 4) return { base: t, more: "", tail: "" };
  const date = issue || /\b(?:magazine|journal|monthly|review|weekly)\b/i.test(base) ? dateOf(t.slice(at)) : "";
  const parts = got.map((g) => {
    const w = g.k === "vol" && (issue || date) ? "المجلد" : g.w;
    if (g.n2 && g.n2 > g.n) return `${{ "الجزء": "الأجزاء", "المجلد": "المجلدات", "العدد": "الأعداد", "القسم": "الأقسام", "الكتاب": "الكتب", "السلسلة": "السلاسل" }[w]} ${g.n}–${g.n2}`;
    return w === "العدد" || (w === "المجلد" && issue) || g.n > 20 ? `${w} ${g.n}` : ordinal(w, g.n, g.k === "series");
  });
  if (date) parts.push(date);
  base = base.replace(/[\s,;:.([—–-]+$/, "").trim();
  const dated = new RegExp(`,? (?:${MON}),? (?:1[5-9]\\d\\d)$`, "i").exec(base);
  if (dated && dated.index > 6) base = base.slice(0, dated.index).replace(/[\s,;:.]+$/, "");
  if (date) tail = "";
  return { base, more: parts.join("، "), tail: tail.slice(0, 80) };
}
