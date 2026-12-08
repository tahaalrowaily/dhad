// The Quran text Dhad shows (Tanzil «Simple», data/references/quran-simple.txt) read against a second source: the
// text QuranEnc.com gives with each tafsir (data/quran/quranenc-quran.json, written by tools/quranenc.ts fetch), in
// the Uthmani script of the Madina mushaf. Neither text is changed or shown here: both are folded to their bare
// letters only to be compared, and only Tanzil's words are ever written out.
//
// The two scripts spell many words differently on purpose (الصلاة and الصلوة، يا أيها and يٰأيها، the dagger alef,
// the small waw and yaa). Folding removes what is spelling: the vowels and every mark, the wasla, the dagger alef read
// as an alef, the alef written as a waw or a yaa with a dagger alef over it, the small yaa read in إبراهيم, the hamza's
// seat, and the spaces between words. What is left after that is shown as a difference, with Tanzil's words.
// Tanzil starts the first verse of every sura but al-Fatiha and al-Tawba with the basmala; QuranEnc does not. That is
// noted, and not counted.
//
//   node tools/quran-agreement.ts     → apps/site/public/data/agreement/quran-all/ (index.json, one file a sura)
//                                       and its line in apps/site/public/data/agreement/works.json
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

export const PROGRAM = "quran-agreement-0.1.0";
const DIR = "apps/site/public/data/agreement/quran-all";

/** A verse's letters, for comparison only: every mark and spelling convention folded away (see above). */
export function fold(text: string): string {
  return text.replace(/\u0653/g, "").normalize("NFC")
    .replace(/[\u0648\u0649\u064A]\u0670/g, "\u0627") // waw, alef maqsura or yaa carrying a dagger alef: an alef (الصلوة، رمى)
    .replace(/\u0670/g, "\u0627") // the dagger alef: an alef (الرحمن)
    .replace(/\u06E7/g, "\u064A") // the small high yaa read as a yaa (إبراهيم)
    .replace(/\u0635([\u064B-\u065F]*)\u06DC/g, "\u0633$1") // a saad with a small seen over it, read as a seen (بسطة)
    .replace(/\u0671/g, "\u0627") // the wasla
    .replace(/\u0622/g, "\u0621\u0627") // the madda: a hamza and an alef (آمنوا، ءامنوا)
    .replace(/[\u0623\u0625\u0626\u0654\u0655]/g, "\u0621") // a hamza on an alef or a yaa, or by itself (يئود)
    .replace(/\u0649/g, "\u064A")
    .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, "") // vowels, marks, pause signs, tatweel
    .replace(/[^\u0621-\u064A ]/g, "")
    .replace(/\s+/g, " ").trim();
}
/**
 * The verse's consonants: without the alef, the hamza, the waw and the yaa (which the Uthmani spelling writes, leaves
 * out or writes small: اليل، يحيي، داود، سأوريكم، أفإين) and without a letter written twice in a row, or the spaces.
 * Two verses equal here and not in fold() have the same words in two spellings.
 */
export const skeleton = (folded: string) => folded.replace(/[\u0627\u0621\u0624\u0648\u064A ]/g, "").replace(/(.)\1+/g, "$1");

/** Tanzil's words in the stretches where the two folded texts part (word by word, longest common run kept). */
function parts(a: string[], b: string[]): { at: number; n: number }[] {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: { at: number; n: number }[] = [];
  let i = 0, j = 0, open: { at: number; n: number } | null = null;
  const close = () => { if (open) { out.push(open); open = null; } };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { close(); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { j++; open ??= { at: i, n: 0 }; }
    else { open ??= { at: i, n: 0 }; open.n++; i++; }
  }
  close();
  return out;
}

/** The texts read against Tanzil's: each kept outside the repository (or ignored there) and never shown. */
const SOURCES = [
  {
    id: "quranenc", file: "data/quran/quranenc-quran.json",
    label: "نص المصحف في موسوعة القرآن الكريم (QuranEnc.com)", lineage: "QuranEnc", script: "الرسم العثماني",
    read: (d: any) => new Map<string, string>(d.verses.map((v: any) => [`${v.sura}:${v.aya}`, v.text])),
    about: (d: any) => ({ site: "https://quranenc.com", field: "arabic_text", via: d.via, fetched: d.fetched }),
  },
  {
    id: "quranpedia", file: "data/cache/quranpedia/mushafs-1.json",
    label: "مصحف حفص في الموسوعة القرآنية (Quranpedia.net)", lineage: "Quranpedia", script: "الرسم العثماني، موافقاً لطبعة مجمع الملك فهد",
    read: (d: any) => { const m = new Map<string, string>(); for (const su of d.data.surahs) for (const y of su.ayahs) m.set(`${su.id}:${y.number}`, y.text); return m; },
    about: (d: any) => ({ site: "https://quranpedia.net", dump: "https://quranpedia.net/dumps/mushafs-1.json.gz", mushaf: d.data.name, description: d.data.description, version: d.license?.version ?? null, license: "https://quranpedia.net/dumps/LICENSE.md" }),
  },
];

