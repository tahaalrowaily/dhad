// The library: its front, the whole list, search, and the page of each kind.
import { I, N, bare, count, crumbs, cut, dot, esc, latin, more, none, num, pager, url } from "../kit.js";
import { COL, KINDS, KIND_AR, KIND_MANY, SORT, authorHref, byLine, cent, centName, colOf, cover, findWorks, authorNamed, first, foreign, href, keep, pick, sizeOf, worksCount } from "../works.js";
import { trRow } from "./shelf.js";
import { authorRow, bookLine, bookRow, field, finder } from "../parts.js";
import { maybe, often } from "../data.js";
import { ACTS, AZM } from "../famous.js";
import { doors } from "./home.js";
import { dotty, sign } from "../signs.js";

const KN = Object.fromEntries(KINDS.map((k) => [k[0], k[1]]));
const head = (t, p, k = "", up = [["اقرأ", "/library"]]) => `${crumbs([...up, [t]])}<header${k ? ' class="hs-k mv"' : ""}>${sign(k)}<h1>${t}</h1>${p ? `<p>${p}</p>` : ""}</header>`;
const BOOKS = ["كتاب واحد", "كتابان", "كتب", "كتاباً"];
/** The books of each science, by its name and how many there are. */
const hallList = (C, kind = "") => `<div class="hls">${C.halls.map((h, i) => [h, C.W.filter((w) => w.hall === i && (!kind || w.kind === kind)).length]).filter((x) => x[1]).map(([h, c]) => `<a href="${url("/library", { k: kind, h: h.id })}"><b>${h.name}</b><i>${count(c, ...BOOKS)}</i></a>`).join("")}</div>`;
/** A library of one kind: what is looked for in it, then what is in it. */
const findIn = (k, ph) => field("qk", { ph, action: "/library", plain: true, hold: { k } });

