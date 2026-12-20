// The catalogue in memory: read once for each running copy of the site, then asked by every page.
import { art } from "./art.js";
import { N, bare, count, esc, num, url } from "./kit.js";

export const KIND_AR = { scan: "كتاب مصوَّر", book: "كتاب", diwan: "ديوان", dictionary: "معجم", hadith: "كتاب حديث", quran: "القرآن الكريم", proverbs: "أمثال", narrators: "رواة" };
export const KIND_MANY = { scan: "الكتب المصوَّرة", book: "الكتب المكتوبة", diwan: "الدواوين", dictionary: "المعاجم", hadith: "كتب الحديث", quran: "القرآن الكريم", proverbs: "الأمثال", narrators: "رواة الحديث" };
export const UNIT = { scan: ["صفحة", "صفحتان", "صفحات", "صفحة"], book: ["جزء", "جزآن", "أجزاء", "جزءاً"], diwan: ["قصيدة", "قصيدتان", "قصائد", "قصيدة"], dictionary: ["مادة", "مادتان", "مواد", "مادة"], hadith: ["رواية", "روايتان", "روايات", "رواية"], quran: ["سورة", "سورتان", "سور", "سورة"], proverbs: ["مثل", "مثلان", "أمثال", "مثلاً"], narrators: ["راوٍ", "راويان", "رواة", "راوياً"], tr: ["مقطع", "مقطعان", "مقاطع", "مقطعاً"] };
export const COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "الموطأ", ahmad: "مسند أحمد" };
/** The kinds of the library, each with its own page. */
export const KINDS = [["quran", "القرآن الكريم", "/quran"], ["hadith", "الحديث", "/hadith"], ["diwan", "الشعر", "/poetry"], ["dict", "المعاجم", "/dictionaries"], ["book", "كتب التراث", "/books"], ["proverb", "الأمثال", "/proverbs"], ["scan", "الكتب المصوّرة", "/scans"], ["tr", "كتب تُترجم", "/translations"]];
const ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر"];
export const centName = (c) => (c === 15 ? "بلا تاريخ" : c === 1 ? "القرن الأول وما قبله" : "القرن " + ORD[c - 1]);

let ready = null;
export const asset = async (env, path) => { const r = await env.ASSETS.fetch(new URL(path, "https://dhadproject.org")); if (!r.ok) throw new Error("no " + path); return r.json(); };
const kept = new Map();
/** A data file of the site, kept in memory once read. Only for the small ones. */
export const keep = (env, path) => { if (!kept.has(path)) kept.set(path, asset(env, path).catch((e) => { kept.delete(path); throw e; })); return kept.get(path); };

export function loadWorks(env) {
  return (ready ??= (async () => {
    const [d, x] = await Promise.all([asset(env, "/data/site/works.json"), asset(env, "/data/site/extra.json")]);
    return build(d, x);
  })().catch((e) => { ready = null; throw e; }));
}

export function build(d, extra) {
  const W = d.rows.map((r, i) => ({ i, id: r[0], slug: r[1] || r[0], title: r[2], author: r[3], died: r[4], kind: d.K[r[5]], hall: r[6], size: r[7], printed: r[8], weight: r[9], cover: extra.covers?.[r[0]], lead: r[10] ? r[10] - 1 : i, press: extra.halls[r[6]]?.id === "press" }));
  const byId = new Map(W.map((w) => [w.id, w])), byHref = new Map(), copies = new Map(), key = W.map((w) => bare(w.title)), au = W.map((w) => bare(w.author));
  for (const w of W) { byHref.set(w.kind + "/" + w.slug, w); if (w.lead !== w.i) copies.set(w.lead, [...(copies.get(w.lead) ?? []), w.i]); }
  const cols = {}; for (const c in COL) cols[c] = W.find((w) => w.kind === "hadith" && w.title === (c === "malik" ? w.title : COL[c]) && (c !== "malik" || /موطأ/.test(w.title)));
  return { W, byId, byHref, copies, key, au, cols, extra, halls: extra.halls, suras: extra.suras, ofKind: (k) => W.filter((w) => w.kind === k) };
}

