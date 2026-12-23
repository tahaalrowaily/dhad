// Every noun and present verb of the Quran through the parsing checker, with the case or mood the Quranic Arabic Corpus
// gives it (apps/site/public/data/quran/qac): the checker must let a right parse of each word pass. Until 0.8.0 its
// lists grew one reported word at a time, and volunteers met the next rare word on the next page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkIrab, morphFold, SIGNS } from "../../packages/core/src/index.ts";

type W = { w: string; next?: string; root: string; case: string; at: string };
const words = (): W[] => {
  const out: W[] = [], qac = new Map<string, any>();
  for (const l of readFileSync("data/references/quran-simple.txt", "utf8").split(/\r?\n/)) {
    const [s, a, t] = l.split("|"); if (!t) continue;
    if (!qac.has(s)) qac.set(s, JSON.parse(readFileSync(`apps/site/public/data/quran/qac/${s}.json`, "utf8")).verses);
    const ws = t.split(/\s+/).filter(Boolean), marks = qac.get(s)[a], isWord = (w: string) => /[ء-يٱ]/.test(w);
    ws.forEach((w, i) => { if (marks[i]?.[1]) out.push({ w, next: ws.slice(i + 1).find(isWord), root: marks[i][0], case: marks[i][1], at: `${s}:${a}` }); });
  }
  return out;
};
const V = "[\\u064B-\\u0652\\u0670]*";
const joined = (s: string) => [...s].map((c) => c + V).join("");
/** The pronoun a word may end in («نِ»: نِي with its ya dropped, «تَكْفُرُونِ»), and the particles it may begin with. */
const PRONOUN = new RegExp(`(${["هما", "كما", "هم", "هن", "كم", "كن", "ها", "نا", "ني", "ه", "ك", "ي"].map(joined).join("|")}|نِ)$`);
const BEFORE = new RegExp(`^((?:${["أ", "و", "ف", "ل", "س", "ب", "ك", "ت"].map((c) => c + V).join("|")}){1,3})(?=.{2})`);
/** The root's strong letters must stay in what is cut: the كُم of «يَحْكُم» is no pronoun. */
const holds = (t: string, root: string) => { let i = 0; const s = morphFold(t.replace(/[^ء-ي]/g, "")); for (const c of [...morphFold(root)].filter((c, j, l) => !/[اويىءأإؤئآ]/.test(c) && c !== l[j - 1])) { i = s.indexOf(c, i) + 1; if (!i) return false; } return true; };
const present = (c: string, root: string) => ({ "رفع": ["ضمة", "نون", "مقدرة"], "نصب": ["فتحة", "حذف النون", "مقدرة"], "جزم": /[ويى]$/.test(root) ? ["حذف", "حذف النون", "سكون"] : ["سكون", "حذف النون"] })[c]!;

/** Is there a cut of the word (its particles before it, its pronoun after it) and a sign by which its case passes? */
function passes(x: W, verb: boolean): boolean {
  const cuts = new Set([x.w]); const b = BEFORE.exec(x.w); if (b) for (let i = 1; i <= b[1].length; i++) if (!/^[\u064B-\u0652\u0670]/.test(x.w.slice(i))) cuts.add(x.w.slice(i));
  for (const cut of cuts) for (const tail of [undefined, PRONOUN.exec(cut)?.[1]]) {
    const t = tail ? cut.slice(0, -tail.length) : cut;
    if (tail && (!holds(t, x.root) || (verb && /^ي/.test(tail)))) continue;
    for (const sign of verb ? present(x.case, x.root) : SIGNS[x.case as "رفع"]) {
      const head = !verb ? (x.case === "خفض" ? { w: "مِنْ", role: "حرف جر" } : null) : x.case === "نصب" ? { w: "لَنْ", role: "حرف نصب" } : x.case === "جزم" ? { w: "لَمْ", role: "حرف جزم" } : null;
      const parts: any[] = [{ t, role: verb ? "فعل مضارع" : x.case === "خفض" ? "اسم مجرور" : x.case === "رفع" ? "مبتدأ" : "حال", case: x.case, sign, ...(head ? { of: 0 } : {}) }];
      if (tail) parts.push({ t: tail, role: verb ? "مفعول به" : "مضاف إليه", case: "مبني", place: verb ? "نصب" : "خفض", of: head ? 1 : 0 });
      const line = [...(head ? [head] : []), { w: cut, parts }, ...(x.next ? [{ w: x.next, role: "مبتدأ", case: "مبني", place: "رفع" }] : [])];
      const v = checkIrab({ id: "irab/x/q", section: "irab", lines: [{ n: 1, sadr: line.map((l) => l.w).join(" "), ajuz: "" }] }, { task: "irab/x/q", lines: [{ n: 1, sadr: line as any, ajuz: [] }] }, { strict: true });
      if (v.verdict === "ACCEPTED") return true;
    }
  }
  return false;
}

/** Built words, whose place the corpus gives as a case; and words whose case in the corpus is not the one the text shows. */
const BUILT = "قَبْلُ بَعْدُ حَيْثُ لَّدُنْ لَّدُنْهُ صَالِحُ شُعَيْبُ فِرْعَوْنُ جِبَالُ ذَاتَ وَذَاتَ".split(" ");
const CORPUS = "تَهْوَىٰ تَرَىٰ تَعْمَى تُظْلَمُ تُظْلَمُونَ يُظْلَمُونَ نَكْتُمُ يَكْتُمُ تَسْطِع وَالْمُنَافِقَاتُ وَالْمُؤْمِنَاتُ وَالْبَاقِيَاتُ الصَّالِحَاتُ قَاصِرَاتُ الصَّافِنَاتُ كَاشِفَاتُ مُمْسِكَاتُ وَالرَّيْحَانُ وَأُخَرَ فَعْلَتَكَ نِسَاءَ أَوْلِيَاءُ مَعْشَرَ مَاؤُكُمْ".split(" ");

test("i'rab: the checker lets a right parse of every noun and present verb of the Quran pass", () => {
  const refused = new Map<string, string[]>(); let n = 0;
  for (const x of words()) {
    n++;
    if (passes(x, x.case === "جزم") || (x.case !== "خفض" && passes(x, true))) continue;
    const k = `${x.w} (${x.case})`; refused.set(k, [...(refused.get(k) ?? []), x.at]);
  }
  if (process.env.SHOW) { console.log(n, refused.size); for (const [k, l] of refused) console.log(k, l.length, l.slice(0, 3).join(" ")); }
  assert.ok(n > 38_000);
  const known = new Set([...BUILT, ...CORPUS].map((w) => w.normalize("NFC")));
  assert.deepEqual([...refused].filter(([k]) => !known.has(k.split(" ")[0].normalize("NFC"))).map(([k, l]) => `${k} ${l[0]}`), []);
});
