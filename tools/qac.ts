// The Quranic Arabic Corpus (corpus.quran.com, morphology 0.4) as a reference for the agents' work on the Quran:
// each word's root and its case or mood, set on the words of Tanzil's «Simple» text the parsing and roots tasks use,
// so the sura page can count the corpus as a Source beside the owners (docs/PLAN-sources.md, step 6).
//
// The corpus offers its file only behind an e-mail form; the file is pinned by its sha256 in data/sources/qac.json and
// read from public mirrors that keep it verbatim (two of them, byte for byte the same, with the corpus's own header).
// The corpus's terms: verbatim copies only, its source named and linked, its notice kept in derived works. So the file
// is never changed or committed (data/cache is ignored), and every file written here carries the notice.
//
//   node tools/qac.ts   → apps/site/public/data/quran/qac/<sura>.json
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { morphFold } from "../packages/core/src/index.ts";

const PIN = JSON.parse(readFileSync("data/sources/qac.json", "utf8"));
const FILE = "data/cache/qac/" + PIN.file;
const OUT = "apps/site/public/data/quran/qac";

async function corpusText() {
  if (!existsSync(FILE)) {
    mkdirSync("data/cache/qac", { recursive: true });
    for (const url of PIN.mirrors) {
      const r = await fetch(url);
      if (!r.ok) continue;
      const b = Buffer.from(await r.arrayBuffer());
      if (createHash("sha256").update(b).digest("hex") === PIN.sha256) { writeFileSync(FILE, b); break; }
    }
  }
  const b = readFileSync(FILE);
  if (createHash("sha256").update(b).digest("hex") !== PIN.sha256) throw new Error(`${FILE} is not the pinned file`);
  return b.toString("utf8");
}

// Buckwalter, as the corpus writes it (with its extended letters for the Uthmani script).
const BW: Record<string, string> = {
  "'": "ء", ">": "أ", "&": "ؤ", "<": "إ", "}": "ئ", A: "ا", b: "ب", p: "ة", t: "ت", v: "ث", j: "ج", H: "ح", x: "خ", d: "د",
  "*": "ذ", r: "ر", z: "ز", s: "س", $: "ش", S: "ص", D: "ض", T: "ط", Z: "ظ", E: "ع", g: "غ", _: "", f: "ف", q: "ق", k: "ك",
  l: "ل", m: "م", n: "ن", h: "ه", w: "و", Y: "ى", y: "ي", "{": "ا", "`": "", "|": "آ",
};
const fromBW = (s: string) => [...s].map((c) => BW[c] ?? "").join("");
/** A word's letters with every long vowel, hamza seat and mark taken out: the two scripts agree on these. */
const skel = (s: string) => s.replace(/[ً-ٰٟۖ-ۭـ]/g, "").replace(/[اأإآٱءؤئوىي]/g, "").replace(/ة/g, "ه").replace(/ل+/g, "ل");
/** A root compared across spellings: hamza and alif one letter, ى as ي, a doubled last letter written once. */
export const rootKey = (r: string) => {
  const k = morphFold(r).replace(/[اء]/g, "ء").replace(/ى/g, "ي");
  return k.length === 3 && k[1] === k[2] ? k.slice(0, 2) : k;
};

const NOUNS = new Set(["N", "PN", "ADJ", "IMPN"]);
interface Word { skel: string; root: string; case: string }

/** The corpus's words, verse by verse: the stem's root, and the case (nouns) or mood (imperfect verbs) it gives. */
function corpusWords(text: string) {
  const verses = new Map<string, Word[]>();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\((\d+):(\d+):(\d+):(\d+)\)\t([^\t]*)\t([^\t]*)\t(.*)$/);
    if (!m) continue;
    const [, s, a, w, , form, , feat] = m, key = `${s}:${a}`;
    const l = verses.get(key) ?? []; verses.set(key, l);
    const i = Number(w) - 1;
    l[i] ??= { skel: "", root: "", case: "" };
    l[i].skel = skel(l[i].skel + fromBW(form));
    const f = feat.split("|");
    if (f[0] !== "STEM") continue;
    const pos = (f.find((x) => x.startsWith("POS:")) ?? "").slice(4), root = f.find((x) => x.startsWith("ROOT:"));
    if (root) l[i].root = fromBW(root.slice(5));
    if (NOUNS.has(pos)) l[i].case = f.includes("NOM") ? "رفع" : f.includes("ACC") ? "نصب" : f.includes("GEN") ? "خفض" : "";
    else if (pos === "V" && f.includes("IMPF")) l[i].case = f.includes("2FP") || f.includes("3FP") ? "" : f.includes("MOOD:SUBJ") ? "نصب" : f.includes("MOOD:JUS") ? "جزم" : "رفع";
  }
  // A verb with the emphatic nūn or the nūn of women is built, which the corpus does not mark on the stem.
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\((\d+):(\d+):(\d+):\d+\)\t[^\t]*\t[^\t]*\tSUFFIX\|\+n:EMPH/);
    if (m) { const x = verses.get(`${m[1]}:${m[2]}`)?.[Number(m[3]) - 1]; if (x) x.case = ""; }
  }
  return verses;
}

