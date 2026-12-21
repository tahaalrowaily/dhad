// A dictionary, one entry of it, and a word in all of them from the oldest to the newest.
import { HOST, N, bare, beside, count, crumbs, esc, factsBox, latin, more, num, pairs, part, seg } from "../kit.js";
import { COL, died, first, href } from "../works.js";
import { errBtn, giveBtn, leftBox, readCrumbs, reading, sourceFact, takeSheet, useBtn } from "../parts.js";
import { api, enc, maybe, often } from "../data.js";
import { linksOf, printsFor, printsPart, quotes, refAt, rootName, sheetOr, whyOf, workers } from "../texts.js";
import { entryText, fromWord, refHref, refName, wordForm } from "./library.js";
import { workPage } from "./work.js";

const LN = { ء: "الهمزة", ا: "الألف", ب: "الباء", ت: "التاء", ث: "الثاء", ج: "الجيم", ح: "الحاء", خ: "الخاء", د: "الدال", ذ: "الذال", ر: "الراء", ز: "الزاي", س: "السين", ش: "الشين", ص: "الصاد", ض: "الضاد", ط: "الطاء", ظ: "الظاء", ع: "العين", غ: "الغين", ف: "الفاء", ق: "القاف", ك: "الكاف", ل: "اللام", م: "الميم", ن: "النون", ه: "الهاء", و: "الواو", ي: "الياء" };
const ENT = ["مادة واحدة", "مادتان", "مواد", "مادة"], DIC = ["معجم واحد", "معجمين", "معاجم", "معجماً"], eid = (id) => String(id).split("/").pop();
const rootBig = (r) => { const L = [...rootName(r)]; return `<div class="root${L.length > 4 ? " lng" : ""}" role="img" aria-label="الجذر ${esc(rootName(r))}">${L.map((x) => `<span>${esc(x)}</span>`).join("")}</div>`; };
const dicts = async (env) => (await often(env, "/api/dictionaries", 6 * 3600e3))?.dictionaries ?? [];
const letters = (w, L, on = "") => `<nav class="ltr" aria-label="الحروف">${L.map((x) => `<a href="${href(w)}/letter/${encodeURIComponent(x.letter)}"${x.letter === on ? ' aria-current="page"' : ""} title="${count(x.n, ...ENT)}">${esc(x.letter)}</a>`).join("")}</nav>`;

export async function dictionary(c, w) {
  const L = (await dicts(c.env)).find((x) => x.id === w.id)?.letters ?? [];
  const o = workPage(c.C, w, { act: giveBtn("تطوّع له", { at: href(w), cls: "btn" }), list: `<section><h2>ابحث في المعاجم كلها</h2>${wordForm("", "كلمة، مثل: صبر")}</section>${L.length ? `<section id="letters"><h2>مواده بالحروف</h2>${letters(w, L)}</section>` : ""}` });
  return { ...o, desc: `${w.title}، ${first(w.author)}: ${count(w.size, ...ENT)} بنصها، مرتبة على الحروف، مع البحث في بقية المعاجم.` };
}
export async function letter(c, w, l) {
  if (!LN[l]) return null;
  const { env } = c, all = (await dicts(env)).find((x) => x.id === w.id)?.letters ?? [], R = (await api(env, `/api/dict/${encodeURIComponent(w.id)}/letter/${encodeURIComponent(l)}`))?.roots ?? [];
  if (!R.length) return null;
  const at = `${href(w)}/letter/${encodeURIComponent(l)}`, t = `حرف ${LN[l]}`;
  return {
    view: "kind", path: at, title: `${t} في ${w.title}`, ttl: 24 * 3600, trail: [["ضاد", "/"], ["المعاجم", "/dictionaries"], [w.title, href(w)], [t]], desc: `${count(R.length, ...ENT)} تحت ${t} في ${w.title}، ${first(w.author)}.`,
    body: `<div class="pg-k">${crumbs([...readCrumbs("dict"), [esc(w.title), href(w)], [t]])}<header><h1>${t}</h1><p>${esc(w.title)}، ${count(R.length, ...ENT)}</p></header>${letters(w, all, l)}<div class="rtl">${R.map((r) => `<a href="${href(w)}/${eid(r.id)}">${esc(rootName(r.root))}</a>`).join("")}</div></div>`,
  };
}

