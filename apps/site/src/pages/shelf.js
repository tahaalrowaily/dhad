// The books of other languages: their covers, one book, and a chapter in Arabic with its original.
import { HOST, N, badge, beside, count, crumbs, dot, esc, factsBox, link, none, num, pager, part, seg, url, lenses, marked, mk } from "../kit.js";
import { UNIT, trCover, trFace } from "../works.js";
import { errBtn, giveBtn, leftBox, readCrumbs, reading, takeSheet, useBtn } from "../parts.js";
import { api, often } from "../data.js";
import { sheetOr } from "../texts.js";
import { sign } from "../signs.js";
import { cells, cutName } from "./work.js";

export const SUBJECT = { stories: "القصص والروايات", children: "للأطفال", drama: "المسرح", poetry: "الشعر", philosophy: "الفلسفة", economics: "الاقتصاد", society: "المجتمع", education: "التعليم", law: "القانون", science: "العلوم", technology: "التقنية", medicine: "الطب", math: "الرياضيات", history: "التاريخ", travel: "الرحلات", biography: "السير", arabs: "العرب بأقلام الغرب", language: "اللغة", myths: "الأساطير والحكايات", folk: "الحكايات الشعبية", essays: "المقالات والنقد", arts: "الفنون", home: "الطعام والبيت", nature: "الطبيعة", andalus: "الأندلس", egypt: "مصر", orient: "بلاد المشرق", general: "متنوعات" };
export const LANG = { en: "الإنجليزية", fr: "الفرنسية", de: "الألمانية", it: "الإيطالية", es: "الإسبانية", pt: "البرتغالية", nl: "الهولندية", ru: "الروسية", la: "اللاتينية", el: "اليونانية", fa: "الفارسية", tr: "التركية", ur: "الأردية", hi: "الهندية", zh: "الصينية", ja: "اليابانية", sv: "السويدية", da: "الدنماركية", no: "النرويجية", fi: "الفنلندية", pl: "البولندية", cs: "التشيكية", hu: "المجرية", he: "العبرية", eo: "الإسبرانتو", ca: "القطلانية", tl: "التاغالوغية", cy: "الويلزية", fy: "الفريزية", af: "الأفريقانية", az: "الأذربيجانية", id: "الإندونيسية", ka: "الجورجية", lv: "اللاتفية", gsw: "الألزاسية", vi: "الفيتنامية", ro: "الرومانية", gl: "الجليقية", mi: "الماورية", bg: "البلغارية", ga: "الأيرلندية", et: "الإستونية", sr: "الصربية", hr: "الكرواتية", myn: "لغات المايا", is: "الآيسلندية", oc: "الأوكسيتانية", sl: "السلوفينية", sk: "السلوفاكية", nah: "الناواتل", nap: "النابولية", gla: "الغيلية الاسكتلندية", gd: "الغيلية الاسكتلندية", grc: "اليونانية القديمة", ang: "الإنجليزية القديمة", enm: "الإنجليزية الوسطى", fro: "الفرنسية القديمة", sa: "السنسكريتية", bn: "البنغالية", ta: "التاميلية", ko: "الكورية", uk: "الأوكرانية", lt: "الليتوانية", sq: "الألبانية", hy: "الأرمنية", yi: "اليديشية", ku: "الكردية", syr: "السريانية", sw: "السواحلية" };
/** Where the original was taken from. An open-licence book says whose it is, and its licence, as the licence asks. */
const originOf = (m) => { const [who, lic] = String(m.source ?? "").split(/,\s*(?=CC\b)/), at = { "Project Gutenberg": "مشروع غوتنبرغ", Wikisource: "ويكي مصدر" }[who]; return link(m.url, at ?? (who ? `<bdi>${esc(who)}</bdi>` : "المصدر")) + (lic ? `، برخصة <bdi dir="ltr">${esc(lic)}</bdi>` : ""); };
const RTL = /^(?:ar|fa|ur|he|yi|ku|syr)$/, dirOf = (l) => (RTL.test(l) ? "rtl" : "ltr"), langName = (l) => LANG[l] ?? l, BOOKS = ["كتاب واحد", "كتابان", "كتب", "كتاباً"], U = UNIT.tr;
export const nameOfTr = (b) => b.title_ar || b.title, byOfTr = (b) => b.author_ar || String(b.author ?? "").replace(/\s*\([^)]*\)/g, "");
const own = (b, t) => (b.title_ar ? esc(t) : `<bdi lang="${esc(b.lang)}">${esc(t)}</bdi>`);
const stateTr = (b) => (b.passages && b.checked >= b.passages ? 2 : b.translated ? 1 : 0);
/** A book in a list or a search: its cover, then its whole title and author. `under` is the last line; none when it would repeat on every row. */
export const trRow = (b, under = LANG[b.lang] ?? "") => `<a class="r-b" href="/translations/${esc(b.id)}">${trCover(b, true)}<span><b>${own(b, nameOfTr(b))}</b><i>${esc(byOfTr(b))}</i>${under ? `<u>${under}</u>` : ""}</span></a>`;