if (import.meta.main) {
  const tanzil = new Map<string, string>();
  for (const line of readFileSync("data/references/quran-simple.txt", "utf8").split(/\r?\n/)) {
    const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line);
    if (m) tanzil.set(`${m[1]}:${m[2]}`, m[3]);
  }
  // The basmala as Tanzil writes it: its own first verse of al-Fatiha.
  const BASMALA = fold(tanzil.get("1:1")!);
  const srcs = SOURCES.filter((x) => existsSync(x.file)).map((x) => { const d = JSON.parse(readFileSync(x.file, "utf8")); return { ...x, text: x.read(d), about: x.about(d) }; });
  if (!srcs.length) throw new Error("no second text: run tools/quranenc.ts fetch, or fetch the Quranpedia dump");
  const suras = JSON.parse(readFileSync("apps/site/public/data/suras.json", "utf8")) as { n: number; verses: number }[];
  rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });
  type C = { agree: number; differs: number; absent: number; spelling: number };
  const zero = (): C => ({ agree: 0, differs: 0, absent: 0, spelling: 0 });
  const total = { units: 0, all: 0, some: 0 }, per: Record<string, C> = Object.fromEntries(srcs.map((x) => [x.id, zero()]));
  const bySura: Record<number, { units: number; all: number; per: Record<string, C> }> = {};
  const differs: string[] = [];
  for (const s of suras) {
    const out: Record<string, any> = {}, c = { units: 0, all: 0, per: Object.fromEntries(srcs.map((x) => [x.id, zero()])) as Record<string, C> };
    for (let a = 1; a <= s.verses; a++) {
      const id = `quran/${s.n}/${a}`, t = tanzil.get(`${s.n}:${a}`);
      if (!t) throw new Error(`Tanzil has no ${s.n}:${a}`);
      c.units++;
      // Tanzil's words, without its pause signs (they fold to nothing).
      const tw = t.split(/\s+/).filter((w) => fold(w));
      const u: any = { s: {} };
      for (const src of srcs) {
        const o = src.text.get(`${s.n}:${a}`), k = c.per[src.id];
        if (!o) { u.s[src.id] = "x"; k.absent++; continue; }
        let ft = fold(t), e = 0;
        const fo = fold(o);
        // The basmala Tanzil puts at the head of a sura's first verse, which the others give apart.
        if (a === 1 && s.n !== 1 && ft.startsWith(BASMALA + " ") && !fo.startsWith(BASMALA)) { ft = ft.slice(BASMALA.length + 1); e = 4; }
        if (e) (u.e ??= {})[src.id] = e;
        if (ft.replace(/ /g, "") === fo.replace(/ /g, "")) { u.s[src.id] = "a"; k.agree++; }
        else if (skeleton(ft) === skeleton(fo)) { u.s[src.id] = "a"; (u.r ??= {})[src.id] = 1; k.agree++; k.spelling++; }
        else {
          u.s[src.id] = "d"; k.differs++;
          const words = tw.slice(e), at = parts(ft.split(" "), fo.split(" "));
          // Tanzil's words only: where the stretch is empty on Tanzil's side, the word before it marks the place.
          (u.d ??= {})[src.id] = at.map((p) => [words.slice(p.at, p.at + Math.max(p.n, 1)).join(" ") || words[words.length - 1], p.n ? "" : "+"]);
          differs.push(`${src.id} ${s.n}:${a}  ${u.d[src.id].map((x: string[]) => x[0] + (x[1] ? " (+)" : "")).join(" | ")}`);
        }
      }
      if (srcs.every((x) => u.s[x.id] === "a")) c.all++;
      out[id] = u;
    }
    writeFileSync(`${DIR}/${s.n}.json`, JSON.stringify(out) + "\n");
    bySura[s.n] = c;
    total.units += c.units; total.all += c.all;
    for (const x of srcs) for (const k of ["agree", "differs", "absent", "spelling"] as const) per[x.id][k] += c.per[x.id][k];
  }
  const sources = srcs.map((x) => ({ id: x.id, label: x.label, lineage: x.lineage, script: x.script, counts: per[x.id], source: x.about }));
  const counts = { units: total.units, all: total.all, agree: total.all, differs: total.units - total.all - 0, absent: 0 };
  const index = { program: PROGRAM, kind: "quran", key: "all", work: "Tanzil Quran Text (Simple)", base: { label: "نص مشروع تنزيل «Simple» كما يعرضه الموقع", source: "data/references/quran-simple.txt" }, sources, counts, suras: bySura, shard: "sura", made: new Date().toISOString().slice(0, 10) };
  writeFileSync(`${DIR}/index.json`, JSON.stringify(index, null, 1) + "\n");
  const wf = "apps/site/public/data/agreement/works.json";
  if (existsSync(wf)) {
    const all = JSON.parse(readFileSync(wf, "utf8")).filter((x: any) => !(x.kind === "quran" && x.key === "all"));
    writeFileSync(wf, JSON.stringify([...all, { kind: "quran", key: "all", work: index.work, sources: sources.map((x) => x.label), counts }]) + "\n");
  }
  writeFileSync("data/quran/agreement-differs.txt", differs.join("\n") + "\n");
  console.log(DIR, JSON.stringify(counts), JSON.stringify(per));
}
