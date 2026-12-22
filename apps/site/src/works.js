// The catalogue in memory: read once for each running copy of the site, then asked by every page.
import { art } from "./art.js";
import { N, bare, count, esc, num } from "./kit.js";

export const KIND_AR = { scan: "كتاب ممسوح ضوئياً", book: "كتاب", diwan: "ديوان", dictionary: "معجم", hadith: "كتاب حديث", quran: "القرآن الكريم", proverbs: "أمثال", narrators: "رواة" };
export const KIND_MANY = { scan: "الكتب الممسوحة ضوئياً", book: "كتب التراث", diwan: "الدواوين", dictionary: "المعاجم", hadith: "كتب الحديث", quran: "القرآن الكريم", proverbs: "الأمثال", narrators: "رواة الحديث" };
export const UNIT = { scan: ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"], book: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"], diwan: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], dictionary: ["مادة", "مادتان", "مواد", "مادة"], hadith: ["رواية", "روايتان", "روايات", "رواية"], quran: ["سورة", "سورتان", "سور", "سورة"], proverbs: ["مثل", "مثلان", "أمثال", "مثلاً"], narrators: ["راوٍ", "راويان", "رواة", "راوياً"], tr: ["مقطع", "مقطعان", "مقاطع", "مقطعاً"] };
export const COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "الموطأ", ahmad: "مسند أحمد" };
/** The kinds of the library, each with its own page. */
export const KINDS = [["quran", "القرآن الكريم", "/quran"], ["hadith", "الحديث", "/hadith"], ["diwan", "الشعر", "/poetry"], ["dict", "المعاجم", "/dictionaries"], ["book", "كتب التراث", "/books"], ["proverb", "الأمثال", "/proverbs"], ["scan", "الكتب الممسوحة ضوئياً", "/scans"], ["tr", "كتب تُترجم", "/translations"]];
const ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر"];
export const centName = (c) => (c === 15 ? "بلا تاريخ" : c === 1 ? "القرن الأول وما قبله" : "القرن " + ORD[c - 1]);

/** One copy of a thing for every reader of this running copy of the site. What another reader's request began may never end
 * (they left, and the runtime stopped it), so one who waits begins it again after a moment (as apps/api/src/shared.ts). */
export function once(make, patience = 2500) {
  let value, done = false, going = null;
  const begin = (a) => { const p = make(...a).then((v) => { value = v; done = true; return v; }).finally(() => { if (going === p) going = null; }); going = p; p.catch(() => {}); return p; };
  const join = (g, a) => { let t; return Promise.race([g, new Promise((ok, no) => { t = setTimeout(() => (done ? Promise.resolve(value) : going && going !== g ? join(going, a) : begin(a)).then(ok, no), patience); })]).finally(() => clearTimeout(t)); };
  return (...a) => (done ? Promise.resolve(value) : going ? join(going, a) : begin(a));
}
export const asset = async (env, path) => { const r = await env.ASSETS.fetch(new URL(path, "https://dhadproject.org")); if (!r.ok) throw new Error("no " + path); return r.json(); };
const kept = new Map();
/** A data file of the site, kept in memory once read. Only for the small ones. */
export const keep = (env, path) => { if (!kept.has(path)) kept.set(path, once((e) => asset(e, path))); return kept.get(path)(env); };

export const loadWorks = once(async (env) => {
  const [d, x] = await Promise.all([asset(env, "/data/site/works.json"), asset(env, "/data/site/extra.json")]);
  return build(d, x);
});

/** An author the libraries wrote in two ways («ابن حزم، علي بن أحمد» and «إبن حزم، علي بن احمد») is one person. Two names
 * are joined when they read the same and what is known of the deaths agrees; a long name of unknown death stays alone,
 * except the few known here. Gives each way of writing the one name it stands under. */