/** A name written «الشافعي، محمد بن إدريس» is shown the way it is said. */
export const first = (a) => { const s = (/[ء-ي]/.test(a) ? String(a).replace(/\s*[A-Za-z][A-Za-z .,'-]*$/, "") : String(a)).split("،"); return s.length === 2 && s[1].trim().length < 24 ? (s[1].trim() + " " + s[0]).trim() : s[0]; };
export const died = (w) => (w.died > 1 ? `ت ${num(w.died)} هـ` : w.died === 1 ? "جاهلي" : "");
export const sizeOf = (w) => (w.size ? count(w.size, ...UNIT[w.kind]) : "");
/** The Quran has no author line; other works with no name say so. */
export const byLine = (w) => (w.kind === "quran" || (w.press && !w.author) ? "" : w.author ? first(w.author) : "مؤلف غير معروف");
export const cent = (w) => (w.died ? Math.min(14, Math.max(1, Math.ceil(w.died / 100))) : 15);
export const isText = (w) => w.kind !== "scan";
export const stateOf = (w) => (isText(w) ? 2 : 0);
export const kindKey = (w) => ({ dictionary: "dict", proverbs: "proverb", narrators: "hadith" })[w.kind] ?? w.kind;
const COL_OF = [[/^0256Bukhari/, "bukhari"], [/^0261Muslim/, "muslim"], [/^0275AbuDawud/, "abudawud"], [/^0279.*Tirmidhi/, "tirmidhi"], [/^0303.*Nasai/, "nasai"], [/^0273.*Maja/, "ibnmajah"], [/^0179Malik/, "malik"], [/^0241/, "ahmad"]];
export const colOf = (w) => { const b = w.id.replace(/^citation\//, ""); return (COL_OF.find((x) => x[0].test(b)) ?? [])[1] ?? ""; };

/** Where a work lives. One address for each, by the kind it is. */
export const href = (w) => (w.kind === "quran" ? "/quran" : w.kind === "hadith" ? "/hadith/" + colOf(w) : w.kind === "diwan" ? "/poetry/" + w.slug : w.kind === "book" ? "/books/" + w.slug : w.kind === "dictionary" ? "/dictionaries/" + w.slug : w.kind === "proverbs" ? "/proverbs/" + w.slug : w.kind === "narrators" ? "/narrators" : "/scans/" + encodeURIComponent(w.slug));

/** The sums and lists of the library. q: what is typed, k kind, h science, c century, a author, w state. */
const FIELD = { k: (w) => w.kind, h: (w) => (w.hall < 0 ? "other" : w.hall), c: (w) => String(cent(w)) };
export const SORT = { "": "المقترح", old: "الأقدم", new: "الأحدث", az: "العنوان" };
export function pick(C, q) {
  const s = bare(q.q), on = ["k", "h", "c"].filter((f) => q[f]), n = { k: {}, h: {}, c: {} }, rows = [], st = [0, 0, 0];
  const val = (f, w) => (f === "h" ? (w.hall < 0 ? "other" : C.halls[w.hall].id) : FIELD[f](w));
  for (const w of C.W) {
    if ((q.a && w.author !== q.a) || (s && !(C.key[w.i] + " " + C.au[w.i]).includes(s))) continue;
    const miss = on.filter((f) => val(f, w) !== q[f]), s0 = stateOf(w); if (!miss.length) st[s0]++;
    if (q.w && (q.w === "open") !== (s0 === 2)) continue;
    if (!miss.length) { rows.push(w); for (const f in n) { const v = val(f, w); n[f][v] = (n[f][v] || 0) + 1; } } else if (miss.length === 1) { const v = val(miss[0], w); n[miss[0]][v] = (n[miss[0]][v] || 0) + 1; }
  }
  const d = (w) => w.died || 9999;
  rows.sort({ old: (a, b) => d(a) - d(b) || b.weight - a.weight, new: (a, b) => (d(b) % 9999) - (d(a) % 9999) || b.weight - a.weight, az: (a, b) => a.title.localeCompare(b.title, "ar"), "": (a, b) => b.weight - a.weight || d(a) - d(b) }[q.s || ""] ?? ((a, b) => b.weight - a.weight));
  return { rows, n, st };
}
/** Books and authors by name: what starts with the words comes first. */
export function findWorks(C, q) {
  const s = bare(q); if (s.length < 2) return { books: [], authors: [] };
  const books = [], au = new Map(), short = s.replace(/^ال/, "");
  for (const w of C.W) {
    const t = C.key[w.i], a = C.au[w.i], inA = a && a.includes(s);
    if (inA) { const o = au.get(w.author) ?? { name: w.author, died: w.died, n: 0, best: -99 }; o.n++; if (w.weight > o.best) { o.best = w.weight; o.died = w.died; } au.set(w.author, o); }
    if (t.includes(s) || (inA && s.length > 2)) books.push([w, w.weight + (t === s ? 40 : t.startsWith(s) || t.startsWith(short) ? 12 : t.includes(s) ? 6 : 0)]);
  }
  return { books: books.sort((x, y) => y[1] - x[1]).map((x) => x[0]), authors: [...au.values()].sort((x, y) => y.n - x.n) };
}
export const worksCount = (n) => count(n, "عمل", "عملان", "أعمال", "عملاً").replace(/^عمل$/, "عمل واحد");
export const authorHref = (a) => url("/library", { a });

/** Other works of the author. Copies of one book count as one. */
export const sameAuthor = (C, w) => (w.author ? C.W.filter((x) => x.author === w.author && x.i !== w.i && x.lead !== w.lead && x.lead === x.i).sort((a, b) => b.weight - a.weight) : []);
export const copiesOf = (C, w) => [w.lead, ...(C.copies.get(w.lead) ?? [])].filter((i) => i !== w.i).map((i) => C.W[i]);

/* ---------- covers: a printed page for a scan, a set binding for a typed text, by science and kind ---------- */
const DYE = [[["#0d5945", "#e6c15c"], ["#124a5c", "#f0d79a"]], [["#1d3d78", "#9fc2f2"], ["#27306b", "#f2b65d"]], [["#4c2a63", "#dcaeea"], ["#5f2136", "#f3bda2"]], [["#b4271f", "#ffcfae"], ["#8a1b45", "#f9b6bf"], ["#c5480f", "#ffe09c"]], [["#f0b21b", "#7a3a00"], ["#e9752b", "#4e1500"]], [["#0c6c7c", "#b4ecf2"], ["#0f5560", "#ffcd70"]], [["#6a4120", "#f0cb94"], ["#403a2b", "#dcc37f"]], [["#36414f", "#c5d5e8"], ["#54333a", "#eec1b4"]], [["#1b6a3c", "#c5f0a7"], ["#23584f", "#f2d06b"]], [["#4a4f57", "#d5d9df"]]];
const seed = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const star = (x, y, r, n, k) => { let p = ""; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, q = i % 2 ? r * k : r; p += (i ? "L" : "M") + (x + Math.sin(a) * q).toFixed(1) + " " + (y - Math.cos(a) * q).toFixed(1); } return p + "Z"; };
const MOTIF = [
  [60, 60, (c) => `<path fill="${c}" d="${star(30, 30, 27, 8, 0.765)}"/><path fill="${c}" d="${star(0, 0, 11, 4, 0.5)}${star(60, 0, 11, 4, 0.5)}${star(0, 60, 11, 4, 0.5)}${star(60, 60, 11, 4, 0.5)}"/>`],
  [56, 96.99, (c) => `<path fill="${c}" d="${star(28, 24.25, 25, 6, 0.577)}${star(0, 72.75, 25, 6, 0.577)}${star(56, 72.75, 25, 6, 0.577)}"/>`],
  [56, 56, (c) => `<g fill="none" stroke="${c}" stroke-width="7"><circle cx="0" cy="56" r="14"/><circle cx="0" cy="56" r="32"/><circle cx="0" cy="56" r="50"/><circle cx="56" cy="56" r="14"/><circle cx="56" cy="56" r="32"/><circle cx="56" cy="56" r="50"/></g>`],
  [48, 64, (c) => `<path fill="${c}" d="M24 4C34 14 42 22 42 36v24H30V40c0-6-2-10-6-14-4 4-6 8-6 14v20H6V36C6 22 14 14 24 4Z"/>`],
  [50, 50, (c) => `<path fill="${c}" d="M25 0 50 25 25 50 0 25Z"/><path fill="${c}" fill-opacity=".45" d="M0 0h13L0 13ZM50 0v13L37 0ZM0 50V37l13 13ZM50 50H37l13-13Z"/>`],
  [72, 72, (c) => `<path fill="none" stroke="${c}" stroke-width="5" d="${star(36, 36, 33, 8, 0.765)}${star(36, 36, 17, 8, 0.765)}M36 0v8M36 72v-8M0 36h8M72 36h-8"/>`],
];
/** The patterns as one style sheet, so a page of fifty covers does not carry fifty drawings: .mo-<pattern>-<colour>. */
export const motifCss = () => DYE.flatMap((set, h) => set.map(([, l], s) => MOTIF.map(([w, hh, d], m) => `.mo-${h}${s}${m}{--m:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${hh}' width='${w}' height='${hh}'>${d(l)}</svg>`)}")}`).join("\n"))).join("\n");
/** Real pictures of title pages kept with the site. */
const PIC = { "AAlexandrina-224000": "/a/img/mutanabbi-1861.jpg" };
/** A title set whole on a drawn cover: the largest size at which all its words fit the box, W wide and H high (in hundredths of the cover's width).
 *  A title too long for the smallest size gives up its subtitle, never a part of a sentence with dots after it. */
const lines = (words, n) => { let k = 1, at = 0; for (const w of words) { if (at && at + 1 + w > n) { k++; at = 0; } at += (at ? 1 : 0) + w; } return k; };
const size = (t, W, H, em, top) => { const words = t.split(/\s+|(?<=[-–])(?=\S)/).map((w) => w.length), long = Math.max(...words); for (let fs = top; fs >= 5.4; fs -= 0.2) if (long * em * fs <= W && lines(words, W / (em * fs)) * 1.42 * fs <= H) return fs; return 0; };
export function setTitle(title, W, H, em, top) {
  let t = String(title).replace(/\s+/g, " ").trim(), fs = size(t, W, H, em, top);
  for (const cut of [/\s*[:;؛/(\[].*$/, /\s*[.,،].*$/]) if (!fs && t.replace(cut, "").length > 3) { const s = t.replace(cut, ""); fs = size(s, W, H, em, top); if (fs) t = s; }
  while (!fs && t.includes(" ")) { t = t.replace(/\s+\S*$/, "").replace(/(\s+\p{Ll}{1,3})+$/u, ""); fs = size(t, W, H, em, top); }
  return [esc(t.replace(/[\s,;:،؛.…]+$/, "")), (fs || 5.4).toFixed(1)];
}
const byName = (s, n = 34) => { const t = String(s); return (t.length <= n ? t : t.slice(0, n + 1).replace(/\s\S*$/, "")).replace(/[\s,;،&]+$/, ""); };
/** What a scanned book is drawn with, by its hall: patterns, doors, stars and lines alone for the Quran, hadith and fiqh. */
const HALL_ART = ["sacred", "sacred", "sacred", "poetry", "stories", "language", "arabs", "society", "science", "press"];
export function cover(w) {
  const pic = PIC[w.id]; if (pic) return `<span class="ck pic"><img src="${pic}" alt="" loading="lazy" decoding="async"></span>`;
  const au = byName(String(w.author).split("،")[0], 26);
  if (w.cover) return photo("scan-" + w.id, w.cover);
  if (w.kind === "scan") { const a = art(w.id, HALL_ART[w.hall]), [t, fs] = setTitle(w.title, 81, a.box[1] - 12, 0.52, 16); return `<span class="ck art ar" style="--fs:${fs}cqw;--c:${a.bg};--t:${a.ink};--y:${a.box[0].toFixed(0)}cqw;--h:${a.box[1]}cqw" aria-hidden="true">${a.svg}<span class="ck-x"><b>${t}</b><i>${esc(au)}</i></span></span>`; }
  const s = seed(w.title + w.author), h = w.hall < 0 ? 9 : w.hall, n = s % DYE[h].length, [c, l] = DYE[h][n], m = w.kind === "diwan" ? 5 : w.kind === "dictionary" ? 4 : w.kind === "hadith" ? 3 : s % 5;
  const [t, fs] = w.kind === "dictionary" ? setTitle(w.title, 54, 100, 0.56, 14.5) : setTitle(w.title, 78, w.kind === "diwan" ? 42 : 56, w.kind === "diwan" ? 0.46 : 0.56, 14.5);
  return `<span class="ck bk k-${w.kind} mo-${h}${n}${m}" style="--fs:${fs}cqw;--c:${c}${h === 4 ? ";--t:" + l : ""};--ms:${[34, 30, 34, 26, 26, 46][m]}cqw" aria-hidden="true"><span class="ck-m"></span><b>${t}</b><i>${esc(au)}</i></span>`;
}
/** A picture of the book's own cover or title page, whole, standing on the shelf. */
const photo = (id, [w, h]) => `<span class="ck-b" style="--r:${(w / h).toFixed(3)}"><span class="ck pic"><img src="/pics/${esc(encodeURIComponent(id))}/cover.jpg" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></span></span>`;
/** A translated book: its own old cover where one is kept, else a card with its original title. In a row (`small`) the card has the title alone. */
export function trCover(b, small = false) {
  if (b.cover) return photo(b.id, b.cover);
  const a = art(b.id, b.subject), other = /[^\u0000-\u024f\u2000-\u206f]/.test(b.title), [t, fs] = setTitle(b.title, 81, a.box[1] - (small ? 3 : 12), other ? 0.78 : a.serif ? 0.64 : 0.66, 15);
  return `<span class="ck art${a.serif ? " serif" : ""}" dir="ltr" lang="${esc(b.lang)}" style="--fs:${fs}cqw;--c:${a.bg};--t:${a.ink};--y:${a.box[0].toFixed(0)}cqw;--h:${a.box[1]}cqw" aria-hidden="true">${a.svg}<span class="ck-x"><b>${t}</b>${small ? "" : `<i>${esc(byName(String(b.author ?? "").replace(/\s*\([^)]*\)/g, "")))}</i>`}</span></span>`;
}
export const sums = (C) => ({ verses: C.extra.verses, total: C.W.length, text: N(C.W.length) });