export async function translations(c) {
  const { env, q } = c, s = SUBJECT[q.s] ? q.s : "", l = /^[a-z]{2,3}$/.test(q.l ?? "") ? q.l : "", w = String(q.q ?? "").trim().slice(0, 80), p = Math.max(1, Math.floor(+q.page) || 1), path = url("/api/shelf", { subject: s, lang: l, q: w, page: p > 1 ? p - 1 : "" });
  const d = w ? await api(env, path) : await often(env, path, 1800e3); if (!d) return null;
  const by = {}, langs = {}; let all = 0; for (const x of d.shelves ?? []) { if (!l || x.lang === l) { by[x.subject] = (by[x.subject] ?? 0) + x.books; all += x.books; } if (!s || x.subject === s) langs[x.lang] = (langs[x.lang] ?? 0) + x.books; }
  const here = (o) => url("/translations", { q: w, s, l, ...o }), opt = (L, names, on) => Object.entries(L).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<option value="${k}"${on === k ? " selected" : ""}>${names[k] ?? k} (${N(n)})</option>`).join(""), plain = !w && !s && !l && p === 1;
  const t = [s ? SUBJECT[s] : "", l ? "من " + langName(l) : ""].filter(Boolean).join("، ") || (w ? `«${w}» في الكتب التي تُترجم` : "كتب تُترجم إلى العربية"); // the last step of the path: a later page of the whole list says which page, not the list's name again
  const last = s || l || w ? t : `الصفحة ${num(p)}`;
  return {
    view: "kind", path: here(p > 1 ? { page: p } : {}), title: t, og: "website", ttl: 3600, robots: w || p > 1 || (s && l) ? "noindex,follow" : "", trail: [["ضاد", "/"], ["اقرأ", "/library"], ["كتب تُترجم", plain ? "" : "/translations"], ...(plain ? [] : [[last]])].map((x) => (x[1] ? x : [x[0]])),
    desc: `${N(d.total)} كتاب من لغات العالم، انتهت حقوق نشرها أو أذِن أصحابها بترجمتها، يترجمها المتطوّعون إلى العربية، وتُعرض كل ترجمة بجانب أصلها.`,
    body: `<div class="pg-k k-p-tr">${crumbs([["اقرأ", "/library"], ["كتب تُترجم", plain ? "" : "/translations"], plain ? 0 : [esc(last)]])}<header${plain ? ' class="hs-k mv"' : ""}>${plain ? sign("tr") : ""}<h1>${esc(t)}</h1>${plain ? "<p>كتب من لغات العالم، انتهت حقوق نشرها أو أذِن أصحابها بترجمتها، وتنتظر من يترجمها. تُعرض كل ترجمة بجانب أصلها.</p>" : ""}</header>
<form class="fl-r in tr-f" action="/translations" data-trim><label class="sq"><span class="vh">عنوان أو مؤلف</span><input type="search" name="q" placeholder="عنوان أو مؤلف، بالعربية أو بلغته" value="${esc(w)}"></label><label class="sl${s ? " set" : ""}"><span class="vh">الموضوع</span><select name="s" data-f="s"><option value="">كل المواضيع</option>${opt(by, SUBJECT, s)}</select></label><label class="sl${l ? " set" : ""}"><span class="vh">اللغة</span><select name="l" data-f="l"><option value="">كل اللغات</option>${opt(langs, LANG, l)}</select></label><button class="btn">ابحث</button></form>
${d.books?.length ? `<p class="cnt">${count(d.total, ...BOOKS)}</p><div class="trs">${d.books.map((b) => trRow(b, [l || b.lang === "en" ? "" : LANG[b.lang] ?? "", ["", "بدأت ترجمته", "تُرجم كله"][stateTr(b)]].filter(Boolean).join("، "))).join("")}</div>${pager(d.total, d.size, p, (x) => here({ page: x > 1 ? x : "" }))}` : none("لا كتاب بهذا الوصف", "جرّب كلمة أقصر، أو لغة أخرى.", '<a class="btn" href="/translations">كل الكتب</a>')}</div>`,
  };
}

/* ---------- one paragraph: what the original says it is decides how it is set ---------- */
const SPEAKER = /^(\p{Lu}[\p{Lu} .'’-]{1,30})\.\s+/u, STAGE = /^[[(][\s\S]*[\])]$/;
const holy = (h, T) => h.replace(/\{\{((quran|hadith):([^}]+))\}\}/g, (m, key, what, ref) => { const t = T?.[key], s = ref.split(/[:-]/); return what === "quran" ? `<a class="qa" href="/quran/${s[0]}/${s[1]}">${t ? "﴿" + esc(t) + "﴾" : `الآية ${num(s[1])} من السورة ${num(s[0])}`}</a>` : t ? `«${esc(t)}»` : "حديث"; });
function para(text, src, kind, d, ar) {
  const body = (t) => (ar && d.nm?.length && !d.sacred ? marked(t, d.nm) : holy(esc(t), d.sacred));
  const play = d.subject === "drama", attr = ar ? ' class="ar' : ` lang="${esc(d.lang)}" dir="${dirOf(d.lang)}" class="or`, set = (cls, h) => `<p${attr}${cls}">${h}</p>`;
  if (kind === "h") return `<h3${attr}">${esc(text)}</h3>`;
  if (kind === "v") return set(" vs", holy(esc(text), d.sacred).replace(/\n/g, "<br>"));
  if (play && STAGE.test(src)) return set(" stg", holy(esc(text.replace(/^[[(]|[\])]$/g, "")), d.sacred));
  if (play && SPEAKER.test(src)) { const who = (ar ? /^([^.:()«»]{2,24})[.:]\s*/ : SPEAKER).exec(text); if (who) { let t = text.slice(who[0].length); const how = (ar ? /^\(([^)]{2,90})\)\s*/ : /^([^—.]{2,80})\.—/).exec(t); if (how) t = t.slice(how[0].length); return set("", `<b>${esc(who[1])}</b> ${how ? `<em>${esc(how[1])}</em> ` : ""}${holy(esc(t), d.sacred)}`); } }
  return set("", body(text).replace(/\n/g, "<br>"));
}
const pics = (d, p, at) => (p.pics ?? []).filter((x) => x.at === at).map((x) => `<figure class="tr-p"><img src="/pics/${esc(d.id)}/${esc(x.f)}" width="${x.w}" height="${x.h}" alt="رسم من الكتاب" loading="lazy" decoding="async"></figure>`).join("");

