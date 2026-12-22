// The list of works, narrowed as the reader likes, and search.
import { I, N, bare, count, crumbs, dot, esc, more, none, num, pager, url } from "../kit.js";
import { COL, KIND_AR, KIND_MANY, BRANCH, SORT, authorHref, byLine, centName, findWorks, authorNamed, first, href, keep, pick, worksCount } from "../works.js";
import { trRow } from "./shelf.js";
import { authorRow, bookLine, bookRow, field } from "../parts.js";
import { DOOR, lt } from "../doors.js";
import { maybe } from "../data.js";
import { map } from "./doors.js";
export { wordForm } from "./doors.js";

const isList = (q) => ["q", "a", "b", "k", "h", "c", "w", "all", "page", "s"].some((k) => q[k]);
export async function library({ env, C, q }) {
  if (!isList(q)) return map({ env, C, q });
  const per = 24, at = Math.max(1, Math.floor(+q.page) || 1);
  const former = q.a && !C.who.has(q.a) ? await keep(env, "/data/site/former.json").catch(() => ({})) : {};
  const sel = { q: q.q ?? "", b: BRANCH[q.b] ? q.b : "", a: authorNamed(C, q.a, former), k: KIND_AR[q.k] ? q.k : "", h: q.h && (q.h === "other" || C.halls.some((h) => h.id === q.h)) ? q.h : "", c: q.c >= 1 && q.c <= 15 ? String(+q.c) : "", w: ["open", "wait"].includes(q.w) ? q.w : "", s: SORT[q.s] ? q.s : "" };
  const { rows, n, st } = pick(C, sel), here = (o) => url("/library", { ...sel, all: Object.values({ ...sel, ...o }).some(Boolean) ? "" : 1, ...o }), p = Math.min(Math.max(1, Math.ceil(rows.length / per)), at);
  const LABEL = { q: (v) => "«" + esc(v) + "»", b: (v) => BRANCH[v][0], a: (v) => esc(first(v)), k: (v) => KIND_MANY[v], h: (v) => (v === "other" ? "بلا تصنيف" : C.halls.find((h) => h.id === v).name), c: (v) => centName(+v) }, ASK = { k: "النوع", h: "العلم", c: "القرن" };
  const opts = (f) => Object.entries(n[f]).sort((a, b) => (f === "c" ? a[0] - b[0] : b[1] - a[1])), flt = ["k", "h", "c"].filter((f) => sel[f]), on = ["q", "b", "a", "k", "h", "c"].filter((f) => sel[f]);
  const facets = ["k", "h", "c"].map((f) => `<details class="fc"${f !== "c" || sel.c ? " open" : ""}><summary>${ASK[f]}<i></i></summary><ul>${opts(f).map(([v, c]) => `<li><a href="${esc(here({ [f]: sel[f] === v ? "" : v }))}"${sel[f] === v ? ' aria-current="true"' : ""}><span>${LABEL[f](v)}</span><u>${N(c)}</u></a></li>`).join("")}</ul></details>`).join("");
  const selectOf = (f) => `<label class="sl${sel[f] ? " set" : ""}"><span class="vh">${ASK[f]}</span><select name="${f}" data-f="${f}"><option value="">${ASK[f]}</option>${opts(f).map(([v, c]) => `<option value="${v}"${sel[f] === v ? " selected" : ""}>${LABEL[f](v)} (${N(c)})</option>`).join("")}</select></label>`;
  const states = [["", "الكل", st[0] + st[1] + st[2]], ["open", "جاهز للقراءة", st[2]], ["wait", "ينتظر متطوّعاً", st[0] + st[1]]], mixed = (st[2] && st[0] + st[1]) || sel.w;
  const title = sel.b && on.length === 1 ? BRANCH[sel.b][0] : sel.a ? "كتب " + first(sel.a) : sel.q ? `«${sel.q}» في الكتب` : flt.length ? flt.map((f) => LABEL[f](sel[f])).join("، ") : "كل الكتب";
  // A page of the list is worth finding when it answers one question: an author, a science, a kind, a century.
  const robots = sel.q || sel.w || sel.s || on.length > 1 || p > 1 ? "noindex,follow" : "";
  return { view: "lib", path: here(p > 1 ? { page: p } : {}), robots, title, og: "website", ttl: 3600, trail: [["ضاد", "/"], ["أبواب العربية", "/library"], [title]], desc: `${title}: ${worksCount(rows.length)} في مكتبة ضاد، للقراءة والاستخدام بلا مقابل.`,
    body: `<div class="wrap page-h">${crumbs(sel.b && on.length === 1 ? [[DOOR[BRANCH[sel.b][3]].t, DOOR[BRANCH[sel.b][3]].h], [title]] : [["أبواب العربية", "/library"], ["كل الكتب", on.length ? "/library?all=1" : ""], on.length ? [esc(title)] : 0])}<h1>${esc(title)}</h1><p class="lede">${rows.length ? `${worksCount(rows.length)}${mixed ? "" : st[2] ? "، كلها جاهزة للقراءة" : "، صورها هنا ونصها ينتظر من يكتبه"}` : "لا شيء بهذا الوصف."}</p>${field("ql", { q: sel.q, action: "/library", hold: { all: 1 }, plain: true, ph: "عنوان الكتاب أو مؤلفه" })}</div><div class="wrap lib">${mixed ? `<nav class="sts" aria-label="حال النص">${states.map(([v, t, c]) => `<a href="${esc(here({ w: v }))}" data-keep${sel.w === v ? ' aria-current="page"' : ""}>${v ? (v === "open" ? '<i class="sp1" aria-hidden="true"></i>' : dot(0)) : ""}${t}<i>${N(c)}</i></a>`).join("")}</nav>` : ""}
<form class="fl-r" action="/library" data-trim>${["q", "a", "b", "w"].filter((f) => sel[f]).map((f) => `<input type="hidden" name="${f}" value="${esc(sel[f])}">`).join("")}<input type="hidden" name="all" value="1"><button type="button" class="btn fb" data-filter>تصفية${flt.length ? ` (${num(flt.length)})` : ""}</button>${["k", "h", "c"].map(selectOf).join("")}<label class="sl so"><span>الترتيب</span><select name="s" data-f="s">${Object.entries(SORT).map(([v, t]) => `<option value="${v}"${sel.s === v ? " selected" : ""}>${t}</option>`).join("")}</select></label><noscript><button class="btn">اعرض</button></noscript></form>
${on.length ? `<div class="cps">${on.map((f) => `<a href="${esc(here({ [f]: "" }))}" data-keep aria-label="أزل: ${esc(LABEL[f](sel[f]))}">${LABEL[f](sel[f])}${I.x}</a>`).join("")}${on.length > 1 ? `<a class="clr" href="${esc(url("/library", { all: 1, s: sel.s }))}">امسح الكل</a>` : ""}</div>` : ""}
${rows.length ? `<div class="bls">${rows.slice((p - 1) * per, p * per).map((w) => bookLine(w, mixed && !sel.w)).join("")}</div>${pager(rows.length, per, p, (x) => here({ page: x > 1 ? x : "" }))}` : none("لا شيء بهذا الوصف", "خفّف التصفية، أو ابحث بكلمة أقصر.", '<a class="btn" href="/library?all=1">كل الكتب</a>')}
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
const NAME = { ayat: "الآيات", had: "الأحاديث", verses: "الأبيات", words: "المعاجم", occ: "في الشعر", books: "الكتب", authors: "المؤلفون", tr: "كتب تُترجم" }, AT = { ayat: "quran", had: "hadith", verses: "poetry", occ: "poetry", words: "lang", books: "books", tr: "books", authors: "people" }, FEW = { books: 6, authors: 4, verses: 6, ayat: 3, had: 3, words: 4, occ: 6, tr: 4 };
const TRY = [["المتنبي", "شاعر أو مؤلف", "people"], ["البخلاء", "كتاب", "books"], ["صبر", "كلمة في المعاجم", "lang"], ["الخيل والليل والبيداء تعرفني", "بيت، لتعرف قائله", "poetry"], ["إنما الأعمال بالنيات", "حديث، لتعرف موضعه", "hadith"], ["قل هو الله أحد", "آية، لتعرف موضعها", "quran"]];
export async function search({ env, C, q }) {
  const s = String(q.q ?? "").trim().slice(0, 300), top = (chips = "") => `<div class="wrap page-h"><h1${s ? ' class="vh"' : ""}>البحث</h1>${field("ql", { q: s, ph: "بيت أو آية أو كلمة أو كتاب أو مؤلف" })}${chips}</div>`;
  const P = { view: "search", path: url("/search", { q: s }), robots: "noindex,follow", title: s ? `بحث: ${s}` : "البحث", desc: "ابحث في القرآن والحديث والشعر والمعاجم وكتب التراث.", ttl: 3600, og: "website" };
  if (bare(s).length < 2) return { ...P, body: `${top()}<section class="wrap"><h2 class="try">جرّب مثلاً</h2><ul class="tries">${TRY.map(([t, w, d]) => `<li><a href="${url("/search", { q: t })}">${lt(d)}<span><b>${t}</b><small>${w}</small></span></a></li>`).join("")}</ul></section>` };
  const f = await find(env, C, s), len = { ayat: f.ayat.length, had: f.had.length && f.hadn, verses: f.verses.length, words: f.words.length, occ: f.occ.length, books: f.books.length, authors: f.authors.length, tr: f.trn };
  if (!Object.values(len).some(Boolean)) return { ...P, body: `${top()}<div class="wrap">${none(`لم نجد «${esc(s)}»`, "جرّب كلمة واحدة، أو اسم المؤلف وحده، أو ثلاث كلمات متتابعة من البيت.", '<a class="btn" href="/library">تصفّح أبواب العربية</a>')}</div>` };
  const isAuthor = f.authors.some((a) => bare(first(a.name)) === bare(s)), named = (f.books[0] && bare(f.books[0].title) === bare(s)) || f.authors.length, order = (named ? ["authors", "books", "ayat", "had", "verses", "words", "occ", "tr"] : ["ayat", "had", "verses", "words", "occ", "books", "authors", "tr"]).filter((k) => len[k]);
  const draw = {
    authors: (n) => f.authors.slice(0, n).map(authorRow), books: (n) => f.books.slice(0, n).map(bookRow), verses: (n) => f.verses.slice(0, n).map((m) => refRow(C, m, s)), ayat: (n) => f.ayat.slice(0, n).map((m) => refRow(C, m, s)), had: (n) => f.had.slice(0, n).map((m) => refRow(C, m, s)),
    words: (n) => f.words.slice(0, n).map((e) => { const w = C.byId.get(String(e.id).split("/")[1]), t = fromWord(entryText(e.text)); return `<a class="r-h" href="/word/${encodeURIComponent(e.root)}"><p>${mark(t.length > 170 ? t.slice(0, 168).replace(/\s\S*$/, "") + "…" : t, s)}</p><i>${esc(w?.title ?? e.dictionary)}، مادة ${esc(e.root)}</i></a>`; }),
    occ: (n) => f.occ.slice(0, n).map((o) => `<a class="r-h" href="${esc(refHref(C, o.poem) || "/poetry")}"><p>${mark(o.opening, s)}</p><i>${esc(o.poet)}، وفي القصيدة «${esc(o.word)}»</i></a>`),
    tr: (n) => f.tr.slice(0, n).map((b) => trRow(b, "كتاب يُترجم")),
  };
  const on = len[q.tab] ? q.tab : "", to = (k) => url("/search", { q: s, tab: k }), all = (k) => (k === "tr" ? "/translations?q=" + encodeURIComponent(s) : k === "books" ? url("/library", { q: s }) : to(k));
  const chips = order.length > 1 || on ? `<nav class="chips fl" aria-label="نوع النتيجة">${[["", "الكل"], ...order.map((k) => [k, NAME[k]])].map(([k, t]) => `<a class="chip" href="${esc(to(k))}" data-keep${on === k ? ' aria-current="page"' : ""}>${t}${k ? `<i>${N(len[k])}</i>` : ""}</a>`).join("")}</nav>` : "";
  return { ...P, body: `${top(chips)}<div class="wrap rs">${(on ? [on] : order).filter((k) => on || k !== "words" || !isAuthor).map((k) => `<section class="d-${AT[k]}"><h2>${lt(AT[k])}${k === "had" && f.near ? "أحاديث قريبة من هذا اللفظ" : NAME[k]}</h2><div><ul>${draw[k](on ? 60 : FEW[k]).map((x) => `<li>${x}</li>`).join("")}</ul>${on === "had" && len.had > f.had.length ? `<p class="nt">هذه أول ${num(f.had.length)}. اكتب كلمات أكثر من الحديث لتصل إليه.</p>` : ""}${on ? ((k === "tr" || k === "books") && len[k] > 24 ? more(all(k), `كل ${NAME[k]}، ${N(len[k])}`) : "") : len[k] > FEW[k] ? more(all(k), `كل ${NAME[k]}، ${N(len[k])}`) : ""}</div></section>`).join("")}</div>` };
}
/** What the field shows while you write: from the catalogue in memory, so it answers at once. */
export function suggest({ C, q }) {
  const s = String(q.q ?? "").trim().slice(0, 80), b = bare(s); if (b.length < 2) return "";
  const f = findWorks(C, s), row = (h, x, y, z) => `<a role="option" href="${esc(h)}"><b>${x}</b><i>${y}</i><u>${z}</u></a>`, sura = b.replace(/^سوره /, ""), su = C.suras.findIndex((x) => bare(x[0]) === sura);
  const out = [...(su >= 0 ? [row("/quran/" + (su + 1), "سورة " + C.suras[su][0], count(C.suras[su][1], "آية", "آيتان", "آيات", "آية"), "القرآن الكريم")] : []), ...f.authors.slice(0, 2).map((a) => row(authorHref(a.name), esc(first(a.name)), worksCount(a.n), "مؤلف")), ...f.books.slice(0, 5).map((w) => row(href(w), esc(w.title), esc(byLine(w)), KIND_AR[w.kind]))];
  if (!b.includes(" ") && b.length < 8) out.push(row("/word/" + encodeURIComponent(b), "«" + esc(s) + "» في المعاجم", "معناها وجذرها", "كلمة"));
  return out.join("") + `<a role="option" class="all" href="${esc(url("/search", { q: s }))}"><b>كل نتائج «${esc(s)}»</b>${I.go}</a>`;
}
