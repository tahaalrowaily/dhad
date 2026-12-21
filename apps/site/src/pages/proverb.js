// The proverbs: when each is said and its story, then the old book's own words.
import { HOST, I, N, beside, count, crumbs, esc, factsBox, num, pager, part, url } from "../kit.js";
import { died, first, href } from "../works.js";
import { errBtn, giveBtn, leftBox, oldWords, readCrumbs, reading, sourceFact, takeSheet, useBtn } from "../parts.js";
import { api, often } from "../data.js";
import { linksOf, printsFor, printsPart, quotes, sheetOr, whyOf, workers } from "../texts.js";
import { workPage } from "./work.js";
import { sign } from "../signs.js";

const pad = (n) => String(n).padStart(4, "0"), ONE = ["مثل واحد", "مثلان", "أمثال", "مثلاً"];
const rows = (L) => `<div class="pvl">${L.map(([h, b, s]) => `<a href="${h}"><b>${esc(b)}</b><span>${esc(s ?? "")}</span>${I.go}</a>`).join("")}</div>`;
/** Proverbs every Arab knows, with their place in the two books. */
const KNOWN = [["/proverbs/maydani/187", "إياك أعني واسمعي يا جارة", "مجمع الأمثال، الميداني"], ["/proverbs/askari/1", "إن من البيان لسحرا", "جمهرة الأمثال، العسكري"], ["/proverbs/maydani/10", "إن الجبان حتفه من فوقه", "مجمع الأمثال، الميداني"]];
const listPage = (env, page, q = "") => often(env, `/api/texts?section=proverb&page=${page}${q ? "&q=" + encodeURIComponent(q) : ""}`, 3600e3);
const toRow = (x) => { const [, b, n] = x.id.split("/"); return [`/proverbs/${b}/${+n}`, x.title, ""]; };