/* ---------- the text of an entry ---------- */
const v2r = (a, b) => `<p class="v2"><span>${a}</span><span>${b ?? ""}</span></p>`;
/** The entry's own text: its verses as verses, the Quran between its brackets, nothing added and nothing left out. */
export function entryHtml(t) {
  return String(t).split("\n").map((line) => `<p>${esc(line)
    .replace(/@QB@\s*([\s\S]*?)\s*@QE@/g, '<q class="qa">﴿$1﴾</q>').replace(/\? &lt; ([\s\S]*?) &gt; \?/g, "«$1»")
    .replace(/% ([^%]+?) % % ([^%]+?) %(?: %)?/g, (m, a, b) => `</p>${v2r(a, b)}<p>`).replace(/% ([^%]+?) %(?: %)?/g, '</p><p class="v2 one"><span>$1</span></p><p>')
    .replace(/@\d+@/g, " ").replace(/^\] /, "").replace(/ \[$/, "").replace(/\s+\|\s+/g, "</p><p>").replace(/\s*\|\s*/g, " ").replace(/ ([،؛.:])/g, "$1")}</p>`).join("").replace(/<p>\s*[.،]?\s*<\/p>/g, "");
}
/** The same text divided by those who worked on it: the word, its meanings, its evidence. */
function splitHtml(C, S) {
  let o = "<p>", inS = 0;
  for (const s of S) {
    const t = esc(s.text.replace(/@QB@|@QE@/g, "").replace(/@\d+@/g, "").replace(/\s*\|\s*/g, " ").replace(/^\] |\s\[$/g, "").trim());
    if (s.type === "verse") { const v = t.replace(/^%\s*|\s*%$/g, "").split(/\s*%\s*%\s*/); o += `</p>${v.length === 2 ? v2r(v[0], v[1]) : `<p class="v2 one"><span>${v.join(" … ")}</span></p>`}<p>`; }
    else if (s.type === "sense") { o += `</p>${inS ? "</div>" : ""}<div class="sn-p"><p>${t} `; inS = 1; }
    else if (s.type === "quran") { const h = s.ref && refHref(C, s.ref); o += `<q class="qa">﴿${t}﴾</q>${h ? ` <a class="rf" href="${h}">${refName(C, s.ref, "")}</a>` : ""} `; }
    else if (s.type === "headword" || s.type === "form") o += `<b>${t}</b> `;
    else if (s.type === "hadith") o += `«${t.replace(/^\?\s*&lt;\s*|\s*&gt;\s*\?$/g, "")}» `;
    else o += t + " ";
  }
  return (o + "</p>" + (inS ? "</div>" : "")).replace(/<p[^>]*>\s*<\/p>/g, "");
}
function evidence(C, e) {
  const V = e?.verses ?? [], Q = [...new Set((e?.found ?? []).filter((x) => x.kind === "quran").map((x) => x.refs[0]))]; if (!V.length && !Q.length) return "";
  return part("شواهدها", V.map((x) => { const h = x.refs?.[0] && refHref(C, x.refs[0]); return `<div class="shw"><p class="v"><span>${esc(x.sadr)}</span>${x.ajuz ? `<span>${esc(x.ajuz)}</span>` : ""}</p><span>${[x.poet ? esc(x.poet) : "", x.meter ? "بحر " + esc(x.meter) : "", h ? `<a class="lk" href="${h}">في ديوانه</a>` : ""].filter(Boolean).join("، ")}</span></div>`; }).join("") + (Q.length ? `<div class="lks">${Q.map((r) => `<a class="lk" href="${refHref(C, r)}">${refName(C, r, "")}</a>`).join("")}</div>` : ""));
}