/* ---------- the front, and the whole list ---------- */
const centList = (C) => `<div class="hls c">${Array.from({ length: 14 }, (_, i) => [i + 1, C.W.filter((w) => w.died && cent(w) === i + 1).length]).filter((x) => x[1]).map(([c, n]) => `<a href="/library?c=${c}"><b>${centName(c)}</b><i>${count(n, ...BOOKS)}</i></a>`).join("")}</div>`;
const isList = (q) => ["q", "a", "k", "h", "c", "w", "all", "page", "s"].some((k) => q[k]);
export async function library({ env, C, q }) {
  if (!isList(q)) {
    const shelf = await often(env, "/api/shelf");
    return { view: "lib", path: "/library", title: "اقرأ من تراث العربية", desc: `مكتبة ضاد: القرآن الكريم وكتب الحديث والدواوين والمعاجم وكتب التراث والكتب الممسوحة ضوئياً، ${N(C.W.length)} عمل للقراءة والاستخدام بلا مقابل.`, ttl: 3600, trail: [["ضاد", "/"], ["اقرأ"]],
      body: `<div class="pg-l"><header><h1>اقرأ من تراث العربية</h1>${field("ql")}</header>${doors(C, shelf?.total)}<section class="sec"><h2>الكتب العربية بحسب العلم</h2>${hallList(C)}</section><section class="sec"><h2>وبحسب القرن الهجري</h2>${centList(C)}</section><a class="btn" href="/library?all=1">كل الكتب العربية، ${N(C.W.length)}</a></div>` };
  }
  const per = 24, at = Math.max(1, Math.floor(+q.page) || 1);
  const former = q.a && !C.who.has(q.a) ? await keep(env, "/data/site/former.json").catch(() => ({})) : {};
  const sel = { q: q.q ?? "", a: authorNamed(C, q.a, former), k: KIND_AR[q.k] ? q.k : "", h: q.h && (q.h === "other" || C.halls.some((h) => h.id === q.h)) ? q.h : "", c: q.c >= 1 && q.c <= 15 ? String(+q.c) : "", w: ["open", "wait"].includes(q.w) ? q.w : "", s: SORT[q.s] ? q.s : "" };
  const { rows, n, st } = pick(C, sel), here = (o) => url("/library", { ...sel, all: Object.values({ ...sel, ...o }).some(Boolean) ? "" : 1, ...o }), p = Math.min(Math.max(1, Math.ceil(rows.length / per)), at);
  const LABEL = { q: (v) => "«" + esc(v) + "»", a: (v) => esc(first(v)), k: (v) => KIND_MANY[v], h: (v) => (v === "other" ? "بلا تصنيف" : C.halls.find((h) => h.id === v).name), c: (v) => centName(+v) }, ASK = { k: "النوع", h: "العلم", c: "القرن" };
  const opts = (f) => Object.entries(n[f]).sort((a, b) => (f === "c" ? a[0] - b[0] : b[1] - a[1])), flt = ["k", "h", "c"].filter((f) => sel[f]), on = ["q", "a", "k", "h", "c"].filter((f) => sel[f]);
  const facets = ["k", "h", "c"].map((f) => `<details class="fc"${f !== "c" || sel.c ? " open" : ""}><summary>${ASK[f]}<i></i></summary><ul>${opts(f).map(([v, c]) => `<li><a href="${esc(here({ [f]: sel[f] === v ? "" : v }))}"${sel[f] === v ? ' aria-current="true"' : ""}><span>${LABEL[f](v)}</span><u>${N(c)}</u></a></li>`).join("")}</ul></details>`).join("");
  const selectOf = (f) => `<label class="sl${sel[f] ? " set" : ""}"><span class="vh">${ASK[f]}</span><select name="${f}" data-f="${f}"><option value="">${ASK[f]}</option>${opts(f).map(([v, c]) => `<option value="${v}"${sel[f] === v ? " selected" : ""}>${LABEL[f](v)} (${N(c)})</option>`).join("")}</select></label>`;
  const states = [["", "الكل", st[0] + st[1] + st[2]], ["open", "جاهز للقراءة", st[2]], ["wait", "ينتظر متطوّعاً", st[0] + st[1]]], mixed = (st[2] && st[0] + st[1]) || sel.w;
  const title = sel.a ? "كتب " + first(sel.a) : sel.q ? `«${sel.q}» في الكتب` : flt.length ? flt.map((f) => LABEL[f](sel[f])).join("، ") : "كل الكتب";
  // A page of the list is worth finding when it answers one question: an author, a science, a kind, a century.
  const robots = sel.q || sel.w || sel.s || on.length > 1 || p > 1 ? "noindex,follow" : "";
  return { view: "lib", path: here(p > 1 ? { page: p } : {}), robots, title, og: "website", ttl: 3600, trail: [["ضاد", "/"], ["اقرأ", "/library"], [title]], desc: `${title}: ${worksCount(rows.length)} في مكتبة ضاد، للقراءة والاستخدام بلا مقابل.`,
    body: `<div class="pg-l">${crumbs([["اقرأ", "/library"], ["كل الكتب", on.length ? "/library?all=1" : ""], on.length ? [esc(title)] : 0])}<header><h1>${esc(title)}</h1>${field("ql")}</header>${mixed ? `<nav class="sts" aria-label="حال النص">${states.map(([v, t, c]) => `<a href="${esc(here({ w: v }))}" data-keep${sel.w === v ? ' aria-current="page"' : ""}>${v ? dot(v === "open" ? 2 : 0) : ""}${t}<i>${N(c)}</i></a>`).join("")}</nav>` : ""}
<form class="fl-r" action="/library" data-trim>${["q", "a", "w"].filter((f) => sel[f]).map((f) => `<input type="hidden" name="${f}" value="${esc(sel[f])}">`).join("")}<input type="hidden" name="all" value="1"><button type="button" class="btn fb" data-filter>تصفية${flt.length ? ` (${num(flt.length)})` : ""}</button>${["k", "h", "c"].map(selectOf).join("")}<label class="sl so"><span>الترتيب</span><select name="s" data-f="s">${Object.entries(SORT).map(([v, t]) => `<option value="${v}"${sel.s === v ? " selected" : ""}>${t}</option>`).join("")}</select></label><noscript><button class="btn">اعرض</button></noscript></form>
${on.length ? `<div class="cps">${on.map((f) => `<a href="${esc(here({ [f]: "" }))}" data-keep aria-label="أزل: ${esc(LABEL[f](sel[f]))}">${LABEL[f](sel[f])}${I.x}</a>`).join("")}${on.length > 1 ? `<a class="clr" href="${esc(url("/library", { all: 1, s: sel.s }))}">امسح الكل</a>` : ""}</div>` : ""}
${rows.length ? `<p class="cnt">${worksCount(rows.length)}${mixed ? "" : st[2] ? "، كلها جاهزة للقراءة" : "، صورها هنا ونصها ينتظر من يكتبه"}</p><div class="bls">${rows.slice((p - 1) * per, p * per).map((w) => bookLine(w, mixed && !sel.w)).join("")}</div>${pager(rows.length, per, p, (x) => here({ page: x > 1 ? x : "" }))}` : none("لا شيء بهذا الوصف", "خفّف التصفية، أو ابحث بكلمة أقصر.", '<a class="btn" href="/library?all=1">كل الكتب</a>')}
<template id="t-filter"><div class="flt"><h2>تصفية</h2>${facets}</div></template></div>` };
}