/** The parts every book has are said in Arabic; a name its author gave stays as it is until somebody translates it. */
const PART = { chapter: "الفصل", chap: "الفصل", act: "الفصل", scene: "المشهد", book: "الكتاب", part: "القسم", volume: "الجزء", letter: "الرسالة", canto: "النشيد" };
const WHOLE = { preface: "التصدير", introduction: "المقدمة", prologue: "التمهيد", "the prologue": "التمهيد", epilogue: "الخاتمة", conclusion: "الخاتمة", contents: "المحتويات", appendix: "الملحق", notes: "الحواشي", "dramatis personæ": "شخصيات المسرحية", "dramatis personae": "شخصيات المسرحية" };
const roman = (s) => { const V = { i: 1, v: 5, x: 10, l: 50, c: 100 }; let n = 0; for (let i = 0; i < s.length; i++) n += V[s[i]] < (V[s[i + 1]] ?? 0) ? -V[s[i]] : V[s[i]]; return n; };
export function partName(t) {
  const s = String(t ?? "").trim().replace(/\.$/, "").toLowerCase(), m = /^([a-z]+)\.? (\d{1,3}|[ivxlc]+)$/.exec(s);
  return WHOLE[s] ?? (m && PART[m[1]] ? `${PART[m[1]]} ${num(/\d/.test(m[2]) ? +m[2] : roman(m[2]))}` : "");
}
const chapterName = (ch) => (ch.title_ar ? esc(ch.title_ar) : partName(ch.title) || `<bdi>${esc(ch.title)}</bdi>`);
const statesOf = (d) => Array.from({ length: d.passages }, (_, i) => { const s = d.states?.[i + 1]; return s === "checked" ? 2 : s && s !== "open" && s !== "taken" ? 1 : 0; });
/** A long chapter is read a few passages at a time: the one before starts at its chapter, or eight passages into it. */
const before = (d) => { const t = d.from - 1, ch = d.chapters.find((x) => t >= x.from && t <= x.to); return ch ? ch.from + Math.floor((t - ch.from) / 8) * 8 : 1; };