export async function proverbs(c) {
  const { env, C, q } = c, s = String(q.q ?? "").trim().slice(0, 80), p = Math.max(1, +q.page || 1), B = C.W.filter((w) => w.kind === "proverbs").sort((a, b) => b.size - a.size), d = s ? await listPage(env, p, s) : null, total = B.reduce((a, w) => a + w.size, 0);
  const main = !s ? `<section class="sec"><h2>من أشهرها</h2>${rows(KNOWN)}</section><section class="sec"><h2>كتبها</h2>${rows(B.map((w) => [href(w), w.title, `${first(w.author)}، ${count(w.size, ...ONE)}`]))}</section>`
    : d?.items?.length ? `<p class="nt rs-n">${count(d.total, ...ONE)}</p>${rows(d.items.map(toRow))}${pager(d.total, 50, p, (x) => url("/proverbs", { q: s, page: x > 1 ? x : "" }))}` : '<p class="nt rs-n">لا مثل فيه هذه الكلمة.</p>';
  return {
    view: "kind", path: "/proverbs", title: "الأمثال العربية", robots: s ? "noindex,follow" : "", ttl: 3600, trail: [["ضاد", "/"], ["اقرأ", "/library"], ["الأمثال"]], desc: `${N(total)} مثل من أمثال العرب كما رواها الميداني والعسكري: متى يُضرب المثل، وقصته، ومعاني كلماته.`,
    body: `<div class="pg-k">${crumbs([["اقرأ", "/library"], ["الأمثال"]])}<header class="hs-k mv">${sign("proverb")}<h1>الأمثال</h1><p>أمثال العرب بقصصها، كما روتها كتبها.</p></header><form class="fl-r in" action="/proverbs" data-trim><label class="sq"><span class="vh">كلمة من المثل</span><input type="search" name="q" placeholder="كلمة من المثل، مثل: الجار" value="${esc(s)}"></label><button class="btn">ابحث</button></form>${main}</div>`,
  };
}
export async function proverbBook(c, w) {
  const { env, C, q } = c, off = w.slug === "maydani" ? C.byId.get("proverb/askari")?.size ?? 0 : 0, per = 50, p = Math.min(Math.ceil(w.size / per), Math.max(1, +q.page || 1)), from = off + (p - 1) * per, a = Math.floor(from / per) + 1;
  // The API lists both books in one run: the pages of one book are cut out of it.
  const L = (await Promise.all([listPage(env, a), from % per ? listPage(env, a + 1) : null])).flatMap((d) => d?.items ?? []).filter((x) => { const [, b, n] = x.id.split("/"); return b === w.slug && +n > (p - 1) * per && +n <= p * per; });
  const o = workPage(C, w, { act: `<a class="btn pri" href="${href(w)}/1">اقرأ</a>${giveBtn("تطوّع لشرحه", { at: href(w), cls: "btn" })}`, list: `<section id="list"><h2>أمثاله<i>${N(w.size)}</i></h2>${rows(L.map(toRow))}${pager(w.size, per, p, (x) => url(href(w), { page: x > 1 ? x : "" }) + "#list")}</section>` });
  return { ...o, robots: p > 1 ? "noindex,follow" : "", desc: `${w.title}، ${first(w.author)}: ${count(w.size, ...ONE)} من أمثال العرب بنصها وقصصها.` };
}
export async function proverb(c, w, n) {
  const { env, C, q } = c, id = `proverb/${w.slug}/${pad(n)}`, d = await api(env, "/api/text/" + id); if (!d?.task?.text) return null;
  const at = `${href(w)}/${n}`, t = d.task.proverb, au = first(w.author), cite = `«${t}» ${au}، ${w.title}، المثل ${num(n)}`, back = [...readCrumbs("proverb"), [esc(w.title), href(w)]];
  const S = d.results?.[0]?.result?.segments ?? [], of = (k) => S.filter((x) => x.type === k).map((x) => x.text.trim()).filter(Boolean);
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: [esc(t)], by: esc(w.title), text: `${cite}. ضاد، dhadproject.org`, data: { proverb: t, text: d.task.text, book: w.title, author: au, n, url: HOST + at } }), { path: at, title: `استخدم «${t}»`, crumbs: [...back, [num(n), at]] });
  const [P, other, differ] = await Promise.all([printsFor(env, "text", w.slug, id), linksOf(env, "pacross", `${w.slug}/${n}`), linksOf(env, "difev", String(id).replace(/^proverb\//, ""))]), mean = of("meaning").map((m) => m.replace(/^(?:يضرب|ويضرب|يُضرب)\s+/, "")), story = of("story"), gl = of("gloss"), by = of("said_by"), across = (d.across ?? []).filter((x) => x?.id), side = (k) => (k > 0 && k <= w.size ? [`${href(w)}/${k}`, "المثل " + num(k)] : null);
  const blk = (t, x) => `<section class="pv-b${x ? "" : " no"}"><h2>${t}</h2>${x || '<p class="nt">لم يُكتب بعد.</p>'}</section>`;
  const rd = `<div class="pv ibk">${S.length ? `<div class="pv-3">${blk("قصته", (story.length ? `<p class="pv-s">${esc(story.join(" … "))}</p>` : "") + (by.length ? `<p class="pv-by">أول من قاله: ${esc(by.join("، "))}</p>` : ""))}${blk("معناه", gl.map((x) => `<p class="pv-g">${esc(x)}</p>`).join(""))}${blk("متى يُضرب", mean.length ? `<p class="pv-u">${esc(mean.join("، "))}</p>` : "")}</div>` : ""}<details${S.length ? "" : " open"}><summary>كما رواه ${esc(au)}</summary>${oldWords(d.task.text)}</details>${quotes(C, other, "في كتاب آخر من كتب الأمثال")}${quotes(C, differ, "حيث تختلف الطبعات")}${across.length ? part("في كتب الأمثال الأخرى", rows(across.map((x) => toRow({ id: x.id, title: x.title ?? x.proverb ?? t })))) : ""}${printsPart(P)}</div>`;
  return {
    view: "read", path: at, card: { t: `«${t}»`, b: "معنى المثل وقصته" }, title: `«${t}»: معنى المثل وقصته`, ttl: 24 * 3600, trail: [["ضاد", "/"], ["الأمثال", "/proverbs"], [w.title, href(w)], [t]], desc: `«${t}» من أمثال العرب في ${w.title}، ${au}. ${String(d.task.text).slice(0, 240)}`,
    ld: { "@context": "https://schema.org", "@type": "Quotation", text: t, inLanguage: "ar", url: HOST + at, isPartOf: { "@type": "Book", name: w.title, author: { "@type": "Person", name: au } } },
    body: reading({ type: "proverb", crumbs: crumbs([...back, ["المثل " + num(n)]]), title: esc(t), sub: `${esc(w.title)}، ${esc(au)}${died(w) ? "، " + died(w) : ""}`, state: 2, why: whyOf(P), act: useBtn(at + "?use=1", "استخدم المثل"), rd, next: beside(side(n - 1), side(n + 1), "الأمثال"), credits: await workers(env, { "تقسيم المثل وقصته": S.length ? [id] : [] }), left: leftBox([S.length ? "" : "proverb", other.length ? "" : "pacross"].filter(Boolean), "هذا المثل"), facts: factsBox([["الكتاب", `<a href="${href(w)}">${esc(w.title)}</a>، ورقمه فيه ${num(n)}`], sourceFact(d.task.source)]), cite: `${cite}. ضاد، dhadproject.org`, err: errBtn(at, cite) }),
  };
}
