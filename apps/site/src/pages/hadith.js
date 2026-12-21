// A collection of hadith, a chapter of it, and one narration: the words first, then the way they reached us.
// Nothing here is the site's own judgement: every word, and every grade, is the book's or a named partner's.
import { HOST, HUE, I, N, bare, beside, count, crumbs, differing, esc, factsBox, foldOpen, irabList, lensKey, lenses, link, mk, more, num, pager, pairs, part, seg, spanned, url } from "../kit.js";
import { COL, colOf, died, first, href } from "../works.js";
import { bq, errBtn, leftBox, oldWords, readCrumbs, reading, sourceFact, takeBox, takeSheet, useBtn } from "../parts.js";
import { api, enc, often } from "../data.js";
import { MARK, arabic, linkQ, linksOf, printsFor, printsPart, quotes, refAt, rootName, sheetOr, whyOf, workers } from "../texts.js";
import { workPage } from "./work.js";
import { sign } from "../signs.js";

const R4 = ["رواية واحدة", "روايتان", "روايات", "رواية"], PER = 20;
/** The book's words without the marks of its digital file; the Quran between its brackets. */
/** A part with no words of its own: a heading the digital file kept as a hadith. */
const empty = (h) => !clean(h.matn) && !clean(h.comment);
export const clean = (t) => String(t ?? "").replace(/@QB@\s*/g, "﴿").replace(/\s*@QE@/g, "﴾").replace(/\{\s*/g, "﴿").replace(/\s*\}/g, "﴾").replace(/@\d+@|%~%|[%|~#<>]|\bms\d+|PageV\d+P\d+/g, " ").replace(/\s+/g, " ").trim();
const shown = (t) => esc(clean(t).replace(/^\d{4} (?=و?(?:حدث|أخبر))/, "")).replace(/﴿[^﴾]+﴾/g, (x) => `<q class="qa">${x}</q>`);
const title = (t) => clean(t).replace(/\s*[·•]\s*/g, " ").replace(/^[-\s]+/, "").trim(), cutTo = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t);
const no = (h) => `${h.n}${h.k > 1 ? "-" + h.k : ""}`, nAr = (n) => (n > 99999 ? num(String(n).match(/.{4}/g).sort().join(" و")) : num(n)), noAr = (h) => nAr(h.n) + (h.k > 1 ? `، الرواية ${num(h.k)}` : ""), idOf = (s) => s.split("/")[1];
/** The chain ends at the Prophet's own words: «سمعت رسول الله صلى الله عليه وسلم يقول». */
const PROPHET = /(?:رسول الله|النبي|نبي الله) صلي الله عليه وسلم(?: انه)?(?: (?:قال|يقول|قال قال))?$/;
const said = (h) => PROPHET.test(bare(h.isnad));

/* ---------- a collection ---------- */
async function chaptersOf(env, col) {
  const L = (await often(env, "/api/hadith?col=" + col, 6 * 3600e3))?.chapters ?? [], G = [];
  for (const c of L) { const g = G.at(-1); if (g && (g.book === c.book || (!c.book && !g.book))) { g.chapters.push(c); g.count += c.count; } else G.push({ book: c.book, chapters: [c], count: c.count }); }
  return G.map((g, i) => ({ ...g, i: i + 1, title: title(g.book) || (g.chapters.length === 1 && title(g.chapters[0].chapter)) || "أول الكتاب" }));
}
const groupHref = (col, g) => (g.chapters.length === 1 ? `/hadith/${col}/c${g.chapters[0].ch}` : `/hadith/${col}/b${g.i}`);
const rows = (L) => `<div class="pls hl">${L.map(([t, h, n]) => `<a class="pl" href="${h}"><b>${esc(t)}</b><i>${count(n, ...R4)}</i></a>`).join("")}</div>`;
const goForm = (col) => `<form class="fl-r in" action="/hadith/${col}"><label class="sq"><span class="vh">رقم الحديث</span><input inputmode="numeric" name="n" autocomplete="off" placeholder="رقم الحديث"></label><button class="btn">اذهب</button></form>`;
export async function collection(c, w) {
  const { env, C, q } = c, col = colOf(w), n = String(q.n ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  if (/^\d{1,5}(-\d{1,2})?$/.test(n)) return Response.redirect(`${new URL(c.request.url).origin}/hadith/${col}/${n}`, 302);
  const G = await chaptersOf(env, col), per = 60, p = Math.min(Math.max(1, Math.ceil(G.length / per)), Math.max(1, +q.page || 1));
  const list = `<section id="kutub"><h2>${col === "ahmad" ? "المسانيد" : "الكتب"}<i>${N(G.length)}</i></h2>${goForm(col)}${rows(G.slice((p - 1) * per, p * per).map((g) => [g.title, groupHref(col, g), g.count]))}${pager(G.length, per, p, (x) => url(href(w), { page: x > 1 ? x : "" }) + "#kutub")}</section>`;
  const o = workPage(C, w, { act: `<a class="btn pri" href="${G[0] ? groupHref(col, G[0]) : href(w)}">اقرأ</a>`, list });
  return { ...o, robots: p > 1 ? "noindex,follow" : "", desc: `${COL[col]}، ${first(w.author)}: ${count(w.size, ...R4)} بنصها من الطبعة، وكل رواية بسندها ورواتها وشرحها ومواضعها في الكتب الأخرى.` };
}
export async function group(c, w, i) {
  const { env, C, q } = c, col = colOf(w), G = await chaptersOf(env, col), g = G[i - 1]; if (!g) return null;
  const at = `/hadith/${col}/b${i}`, per = 80, p = Math.min(Math.ceil(g.chapters.length / per), Math.max(1, +q.page || 1)), side = (x) => (x ? [groupHref(col, x), esc(cutTo(x.title, 60))] : null);
  return { view: "kind", path: at, title: `${g.title}، ${COL[col]}`, robots: p > 1 ? "noindex,follow" : "", ttl: 6 * 3600, trail: [["ضاد", "/"], ["الحديث", "/hadith"], [COL[col], href(w)], [g.title]], desc: `${g.title} من ${COL[col]}: ${count(g.chapters.length, "باب", "بابان", "أبواب", "باباً")} فيها ${count(g.count, ...R4)}.`,
    body: `<div class="pg-k">${crumbs([...readCrumbs("hadith"), [COL[col], href(w)], [esc(cutTo(g.title, 40))]])}<header><h1>${esc(g.title)}</h1><p>${count(g.chapters.length, "باب واحد", "بابان", "أبواب", "باباً")}، ${count(g.count, ...R4)}</p></header>${rows(g.chapters.slice((p - 1) * per, p * per).map((x) => [title(x.chapter) || g.title, `/hadith/${col}/c${x.ch}`, x.count]))}${pager(g.chapters.length, per, p, (x) => url(at, { page: x > 1 ? x : "" }))}${beside(side(G[i - 2]), side(G[i]), "كتب الحديث")}</div>` };
}
/** The narrations of a chapter, each whole, as the book has them. */
export async function chapter(c, w, ch) {
  const { env, C, q } = c, col = colOf(w), G = await chaptersOf(env, col), g = G.find((x) => x.chapters.some((y) => y.ch === ch)), k = g?.chapters.find((x) => x.ch === ch); if (!k) return null;
  const at = `/hadith/${col}/c${ch}`, all = G.flatMap((x) => x.chapters), i = all.indexOf(k), p = Math.min(Math.ceil(k.count / PER), Math.max(1, +q.page || 1)), from = k.first + (p - 1) * PER, d = await api(env, `/api/hadith?col=${col}&from=${from}&to=${Math.min(k.last, from + PER - 1)}`);
  const t = title(k.chapter) || g.title, up = title(g.book), side = (x) => (x ? [`/hadith/${col}/c${x.ch}`, esc(cutTo(title(x.chapter) || title(x.book) || "أول الكتاب", 70))] : null);
  return { view: "read", path: at, card: { t, b: COL[col] }, title: `${cutTo(t, 90)}، ${COL[col]}`, robots: p > 1 ? "noindex,follow" : "", ttl: 6 * 3600, trail: [["ضاد", "/"], ["الحديث", "/hadith"], [COL[col], href(w)], ...(up && up !== t ? [[up, groupHref(col, g)]] : []), [cutTo(t, 60)]], desc: `${cutTo(t, 120)}، من ${up ? up + " في " : ""}${COL[col]}: ${count(k.count, ...R4)} بأسانيدها.`,
    body: reading({ type: "hadith", crumbs: crumbs([...readCrumbs("hadith"), [COL[col], href(w)], up && up !== t ? [esc(cutTo(up, 34)), groupHref(col, g)] : 0, [esc(cutTo(t, 34))]]), title: esc(cutTo(t, 160)), sub: `${COL[col]}، ${count(k.count, ...R4)}`, state: 2, why: "النص من طبعته كما هو",
      rd: `<div class="hd hds">${(d?.hadiths ?? []).filter((h) => !empty(h)).map((h) => `<section id="h${no(h)}"><p class="nar">${shown(h.isnad)} <strong>${said(h) ? "«" : ""}${shown(h.matn)}${said(h) ? "»" : ""}</strong></p>${h.comment ? `<p class="nt hc">${shown(h.comment)}</p>` : ""}<p class="hl-f"><a class="more" href="/hadith/${h.id}">${num(h.n)}${h.k > 1 ? "، " + num(h.k) : ""}${I.go}</a><span>${[h.explained ? "مشروح" : "", h.links ? `في ${count(h.links, "موضع آخر", "موضعين آخرين", "مواضع أخرى", "موضعاً آخر")}` : ""].filter(Boolean).join("، ")}</span></p></section>`).join("")}</div>${pager(k.count, PER, p, (x) => url(at, { page: x > 1 ? x : "" }))}`,
      next: beside(side(all[i - 1]), side(all[i + 1]), "الأبواب"), facts: "" }) };
}

/* ---------- narrators as a chain shows them ---------- */
export const TABAQA = ["", "الأولى، الصحابة", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
const LATEST = [0, 120, 120, 140, 145, 170, 180, 200, 215, 245, 265, 285, 320];
/** A year the program read from the entry, only where it fits the man's generation: the entry often gives the tens without the hundreds. */
export const deathOf = (m) => (m?.death && m.tabaqa && m.death <= LATEST[m.tabaqa] ? m.death : 0);
const STOP = /^(?:ثقة|صدوق|مقبول|مجهول|ضعيف|متروك|مستور|لين|صحابي|صحابية|ثبت|حافظ|إمام|الإمام|الحافظ|الفقيه|كذاب|منكر|ليس|لا|قيل|يقال|ويقال|وقيل|أحد|أمير|ولد|مات|من|له|رمي|كان|وكان|بفتح|بضم|بكسر|بمعجمة|بمهملة|بالفتح|بالضم|بالتصغير|مصغر|تقدم|هو|يأتي|صاحب|المعروف|مشهور|نزيل|مختلف|ثم|أصله|بعد|وقد|لقبه|وثقه|واه|معروف|شيخ|مخضرم|الصحابي|باسم|آخر|خلطه|يقبل|نسبه|يحتمل|بال(?:معجمة|مهملة|جيم|حاء|خاء|دال|ذال|راء|زاي|سين|شين|صاد|ضاد|طاء|عين|غين|فاء|قاف|كاف|لام|ميم|نون|هاء|واو|ياء|موحدة|مثناة|مثلثة|تحتانية|فوقانية|تخفيف|تشديد|تكبير))$/, HANGS = /(?:\s+(?:بن|ابن|أبو|أبي|بنت|أم|من|عن|في|و|عبد|مولى|إلى|على|ابنة))+$/;
/** The man's name at the head of his entry, before what is said of him. */
export function manName(text) { const w = String(text ?? "").replace(/\s+/g, " ").trim().split(" "), i = w.findIndex((x, j) => j > 1 && STOP.test(x)); return (i < 0 ? w.slice(0, 12) : w.slice(0, Math.min(i, 14))).join(" ").replace(/[،\s]+و?$/, "").replace(HANGS, ""); }
const VERB = /(حدثنا|ثنا|حدثني|أخبرنا|أنا|أخبرني|أنبأنا|نا|سمعت|سمع|عن)(?=\s|$)/g;
const took = (chain, j) => { const s = chain.text.slice(j ? chain.men[j - 1].end : 0, chain.men[j].start); return (s.match(VERB) ?? []).at(-1) ?? ""; };
const idMan = (who) => "/narrators/" + Number(String(who).split("/").pop());
const manBox = (m) => { const l = m.links?.[0]; return l ? `<details><summary><b>${esc(m.text)}</b><span>${deathOf(l) ? `ت ${num(deathOf(l))}\u00a0هـ` : ""}</span></summary><div>${pairs([["اسمه", esc(manName(l.name))], ...(TABAQA[l.tabaqa] ? [["طبقته", TABAQA[l.tabaqa]]] : [])])}<p class="st-src">تقريب التهذيب، ابن حجر العسقلاني</p>${more(idMan(l.who), "ترجمته")}</div></details>` : `<b>${esc(m.text)}</b>`; };
function chainList(chain, w) {
  const M = chain.men, many = /(^|\s)ح(\s|$)/.test(chain.text), who = (j) => (j ? M[j - 1].text.split(" ").slice(0, 3).join(" ").replace(/ بن$/, "") : first(w.author)), own = colOf(w) !== "ahmad";
  if (many) return `<p class="nt">له أكثر من طريق، ورواته هنا على ترتيبهم في النص.</p><ol class="isn op">${M.map((m) => `<li>${manBox(m)}</li>`).join("")}</ol>`;
  return `<ol class="isn op">${[...M].reverse().map((m, r) => { const j = M.length - 1 - r, v = took(chain, j); return `<li>${manBox(m)}${v && (j || own) ? `<em>قال ${esc(who(j))}: «${v}»</em>` : ""}</li>`; }).join("")}${own ? `<li class="imam"><b>${esc(first(w.author))}</b><span>${died(w)}، في كتابه</span></li>` : ""}</ol>`;
}
const narration = (h, chain) => { const t = h.isnad; let at = 0, o = ""; if (chain?.men?.length && chain.text === t.slice(0, chain.text.length)) for (const m of chain.men) { const l = m.links?.[0]; o += shown(t.slice(at, m.start)) + (t[m.start - 1] === " " ? " " : "") + (l ? `<a href="${idMan(l.who)}">${esc(t.slice(m.start, m.end))}</a>` : esc(t.slice(m.start, m.end))) + (t[m.end] === " " ? " " : ""); at = m.end; } return `<p class="nar">${o}${shown(t.slice(at))} <strong>${said(h) ? "«" : ""}${shown(h.matn)}${said(h) ? "»" : ""}</strong></p>`; };

/* ---------- one narration ---------- */
export async function hadith(c, w, id) {
  const { env, C, q } = c, col = colOf(w), h = await api(env, "/api/hadith?id=" + enc(`${col}/${id}`)); if (!h?.id) return null;
  // A book's heading kept in the file as a part with no words of its own («كتاب الطهارة»): its hadith is the next part.
  const near = await often(env, `/api/hadith?col=${col}&from=${Math.max(1, h.pos - 3)}&to=${h.pos + 3}`, 600e3), L = (near?.hadiths ?? []).filter((y) => y.id === h.id || !empty(y));
  if (empty(h)) { const y = L.slice(L.findIndex((z) => z.id === h.id) + 1)[0]; return y ? Response.redirect(`${new URL(c.request.url).origin}/hadith/${y.id}${q.v ? "?v=" + encodeURIComponent(q.v) : ""}`, 301) : null; }
  const at = `/hadith/${h.id}`, name = COL[col], X = h.explained ?? [], x = X[0], matn = clean(h.matn), take = { path: at, rows: [shown(h.matn)], by: `${name}، ${noAr(h)}`, text: `${said(h) ? "قال رسول الله صلى الله عليه وسلم: " : ""}«${matn}» ${first(w.author)}، ${name}، الحديث ${noAr(h)}`, data: { text: matn, isnad: clean(h.isnad), book: name, n: h.n, ...(h.k > 1 ? { part: h.k } : {}), url: HOST + at } };
  const back = [...readCrumbs("hadith"), [name, href(w)]], G = await chaptersOf(env, col), g = G.find((y) => y.chapters.some((z) => z.ch === h.ch)), label = `الحديث ${noAr(h)}`;
  if (q.use) return sheetOr(c, takeSheet(take), { path: at, title: `استخدم ${label} من ${name}`, crumbs: [...back, [label, at]] });
  const W = h.work ?? {}, words = [...new Map([...X.flatMap((y) => (y.words_meanings ?? []).map((m) => [String(m.word ?? "").trim().replace(/:$/, ""), String(m.meaning ?? "").trim()])).filter((y) => y[0] && y[1]).map(([a, b]) => [bare(a), [esc(a), esc(b)]]), ...(W.gloss?.list ?? []).map((y) => [bare(y.word), [esc(y.word), esc(arabic(y.explain)) + (refAt(C, y.entry) ? ` <a class="lk" href="${refAt(C, y.entry)}">مادة «${esc(rootName(y.root))}»</a>` : "")]])]).values()].filter((y) => y[1]);
  const style = (W.rhetoric?.marks ?? []).filter((m) => MARK[m.label]).map((m) => [MARK[m.label], `«${esc(m.text)}»`]), nm = (W.names?.marks ?? []).filter((m) => MARK[m.label]).map((m) => [esc(m.text), MARK[m.label]]);
  const roots = (W.lemma?.roots ?? []).map((y) => [esc(y.word), `<a class="lk" href="/word/${encodeURIComponent(y.root)}">${esc(rootName(y.root))}</a>`]);
  const key = `hadith/${h.id}`, [differ, nihaya, sharh, takhrij, prints] = await Promise.all([linksOf(env, "difev", key), linksOf(env, "nihaya", key), linksOf(env, "sharh", key), linksOf(env, "takhrij", h.id), printsFor(env, "hadith", col, key)]), P = prints.rows.length ? prints : await printsFor(env, "hadith", col, h.id);
  const long = matn.length > 420;
  // The words first, and on them what volunteers found: the hard words, the figures of speech, the names, his own words ﷺ. Each kind is a lens over the text; what tells the way they reached us folds under it.
  const T = String(W.text || clean(h.matn)), ok = (k) => (W[k]?.marks ?? []).filter((m) => m.end > m.start && m.end <= T.length), toks = [...T.matchAll(/\S+/g)];
  const GL = (W.gloss?.list ?? []).map((g) => ({ ...g, at: toks[g.i] })).filter((g) => g.at && g.explain), RH = ok("rhetoric").filter((m) => MARK[m.label]), NM = ok("names").filter((m) => MARK[m.label]), SD = ok("said");
  const marksOn = [...SD.map((m) => [m.start, m.end, mk("s", "كلام النبي ﷺ")]), ...RH.map((m) => [m.start, m.end, mk("r", MARK[m.label], HUE[m.label])]), ...NM.map((m) => [m.start, m.end, mk("n", MARK[m.label], HUE[m.label])]), ...GL.map((g) => [g.at.index, g.at.index + g.at[0].length, mk("g", arabic(g.explain))])];
  const LZ = [["", "النص"], ...(words.length || roots.length ? [["g", "الكلمات"]] : []), ...(RH.length ? [["r", "البلاغة"]] : []), ...(NM.length ? [["n", "الأعلام"]] : []), ...(SD.length ? [["s", "كلامه ﷺ"]] : [])];
  const M = h.chain?.men ?? [], short = (m) => esc(m.text.split(" ").slice(0, 3).join(" ").replace(/ بن$/, "")), tail = M.length && h.chain.text === h.isnad.slice(0, h.chain.text.length) ? h.isnad.slice(M.at(-1).start) : "";
  const leadIn = said(h) && !tail ? `<p class="said">${/النبي صلي الله عليه وسلم(?: انه)?(?: (?:قال|يقول|قال قال))?$/.test(bare(h.isnad)) ? "قال النبي" : "قال رسول الله"} صلى الله عليه وسلم</p>` : tail ? `<p class="nar sm hd-in"><a href="#sanad" class="hd-up" aria-label="السند كاملاً">…</a> ${shown(tail)}</p>` : h.isnad ? `<p class="nar sm">${shown(h.isnad)}</p>` : "";
  const others = [...new Set((h.links ?? []).map((l) => COL[l.col]).filter(Boolean))], open = q.v === "sanad" ? "sanad" : q.v === "books" ? "books" : "";
  const lists = `${words.length ? `<div class="lzl lzl-g">${pairs(words)}${roots.length ? `<h3>جذور كلماته</h3>${pairs(roots)}` : ""}</div>` : roots.length ? `<div class="lzl lzl-g">${pairs(roots)}</div>` : ""}${RH.length ? `<div class="lzl lzl-r lzl-k">${lensKey("r", RH.map((m) => [MARK[m.label], HUE[m.label]]))}</div>` : ""}${NM.length ? `<div class="lzl lzl-n">${pairs([...new Map(NM.map((m) => [esc(T.slice(m.start, m.end)), MARK[m.label]]))])}</div>` : ""}`;
  const rd = `<div class="hd hd1">${leadIn}<blockquote class="matn${long ? " sm" : ""}">${spanned(T, marksOn)}</blockquote>${lenses(LZ, q.v === "words" && LZ[1] ? LZ[1][0] : "")}${lists}${h.comment ? `<div class="hc"><p class="nt">${col === "bukhari" ? "وبعده في الكتاب" : "قال بعده صاحب الكتاب"}</p><p class="nar">${shown(h.comment)}</p></div>` : ""}
<div class="fos">${foldOpen("sanad", "السند", `${narration(h, h.chain)}${M.length ? `${h.chain.owners < 3 ? `<p class="nt">عرّف بالرواة ${h.chain.owners === 1 ? "متطوّع واحد" : "متطوّعان"}، وينتظرون مراجعة.</p>` : ""}${chainList(h.chain, w)}` : ""}`, M.length ? `${count(M.length, "راوٍ واحد", "راويان", "رواة", "راوياً")}، من ${short(M[0])} إلى ${short(M.at(-1))}` : "رجاله كما في الكتاب", open === "sanad")}
${foldOpen("sharh", "شرحه", X.map((y, i) => `<div class="hd-x">${i ? `<h3>${esc(y.title)}</h3>` : ""}${String(y.explanation ?? "").split(/\n+/).filter(Boolean).map((s) => `<p>${esc(s)}</p>`).join("")}${(y.hints ?? []).length ? `<ul>${y.hints.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}<p class="st-src">${link(y.url, "موسوعة الأحاديث النبوية")}</p></div>`).join("") + sharh.map((l) => bq(linkQ(C, l))).join(""), [X.length ? "موسوعة الأحاديث النبوية" : "", sharh.length ? count(sharh.length, "شرح واحد", "شرحان", "شروح", "شرحاً") + " من كتب الشروح" : ""].filter(Boolean).join("، "))}
${foldOpen("gharib", "في كتب غريب الحديث", nihaya.map((l) => bq(linkQ(C, l))).join(""), esc([...new Set(nihaya.map((l) => l.source?.title).filter(Boolean))].slice(0, 2).join("، ")))}
${foldOpen("books", "في الكتب الأخرى", `${(h.links ?? []).length ? `<p class="nt">ما اختلف عن لفظ ${name} <em class="df">مميَّز هكذا</em></p><div class="wrd"><div><p>${shown(h.matn)}</p><span><b>${name}</b>${noAr(h)}</span></div>${h.links.map((l) => `<div><p>${differing(clean(h.matn), clean(l.matn))}</p><span><b><a href="/hadith/${esc(l.id)}">${COL[l.col] ?? ""}</a></b>${num(idOf(l.id))}</span></div>`).join("")}</div>` : ""}${takhrij.map((l) => bq(linkQ(C, l))).join("")}`, others.length ? others.slice(0, 2).join("، ") + (others.length > 2 ? `، و${count(others.length - 2, "كتاب آخر", "كتابان آخران", "كتب أخرى", "كتاباً آخر")}` : "") : takhrij.length ? "في كتب التخريج" : "", open === "books")}
${foldOpen("prints", "بين الطبعات", `${differ.map((l) => bq(linkQ(C, l))).join("")}${printsPart(P)}`, P.rows.length || differ.length ? whyOf(P, "ما تختلف فيه الطبعات") : "", open === "books")}</div></div>`;
  const i = L.findIndex((y) => y.id === h.id), side = (y) => (y ? [`/hadith/${y.id}`, esc(cutTo(clean(y.matn), 56))] : null);
  const waits = [h.chain?.owners ? "" : "isnad", W.gloss?.owners ? "" : "gloss", W.rhetoric?.owners ? "" : "rhetoric", W.names?.owners ? "" : "names", W.lemma?.task && !W.lemma.owners ? "lemma" : "", W.said?.task && !W.said.owners ? "said" : ""].filter(Boolean), ch = title(h.chapter), bk = title(h.book);
  return {
    view: "read", path: at, card: { t: name, b: label }, title: `${cutTo(x?.title || matn, 80)}، ${name} ${h.n > 99999 ? nAr(h.n) : num(no(h))}`, ttl: 6 * 3600, trail: [["ضاد", "/"], ["الحديث", "/hadith"], [name, href(w)], [label]], desc: `${said(h) ? "قال رسول الله صلى الله عليه وسلم: " : ""}«${cutTo(matn, 190)}» ${name}، ${label}. السند والرواة والشرح.`,
    ld: { "@context": "https://schema.org", "@type": "Quotation", text: matn.slice(0, 4000), inLanguage: "ar", url: HOST + at, position: String(no(h)), isPartOf: { "@type": "Book", name, author: { "@type": "Person", name: first(w.author) }, url: HOST + href(w) } },
    body: reading({ type: "hadith", crumbs: crumbs([...back, g ? [esc(cutTo(g.title, 30)), groupHref(col, g)] : 0, [label]]), title: esc(x?.title ? cutTo(x.title, 110) : `${name}، ${label}`), sub: x?.title ? `${name}، ${label}` : esc(cutTo(ch || bk, 110)), state: 2, why: whyOf(P, "النص من طبعته كما هو"), act: useBtn(at + "?use=1", "استخدم الحديث"), lens: q.v === "words" && LZ[1] ? LZ[1][0] : "", rd,
      next: beside(side(L[i - 1]), side(L[i + 1]), "الأحاديث"), credits: await workers(env, { "التعريف بالرواة": h.chain?.owners ? [h.chain.task] : [], "شرح الكلمات": W.gloss?.owners ? [W.gloss.task] : [], "البلاغة": W.rhetoric?.owners ? [W.rhetoric.task] : [], "الأعلام": W.names?.owners ? [W.names.task] : [], "جذور الكلمات": W.lemma?.owners ? [W.lemma.task] : [] }), left: leftBox(waits, "هذا الحديث"),
      facts: factsBox([["الكتاب", `<a href="${href(w)}">${name}</a>، ${esc(first(w.author))}`], bk ? ["الكتاب فيه", `<a href="${g ? groupHref(col, g) : href(w)}">${esc(bk)}</a>`] : 0, ch ? ["الباب", `<a href="/hadith/${col}/c${h.ch}#h${no(h)}">${esc(cutTo(ch, 140))}</a>`] : 0, ["رقمه", noAr(h)], x?.attribution && x.attribution.length < 90 ? ["من رواه", `${esc(String(x.attribution).replace(/[.\s]+$/, ""))}، كما في ${link(x.url, "موسوعة الأحاديث النبوية")}`] : 0, sourceFact(h.source)]), cite: take.text, err: errBtn(at, `${name}، ${label}`) }),
  };
}

/* ---------- the narrators ---------- */
const CODES = { ع: "أصحاب الكتب الستة", 4: "أصحاب السنن الأربعة", خ: "البخاري", خت: "البخاري تعليقاً", بخ: "البخاري في «الأدب المفرد»", عخ: "البخاري في «خلق أفعال العباد»", ز: "البخاري في «جزء القراءة»", ي: "البخاري في «رفع اليدين»", م: "مسلم", مق: "مسلم في مقدمة صحيحه", د: "أبو داود", مد: "أبو داود في «المراسيل»", صد: "أبو داود في «فضائل الأنصار»", خد: "أبو داود في «الناسخ»", قد: "أبو داود في «القدر»", ف: "أبو داود في «التفرد»", ل: "أبو داود في «المسائل»", كد: "أبو داود في «مسند مالك»", ت: "الترمذي", تم: "الترمذي في «الشمائل»", س: "النسائي", عس: "النسائي في «مسند علي»", كن: "النسائي في «مسند مالك»", ق: "ابن ماجه", فق: "ابن ماجه في «التفسير»" };
const pad = (n) => String(n).padStart(4, "0");
export async function narrators(c) {
  const { env, C, q } = c, s = String(q.q ?? "").trim().slice(0, 80), at = "/narrators", w = C.byId.get("bio/taqrib"), p = Math.max(1, +q.page || 1), d = s ? await api(env, "/api/narrators?q=" + encodeURIComponent(s)) : await often(env, `/api/texts?section=bio&page=${p}`, 6 * 3600e3);
  const L = s ? (d?.narrators ?? []).map((m) => [idMan(m.id), manName(m.name), [TABAQA[m.tabaqa] ? "الطبقة " + TABAQA[m.tabaqa].split("،")[0] : "", deathOf(m) ? `ت ${num(deathOf(m))}\u00a0هـ` : ""].filter(Boolean).join("، ")]) : (d?.items ?? []).map((m) => [idMan(m.id), manName(m.title), ""]);
  return { view: "kind", path: at, title: "رواة الحديث", robots: s || p > 1 ? "noindex,follow" : "", ttl: 6 * 3600, trail: [["ضاد", "/"], ["الحديث", "/hadith"], ["الرواة"]], desc: `${N(w?.size)} راوياً من رواة الكتب الستة في «تقريب التهذيب» لابن حجر: الاسم والكنية والطبقة والوفاة وما قيل فيه.`,
    body: `<div class="pg-k">${crumbs([...readCrumbs("hadith"), ["الرواة"]])}<header class="hs-k mv">${sign("bio")}<h1>رواة الحديث</h1><p>${N(w?.size)} راوياً من «تقريب التهذيب» لابن حجر، كما وصفهم.</p></header><form class="fl-r in" action="${at}" data-trim><label class="sq"><span class="vh">اسم الراوي</span><input type="search" name="q" placeholder="اسم الراوي، مثل: نافع" value="${esc(s)}"></label><button class="btn">ابحث</button></form>${L.length ? `<div class="pls">${L.map(([h, t, x]) => `<a class="pl" href="${h}"><b>${esc(t)}</b>${x ? `<i>${x}</i>` : ""}</a>`).join("")}</div>` : `<p class="nt">لا راوي بهذا الاسم في الكتاب.</p>`}${s ? "" : pager(d?.total ?? 0, 50, p, (x) => url(at, { page: x > 1 ? x : "" }))}</div>` };
}
export async function narrator(c, n) {
  const { env, C } = c, w = C.byId.get("bio/taqrib"), d = await api(env, "/api/text/bio/taqrib/" + pad(n)); if (!d?.task?.text) return null;
  const at = `/narrators/${n}`, t = d.task.text, name = manName(t), r = d.results?.[0]?.result ?? {}, R = d.reading ?? {}, books = (R.books ?? []).map((b) => CODES[b]).filter(Boolean), text = t.replace(/(?:\s+(?:ع|4|٤|[خمدتسقزيفل]|خت|بخ|عخ|مق|مد|صد|خد|قد|كد|تم|عس|كن|فق|تمييز))+$/, "");
  const across = await linksOf(env, "across", "taqrib/" + n), wd = (d.wikidata ?? [])[0], T = d.chains?.teachers?.men ?? [], S = d.chains?.students?.men ?? [], men = (L) => `<div class="lks">${L.slice(0, 24).map((m) => `<a class="lk" href="${idMan(m.who)}">${esc(manName(m.name))}</a>`).join("")}</div>`, dth = deathOf(R), cite = `${name}، تقريب التهذيب، ابن حجر العسقلاني، رقم ${num(n)}`, side = (k) => (k > 0 && k <= (d.count || 8826) ? [`/narrators/${k}`, "رقم " + num(k)] : null);
  const F = [r.kunya ? ["الكنية", esc(r.kunya)] : 0, (r.nisbas ?? []).length ? ["النسب", r.nisbas.map(esc).join("، ")] : 0, TABAQA[R.tabaqa] ? ["الطبقة", TABAQA[R.tabaqa]] : 0, dth ? ["الوفاة", num(dth) + " هـ"] : 0, r.grade ? ["قال ابن حجر", esc(r.grade)] : 0, books.length ? ["روى له", books.join("، ")] : 0].filter(Boolean);
  return { view: "read", path: at, title: `${name}، من رواة الحديث`, ttl: 6 * 3600, trail: [["ضاد", "/"], ["الحديث", "/hadith"], ["الرواة", "/narrators"], [name]], desc: `${clean(t).slice(0, 260)}. تقريب التهذيب، ابن حجر.`, ld: { "@context": "https://schema.org", "@type": "Person", name, description: clean(text), url: HOST + at, ...(wd?.item ? { sameAs: "https://www.wikidata.org/wiki/" + wd.item } : {}) },
    body: reading({ type: "man", crumbs: crumbs([...readCrumbs("hadith"), ["الرواة", "/narrators"], [esc(cutTo(name, 40))]]), title: esc(name), sub: "من رواة الحديث", state: 2, why: "النص من «تقريب التهذيب» كما هو", act: "", rd: `<div class="mn-p ibk"><blockquote class="tq">${shown(text)}</blockquote><p class="st-src">تقريب التهذيب، ابن حجر العسقلاني</p>${F.length ? pairs(F) : ""}${across.length ? part("في كتب التراجم", across.map((l) => bq(linkQ(C, l))).join("")) : ""}${T.length ? part("روى عن", men(T)) : ""}${S.length ? part("روى عنه", men(S)) : ""}</div>`,
      next: beside(side(n - 1), side(n + 1), "الرواة"), credits: await workers(env, { "ترجمته": d.results?.length ? [d.id] : [] }), left: leftBox([d.results?.length ? "" : "bio", across.length ? "" : "across"].filter(Boolean), "هذا الراوي"), facts: factsBox([["الكتاب", `<a href="/narrators">تقريب التهذيب</a>، ورقمه فيه ${num(n)}`], wd?.item ? ["ويكي بيانات", link("https://www.wikidata.org/wiki/" + wd.item, wd.item)] : 0, sourceFact(d.task.source)]), cite, err: errBtn(at, cite) }) };
}
export { irabList, oldWords, takeBox };