/* ---------- search: one question, every kind of answer ---------- */
const CL = "(?:و|ف)?(?:ال|بال|كال|لل|ب|ك|ل)?", esr = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const stem = (w) => { const b = bare(w); return b.length > 4 && b.startsWith("ال") ? b.slice(2) : b; };
/** The found words are marked; the text itself is never touched. */
export function mark(t, q) {
  const ws = String(t).split(" "), qs = bare(q).split(" ").filter(Boolean); if (!qs.length) return esc(t);
  if (qs.length === 1) { const re = new RegExp(`^${CL}${esr(stem(qs[0]))}$`); return ws.map((w) => (re.test(bare(w)) ? `<mark>${esc(w)}</mark>` : esc(w))).join(" "); }
  const b = ws.map(bare);
  for (let i = 0; i + qs.length <= ws.length; i++) if (qs.every((x, j) => b[i + j] === x)) return `${esc(ws.slice(0, i).join(" "))} <mark>${esc(ws.slice(i, i + qs.length).join(" "))}</mark> ${esc(ws.slice(i + qs.length).join(" "))}`;
  return esc(t);
}
/** An address for a verse, an ayah or a hadith the API names: «poem/<diwan>/p0119#6», «quran/2:255», «hadith/bukhari/1». */
export function refHref(C, id) {
  let m = /^(?:poem|meter)\/(.+)\/p0*(\d+)(?:-c\d+)?(?:#(\d+))?/.exec(id); if (m) { const w = C.byId.get(m[1]); return w ? `/poetry/${w.slug}/${m[2]}${m[3] ? "#v" + m[3] : ""}` : ""; }
  m = /^quran\/(\d+):(\d+)/.exec(id); if (m) return `/quran/${m[1]}/${m[2]}`;
  m = /^hadith\/([a-z]+)\/([\d-]+)/.exec(id); return m && COL[m[1]] ? `/hadith/${m[1]}/${m[2]}` : "";
}
/** «القرآن الكريم 24:35، نص تنزيل» → «سورة النور، ٣٥». */
export const refName = (C, id, source) => { const m = /^quran\/(\d+):(\d+)/.exec(id); return m && C.suras[m[1] - 1] ? `سورة ${C.suras[m[1] - 1][0]}، ${num(m[2])}` : num(esc(String(source ?? "").replace(/، نص تنزيل.*$/, ""))); };
const refRow = (C, m, q) => {
  const h = refHref(C, m.id), k = m.kind, [a, b] = String(m.display).split(/\s*…\s*/);
  if (k === "poem") { const w = C.byId.get((/^poem\/(.+)\/p/.exec(m.id) ?? [])[1]); return `<a class="r-v" href="${esc(h || "/poetry")}"><span class="r-2"><span>${mark(a, q)}</span><span>${mark(b ?? "", q)}</span></span><i>${w ? esc(first(w.author) || w.title) : esc(m.source ?? "")}</i></a>`; }
  const inner = `<p>${k === "quran" ? "﴿" : ""}${mark(m.display, q)}${k === "quran" ? "﴾" : ""}</p><i>${refName(C, m.id, m.source)}</i>`;
  return h ? `<a class="r-${k === "quran" ? "q" : "h"}" href="${esc(h)}">${inner}</a>` : `<div class="r-h">${inner}</div>`;
};
/** An excerpt starts at its first word, not at the mark the book's own line began with. */
export const fromWord = (t) => String(t).replace(/^[\s:،؛.\]]+/, "").replace(/^\[\s*(?![^[]{0,40}\])/, "");
export const entryText = (s) => String(s).replace(/@QB@\s*/g, "﴿").replace(/\s*@QE@/g, "﴾").replace(/@\d+@|[%?<>|]|ms\d+|PageV\d+P\d+/g, " ").replace(/\s+/g, " ").replace(/ ([،؛.:])/g, "$1").trim();
async function find(env, C, q) {
  const words = bare(q).split(" ").filter(Boolean), out = { ...findWorks(C, q), verses: [], ayat: [], had: [], words: [], occ: [], tr: [], trn: 0, hadn: 0, near: false }; if (!words.length) return out;
  // each place is asked at the same time, so a search takes as long as the slowest of them
  const ask = [];
  if (words.length >= 2) ask.push(maybe(env, "/api/hadith?find=" + encodeURIComponent(bare(q).slice(0, 300))).then((h) => { out.had = h?.matches ?? []; out.hadn = h?.total ?? 0; out.near = out.had[0]?.label === "near"; }));
  if (words.length >= 3) ask.push(maybe(env, "/api/verify?text=" + encodeURIComponent(q.slice(0, 300))).then((v) => { for (const m of v?.matches ?? []) if (m.kind !== "hadith") (m.kind === "quran" ? out.ayat : out.verses).push(m); }));
  else if (words.length === 1) ask.push(maybe(env, "/api/lookup?word=" + encodeURIComponent(q)).then((d) => { out.words = d?.entries ?? []; out.occ = d?.occurrences ?? []; }));
  if (words.join("").length > 2) ask.push(maybe(env, "/api/shelf?q=" + encodeURIComponent(q)).then((s) => { out.tr = s?.books ?? []; out.trn = s?.total ?? 0; }));
  await Promise.all(ask); return out;
}
const NAME = { ayat: "الآيات", had: "الأحاديث", verses: "الأبيات", words: "المعاجم", occ: "في الشعر", books: "الكتب", authors: "المؤلفون", tr: "كتب تُترجم" }, LOOK = { words: "had", occ: "had", tr: "books" }, FEW = { books: 6, authors: 4, verses: 6, ayat: 3, had: 3, words: 4, occ: 6, tr: 4 };
export async function search({ env, C, q }) {
  const s = String(q.q ?? "").trim().slice(0, 300), top = `${crumbs([["اقرأ", "/library"], ["البحث"]])}<header><h1>البحث</h1>${field("ql", { q: s })}</header>`;
  const P = { view: "search", path: url("/search", { q: s }), robots: "noindex,follow", title: s ? `بحث: ${s}` : "البحث", desc: "ابحث في القرآن والحديث والشعر والمعاجم وكتب التراث.", ttl: 3600, og: "website" };
  if (bare(s).length < 2) return { ...P, body: `<div class="pg-l">${top}<section class="sec"><h2>جرّب مثلاً</h2><div class="hls">${[["المتنبي", "شاعر أو مؤلف"], ["البخلاء", "كتاب"], ["صبر", "كلمة في المعاجم"], ["الخيل والليل والبيداء تعرفني", "بيت، لتعرف قائله"], ["إنما الأعمال بالنيات", "حديث، لتعرف موضعه"]].map(([t, w]) => `<a href="${url("/search", { q: t })}"><b>${t}</b><i>${w}</i></a>`).join("")}</div></section></div>` };
  const f = await find(env, C, s), len = { ayat: f.ayat.length, had: f.had.length && f.hadn, verses: f.verses.length, words: f.words.length, occ: f.occ.length, books: f.books.length, authors: f.authors.length, tr: f.trn };
  if (!Object.values(len).some(Boolean)) return { ...P, body: `<div class="pg-l">${top}${dotty("m", "lk-a") + none(`لم نجد «${esc(s)}»`, "جرّب كلمة واحدة، أو اسم المؤلف وحده، أو ثلاث كلمات متتابعة من البيت.", '<a class="btn" href="/library">تصفّح الكتب</a>')}</div>` };
  const isAuthor = f.authors.some((a) => bare(first(a.name)) === bare(s)), named = (f.books[0] && bare(f.books[0].title) === bare(s)) || f.authors.length, order = named ? ["authors", "books", "ayat", "had", "verses", "words", "occ", "tr"] : ["ayat", "had", "verses", "words", "occ", "books", "authors", "tr"];
  const draw = {
    authors: (n) => f.authors.slice(0, n).map(authorRow), books: (n) => f.books.slice(0, n).map(bookRow), verses: (n) => f.verses.slice(0, n).map((m) => refRow(C, m, s)), ayat: (n) => f.ayat.slice(0, n).map((m) => refRow(C, m, s)), had: (n) => f.had.slice(0, n).map((m) => refRow(C, m, s)),
    words: (n) => f.words.slice(0, n).map((e) => { const w = C.byId.get(String(e.id).split("/")[1]), t = fromWord(entryText(e.text)); return `<a class="r-h" href="/word/${encodeURIComponent(e.root)}"><p>${mark(t.length > 170 ? t.slice(0, 168).replace(/\s\S*$/, "") + "…" : t, s)}</p><i>${esc(w?.title ?? e.dictionary)}، مادة ${esc(e.root)}</i></a>`; }),
    occ: (n) => f.occ.slice(0, n).map((o) => `<a class="r-h" href="${esc(refHref(C, o.poem) || "/poetry")}"><p>${mark(o.opening, s)}</p><i>${esc(o.poet)}، وفي القصيدة «${esc(o.word)}»</i></a>`),
    tr: (n) => f.tr.slice(0, n).map((b) => trRow(b, "كتاب يُترجم")),
  };
  const on = len[q.tab] ? q.tab : "", tabs = [["", "الكل"], ...order.filter((k) => len[k]).map((k) => [k, NAME[k]])];
  const all = (k) => (k === "tr" ? "/translations?q=" + encodeURIComponent(s) : k === "books" ? url("/library", { q: s }) : url("/search", { q: s, tab: k }));
  return { ...P, body: `<div class="pg-l">${top}<nav class="tabs" aria-label="نوع النتيجة">${tabs.map((t) => `<a href="${esc(url("/search", { q: s, tab: t[0] }))}" data-keep${on === t[0] ? ' aria-current="page"' : ""}>${t[1]}${t[0] ? `<i>${N(len[t[0]])}</i>` : ""}</a>`).join("")}</nav>
<div class="res">${(on ? [on] : order).filter((k) => len[k] && (on || k !== "words" || !isAuthor)).map((k) => `<section class="rs mv rs-${LOOK[k] ?? k}"><h2>${sign(k === "books" ? "book" : k)}${k === "had" && f.near ? "أحاديث قريبة من هذا اللفظ" : NAME[k]}</h2><div>${draw[k](on ? 60 : FEW[k]).join("")}</div>${on === "had" && len.had > f.had.length ? `<p class="nt">هذه أول ${num(f.had.length)}. اكتب كلمات أكثر من الحديث لتصل إليه.</p>` : ""}${on ? ((k === "tr" || k === "books") && len[k] > 24 ? more(all(k), `كل ${NAME[k]}، ${N(len[k])}`) : "") : len[k] > FEW[k] ? more(all(k), `كل ${NAME[k]}، ${N(len[k])}`) : ""}</section>`).join("")}</div></div>` };
}
/** What the field shows while you write: from the catalogue in memory, so it answers at once. */
export function suggest({ C, q }) {
  const s = String(q.q ?? "").trim().slice(0, 80), b = bare(s); if (b.length < 2) return "";
  const f = findWorks(C, s), row = (h, x, y, z) => `<a role="option" href="${esc(h)}"><b>${x}</b><i>${y}</i><u>${z}</u></a>`, sura = b.replace(/^سوره /, ""), su = C.suras.findIndex((x) => bare(x[0]) === sura);
  const out = [...(su >= 0 ? [row("/quran/" + (su + 1), "سورة " + C.suras[su][0], count(C.suras[su][1], "آية", "آيتان", "آيات", "آية"), "القرآن الكريم")] : []), ...f.authors.slice(0, 2).map((a) => row(authorHref(a.name), esc(first(a.name)), worksCount(a.n), "مؤلف")), ...f.books.slice(0, 5).map((w) => row(href(w), esc(w.title), esc(byLine(w)), KIND_AR[w.kind]))];
  if (!b.includes(" ") && b.length < 8) out.push(row("/word/" + encodeURIComponent(b), "«" + esc(s) + "» في المعاجم", "معناها وجذرها", "كلمة"));
  return out.join("") + `<a role="option" class="all" href="${esc(url("/search", { q: s }))}"><b>كل نتائج «${esc(s)}»</b>${I.go}</a>`;
}

/* ---------- one page for each kind ---------- */
const page = (k, o) => ({ view: "kind", og: "website", ttl: 3600, trail: [["ضاد", "/"], ["اقرأ", "/library"], [KN[k]]], path: KINDS.find((x) => x[0] === k)[2], title: KN[k], ...o, body: `<div class="pg-k k-p-${k}">${o.body}</div>` });
/** The suras in the order of the mushaf. q: a name or a number typed where there is no script. */
export function quranKind({ C, q }) {
  const s = bare(latin(q.q)).replace(/^سوره /, ""), L = C.suras.map((x, i) => [i + 1, ...x]).filter(([n, t]) => !s || (/^\d+$/.test(s) ? n === +s : bare(t).includes(s)));
  return page("quran", { robots: s ? "noindex,follow" : "", desc: "القرآن الكريم كاملاً: نص مشروع تنزيل كما هو، ومع كل آية تفسيرها من تفاسير قديمة وحديثة وإعراب كلماتها ومعانيها.", body: `${head("القرآن الكريم", "النص من مشروع تنزيل كما هو، حرفاً بحرف. وتحت كل آية تفسيرها وإعرابها.", "quran")}${finder(".srs", "اسم السورة أو رقمها", "/quran", q.q ?? "")}${L.length ? "" : '<p class="nt">لا سورة بهذا الاسم.</p>'}<div class="srs">${L.map(([n, t, v]) => `<a href="/quran/${n}"><i>${num(n)}</i><b>${t}</b><u>${count(v, "آية", "آيتان", "آيات", "آية")}</u></a>`).join("")}</div>` });
}
export function hadithKind({ C }) {
  const L = Object.keys(COL).map((c) => C.W.find((w) => w.kind === "hadith" && colOf(w) === c)).filter(Boolean);
  return page("hadith", { desc: "كتب الحديث المعتمدة بنصها من طبعاتها: الكتب الستة والموطأ ومسند أحمد، وكل رواية بسندها ورواتها ومواضعها.", body: `${head("الحديث", "كل رواية بسندها ورواتها، وما يوافقها في الكتب الأخرى.", "hadith")}${field("qk", { ph: "كلمات من الحديث", plain: true, hold: { tab: "had" } })}<a class="one-h" href="${ACTS.href}"><span class="v">${ACTS.matn}</span><i>${ACTS.book}</i></a><section class="sec"><h2>كتب الحديث</h2><div class="hbs">${L.map((w) => `<a href="${href(w)}">${cover(w)}<b>${esc(COL[colOf(w)])}</b><i>${N(w.size)} رواية</i></a>`).join("")}</div></section>
<section class="sec"><h2>رواة الحديث</h2><p class="nt">${N(C.byId.get("bio/taqrib")?.size ?? 0)} راوياً من الصحابة ومن بعدهم، كما عرّف بهم ابن حجر في «تقريب التهذيب».</p>${more("/narrators", "كل الرواة")}</section>
<section class="sec vow"><p><b>لا يُكتب حديث ولا يُغيَّر</b>نصه من طبعته كما هو.</p><p><b>لا حكم من عندنا</b>لا تُعرض درجة إلا إذا نصّ عليها الكتاب نفسه.</p><p><b>من الكتب المعتمدة</b>الكتب الستة والموطأ ومسند أحمد.</p></section>` });
}
const ERAS = [["الجاهلية", 0, 1], ["صدر الإسلام والعصر الأموي", 2, 132], ["العصر العباسي", 133, 656], ["بعد العباسيين", 657, 1213], ["العصر الحديث", 1214, 9999]];
/** Whether a title already says whose it is: «ديوان المتنبي», «ديوان أبي نواس» for «أبو نواس». */
const namesPoet = (t, a) => { const k = (s) => bare(s).replace(/(^| )ل?اب[يا](?= )/g, "$1ابو").replace(/(^| )(?:ال|لل)/g, "$1"); return k(t).includes(k(a)); };
export function poetryKind({ C, q }) {
  const s = bare(q.q), A = C.W.filter((w) => w.kind === "diwan"), L = A.filter((w) => !s || (bare(w.title) + " " + bare(w.author)).includes(s)), many = (w) => A.filter((x) => x.who === w.who).length > 1, y = (w) => (foreign(w) ? 9999 : w.died || 9999);
  const E = ERAS.map(([t, a, b], i) => [t, "era" + (i + 1), L.filter((w) => y(w) >= a && y(w) <= b).sort((p, q) => y(p) - y(q))]).filter((x) => x[2].length);
  const row = (w) => { const p = first(w.author), t = !p || many(w) || foreign(w) ? w.title : p; return `<a href="${href(w)}"><b>${esc(t)}${p && t !== p && !namesPoet(t, p) ? `<small>${esc(p)}</small>` : ""}</b><i>${sizeOf(w)}</i></a>`; };
  return page("diwan", { robots: s ? "noindex,follow" : "", desc: `${N(A.length)} ديواناً من الجاهلية إلى عصر النهضة، فيها ${N(C.extra.verses)} بيت: النص والوزن والشرح.`, body: `${head("الشعر", `${N(A.length)} ديواناً، فيها ${N(C.extra.verses)} بيت، من الجاهلية إلى عصر النهضة.`, "diwan")}${finder(".ers", "اسم الشاعر أو الديوان", "/poetry", q.q ?? "")}<a class="one-h mv" href="${AZM.href}"><span class="v vwl"><span aria-hidden="true">${AZM.sadr.replace(/[\u064B-\u0652]/g, "")}</span><span>${AZM.sadr}</span></span><i>المتنبي، مشكولة وموزونة</i></a>${E.length > 1 ? `<nav class="seg era" aria-label="العصور">${E.map(([t, id]) => `<a href="#${id}">${t}</a>`).join("")}</nav>` : ""}${E.length ? "" : '<p class="nt">لا شاعر بهذا الاسم هنا.</p>'}<div class="ers">${E.map(([t, id, G]) => `<section class="sec" id="${id}"><h2>${t}<i>${count(G.length, "ديوان واحد", "ديوانان", "دواوين", "ديواناً")}</i></h2><div class="dws">${G.map(row).join("")}</div></section>`).join("")}</div>` });
}
export const wordForm = (v = "", ph = "كلمة أخرى، مثل: صبر") => `<form class="wdf" action="/word"><input name="w" aria-label="كلمة" autocomplete="off" placeholder="${ph}" value="${esc(v)}"><button class="btn pri">ابحث</button></form>`;
export function dictKind({ C }) {
  const L = C.W.filter((w) => w.kind === "dictionary").sort((a, b) => a.died - b.died), m = Math.max(...L.map((w) => w.size));
  return page("dict", { desc: `${N(L.length)} معجماً عربياً في بحث واحد، من أقدمها إلى أحدثها: ${L.map((w) => w.title).join("، ")}.`, body: `${head("المعاجم", "ابحث بكلمة واحدة في المعاجم كلها، من أقدمها إلى أحدثها.", "dict")}${wordForm("", "كلمة، مثل: صبر")}<section class="sec"><ol class="tml">${L.map((w) => `<li><span class="tm-y">${num(w.died)} هـ</span><i style="--r:${(Math.sqrt(w.size / m) * 46).toFixed(0)}px"></i><a href="${href(w)}"><b>${esc(w.title)}</b><u>${esc(first(w.author))}، ${sizeOf(w)}</u></a></li>`).join("")}</ol></section>` });
}
export function bookKind({ C }) {
  const cites = C.extra.cites.map(([id, a, b]) => [C.byId.get(id), a, b]).filter((x) => x[0]), B = C.W.filter((w) => w.kind === "book");
  return page("book", { desc: `${N(B.length)} كتاب من كتب التراث العربي بنصها الكامل: الأدب والتاريخ واللغة والفقه والحديث والطب وسائر العلوم.`, body: `${head("كتب التراث", "كتب كاملة النص، في الأدب والتاريخ واللغة والفقه وسائر العلوم.", "book")}${findIn("book", "عنوان الكتاب أو مؤلفه")}<section class="sec"><h2>من أشهرها</h2><div class="bls">${B.filter((w) => w.lead === w.i).sort((a, b) => b.weight - a.weight).slice(0, 12).map((w) => bookLine(w, false)).join("")}</div><a class="btn all" href="/library?k=book">كل كتب التراث، ${N(B.length)}</a></section><section class="sec"><h2>بحسب العلم</h2>${hallList(C, "book")}</section><section class="sec"><h2>أكثر الكتب نقلاً للآيات والأبيات</h2><p class="nt">نربط كل آية وكل بيت في الكتاب بموضعه من المصحف والديوان.</p><div class="hls w">${cites.slice(0, 8).map(([w, a, b]) => `<a href="${href(w)}"><b>${esc(w.title)}</b><i>${count(a, "آية", "آيتان", "آيات", "آية")}، ${count(b, "بيت", "بيتان", "أبيات", "بيتاً")}</i></a>`).join("")}</div></section>` });
}
export function scanKind({ C }) {
  const S = C.W.filter((w) => w.kind === "scan"), one = C.byId.get("AAlexandrina-224000"), top = S.filter((w) => w.lead === w.i && w.author && w.title.length < 34 && /[ء-ي]/.test(w.title) && w !== one).sort((a, b) => b.weight - a.weight).slice(0, 12);
  return page("scan", { desc: `${N(S.length)} كتاب عربي طُبع قديماً، صورها في مكتبات العالم ونصها يكتبه المتطوّعون صفحةً صفحة.`, body: `${head("الكتب الممسوحة ضوئياً", "كتب طُبعت قديماً، صورها في مكتبات العالم، ونصها يكتبه المتطوّعون صفحةً صفحة.", "scan")}${findIn("scan", "عنوان الكتاب أو مؤلفه")}${one ? `<a class="one-s mv" href="${href(one)}"><span class="lft">${cut(55.2, 0.1, 0.78, 10.5, "سطور من ديوان المتنبي، طبعة ١٨٦١")}<s aria-hidden="true"></s></span><span class="v typ"><span>على قدر أهل العزم تأتي العزائم</span><span>وتأتي على قدر الكرام المكارم</span></span><span><b>${esc(one.title)}</b><i>طُبع سنة ${num(one.printed)}، ${sizeOf(one)}</i></span></a>` : ""}
<section class="sec"><h2>من هذه الكتب</h2><div class="bls">${top.map((w) => bookLine(w, false)).join("")}</div><a class="btn all" href="/library?k=scan">كل الكتب الممسوحة ضوئياً، ${N(S.length)}</a></section><section class="sec"><h2>بحسب العلم</h2>${hallList(C, "scan")}</section>` });
}