const SAME = { "المتنبي، أبو الطيب أحمد بن الحسين": "المتنبي", "الثعالبي، أبو منصور عبد الملك بن محمد": "الثعالبي" };
/** «سيالكوتي: عبد الحكيم» and «سيالكوتي، عبد الحكيم،» are one way of writing a name. */
const spelled = (a) => a.replace(/\s*[,:;]\s+/g, "، ").replace(/[\s،,;:]+$/, "");
/** «مؤلف مجهول» is nobody: his books stand without an author, and he has no page. */
const NOBODY = /^\(?(?:مؤلف |مترجم )?مجهول\)?(?=$|،)/;
export function oneAuthor(W) {
  const G = new Map(), who = new Map();
  for (const w of W) if (w.author && !NOBODY.test(w.author)) { const a = SAME[w.author] ?? spelled(w.author), k = bare(first(a)); if (!G.has(k)) G.set(k, new Map()); const m = G.get(k), o = m.get(a) ?? { n: 0, d: [], cut: a.includes("،") && bare(first(a)).length < bare(a).length }; o.n++; if (w.died > 1) o.d.push(w.died); m.set(a, o); who.set(w.author, a); }
  const to = new Map();
  for (const m of G.values()) {
    const L = [...m].filter(([, o]) => o.d.length || !o.cut), D = L.flatMap(([, o]) => o.d); if (L.length < 2 || Math.max(...D) - Math.min(...D) > 12) continue;
    const top = L.sort((a, b) => b[1].n - a[1].n || (b[0].match(/[أإآ]/g)?.length ?? 0) - (a[0].match(/[أإآ]/g)?.length ?? 0))[0][0]; for (const [a] of L) to.set(a, top);
  }
  for (const [a, b] of who) who.set(a, to.get(b) ?? b);
  return who;
}

export function build(d, extra) {
  const W = d.rows.map((r, i) => ({ i, id: r[0], slug: r[1] || r[0], title: r[2], author: r[3], died: r[4], kind: d.K[r[5]], hall: r[6], size: r[7], printed: r[8], weight: r[9], cover: extra.covers?.[r[0]], lead: r[10] ? r[10] - 1 : i, press: extra.halls[r[6]]?.id === "press" }));
  const who = oneAuthor(W); for (const w of W) { w.who = who.get(w.author) ?? ""; if (!w.who && !w.author?.includes("،")) w.author = ""; }
  const byId = new Map(W.map((w) => [w.id, w])), byHref = new Map(), copies = new Map(), key = W.map((w) => bare(w.title)), au = W.map((w) => bare(w.author));
  for (const w of W) { byHref.set(w.kind + "/" + w.slug, w); if (w.lead !== w.i) copies.set(w.lead, [...(copies.get(w.lead) ?? []), w.i]); }
  const cols = {}; for (const c in COL) cols[c] = W.find((w) => w.kind === "hadith" && w.title === (c === "malik" ? w.title : COL[c]) && (c !== "malik" || /موطأ/.test(w.title)));
  return { W, who, byId, byHref, copies, key, au, cols, extra, halls: extra.halls, suras: extra.suras, ofKind: (k) => W.filter((w) => w.kind === k) };
}