export async function shelfBook(c, id) {
  const { env } = c, d = await api(env, "/api/shelf/" + encodeURIComponent(id)); if (!d?.id) return null;
  const at = "/translations/" + id, s = stateTr(d), name = nameOfTr(d), by = byOfTr(d), mates = d.author ? ((await often(env, url("/api/shelf", { q: String(d.author).replace(/\s*\([^)]*\)/g, "") }), 3600e3))?.books ?? []).filter((b) => b.author === d.author && b.id !== d.id).slice(0, 8) : [];
  return {
    view: "work", path: at, title: `${name}${by ? "، " + by : ""}`, og: "book", ttl: 3600, robots: d.title_ar ? "" : "noindex,follow", card: { t: name, alt: "كتاب من " + langName(d.lang), b: by, ...trFace(d) }, trail: [["ضاد", "/"], ["اقرأ", "/library"], ["كتب تُترجم", "/translations"], [name]],
    desc: `${name}${by ? "، " + by : ""} (${d.title}): كتاب من ${langName(d.lang)} ${s ? "يُترجم إلى العربية، والترجمة بجانب أصلها" : "ينتظر من يترجمه إلى العربية"}، ${count(d.chapters.length, "فصل واحد", "فصلان", "فصول", "فصلاً")}.`,
    ld: { "@context": "https://schema.org", "@type": "Book", name, alternateName: d.title, inLanguage: s ? "ar" : d.lang, url: HOST + at, author: { "@type": "Person", name: by }, ...(d.year ? { datePublished: String(d.year) } : {}), isAccessibleForFree: true },
    body: `<div class="pg-w s${s}">${crumbs([...readCrumbs("tr"), name.length > 30 ? 0 : [esc(name)]])}<header>${trCover(d)}<div>${badge(s, ["", "بدأت ترجمته", "موثوق"][s] || undefined)}<h1>${own(d, name)}</h1><p class="by-l">${esc(by)}</p>${d.title_ar ? `<p class="by-l"><bdi lang="${esc(d.lang)}">${esc(d.title)}</bdi></p>` : ""}<div class="acts">${s < 2 ? giveBtn("تطوّع لترجمته", { at }) : ""}<a class="btn${s === 2 ? " pri" : ""}" href="${at}/1">${s ? "اقرأ" : "اقرأ الأصل"}</a></div></div></header>
<section class="w-c"><h2>${s === 2 ? "الترجمة كاملة، وقوبلت بالأصل" : "ما تُرجم منه وما بقي"}</h2>${cells(d.passages, "tr", statesOf(d))}</section>
${d.chapters.length > 1 ? `<section><h2>الفصول<i>${N(d.chapters.length)}</i></h2><ol class="chp">${d.chapters.map((x) => `<li><a href="${at}/${x.from}">${dot(x.checked >= x.to - x.from + 1 ? 2 : x.translated ? 1 : 0)}${chapterName(x)}</a></li>`).join("")}</ol></section>` : ""}
<div class="w-2"><section><h2>عن الكتاب</h2>${factsBox([["المؤلف", esc(by)], ["اللغة", `<a href="/translations?l=${d.lang}">${langName(d.lang)}</a>`], SUBJECT[d.subject] ? ["الموضوع", `<a href="/translations?s=${d.subject}">${SUBJECT[d.subject]}</a>`] : 0, d.year ? ["سنة النشر", num(d.year)] : 0, ["الكلمات", N(d.words)], d.meta?.url ? ["الأصل", originOf(d.meta)] : 0, d.meta?.cover_from ? ["الغلاف", `من ${link("https://archive.org/details/" + encodeURIComponent(d.meta.cover_from), "نسخة مطبوعة قديمة")}`] : 0])}</section>${d.people?.length ? `<section><h2>من عمل على ترجمته</h2><div class="cr">${d.people.slice(0, 12).map((x) => `<a class="crd" href="/people/${encodeURIComponent(x.handle)}"><bdi dir="ltr">${esc(x.handle)}</bdi></a>`).join("")}</div></section>` : ""}</div>
${mates.length ? `<section><h2>للمؤلف نفسه</h2><div class="trs">${mates.map((b) => trRow(b, "")).join("")}</div></section>` : ""}</div>`,
  };
}

