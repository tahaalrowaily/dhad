// A dictionary, one entry of it, and a word in all of them from the oldest to the newest.
import { HOST, N, bare, beside, copyBtn, count, crumbs, esc, factsBox, latin, more, num, pairs, stands } from "../kit.js";
import { COL, died, first, href } from "../works.js";
import { errBtn, giveBtn, leftBox, note, readCrumbs, readTrail, reading, sourceFact, takeSheet, useBtn } from "../parts.js";
import { doorHead, lt } from "../doors.js";
import { api, enc, maybe, often } from "../data.js";
import { linksOf, printsFor, quotes, refAt, rootName, sheetOr, sourcesOf, whyOf, workers } from "../texts.js";
import { entryText, fromWord, refHref, refName, wordForm } from "./library.js";
import { sect, workPage } from "./work.js";
import { sayWord } from "../hear.js";

const LN = { ء: "الهمزة", ا: "الألف", ب: "الباء", ت: "التاء", ث: "الثاء", ج: "الجيم", ح: "الحاء", خ: "الخاء", د: "الدال", ذ: "الذال", ر: "الراء", ز: "الزاي", س: "السين", ش: "الشين", ص: "الصاد", ض: "الضاد", ط: "الطاء", ظ: "الظاء", ع: "العين", غ: "الغين", ف: "الفاء", ق: "القاف", ك: "الكاف", ل: "اللام", م: "الميم", ن: "النون", ه: "الهاء", و: "الواو", ي: "الياء" };
const ENT = ["مادة واحدة", "مادتان", "مواد", "مادة"], DIC = ["معجم واحد", "معجمين", "معاجم", "معجماً"], eid = (id) => String(id).split("/").pop();
const dicts = async (env) => (await often(env, "/api/dictionaries", 6 * 3600e3))?.dictionaries ?? [];
const letters = (w, L, on = "") => `<nav class="ltr" aria-label="الحروف">${L.map((x) => `<a href="${href(w)}/letter/${encodeURIComponent(x.letter)}"${x.letter === on ? ' aria-current="page"' : ""} title="${count(x.n, ...ENT)}">${esc(x.letter)}</a>`).join("")}</nav>`;