/** A name written «الشافعي، محمد بن إدريس» is shown the way it is said. */
export const first = (a) => { const s = (/[ء-ي]/.test(a) ? String(a).replace(/\s*[A-Za-z][A-Za-z .,'-]*$/, "") : String(a)).split("،"); return s.length === 2 && /^ترجمة /.test(s[1].trim()) ? s.join("،") : s.length === 2 && s[1].trim().length < 24 ? (s[1].trim() + " " + s[0]).trim() : s[0]; };
/** A book put into Arabic from another language: its old author is not of the Jahiliyya. */
export const foreign = (w) => /، ترجمة /.test(w.author);
export const died = (w) => (w.died > 1 ? `ت ${num(w.died)}\u00a0هـ` : w.died === 1 && !foreign(w) ? "جاهلي" : "");
export const sizeOf = (w) => (w.size ? count(w.size, ...UNIT[w.kind]) : "");
/** The Quran has no author line; other works with no name say so. */
export const byLine = (w) => (w.kind === "quran" || (w.press && !w.author) ? "" : w.author ? first(w.author) : "مؤلف غير معروف");
export const cent = (w) => (w.died && !(w.died === 1 && foreign(w)) ? Math.min(14, Math.max(1, Math.ceil(w.died / 100))) : 15);
export const isText = (w) => w.kind !== "scan";
export const stateOf = (w) => (isText(w) ? 2 : 0);
export const kindKey = (w) => ({ dictionary: "dict", proverbs: "proverb", narrators: "hadith" })[w.kind] ?? w.kind;
const COL_OF = [[/^0256Bukhari/, "bukhari"], [/^0261Muslim/, "muslim"], [/^0275AbuDawud/, "abudawud"], [/^0279.*Tirmidhi/, "tirmidhi"], [/^0303.*Nasai/, "nasai"], [/^0273.*Maja/, "ibnmajah"], [/^0179Malik/, "malik"], [/^0241/, "ahmad"]];
export const colOf = (w) => { const b = w.id.replace(/^citation\//, ""); return (COL_OF.find((x) => x[0].test(b)) ?? [])[1] ?? ""; };

/** Where a work lives. One address for each, by the kind it is. */
export const href = (w) => (w.kind === "quran" ? "/quran" : w.kind === "hadith" ? "/hadith/" + colOf(w) : w.kind === "diwan" ? "/poetry/" + w.slug : w.kind === "book" ? "/books/" + w.slug : w.kind === "dictionary" ? "/dictionaries/" + w.slug : w.kind === "proverbs" ? "/proverbs/" + w.slug : w.kind === "narrators" ? "/narrators" : "/scans/" + encodeURIComponent(w.slug));

/** Branches of a science that the catalogue has no shelf for: the books are known by their titles. [the name, what a title holds, what it must not, its door] */
export const BRANCH = {
  sira: ["السيرة النبوية", /سير[ةه] (?:النبي|ابن هشام|الرسول|المصطفى|الأمين|سيد المرسلين)|السيرة (?:النبوية|الحلبية)|المغاز[ىي]|دلائل النبوة|(?:شرف|أحوال|فضائل|حقوق) المصطفى|الروض ال[أا]نف|شمائل|زاد المعاد|المواهب اللدنية|السير ومولد/, /الجامع في السنن|المصابيح|مجلس في ختم/, "hadith"],
  muwashshah: ["الموشحات والزجل", /موشح|زجل|دار الطراز|توشيع التوشيح|جيش التوشيح|سفينة الملك/, /الموشح في مآخذ/, "poetry"],
};
/** The sums and lists of the library. q: what is typed, k kind, h science, c century, a author, w state, b a branch above. */
const FIELD = { k: (w) => w.kind, h: (w) => (w.hall < 0 ? "other" : w.hall), c: (w) => String(cent(w)) };
export const SORT = { "": "المقترح", old: "الأقدم", new: "الأحدث", az: "العنوان" };
export function pick(C, q) {
  const by = C.who.get(q.a) ?? q.a, s = bare(q.q), B = BRANCH[q.b], on = ["k", "h", "c"].filter((f) => q[f]), n = { k: {}, h: {}, c: {} }, rows = [], st = [0, 0, 0];
  const val = (f, w) => (f === "h" ? (w.hall < 0 ? "other" : C.halls[w.hall].id) : FIELD[f](w));
  for (const w of C.W) {
    if (B && (!B[1].test(w.title) || B[2].test(w.title))) continue;
    if ((q.a && w.who !== by) || (s && !(C.key[w.i] + " " + C.au[w.i]).includes(s))) continue;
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
    if (inA) { const o = au.get(w.who) ?? { name: w.who, died: w.died, n: 0, best: -99 }; o.n++; if (w.weight > o.best || !o.died) { o.best = Math.max(o.best, w.weight); o.died = w.died || o.died; } au.set(w.who, o); }
    if (t.includes(s) || (inA && s.length > 2)) books.push([w, w.weight + (t === s ? 40 : t.startsWith(s) || t.startsWith(short) ? 12 : t.includes(s) ? 6 : 0)]);
  }
  return { books: books.sort((x, y) => y[1] - x[1]).map((x) => x[0]), authors: [...au.values()].sort((x, y) => y.n - x.n) };
}
/** The author an address names. A name the catalogue wrote before (former: site/former.json, «أبو جعفر محمد بن عمرو بن البختري…») leads
 * to the name now used; a part of a name («السيوطي», «الجاحظ، عمرو بن بحر») to the author it is a part of. */
export const authorNamed = (C, a, former = {}) => {
  if (!a) return ""; const now = Object.hasOwn(former, a) ? former[a] : a;
  return C.who.get(now) ?? findWorks(C, now).authors[0]?.name ?? findWorks(C, String(now).split("،")[0]).authors[0]?.name ?? now;
};
export const worksCount = (n) => count(n, "عمل", "عملان", "أعمال", "عملاً").replace(/^عمل$/, "عمل واحد");
/** The page of an author: /authors/ibn-sina is «ابن سينا» with a dash for each space, so the name can be read in the address itself. */
const nameKey = (a) => String(a).replace(/[،,.;:()\[\]«»"'/?#%]/g, " ").trim().replace(/\s+/g, "-");
export const authorHref = (a) => (nameKey(a) ? "/authors/" + encodeURIComponent(nameKey(a)) : "/authors");
/** The author whose page has this address, as the catalogue writes the name. */
export function authorAt(C, k) { if (!C.names) { C.names = new Map(); for (const w of C.W) if (w.who && !C.names.has(nameKey(w.who))) C.names.set(nameKey(w.who), w.who); } return C.names.get(k) ?? ""; }

/** Other works of the author. Copies of one book count as one. */
export const whoOf = (C, w) => w.who ?? C.who.get(w.author) ?? w.author;
export const sameAuthor = (C, w) => (whoOf(C, w) ? C.W.filter((x) => x.who === whoOf(C, w) && x.i !== w.i && x.lead !== w.lead && x.lead === x.i).sort((a, b) => b.weight - a.weight) : []);
export const copiesOf = (C, w) => [w.lead, ...(C.copies.get(w.lead) ?? [])].filter((i) => i !== w.i).map((i) => C.W[i]);

/* ---------- covers: the old printed one where there is one, else a drawn one (art.js) ---------- */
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
/** What an Arabic book is drawn with, by its hall: patterns, doors, stars and lines alone for the Quran, hadith and fiqh. */
const HALL_ART = ["sacred", "sacred", "sacred", "poetry", "stories", "language", "arabs", "society", "science", "press"];
/** The same cover for the page's link-preview picture (apps/site/lib/card.ts): a photograph's address, or what to draw. */
export const face = (w) => (PIC[w.id] ? { pic: PIC[w.id] } : w.cover ? { pic: `/pics/scan-${w.cover[2] ?? w.id}/cover.jpg` } : { art: [w.id, HALL_ART[w.hall] ?? "language"] });
export const trFace = (b) => (b.cover ? { pic: `/pics/${b.id}/cover.jpg` } : { art: [b.id, b.subject, b.title] });
export function cover(w) {
  const pic = PIC[w.id]; if (pic) return `<span class="ck pic"><img src="${pic}" alt="" loading="lazy" decoding="async"></span>`;
  const au = byName(String(w.author).split("،")[0], 26);
  if (w.cover) return photo("scan-" + (w.cover[2] ?? w.id), w.cover);
  const a = art(w.id, HALL_ART[w.hall] ?? "language"), [t, fs] = setTitle(w.title, 81, a.box[1] - 12, 0.52, 16);
  return `<span class="ck art ar" style="--fs:${fs}cqw;--c:${a.bg};--t:${a.ink};--y:${a.box[0].toFixed(0)}cqw;--h:${a.box[1]}cqw" aria-hidden="true">${a.svg}<span class="ck-x"><b>${t}</b><i>${esc(au)}</i></span></span>`;
}
/** The cover at the head of its own page: asked for at once, not when it is scrolled to. */
export const atHead = (html) => html.replace('loading="lazy"', 'fetchpriority="high"');
/** A picture of the book's own cover or title page, whole, standing on the shelf. */
const photo = (id, [w, h]) => `<span class="ck-b" style="--r:${(w / h).toFixed(3)}"><span class="ck pic"><img src="/pics/${esc(encodeURIComponent(id))}/cover.jpg" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></span></span>`;
/** A translated book: its own old cover where one is kept, else a card with its original title. In a row (`small`) the card has the title alone. */
export function trCover(b, small = false) {
  if (b.cover) return photo(b.id, b.cover);
  const a = art(b.id, b.subject), other = /[^\u0000-\u024f\u2000-\u206f]/.test(b.title), [t, fs] = setTitle(b.title, 81, a.box[1] - (small ? 3 : 12), other ? 0.78 : a.serif ? 0.64 : 0.66, 15);
  return `<span class="ck art${a.serif ? " serif" : ""}" dir="ltr" lang="${esc(b.lang)}" style="--fs:${fs}cqw;--c:${a.bg};--t:${a.ink};--y:${a.box[0].toFixed(0)}cqw;--h:${a.box[1]}cqw" aria-hidden="true">${a.svg}<span class="ck-x"><b>${t}</b>${small ? "" : `<i>${esc(byName(String(b.author ?? "").replace(/\s*\([^)]*\)/g, "")))}</i>`}</span></span>`;
}
export const sums = (C) => ({ verses: C.extra.verses, total: C.W.length, text: N(C.W.length) });