/**
 * Sets the corpus's words on Tanzil's. Pause marks and the basmala Tanzil prints over a sura's first verse are not
 * words of the corpus. With as many words on both sides they go one to one; otherwise by their letters, where two of
 * Tanzil's words may be one of the corpus's («يا أيها»، «بعد ما»): the corpus's root and case go to the one holding the
 * root's letters, or to the second where there is no root (the vocative's «أيها»).
 */
const BASMALA = ["بسم", "له", "لرحمن", "لرحم"];
function align(words: string[], theirs: Word[]) {
  const out: (Word | null)[] = words.map(() => null);
  let at = words.map((w, i) => i).filter((i) => /[ء-يٱ]/.test(words[i]));
  if (at.length > theirs.length && BASMALA.every((k, n) => at[n] !== undefined && skel(words[at[n]]) === k) && theirs[0]?.skel !== "بسم") at = at.slice(4);
  if (at.length === theirs.length) { at.forEach((i, n) => (out[i] = theirs[n])); return out; }
  let j = 0;
  for (let n = 0; n < at.length && j < theirs.length; n++) {
    const i = at[n], a = skel(words[i]), b = theirs[j];
    if (a === b.skel) { out[i] = b; j++; continue; }
    // Two or three of Tanzil's words as one of the corpus's («يا أيها»، «بعد ما»، «يا ابن أم»).
    let k = 0, joined = a;
    for (let m = 1; m <= 2 && at[n + m] !== undefined && !k; m++) { joined += skel(words[at[n + m]]); if (joined === b.skel) k = m; }
    if (k) {
      const r = skel(rootKey(b.root)), part = at.slice(n, n + k + 1);
      const holder = r ? part.find((x) => skel(words[x]).includes(r)) : undefined;
      out[holder ?? part[part.length - 1]] = b; n += k; j++; continue;
    }
    // Lost: one side has a word the other lacks; step over it where the next word agrees.
    if (theirs[j + 1] && a === theirs[j + 1].skel) { j++; n--; continue; }
    if (at[n + 1] !== undefined && skel(words[at[n + 1]]) === b.skel) continue;
    const b2 = theirs[j + 1] ? b.skel + theirs[j + 1].skel : "";
    j += b2 && a === b2 ? 2 : 1;
  }
  return out;
}

if (import.meta.main) {
  const corpus = corpusWords(await corpusText());
  const tanzil = readFileSync("data/references/quran-simple.txt", "utf8").split(/\r?\n/).map((l) => l.split("|")).filter((x) => x.length === 3);
  const notice = readFileSync(FILE, "utf8").split(/\r?\n/).filter((l) => l.startsWith("#")).slice(0, 30).map((l) => l.replace(/^#\s?/, "")).join("\n").trim();
  const bySura = new Map<number, Record<string, (string[] | 0)[]>>();
  let words = 0, set = 0, roots = 0, cases = 0;
  for (const [s, a, t] of tanzil) {
    const ours = t.split(/\s+/).filter(Boolean), theirs = corpus.get(`${s}:${a}`) ?? [];
    const al = align(ours, theirs);
    const v = (bySura.get(Number(s)) ?? (bySura.set(Number(s), {}), bySura.get(Number(s))!));
    v[a] = al.map((x) => (x && (x.root || x.case) ? [x.root, x.case] : 0));
    words += ours.length; set += al.filter(Boolean).length; roots += al.filter((x) => x?.root).length; cases += al.filter((x) => x?.case).length;
  }
  mkdirSync(OUT, { recursive: true });
  const source = { name: "Quranic Arabic Corpus", version: PIN.version, url: "https://corpus.quran.com", license: PIN.license, notice };
  for (const [s, verses] of bySura) writeFileSync(`${OUT}/${s}.json`, JSON.stringify({ source, verses }));
  console.log(`${words} words, ${set} set on the corpus's (${((set / words) * 100).toFixed(1)}%), ${roots} with a root, ${cases} with a case or mood`);
}