export async function dictionary(c, w) {
  const L = (await dicts(c.env)).find((x) => x.id === w.id)?.letters ?? [];
  const o = workPage(c.C, w, { act: giveBtn("تطوّع له", { at: href(w), cls: "btn" }), list: sect("ابحث في المعاجم كلها", wordForm("", "كلمة، مثل: صبر")) + (L.length ? sect("مواده بالحروف", letters(w, L), { id: "letters", n: count(w.size, ...ENT) }) : "") });
  return { ...o, desc: `${w.title}، ${first(w.author)}: ${count(w.size, ...ENT)} بنصها، مرتبة على الحروف، مع البحث في بقية المعاجم.` };
}
export async function letter(c, w, l) {
  if (!LN[l]) return null;
  const { env } = c, all = (await dicts(env)).find((x) => x.id === w.id)?.letters ?? [], R = (await api(env, `/api/dict/${encodeURIComponent(w.id)}/letter/${encodeURIComponent(l)}`))?.roots ?? [];
  if (!R.length) return null;
  const at = `${href(w)}/letter/${encodeURIComponent(l)}`, t = `حرف ${LN[l]}`;
  return {
    view: "door", path: at, title: `${t} في ${w.title}`, ttl: 24 * 3600, trail: readTrail("dict", [[w.title, href(w)], [t]]), desc: `${count(R.length, ...ENT)} تحت ${t} في ${w.title}، ${first(w.author)}.`,
    body: `${doorHead("lang", { cls: "sm", crumbs: crumbs([...readCrumbs("dict"), [esc(w.title), href(w)], [t]]), title: t, say: `${esc(w.title)}، ${count(R.length, ...ENT)}` })}<div class="wrap sec one">${letters(w, all, l)}<nav class="rtl" aria-label="المواد">${R.map((r) => `<a href="${href(w)}/${eid(r.id)}">${esc(rootName(r.root))}</a>`).join("")}</nav></div>`,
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
  return V.map((x) => { const h = x.refs?.[0] && refHref(C, x.refs[0]); return `<div class="shw"><p class="v"><span>${esc(x.sadr)}</span>${x.ajuz ? `<span>${esc(x.ajuz)}</span>` : ""}</p><span>${[x.poet ? esc(x.poet) : "", x.meter ? "بحر " + esc(x.meter) : "", h ? `<a class="lk" href="${h}">في ديوانه</a>` : ""].filter(Boolean).join("، ")}</span></div>`; }).join("") + (Q.length ? `<div class="lks">${Q.map((r) => `<a class="lk" href="${refHref(C, r)}">${refName(C, r, "")}</a>`).join("")}</div>` : "");
}

/** The same root in every dictionary, oldest first: the year its author died, then the dictionary; this one marked. */
function across(C, d, here, root) {
  const seen = new Set(), E = (d?.entries ?? []).map((x) => { const m = /^dict\/([^/]+)\/(.+)$/.exec(x.id), w = m && C.byId.get(m[1]); return w && !seen.has(w.id) && seen.add(w.id) ? { id: x.id, w, e: m[2] } : null; }).filter(Boolean).sort((a, b) => (a.w.died || 9999) - (b.w.died || 9999));
  return { n: E.length, html: `${E.length > 1 ? `<ol class="dcl">${E.map((x) => `<li${x.id === here ? ' aria-current="true"' : ""}><a href="${href(x.w)}/${esc(x.e)}"><small>${x.w.died ? num(x.w.died) + "\u00a0هـ" : ""}</small><b>${esc(x.w.title)}</b></a></li>`).join("")}</ol>` : ""}${more("/word/" + encodeURIComponent(root), `«${root}» في كل المعاجم`)}` };
}
export async function entry(c, w, e) {
  const { env, C, q } = c, id = `dict/${w.id}/${e}`, d = await api(env, "/api/entry/" + enc(id)); if (!d?.text) return null;
  const at = `${href(w)}/${e}`, root = rootName(d.root), clean = entryText(d.text).replace(/^\] | \[$/g, ""), cite = `${first(w.author)}، ${w.title}، مادة (${root})`, back = [...readCrumbs("dict"), [esc(w.title), href(w)]], pt = d.part ? `، الجزء ${num(d.part)}` : "";
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: [esc(clean.slice(0, 1200))], by: esc(w.title), text: `${clean}\n${cite}. ضاد، dhadproject.org`, data: { root, text: clean.slice(0, 4000), dictionary: w.title, author: first(w.author), url: HOST + at } }), { path: at, title: `استخدم مادة ${root}`, crumbs: [...back, [root, at]] });
  const [P, sense, differ, look] = await Promise.all([printsFor(env, "entry", w.id, id), linksOf(env, "sense", id), linksOf(env, "difev", String(id).replace(/^dict\//, "")), maybe(env, "/api/lookup?word=" + encodeURIComponent(bare(root).replace(/\s+/g, "")))]), s0 = d.splits?.[0], side = (x) => (x ? [`${href(w)}/${eid(x.id)}`, esc(rootName(x.root))] : null);
  return {
    view: "read", path: at, title: `معنى ${root} في ${w.title}${pt}`, ttl: 24 * 3600, trail: readTrail("dict", [[w.title, href(w)], [root]]), desc: `مادة «${root}» في ${w.title}، ${first(w.author)}: ${clean.slice(0, 240)}`,
    ld: { "@context": "https://schema.org", "@type": "DefinedTerm", name: root, description: clean.slice(0, 1500), inLanguage: "ar", url: HOST + at, inDefinedTermSet: { "@type": "DefinedTermSet", name: w.title, url: HOST + href(w) } },
    body: reading({
      type: "dict", crumbs: crumbs([...back, [root + pt]]), title: root, sub: `في ${esc(w.title)}`, head: [["المعجم", `<a href="${href(w)}">${esc(w.title)}</a>`], ["صاحبه", `${esc(first(w.author))}${died(w) ? "، " + died(w) : ""}`]], src: stands(P.agree + 1, whyOf(P, "النص من طبعته كما هو")), act: useBtn(at + "?use=1"),
      rd: `${(d.parts ?? []).length > 1 ? `<nav class="nmb pts" aria-label="أجزاء المادة">${d.parts.map((p) => `<a href="${href(w)}/${eid(p.id)}"${p.id === id ? ' aria-current="page"' : ""}>${num(p.part)}</a>`).join("")}</nav>` : ""}<div class="ent${s0?.segments?.some((x) => x.type === "sense") ? " sn-t" : ""}">${s0 ? splitHtml(C, s0.segments) : entryHtml(d.text)}</div>`,
      note: note({ t: `مادة ${esc(root)}`, tabs: [["d", "المعاجم", across(C, look, id, root).html + quotes(C, sense, "المعنى نفسه في معاجم أخرى")], ["e", "شواهدها", evidence(C, d.evidence), d.evidence ? "evidence" : ""], ["p", "المصادر", sourcesOf(P, [esc(w.title), "النص المعروض هنا"]) + quotes(C, differ, "حيث تختلف الطبعات")]] }),
      next: beside(side(d.prev), side(d.next), "مواد المعجم"), credits: await workers(env, { "تقسيم المادة": d.owners ? [id] : [], "الشواهد": d.evidence?.owners ? [d.evidence.task] : [] }), left: leftBox([d.owners ? "" : "dictionary", d.evidence && !d.evidence.owners ? "evidence" : "", "sense"].filter(Boolean), "هذه المادة"),
      facts: factsBox([sourceFact(d.source)]), cite: `${cite}. ضاد، dhadproject.org`, err: errBtn(at, cite),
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
  if (!E.length) return { view: "door", path: at, status: 404, robots: "noindex", title: `«${s}» في المعاجم`, body: `${doorHead("lang", { cls: "sm", crumbs: crumbs([...back, [esc(s)]]), title: esc(s), say: "لم نجدها في المعاجم. جرّب أصلها، أو كلمة قريبة منها." })}<div class="wrap sec one">${wordForm(s)}</div>` };
  const tally = {}; for (const x of E) tally[x.root] = (tally[x.root] ?? 0) + 1;
  const root = rootName(Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0]), ids = E.slice(0, 8).map((x) => `dict/${x.w.id}/${x.e}`), linksFor = async (k) => (await Promise.all(ids.map((i) => linksOf(env, k, i)))).flat();
  const [M, F, SN] = await Promise.all([maybe(env, "/api/morph/" + encodeURIComponent(root)), linksFor("first"), linksFor("sense")]), O = (d.occurrences ?? []).filter((o) => o.opening), H = (d.occurrences ?? []).filter((o) => o.hadith && refAt(C, o.hadith)), forms = M?.forms ?? [], many = Object.keys(tally).length > 1, names = [...new Set(E.map((x) => x.w.title))];
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: [`<b>${esc(E[0].w.title)}</b> ${esc(E[0].t.slice(0, 600))}`], by: "المعاجم العربية", text: `${E.map((x) => `${x.w.title}: ${x.t}`).join("\n\n")}\nضاد، dhadproject.org/word/${s}`, data: { word: s, root, entries: E.slice(0, 12).map((x) => ({ dictionary: x.w.title, text: x.t.slice(0, 600) })), url: HOST + at } }), { path: at, title: `استخدم «${s}»`, crumbs: [...back, [s, at]] });
  const big = bare(root).replace(/\s+/g, ""), says = `من ${count(names.length, ...DIC)}، من أقدمها إلى أحدثها`, occ = [...H.slice(0, 3).map((o) => ["hadith", refAt(C, o.hadith), `<mark>${esc(o.word)}</mark>`, `${COL[o.hadith.split("/")[0]]}، الحديث ${num(o.hadith.split("/")[1].split("-")[0])}`]), ...O.slice(0, 6 - Math.min(3, H.length)).map((o) => ["poetry", refHref(C, o.poem) || "/poetry", esc(o.opening), `${esc(o.poet)}، وفيها <mark>${esc(o.word)}</mark>`])];
  const cut165 = (t) => (t.length > 165 ? t.slice(0, 165).replace(/\s\S*$/, "") + "…" : t);
  return {
    view: "door", path: at, title: `معنى ${s} في المعاجم العربية`, ttl: 24 * 3600, trail: readTrail("dict", [[s]]), desc: `معنى «${s}» في ${count(names.length, ...DIC)}: ${names.slice(0, 5).join("، ")}. ${E.at(-1).t.slice(0, 200)}`,
    ld: { "@context": "https://schema.org", "@type": "DefinedTerm", name: s, description: E[0].t.slice(0, 1200), inLanguage: "ar", url: HOST + at },
    body: `<article class="d-lang"><header class="wh"><div class="wrap">${crumbs([...back, [esc(s)]])}<h1${big.length > 4 ? ' class="lng"' : ""} aria-label="معنى ${esc(s)}">${[...big].map((x) => `<span aria-hidden="true">${esc(x)}</span>`).join("")}</h1><p>${bare(s).replace(/\s+/g, "") === big ? `معنى «${esc(s)}»` : `معنى «${esc(s)}»، من مادة «${esc(root)}»`}</p>${await sayWord(env, s)}<div class="wh-f">${stands(names.length, says)}<span class="sp"></span>${copyBtn(`«${s}» في المعاجم العربية، ضاد، dhadproject.org/word/${s}`, "انسخ المصدر", "chip")}${useBtn(at + "?use=1")}</div></div></header>
${SN.length ? sect("معانيها", quotes(C, SN, "")) : ""}${sect("كيف شرحتها المعاجم", `<ol class="ages">${E.map((x) => `<li><b><a href="${href(x.w)}/${x.e}">${esc(x.w.title)}</a></b><small>${[esc(first(x.w.author)), died(x.w), many ? "مادة " + esc(rootName(x.root)) : ""].filter(Boolean).join("، ")}</small><p>${esc(cut165(x.t))} <a class="lk" href="${href(x.w)}/${x.e}">المادة كاملة</a></p></li>`).join("")}</ol>`)}
${forms.length ? `<div class="wrap w-g"><section><h2>ما اشتُق منها</h2><ul class="fam">${forms.map((f) => `<li><b>${esc(f.word)}</b><i>${FORM[f.form] ?? ""}</i><span>${SLOT[f.slot] ?? ""}</span></li>`).join("")}</ul></section>${(M.tables ?? []).length ? `<section>${M.tables.slice(0, 2).map((t) => `<h2>تصريف «${FORM[t.form] ?? ""}»</h2>${pairs(Object.entries(SLOT).filter(([k]) => t.paradigm?.[k]).map(([k, n]) => [esc(t.paradigm[k]), n]))}`).join("")}<p class="nt">يولّده البرنامج من الجذر والوزن.</p></section>` : ""}</div>` : ""}
${F.length ? sect("أقدم استعمال وجدناه", quotes(C, F, "")) : ""}${occ.length ? sect("أين جاءت", `<div class="occ">${occ.map(([d, h, p, b]) => `<a class="d-${d}" href="${esc(h)}">${lt(d)}<p>${p}</p><span>${b}</span></a>`).join("")}</div>`) : ""}
<div class="wrap sec rft wh-l">${leftBox(["sense", "first", forms.length ? "" : "morph"].filter(Boolean), "هذه الكلمة")}<div><h2>كلمة أخرى</h2>${wordForm("", "كلمة، مثل: كتب")}</div><div class="acts">${errBtn(at, `معنى «${s}»`)}</div></div></article>`,
  };
}
export { N };
