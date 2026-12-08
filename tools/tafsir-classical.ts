// The classical tafsirs for the Quran page, from the dumps of Quranpedia.net (الموسوعة القرآنية), each pinned by its
// file's sha256 in the dumps manifest. Quranpedia files each book by printed page under the verses it treats, so a
// page often carries the end of one verse's commentary and the start of the next. This program does not take that
// filing as proof: it reads the whole book in order and cuts it only where the book quotes a verse (the verse's own
// words, matched against Tanzil's text after folding both: see fold() in quran-agreement.ts). Each piece starts at
// that quote and runs to the next proven one; a verse the book never quotes gets nothing. The text is exactly the
// book's: tags are read for line breaks and verse lines only, and nothing is written into it.
//
//   node tools/tafsir-classical.ts [key|all]   → apps/site/public/data/tafsir/<key>/<sura>.json and their lines in
//                                                 data/tafsir/index.json; the coverage of each book on stdout
// The dumps are read from data/cache/quranpedia/ (download https://quranpedia.net/dumps/tafsir-book-<id>.json.gz).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fold, skeleton } from "./quran-agreement.ts";

export const PROGRAM = "tafsir-classical-0.1.0";
const CACHE = "data/cache/quranpedia", BASE = "apps/site/public/data/tafsir";
const MANIFEST = `${CACHE}/manifest-2026-12-01.json`;
const AYA = new Set(["الآية", "الآيه", "الآيات", "الاية"].map((w) => key(w)));
let BASMALA: string[] = []; // Tanzil's basmala, as comparison keys (set by tanzil())
const SHORT = 420, PART = 1_000_000; // a piece longer than SHORT characters goes to a part file of about PART bytes

/** The works (Sunni tafsirs the project chose), their Quranpedia book, and the author's death year (AH). */
// Al-Sa'di and al-Shinqiti wrote in the last century: the page lists them with the contemporary tafsirs (modern).
export const WORKS: { key: string; qp: number; name: string; by: string; died: string; note?: string; modern?: boolean; held?: string }[] = [
  { key: "tabari", qp: 4, name: "جامع البيان عن تأويل آي القرآن", by: "الطبري", died: "٣١٠" },
  { key: "ibnkathir", qp: 136, name: "تفسير القرآن العظيم", by: "ابن كثير", died: "٧٧٤" },
  { key: "baghawi", qp: 2, name: "معالم التنزيل", by: "البغوي", died: "٥١٦" },
  { key: "qurtubi", qp: 366, name: "الجامع لأحكام القرآن", by: "القرطبي", died: "٦٧١" },
  { key: "ibnatiyya", qp: 350, name: "المحرر الوجيز في تفسير الكتاب العزيز", by: "ابن عطية", died: "٥٤٢" },
  { key: "zamakhshari", qp: 346, name: "الكشاف عن حقائق غوامض التنزيل", by: "الزمخشري", died: "٥٣٨", note: "الزمخشري معتزلي، وفي تفسيره أقوال على مذهب المعتزلة يخالفه فيها أهل السنة." },
  { key: "ibnjuzayy", qp: 345, name: "التسهيل لعلوم التنزيل", by: "ابن جزي الكلبي", died: "٧٤١", held: "its print quotes the verses inline, without marks or verse numbers: 452 of 6,236 verses can be proved (2026-12-09)" },
  { key: "nasafi", qp: 26, name: "مدارك التنزيل وحقائق التأويل", by: "النسفي", died: "٧١٠" },
  { key: "jalalayn", qp: 272, name: "تفسير الجلالين", by: "جلال الدين المحلي وجلال الدين السيوطي", died: "٨٦٤ و٩١١" },
  { key: "abussuud", qp: 37, name: "إرشاد العقل السليم إلى مزايا الكتاب الكريم", by: "أبو السعود", died: "٩٨٢" },
  { key: "shawkani", qp: 343, name: "فتح القدير", by: "الشوكاني", died: "١٢٥٠" },
  { key: "saadi", qp: 3, name: "تيسير الكريم الرحمن في تفسير كلام المنان", by: "عبد الرحمن بن ناصر السعدي", died: "١٣٧٦", modern: true },
  { key: "shinqiti", qp: 27796, name: "أضواء البيان في إيضاح القرآن بالقرآن", by: "محمد الأمين الشنقيطي", died: "١٣٩٣", modern: true },
];