/** The root's letters, each on its own tile. */
const tiles = (root) => { const L = bare(root).replace(/\s+/g, "").split(""); return L.length > 1 && L.length < 6 ? `<p class="rtl" aria-label="الجذر ${esc(L.join(" "))}">${L.map((x) => `<span>${esc(x)}</span>`).join("")}</p>` : ""; };
/** The same root in every dictionary, oldest first: the year its author died, then the dictionary; this one marked. */
function across(C, d, here, root) {
  const seen = new Set(), E = (d?.entries ?? []).map((x) => { const m = /^dict\/([^/]+)\/(.+)$/.exec(x.id), w = m && C.byId.get(m[1]); return w && !seen.has(w.id) && seen.add(w.id) ? { id: x.id, w, e: m[2] } : null; }).filter(Boolean).sort((a, b) => (a.w.died || 9999) - (b.w.died || 9999));
  const more_ = more("/word/" + encodeURIComponent(root), `«${root}» في كل المعاجم`);
  if (E.length < 2) return more_;
  return part(`«${esc(root)}» في ${count(E.length, "معجم واحد", "معجمين", "معاجم", "معجماً")}`, `<ol class="dtl">${E.map((x) => `<li${x.id === here ? ' aria-current="true"' : ""}><a href="${href(x.w)}/${esc(x.e)}"><small>${x.w.died ? num(x.w.died) + "\u00a0هـ" : ""}</small><i aria-hidden="true"></i><b>${esc(x.w.title)}</b></a></li>`).join("")}</ol>${more_}`);
}
export async function entry(c, w, e) {
  const { env, C, q } = c, id = `dict/${w.id}/${e}`, d = await api(env, "/api/entry/" + enc(id)); if (!d?.text) return null;
  const at = `${href(w)}/${e}`, root = rootName(d.root), clean = entryText(d.text).replace(/^\] | \[$/g, ""), cite = `${first(w.author)}، ${w.title}، مادة (${root})`, back = [...readCrumbs("dict"), [esc(w.title), href(w)]], pt = d.part ? `، الجزء ${num(d.part)}` : "";
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: [esc(clean.slice(0, 1200))], by: esc(w.title), text: `${clean}\n${cite}. ضاد، dhadproject.org`, data: { root, text: clean.slice(0, 4000), dictionary: w.title, author: first(w.author), url: HOST + at } }), { path: at, title: `استخدم مادة ${root}`, crumbs: [...back, [root, at]] });
  const [P, sense, differ, look] = await Promise.all([printsFor(env, "entry", w.id, id), linksOf(env, "sense", id), linksOf(env, "difev", String(id).replace(/^dict\//, "")), maybe(env, "/api/lookup?word=" + encodeURIComponent(bare(root).replace(/\s+/g, "")))]), s0 = d.splits?.[0], side = (x) => (x ? [`${href(w)}/${eid(x.id)}`, esc(rootName(x.root))] : null);
  return {
    view: "read", path: at, title: `معنى ${root} في ${w.title}${pt}`, ttl: 24 * 3600, trail: [["ضاد", "/"], ["المعاجم", "/dictionaries"], [w.title, href(w)], [root]], desc: `مادة «${root}» في ${w.title}، ${first(w.author)}: ${clean.slice(0, 240)}`,
    ld: { "@context": "https://schema.org", "@type": "DefinedTerm", name: root, description: clean.slice(0, 1500), inLanguage: "ar", url: HOST + at, inDefinedTermSet: { "@type": "DefinedTermSet", name: w.title, url: HOST + href(w) } },
    body: reading({
      type: "dict", crumbs: crumbs([...back, [root + pt]]), title: root, sub: `<a class="lk" href="${href(w)}">${esc(w.title)}</a>، ${esc(first(w.author))}${died(w) ? "، " + died(w) : ""}`, state: 2, why: whyOf(P), act: useBtn(at + "?use=1"),
      rd: `<div class="dc ibk">${(d.parts ?? []).length > 1 ? `<nav class="nmb" aria-label="أجزاء المادة">${d.parts.map((p) => `<a href="${href(w)}/${eid(p.id)}"${p.id === id ? ' aria-current="page"' : ""}>${num(p.part)}</a>`).join("")}</nav>` : ""}${tiles(root)}<div class="ent${s0?.segments?.some((x) => x.type === "sense") ? " sn-t" : ""}">${s0 ? splitHtml(C, s0.segments) : entryHtml(d.text)}</div>${across(C, look, id, root)}${evidence(C, d.evidence)}${quotes(C, differ, "حيث تختلف الطبعات")}${quotes(C, sense, "المعنى نفسه في معاجم أخرى")}${printsPart(P)}</div>`,
      next: beside(side(d.prev), side(d.next), "مواد المعجم"), credits: await workers(env, { "تقسيم المادة": d.owners ? [id] : [], "الشواهد": d.evidence?.owners ? [d.evidence.task] : [] }), left: leftBox([d.owners ? "" : "dictionary", d.evidence && !d.evidence.owners ? "evidence" : "", "sense"].filter(Boolean), "هذه المادة"),
      facts: factsBox([["المعجم", `<a href="${href(w)}">${esc(w.title)}</a>`], ["المادة", root], sourceFact(d.source)]), cite: `${cite}. ضاد، dhadproject.org`, err: errBtn(at, cite),
    }),
  };
}

/* ---------- a word in every dictionary ---------- */
const FORM = { I: "فَعَلَ", II: "فَعَّلَ", III: "فَاعَلَ", IV: "أَفْعَلَ", V: "تَفَعَّلَ", VI: "تَفَاعَلَ", VII: "اِنْفَعَلَ", VIII: "اِفْتَعَلَ", IX: "اِفْعَلَّ", X: "اِسْتَفْعَلَ" };
const SLOT = { past: "الماضي", present: "المضارع", imperative: "الأمر", active: "اسم الفاعل", passive: "اسم المفعول", masdar: "المصدر" };
const asked = (s) => latin(String(s ?? "")).replace(/[^ء-يٱً-ْ ]/g, " ").replace(/\s+/g, " ").trim().split(" ")[0].slice(0, 24);
const go = (c, path, code) => Response.redirect(new URL(c.request.url).origin + path, code);
export function wordAsk(c) { const w = asked(c.q.w); return go(c, w ? "/word/" + encodeURIComponent(w) : "/dictionaries", 302); }
export async function word(c, raw) {
  const { env, C, q } = c, s = asked(raw); if (!s) return null; if (s !== raw) return go(c, "/word/" + encodeURIComponent(s), 301);
  const d = await api(env, "/api/lookup?word=" + encodeURIComponent(s)), at = "/word/" + encodeURIComponent(s), back = readCrumbs("dict");
  const E = (d?.entries ?? []).map((x) => { const m = /^dict\/([^/]+)\/(.+)$/.exec(x.id), w = m && C.byId.get(m[1]); return w ? { ...x, w, e: m[2], t: fromWord(entryText(x.text).replace(/^\] | \[$/g, "")) } : null; }).filter(Boolean).sort((a, b) => a.w.died - b.w.died || a.e.localeCompare(b.e))
    // a dictionary may hold the end of the entry before under the same root: where another of its entries names the word, that one stays
    .filter((x, i, L) => { const has = (y) => bare(y.t.slice(0, 200)).includes(bare(s)), twin = L.filter((y) => y.w === x.w); return twin.length < 2 || has(x) || !twin.some(has); });
  if (!E.length) return { view: "kind", path: at, status: 404, robots: "noindex", title: `«${s}» في المعاجم`, body: `<div class="pg-k">${crumbs([...back, [esc(s)]])}<header><h1>${esc(s)}</h1><p>لم نجدها في المعاجم. جرّب أصلها، أو كلمة قريبة منها.</p></header>${wordForm(s)}</div>` };
  const tally = {}; for (const x of E) tally[x.root] = (tally[x.root] ?? 0) + 1;
  const root = rootName(Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0]), ids = E.slice(0, 8).map((x) => `dict/${x.w.id}/${x.e}`), linksFor = async (k) => (await Promise.all(ids.map((i) => linksOf(env, k, i)))).flat();
  const [M, F, SN] = await Promise.all([maybe(env, "/api/morph/" + encodeURIComponent(root)), linksFor("first"), linksFor("sense")]), O = (d.occurrences ?? []).filter((o) => o.opening), H = (d.occurrences ?? []).filter((o) => o.hadith && refAt(C, o.hadith)), forms = M?.forms ?? [], many = Object.keys(tally).length > 1, names = [...new Set(E.map((x) => x.w.title))];
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: [`<b>${esc(E[0].w.title)}</b> ${esc(E[0].t.slice(0, 600))}`], by: "المعاجم العربية", text: `${E.map((x) => `${x.w.title}: ${x.t}`).join("\n\n")}\nضاد، dhadproject.org/word/${s}`, data: { word: s, root, entries: E.slice(0, 12).map((x) => ({ dictionary: x.w.title, text: x.t.slice(0, 600) })), url: HOST + at } }), { path: at, title: `استخدم «${s}»`, crumbs: [...back, [s, at]] });
  const tabs = [["", "في كل معجم", at], ...(F.length || O.length || H.length ? [["ev", "في النصوص", at + "?v=ev"]] : []), ...(forms.length ? [["forms", "تصريفها", at + "?v=forms"]] : [])], v = tabs.some((x) => x[0] === q.v) ? q.v : "";
  const rd = {
    "": () => `${quotes(C, SN, "المعنى الواحد في أكثر من معجم")}<ol>${E.map((x) => `<li><div class="dc-h"><b>${esc(x.w.title)}</b><span>${[many ? "مادة " + esc(rootName(x.root)) : "", died(x.w)].filter(Boolean).join("، ")}</span></div><p>${esc(x.t.length > 165 ? x.t.slice(0, 165).replace(/\s\S*$/, "") + "…" : x.t)}</p>${more(`${href(x.w)}/${x.e}`, "المادة كاملة")}</li>`).join("")}</ol>`,
    ev: () => `${quotes(C, F, "أقدم استعمال وجدناه")}${H.length ? part("في الحديث", `<div class="pls">${H.map((o) => `<a class="pl" href="${refAt(C, o.hadith)}"><b>${esc(o.word)}</b><i>${COL[o.hadith.split("/")[0]]}، الحديث ${num(o.hadith.split("/")[1].split("-")[0])}</i></a>`).join("")}</div>`) : ""}${O.length ? part("في الشعر", `<div class="pls">${O.map((o) => `<a class="pl" href="${esc(refHref(C, o.poem) || "/poetry")}"><b>${esc(o.opening)}</b><i>${esc(o.poet)}، وفيها «${esc(o.word)}»</i></a>`).join("")}</div>`) : ""}`,
    forms: () => `<table class="fmt"><thead><tr><th>الكلمة</th><th>وزنها</th><th>نوعها</th></tr></thead><tbody>${forms.map((f) => `<tr><td>${esc(f.word)}</td><td>${FORM[f.form] ?? ""}</td><td>${SLOT[f.slot] ?? ""}</td></tr>`).join("")}</tbody></table>${(M.tables ?? []).map((t) => part(`تصريف «${FORM[t.form] ?? ""}»`, pairs(Object.entries(SLOT).filter(([k]) => t.paradigm?.[k]).map(([k, n]) => [esc(t.paradigm[k]), n])), "يولّده البرنامج من الجذر والوزن")).join("")}`,
  }[v]();
  return {
    view: "read", path: at, title: `معنى ${s} في المعاجم العربية`, ttl: 24 * 3600, trail: [["ضاد", "/"], ["المعاجم", "/dictionaries"], [s]], desc: `معنى «${s}» في ${count(names.length, ...DIC)}: ${names.slice(0, 5).join("، ")}. ${E.at(-1).t.slice(0, 200)}`,
    ld: { "@context": "https://schema.org", "@type": "DefinedTerm", name: s, description: E[0].t.slice(0, 1200), inLanguage: "ar", url: HOST + at },
    body: reading({ type: "dict", crumbs: crumbs([...back, [esc(s)]]), title: `معنى «${esc(s)}»`, sub: `في ${count(names.length, ...DIC)}، من أقدمها إلى أحدثها`, state: 2, why: "نصوص المعاجم كما هي", act: useBtn(at + "?use=1"), views: seg(tabs, v), rd: `<div class="dc ibk">${wordForm(s)}${rootBig(root)}${rd}</div>`, left: leftBox(["sense", "first", forms.length ? "" : "morph"].filter(Boolean), "هذه الكلمة"), cite: `«${s}» في المعاجم العربية، ضاد، dhadproject.org/word/${s}`, err: errBtn(at, `معنى «${s}»`) }),
  };
}
export { N };