export async function chapter(c, id, n) {
  const { env, q } = c, d = await api(env, `/api/shelf/${encodeURIComponent(id)}?from=${n}`); if (!d?.data?.length) return null;
  if (n !== d.from) return n > d.passages ? null : Response.redirect(new URL(c.request.url).origin + `/translations/${id}/${d.from}#p${n}`, 302);
  const book = "/translations/" + id, at = `${book}/${n}`, name = nameOfTr(d), by = byOfTr(d), k = d.chapters.findIndex((x) => n >= x.from && n <= x.to), ch = d.chapters[k], some = d.data.some((p) => p.ar), s = d.data.every((p) => p.state === "checked") ? 2 : some ? 1 : 0, back = [...readCrumbs("tr"), [cutName(name), book]], sub = ch && d.chapters.length > 1 ? chapterName(ch) : "", cite = `${by ? by + "، " : ""}${name}${d.chapters.length > 1 ? `، الفصل ${num(k + 1)}` : ""}`;
  const ar = d.data.flatMap((p) => p.ar ?? []), names = (d.terms?.list ?? []).filter((t) => t.ar), v = some && ["orig", "names"].includes(q.v) ? q.v : "";
  if (q.use && s === 2) return sheetOr(c, takeSheet({ path: at, rows: ar.map(esc), by: esc(name), text: `${ar.join("\n\n")}\n${cite}. ترجمة متطوّعي ضاد، dhadproject.org${/\bCC\b/.test(d.meta?.source ?? "") ? `\nالأصل: ${d.title}، ${d.meta.source}، ${d.meta.url}` : ""}`, data: { title: name, ...(/\bCC\b/.test(d.meta?.source ?? "") ? { licence: d.meta.source, source: d.meta.url } : {}), original: d.title, author: by, chapter: k + 1, paragraphs: ar.slice(0, 60), url: HOST + at } }), { path: at, title: "استخدم الترجمة", crumbs: [...back, [sub || "النص", at]] });
  const both = (p) => `<div id="p${p.n}">${pics(d, p, 0)}${p.paras.map((src, i) => `<div class="pair">${para(src, src, p.kinds?.[i] ?? "p", d, false)}${p.ar ? para(p.ar[i] ?? "", src, p.kinds?.[i] ?? "p", d, true) : ""}</div>${pics(d, p, i + 1)}`).join("")}</div>`;
  const og = (src, kind) => (src && kind !== "h" ? `<details class="og"><summary>الأصل</summary><p dir="auto" lang="${esc(d.lang ?? "")}">${esc(src)}</p></details>` : "");
  const one = (p, t) => `<div id="p${p.n}">${pics(d, p, 0)}${(t ? p.ar : p.paras).map((x, i) => para(x, p.paras[i] ?? "", p.kinds?.[i] ?? "p", d, t) + (t ? og(p.paras[i], p.kinds?.[i]) : "") + pics(d, p, i + 1)).join("")}</div>`;
  const most = Math.max(1, ...d.chapters.map((x) => x.to - x.from + 1)), bars = d.chapters.length > 1 ? `<ol class="chb" aria-label="الفصول وما تُرجم منها">${d.chapters.map((x, i) => { const L = x.to - x.from + 1, f = Math.min(1, Math.max(x.translated || 0, i === k ? d.data.filter((p) => p.ar).length : 0) / L); return `<li${i === k ? ' aria-current="true"' : ""}><a href="${book}/${x.from}" aria-label="الفصل ${num(i + 1)}${f ? "، تُرجم " + (f >= 1 ? "كله" : "بعضه") : ""}" style="--h:${(0.35 + 0.65 * (L / most)).toFixed(2)};--f:${f.toFixed(2)}"><i></i></a></li>`; }).join("")}</ol><p class="chb-k"><span>الفصل ${num(1)}</span><span>الفصل ${num(d.chapters.length)}</span></p>` : "";
  const chips = names.length ? `<ul class="nmc" aria-label="الأسماء في هذا الكتاب">${names.slice(0, 12).map((t) => `<li><b>${esc(t.ar)}</b><bdi dir="auto">${esc(t.src)}</bdi></li>`).join("")}</ul>` : "";
  const gap = (p) => `<details class="od"><summary><b>مقطع لم يُترجم بعد</b><span>اقرأ أصله</span></summary><div>${one(p, false)}</div></details>`;
  if (!v) d.nm = names.map((t) => ({ t: t.ar, a: mk("n", t.src) }));
  const lz = some && !v ? lenses(names.length ? [["", "النص"], ["n", "الأسماء"]] : [["", "النص"]], "", [["مع الأصل", at + "?v=orig"], ...(names.length ? [["جدول الأسماء", at + "?v=names"]] : [])]) : "";
  const rd = !some ? `<div class="trn one"><div class="pro raw">${d.data.map((p) => one(p, false)).join("")}</div></div>` : v === "orig" ? `<div class="pairs">${d.data.map(both).join("")}</div>` : v === "names" ? part("الأسماء في هذا الكتاب", `<table class="fmt nmt"><thead><tr><th>في الأصل</th><th>في الترجمة</th></tr></thead><tbody>${names.map((t) => `<tr><td lang="${esc(d.lang)}" dir="${dirOf(d.lang)}">${esc(t.src)}</td><td>${esc(t.ar)}</td></tr>`).join("")}</tbody></table>`, "كل اسم يُكتب بصورة واحدة في فصول الكتاب كلها.") : `${lz}<div class="trn one"><div class="pro">${d.data.map((p) => (p.ar ? one(p, true) : gap(p))).join("")}</div></div>`;
  const top = !v ? bars + (some ? chips : "") : "";
  const who = (f) => [...new Set(d.data.map((p) => p[f]).filter(Boolean))], nav = (x) => (x ? [`${book}/${x}${v === "orig" ? "?v=orig" : ""}`, (() => { const y = d.chapters.findIndex((z) => x >= z.from && x <= z.to), z = d.chapters[y]; return d.chapters.length < 2 ? "المقطع " + num(x) : `الفصل ${num(y + 1)}${z && x > z.from ? "، تتمته" : ""}`; })()] : null);
  return {
    view: "read", path: at, card: { t: name, alt: "كتاب من " + langName(d.lang), b: [d.chapters.length > 1 ? `الفصل ${num(k + 1)}` : "", by].filter(Boolean).join("، "), ...trFace(d) }, title: `${name}${d.chapters.length > 1 ? `، الفصل ${num(k + 1)}` : ""}${by ? "، " + by : ""}`, robots: some ? "" : "noindex,follow", ttl: 3600, trail: [["ضاد", "/"], ["كتب تُترجم", "/translations"], [name, book], [`الفصل ${num(k + 1)}`]], desc: some ? `${cite}: ${ar.join(" ").slice(0, 260)}` : `${cite}: النص الأصلي ب${langName(d.lang)}، وترجمته تنتظر متطوّعاً.`,
    ld: some ? { "@context": "https://schema.org", "@type": "Chapter", name: `${name}، الفصل ${num(k + 1)}`, inLanguage: "ar", url: HOST + at, isPartOf: { "@type": "Book", name, url: HOST + book, author: { "@type": "Person", name: by } } } : undefined,
    body: reading({
      type: "tr", crumbs: crumbs([...back, [d.chapters.length > 1 ? "الفصل " + num(k + 1) : "النص"]]), title: own(d, name), sub: [esc(by), sub, d.chapters.length > 1 ? `الفصل ${num(k + 1)} من ${num(d.chapters.length)}` : ""].filter(Boolean).join("، "), state: s,
      st: s === 2 ? "موثوق" : undefined, why: s === 2 ? "تُرجم، وقوبل بالأصل" : some ? "تُرجم، ولم يُقابل كله بالأصل" : `هذا أصله ب${langName(d.lang)}، ولم يُترجم بعد`, act: s === 2 ? useBtn(at + "?use=1") : giveBtn(some ? "تطوّع لإكماله" : "تطوّع لترجمته", { at: book }),
      lens: lz ? "" : undefined, views: some && v ? seg([["", "بالعربية", at], ["orig", "مع الأصل", at + "?v=orig"], ...(names.length ? [["names", "الأسماء", at + "?v=names"]] : [])], v) : "", rd: top + rd, next: beside(nav(d.from > 1 ? before(d) : 0), nav(d.to < d.passages ? d.to + 1 : 0), "فصول الكتاب"),
      credits: [["الترجمة", who("by")], ["المقابلة بالأصل", who("checked_by")]].filter((x) => x[1].length), left: leftBox(s === 2 ? [] : [some ? "compare" : "translate", names.length ? "" : "terms"].filter(Boolean), "هذا الكتاب"), toc: d.chapters.length > 2 ? d.chapters.map((x, i) => [`${book}/${x.from}`, num(i + 1), chapterName(x)]) : null,
      facts: factsBox([["الكتاب", `<a href="${book}">${esc(name)}</a>`], ["اللغة", langName(d.lang)], d.meta?.url ? ["الأصل", originOf(d.meta)] : 0]), cite: `${cite}. ضاد، dhadproject.org`, err: some ? errBtn(at, cite) : "",
    }),
  };
}