const ENT: Record<string, string> = { nbsp: " ", quot: '"', amp: "&", lt: "<", gt: ">", apos: "'" };
const entities = (s: string) => s.replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m);

/** A page's HTML as text: lines at <br>, headings and verse rows; a verse of poetry as its two halves with a tab. */
function plain(html: string): { text: string; quotes: [number, number][] } {
  let out = "", prev = ""; const stack: (number | null)[] = [], quotes: [number, number][] = [];
  for (const t of html.match(/<[^>]*>|[^<]+/g) ?? []) {
    // Some dumps end a line with a bare carriage return: it is a line break like <br>.
    if (t[0] !== "<") { out += entities(t).replace(/[ \t]*[\r\n]+[ \t]*/g, "\n"); prev = ""; continue; }
    const tag = /^<\s*(\/?)\s*([a-z0-9]+)/i.exec(t); if (!tag) continue;
    const close = tag[1] === "/", name = tag[2].toLowerCase(), was = prev;
    prev = (close ? "/" : "") + name;
    if (name === "br" || name === "tr" || /^h\d$/.test(name) || name === "p" || name === "table") { if (out && !out.endsWith("\n")) out += "\n"; }
    else if (name === "td" && !close && was === "/td") out += "\t";
    else if (name === "span") {
      if (!close) stack.push(/book-ayah/.test(t) ? out.length : null);
      else { const s = stack.pop(); if (s != null) quotes.push([s, out.length]); }
    }
  }
  return { text: out.replace(/[ ]{2,}/g, " ").replace(/ *\n */g, "\n").replace(/\t /g, "\t"), quotes };
}

/** Tanzil's verses in order, each as its words' comparison keys (the basmala at the head of a first verse left out). */
function tanzil() {
  const verses: { s: number; a: number; keys: string[]; basmala?: boolean }[] = [];
  for (const line of readFileSync("data/references/quran-simple.txt", "utf8").split(/\r?\n/)) {
    const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line); if (!m) continue;
    verses.push({ s: +m[1], a: +m[2], keys: m[3].split(" ").map(key).filter(Boolean) });
  }
  // The basmala as Tanzil writes it (its own 1:1), left out where it heads another sura's first verse.
  const b = verses[0].keys;
  for (const v of verses) if (v.a === 1 && v.s !== 1 && b.every((k, j) => v.keys[j] === k)) { v.keys = v.keys.slice(b.length); v.basmala = true; }
  BASMALA = b;
  return verses;
}
/** A word's comparison key: its consonants (skeleton), or its folded letters where it has no consonant left. */
function key(w: string): string { const f = fold(w); return f ? skeleton(f) || f : ""; }

type Cut = { v: number[]; at: number };

function build(work: (typeof WORKS)[number], manifest: any, verses: ReturnType<typeof tanzil>) {
  const file = `tafsir-book-${work.qp}.json.gz`, entry = manifest.files.find((f: any) => f.name === file);
  if (!entry) throw new Error(`${file} is not in the manifest`);
  if ([].concat(...(manifest.removed_books ?? []).map((r: any) => r.books ?? [])).includes(work.qp as never)) throw new Error(`${file} was withdrawn by Quranpedia`);
  const buf = readFileSync(`${CACHE}/${file}`), sha = createHash("sha256").update(buf).digest("hex");
  if (sha !== entry.sha256) throw new Error(`${file}: sha256 ${sha} is not the manifest's`);
  const d = JSON.parse(gunzipSync(buf).toString("utf8"));
  const vi = new Map(verses.map((v, i) => [`${v.s}:${v.a}`, i]));

  // The book in reading order: every page once, in the order of the verses it is filed under.
  let text = ""; const marks: [number, number][] = [], pages: { at: number; part: string; page: number | null }[] = [];
  const hint: [number, number][] = verses.map(() => [-1, -1]), seen = new Map<string, { at: number }>();
  const rows = [...d.ayahs].sort((x: any, y: any) => x.surah - y.surah || x.ayah - y.ayah);
  // Some dumps hold a second, page-less copy of the book beside the paged print: the print is read alone when it is
  // most of the book (the editor and publisher credited are the print's).
  let paged = 0, loose = 0;
  for (const r of rows) for (const c of r.content) if (c.page == null) loose += c.text.length; else paged += c.text.length;
  const onlyPaged = paged >= 0.4 * (paged + loose);
  for (const r of rows) {
    const v = vi.get(`${r.surah}:${r.ayah}`); if (v == null) continue;
    for (const c of r.content) {
      if (onlyPaged && c.page == null) continue;
      // A page filed under several verses comes once for each, its text the same and only the verse it highlights
      // changed: it is read once, with every highlight kept, and counted under each of those verses.
      const p = plain(c.text), id = `${c.part}|${c.page}|${p.text}`, was = seen.get(id);
      if (was) {
        for (const [a, b] of p.quotes) marks.push([was.at + a, was.at + b]);
        if (hint[v][0] < 0 || was.at < hint[v][0]) hint[v][0] = was.at;
        hint[v][1] = Math.max(hint[v][1], was.at + p.text.length);
        continue;
      }
      if (text && !text.endsWith("\n")) text += /[.:؟!»)\]]\s*$/.test(text) ? "\n" : " ";
      const at = text.length;
      pages.push({ at, part: String(c.part ?? ""), page: c.page ?? null });
      for (const [a, b] of p.quotes) marks.push([at + a, at + b]);
      seen.set(id, { at }); text += p.text;
      if (hint[v][0] < 0) hint[v][0] = at;
      hint[v][1] = text.length;
    }
  }
  // Quotes the book marks: Quranpedia's verse spans, ﴿…﴾, {…}, and (…) right after «قوله» or «تعالى».
  // The third number is how sure the mark is: 2 for the book's own verse marks, 1 for (…) after «قوله».
  for (const m of marks) m.push(2);
  for (const re of [/﴿[^﴿﴾]{1,3000}﴾/g, /\{[^{}]{1,3000}\}/g]) for (const m of text.matchAll(re)) marks.push([m.index!, m.index! + m[0].length, 2]);
  for (const m of text.matchAll(/\(([^()]{1,1500})\)/g)) {
    if (/(قوله|تعالي|وجل|ثناؤه|سبحانه)$/.test(fold(text.slice(Math.max(0, m.index! - 40), m.index!)))) marks.push([m.index!, m.index! + m[0].length, 1]);
  }
  marks.sort((a, b) => a[0] - b[0]);
  // A quote followed by a citation («[المجادلة: ١٤]») is another verse brought in as evidence: never an anchor.
  const cite = marks.map((m) => /^[^\n[\]]{0,60}\[[^\]\n]{1,30}:\s*[٠-٩0-9]/.test(text.slice(m[1], m[1] + 110)));
  // A heading: the quote opens its line, or follows only a short «قوله تعالى» there.
  const heading = marks.map((m) => {
    const nl = text.lastIndexOf("\n", m[0] - 1) + 1, lead = text.slice(nl, m[0]);
    return !lead.trim() || (lead.length <= 80 && /(قوله|تعالي|وجل|ثناؤه|سبحانه|تاويل)/.test(fold(lead)));
  });

  // Words with their place, key and the marked quote they sit in (its index, or -1).
  const W: { at: number; k: string; q: number }[] = [];
  let mi = 0;
  for (const m of text.matchAll(/[^\s\d()[\]{}«»"'.,:;!؟،؛*\-﴿﴾…<>|/٠-٩]+/g)) {
    const k = key(m[0]); if (!k) continue;
    while (mi < marks.length && marks[mi][1] <= m.index!) mi++;
    let q = -1;
    for (let j = mi; j < marks.length && marks[j][0] <= m.index!; j++) if (m.index! < marks[j][1]) { q = j; break; }
    W.push({ at: m.index!, k, q });
  }
  const DIG = "٠١٢٣٤٥٦٧٨٩", arNum = (n: number) => String(n).replace(/\d/g, (d) => DIG[+d]);
  /** The word at `pos` is followed by the verse number `a`, as prints set it after a verse: «(١٠)». */
  const numbered = (pos: number, a: number) => { const m = /^\S*\s{0,3}[(﴿]\s?([٠-٩0-9]+)\s?[)﴾]/.exec(text.slice(pos, pos + 60)); return !!m && (m[1] === arNum(a) || m[1] === String(a)); };
  /** `pos` opens its line, or follows only a short «قوله تعالى:» there. */
  const lineStart = (pos: number) => { const nl = text.lastIndexOf("\n", pos - 1) + 1, lead = text.slice(nl, pos); return !lead.trim() || (lead.length <= 60 && /(قوله|تعالي|وجل|ثناؤه|سبحانه)/.test(fold(lead))); };
  const wordAt = (pos: number) => { let lo = 0, hi = W.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (W[mid].at < pos) lo = mid + 1; else hi = mid; } return lo; };

  // Find each verse, in order, after the last one found and before the end of the pages filed under it.
  const found: { w: number; q: number; end: number; cls: number }[] = verses.map(() => ({ w: -1, q: -1, end: -1, cls: 0 }));
  let from = 0;
  for (let i = 0; i < verses.length; i++) {
    const vk = verses[i].keys, n = vk.length; if (!n) continue;
    let endPos = hint[i][1];
    if (endPos < 0) for (let j = i + 1; j < verses.length; j++) if (hint[j][1] >= 0) { endPos = hint[j][1]; break; }
    if (endPos < 0) continue;
    const to = Math.min(wordAt(endPos), from + 400000);
    const at = new Map<string, number[]>(); vk.forEach((k, j) => { if (!at.has(k)) at.set(k, []); at.get(k)!.push(j); });
    let best: { w: number; cls: number; len: number } | null = null;
    for (let w = from; w < to; w++) {
      const js = at.get(W[w].k); if (!js) continue;
      for (const j of js) {
        let len = 0; while (j + len < n && w + len < W.length && W[w + len].k === vk[j + len]) len++;
        const q = W[w].q, marked = q >= 0;
        if (marked && cite[q]) continue;
        let qn = 0; if (marked) for (let t = w; t < W.length && W[t].q === q; t++) qn++;
        // A book that quotes the verse a few words at a time (﴿ذلك﴾ … ﴿الكتاب﴾ …): its marked words, in order.
        // The quote must open with the verse's first word («(ألم ذلك الكتاب)» proves al-Baqara 1, not 2); a chain goes
        // on only through quotes that each open with the verse's next word.
        // (A sura's first verse may be quoted after the basmala, in the same quote: ﴿بسم الله الرحمن الرحيم الم﴾.)
        const nb = BASMALA.length, afterB = verses[i].basmala && w >= nb && BASMALA.every((k, t) => W[w - nb + t].k === k && W[w - nb + t].q === q);
        const opens = marked && (w === 0 || W[w - 1].q !== q || (afterB && (w === nb || W[w - nb - 1].q !== q)));
        let chain = 0;
        if (opens && j === 0) for (let t = w, gap = 0; chain < n && t < W.length && gap <= 40; t++) {
          if (W[t].q < 0) { gap++; continue; }
          if (W[t].k !== vk[chain] || (gap > 0 && W[t - 1].q === W[t].q)) break;
          chain++; gap = 0;
        }
        // A verse of one or two words («الم»، «طه») is proved only by a quote of just it, or of it and the next verse.
        const alone = n >= 3 || len === qn || (len === n && W[w + len]?.q === q && W[w + len].k === verses[i + 1]?.keys[0]);
        let cls = !alone ? 0 : opens && j === 0 && (len >= Math.min(3, n) || (len >= 2 && len === qn) || chain >= Math.min(3, n)) ? (marks[q][2] === 2 ? (heading[q] ? 1 : 1.2) : (heading[q] ? 1.3 : 1.5))
          : marked && (len === n || len >= 4) ? 2
          // In running text: the whole verse followed by its own number «(١٠)»; or, at the start of a line, six of its
          // opening words (or all of a shorter verse), or its opening words followed by «الآية» (يا أيها الناس الآية).
          // Four words are not enough: «يا أيها الذين آمنوا» opens many verses.
          : !marked && j === 0 && len === n && numbered(W[w + len - 1].at, verses[i].a) ? 2.5
          : !marked && j === 0 && lineStart(W[w].at) && ((n >= 3 && len >= Math.min(6, n)) || (len >= 3 && len < n && AYA.has(W[w + len]?.k))) ? 3 : 0;
        if (cls && (!best || cls < best.cls)) best = { w, cls, len };
      }
      if (best?.cls === 1) break;
    }
    if (best) { found[i] = { w: best.w, q: W[best.w].q, end: best.w + best.len, cls: best.cls }; from = best.w + 1; }
  }

  // Verses quoted together (in one marked quote, or one run of the verse's words) share one piece.
  const cuts: Cut[] = [];
  for (let i = 0; i < verses.length; i++) {
    const f = found[i]; if (f.w < 0) continue;
    const last = cuts[cuts.length - 1], prev = last && found[last.v[last.v.length - 1]];
    if (last && last.v[last.v.length - 1] === i - 1 && verses[i - 1].s === verses[i].s && ((f.q >= 0 && f.q === prev.q) || (f.q < 0 && f.w - prev.end <= 2))) { last.v.push(i); continue; }
    // Start the piece at its line when the words before the quote on that line are a short heading («قوله تعالى:»).
    let pos = W[f.w].at;
    if (f.q >= 0) pos = Math.min(pos, marks[f.q][0]);
    const nl = text.lastIndexOf("\n", pos - 1) + 1, lead = text.slice(nl, pos);
    if (pos - nl <= 80 && !/[﴿{]/.test(lead) && /(قوله|تعالي|وجل|ثناؤه|سبحانه|تاويل|الايه|الايات)/.test(fold(lead)) && (!last || nl > last.at)) pos = nl;
    if (last && pos <= last.at) continue;
    cuts.push({ v: [i], at: pos });
  }

  // Each piece runs to the next one, or to the next sura's heading, whichever comes first.
  const out = new Map<number, any[]>(); let placed = 0;
  // How each placed verse was proved: a heading quote, another marked quote, the whole verse with its number, or its
  // opening words at the start of a line.
  const proof = { heading: 0, quote: 0, numbered: 0, words: 0 };
  for (let c = 0; c < cuts.length; c++) {
    const cut = cuts[c], v0 = verses[cut.v[0]], v1 = verses[cut.v[cut.v.length - 1]];
    let end = c + 1 < cuts.length ? cuts[c + 1].at : text.length;
    const nextS = c + 1 < cuts.length ? verses[cuts[c + 1].v[0]].s : 0;
    if (nextS && nextS !== v0.s) {
      let ln = cut.at;
      // The next sura's heading: a line that opens with «سورة …» or the basmala, or «سورة X مكية/مدنية» inside a line.
      while ((ln = text.indexOf("\n", ln + 1)) >= 0 && ln < end) { const f = fold(text.slice(ln + 1, ln + 60)); if (/^(تفسير )?سورة /.test(f) || f.startsWith("بسم الله الرحمن الرحيم")) { end = ln; break; } }
      for (const m of text.slice(cut.at, end).matchAll(/س\S{0,3}و\S{0,3}ر\S{0,3}ة/g)) {
        const at = cut.at + m.index!;
        if (/^سورة \S+( \S+)? (مكية|مدنية)/.test(fold(text.slice(at, at + 80)))) { end = Math.min(end, at); break; }
      }
    }
    const body = text.slice(cut.at, end).trim(); if (!body) continue;
    let pg = pages[0]; for (const p of pages) { if (p.at <= cut.at) pg = p; else break; }
    if (!out.has(v0.s)) out.set(v0.s, []);
    out.get(v0.s)!.push({ aya: v0.a, ...(v1.a !== v0.a ? { to: v1.a } : {}), text: body, ...(pg.page != null ? { pg: `${pg.part}/${pg.page}` } : {}) });
    placed += cut.v.length;
    for (const i of cut.v) { const c = found[i].cls; proof[c === 1 ? "heading" : c <= 2 ? "quote" : c === 2.5 ? "numbered" : "words"]++; }
  }
  return { d, entry, out, placed, onlyPaged, proof };
}

if (import.meta.main) {
  const want = process.argv[2] ?? "all";
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8")), verses = tanzil();
  const idxFile = `${BASE}/index.json`, index: any[] = existsSync(idxFile) ? JSON.parse(readFileSync(idxFile, "utf8")) : [];
  const report: Record<string, number> = {};
  for (const w of WORKS) {
    if (want !== "all" && want !== w.key) continue;
    if (!existsSync(`${CACHE}/tafsir-book-${w.qp}.json.gz`)) { console.error(`${w.key}: no dump in ${CACHE}`); continue; }
    const { d, entry, out, placed, onlyPaged, proof } = build(w, manifest, verses), b = d.book;
    const meta = {
      key: w.key, name: w.name, by: w.by, died: w.died, ...(w.note ? { note: w.note } : {}), group: w.modern ? "modern" : "classic", lineage: "Quranpedia",
      site: "الموسوعة القرآنية (Quranpedia.net)", url: "https://quranpedia.net",
      print: { editor: b.mohaqeq?.ar_name ?? b.mohaqeq ?? null, publisher: b.nasher ?? null, year: b.publish_year ?? null, edition: b.edition || null, vols: [...out.values()].flat().reduce((m: number, e: any) => Math.max(m, +(e.pg ?? "1").split("/")[0] || 1), 1) },
      dump: { file: `https://quranpedia.net/dumps/${entry.name}`, sha256: entry.sha256, built: entry.built_at, manifest: manifest.version, license: "https://quranpedia.net/dumps/LICENSE.md", licenseVersion: d.license?.version ?? null },
      program: PROGRAM, placed, units: verses.length, proof, read: onlyPaged ? "the paged print" : "the dump as it is",
    };
    rmSync(`${BASE}/${w.key}`, { recursive: true, force: true });
    // A book held back is measured, not published: its files and its line in the index go.
    if (w.held) { const i = index.findIndex((e) => e.key === w.key); if (i >= 0) index.splice(i, 1); console.log(`${w.key.padEnd(12)} ${placed} of ${verses.length} verses: held (${w.held})`); continue; }
    mkdirSync(`${BASE}/${w.key}`, { recursive: true });
    // A sura's file is light: each piece whole when it is short, else its first words (head) and the part file
    // (<sura>-<n>.json, about a megabyte each) that has it whole, loaded when a reader opens the piece.
    for (const [s, list] of out) {
      const parts: any[][] = []; let size = PART;
      const head = list.map((e) => {
        if (e.text.length <= SHORT) return e;
        if (size >= PART) { parts.push([]); size = 0; }
        parts[parts.length - 1].push({ aya: e.aya, text: e.text }); size += Buffer.byteLength(e.text);
        const flat = e.text.replace(/[\n\t]+/g, " "), c = flat.lastIndexOf(" ", 400);
        return { aya: e.aya, ...(e.to ? { to: e.to } : {}), head: flat.slice(0, c > 200 ? c : 400), n: e.text.length, p: parts.length, ...(e.pg ? { pg: e.pg } : {}) };
      });
      writeFileSync(`${BASE}/${w.key}/${s}.json`, JSON.stringify({ key: w.key, name: w.name, by: w.by, sura: s, verses: head }) + "\n");
      parts.forEach((v, i) => writeFileSync(`${BASE}/${w.key}/${s}-${i + 1}.json`, JSON.stringify({ key: w.key, sura: s, part: i + 1, verses: v }) + "\n"));
    }
    const i = index.findIndex((e) => e.key === w.key); if (i >= 0) index[i] = meta; else index.push(meta);
    report[w.key] = placed;
    console.log(`${w.key.padEnd(12)} ${String(placed).padStart(5)} of ${verses.length} verses (${(placed / verses.length * 100).toFixed(1)}%), ${out.size} suras; proved by ${JSON.stringify(proof)}`);
  }
  // QuranEnc's tafsirs first, then the classical works in the order above.
  const order = (e: any) => e.lineage === "Quranpedia" ? 100 + WORKS.findIndex((w) => w.key === e.key) : 0;
  index.sort((a, b) => order(a) - order(b));
  writeFileSync(idxFile, JSON.stringify(index, null, 1) + "\n");
}
