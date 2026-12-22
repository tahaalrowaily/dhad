// The proverbs: when each is said and its story, then the old book's own words.
import { HOST, N, beside, count, crumbs, esc, factsBox, num, pager, stands, trust, url } from "../kit.js";
import { died, first, href } from "../works.js";
import { errBtn, giveBtn, leftBox, note, oldWords, readCrumbs, readTrail, reading, sourceFact, takeSheet, useBtn } from "../parts.js";
import { api, often } from "../data.js";
import { linksOf, printsFor, quotes, sheetOr, sourcesOf, whyOf, workers } from "../texts.js";
import { doorHead } from "../doors.js";
import { sect, workPage } from "./work.js";

const pad = (n) => String(n).padStart(4, "0"), ONE = ["مثل واحد", "مثلان", "أمثال", "مثلاً"];
const rows = (L) => `<ul class="pvs">${L.map(([h, b, s]) => `<li><a href="${h}"><b>${esc(b)}</b>${s ? `<span>${esc(s)}</span>` : ""}</a></li>`).join("")}</ul>`;
/** Proverbs every Arab knows, with their place in the two books. */
const KNOWN = [["/proverbs/maydani/187", "إياك أعني واسمعي يا جارة", "مجمع الأمثال، الميداني"], ["/proverbs/askari/1", "إن من البيان لسحرا", "جمهرة الأمثال، العسكري"], ["/proverbs/maydani/10", "إن الجبان حتفه من فوقه", "مجمع الأمثال، الميداني"]];
const listPage = (env, page, q = "") => often(env, `/api/texts?section=proverb&page=${page}${q ? "&q=" + encodeURIComponent(q) : ""}`, 3600e3);
const toRow = (x) => { const [, b, n] = x.id.split("/"); return [`/proverbs/${b}/${+n}`, x.title, ""]; };

export async function proverbs(c) {
  const { env, C, q } = c, s = String(q.q ?? "").trim().slice(0, 80), p = Math.max(1, +q.page || 1), B = C.W.filter((w) => w.kind === "proverbs").sort((a, b) => b.size - a.size), d = s ? await listPage(env, p, s) : null, total = B.reduce((a, w) => a + w.size, 0);
  const main = !s ? sect("من أشهرها", rows(KNOWN)) + sect("كتبها", rows(B.map((w) => [href(w), w.title, `${first(w.author)}، ${count(w.size, ...ONE)}`])))
    : d?.items?.length ? sect(`أمثال فيها «${esc(s)}»`, `${rows(d.items.map(toRow))}${pager(d.total, 50, p, (x) => url("/proverbs", { q: s, page: x > 1 ? x : "" }))}`, { n: count(d.total, ...ONE) }) : sect(`لا مثل فيه «${esc(s)}»`, '<p class="nt">جرّب كلمة أقصر، أو بلا «ال».</p>');
  return {
    view: "door", path: "/proverbs", title: "الأمثال العربية", robots: s ? "noindex,follow" : "", ttl: 3600, trail: [["ضاد", "/"], ["الكتب", "/books"], ["الأمثال"]], desc: `${N(total)} مثل من أمثال العرب كما رواها الميداني والعسكري: متى يُضرب المثل، وقصته، ومعاني كلماته.`,
    body: `${doorHead("books", { cls: "sm", crumbs: crumbs([["الكتب", "/books"], ["الأمثال"]]), title: "الأمثال", say: `${count(total, ...ONE)} من أمثال العرب بقصصها، كما روتها كتبها` })}<div class="wrap sec one"><form class="wdf" action="/proverbs" data-trim><input type="search" name="q" aria-label="كلمة من المثل" placeholder="كلمة من المثل، مثل: الجار" value="${esc(s)}"><button class="btn pri">ابحث</button></form></div>${main}`,
  };
}
export async function proverbBook(c, w) {
  const { env, C, q } = c, off = w.slug === "maydani" ? C.byId.get("proverb/askari")?.size ?? 0 : 0, per = 50, p = Math.min(Math.ceil(w.size / per), Math.max(1, +q.page || 1)), from = off + (p - 1) * per, a = Math.floor(from / per) + 1;
  // The API lists both books in one run: the pages of one book are cut out of it.
  const L = (await Promise.all([listPage(env, a), from % per ? listPage(env, a + 1) : null])).flatMap((d) => d?.items ?? []).filter((x) => { const [, b, n] = x.id.split("/"); return b === w.slug && +n > (p - 1) * per && +n <= p * per; });
  const o = workPage(C, w, { act: `<a class="btn pri" href="${href(w)}/1">اقرأ</a>${giveBtn("تطوّع لشرحه", { at: href(w), cls: "btn" })}`, list: sect("أمثاله", rows(L.map(toRow)) + pager(w.size, per, p, (x) => url(href(w), { page: x > 1 ? x : "" }) + "#list"), { id: "list", n: count(w.size, ...ONE) }) });
  return { ...o, robots: p > 1 ? "noindex,follow" : "", desc: `${w.title}، ${first(w.author)}: ${count(w.size, ...ONE)} من أمثال العرب بنصها وقصصها.` };
}
export async function proverb(c, w, n) {
  const { env, C, q } = c, id = `proverb/${w.slug}/${pad(n)}`, d = await api(env, "/api/text/" + id); if (!d?.task?.text) return null;
  const at = `${href(w)}/${n}`, t = d.task.proverb, au = first(w.author), cite = `«${t}» ${au}، ${w.title}، المثل ${num(n)}`, back = [...readCrumbs("proverb"), [esc(w.title), href(w)]];
  const S = d.results?.[0]?.result?.segments ?? [], of = (k) => S.filter((x) => x.type === k).map((x) => x.text.trim()).filter(Boolean);
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: [esc(t)], by: esc(w.title), text: `${cite}. ضاد، dhadproject.org`, data: { proverb: t, text: d.task.text, book: w.title, author: au, n, url: HOST + at } }), { path: at, title: `استخدم «${t}»`, crumbs: [...back, [num(n), at]] });
  const [P, other, differ] = await Promise.all([printsFor(env, "text", w.slug, id), linksOf(env, "pacross", `${w.slug}/${n}`), linksOf(env, "difev", String(id).replace(/^proverb\//, ""))]), mean = of("meaning").map((m) => m.replace(/^(?:يضرب|ويضرب|يُضرب)\s+/, "")), story = of("story"), gl = of("gloss"), by = of("said_by"), across = (d.across ?? []).filter((x) => x?.id), side = (k) => (k > 0 && k <= w.size ? [`${href(w)}/${k}`, "المثل " + num(k)] : null);
  const T = d.results?.[0], told = oldWords(d.task.text);
  const rd = `<div class="pv-r">${story.length || by.length ? `<h2>قصته</h2>${story.map((x) => `<p class="story">${esc(x)}</p>`).join("")}${by.length ? `<p class="nt">أول من قاله: ${esc(by.join("، "))}</p>` : ""}${trust(1, "قسّمه ذكاء واحد، وينتظر ثانياً")}` : ""}${S.length ? `<h2>بلفظ ${esc(au)}</h2>` : ""}<div class="story-o">${told}</div></div>`;
  const books = quotes(C, other, "") + (across.length ? rows(across.map((x) => toRow({ id: x.id, title: x.title ?? x.proverb ?? t }))) : "");
  const margin = note({ t: "عن المثل", tabs: [["m", "معناه", mean.length || gl.length ? `${mean.length ? `<p class="st-t">يُضرب ${esc(mean.join("، "))}</p>` : ""}${gl.length ? `<h4>كلماته</h4>${gl.map((x) => `<p class="st-t">${esc(x)}</p>`).join("")}` : ""}` : "", "proverb"], ["x", "في كتب أخرى", books, "pacross"], ["p", "المصادر", sourcesOf(P, [esc(w.title), esc(au)]) + quotes(C, differ, "حيث تختلف الطبعات")]] });
  return {
    view: "read", path: at, card: { t: `«${t}»`, b: "معنى المثل وقصته" }, title: `«${t}»: معنى المثل وقصته`, ttl: 24 * 3600, trail: readTrail("proverb", [[w.title, href(w)], [t]]), desc: `«${t}» من أمثال العرب في ${w.title}، ${au}. ${String(d.task.text).slice(0, 240)}`,
    ld: { "@context": "https://schema.org", "@type": "Quotation", text: t, inLanguage: "ar", url: HOST + at, isPartOf: { "@type": "Book", name: w.title, author: { "@type": "Person", name: au } } },
    body: reading({ type: "proverb", crumbs: crumbs([...back, ["المثل " + num(n)]]), title: esc(t), sub: mean.length ? `يُضرب ${esc(mean.join("، "))}` : "", head: [["الكتاب", `<a href="${href(w)}">${esc(w.title)}</a>`], [died(w) ? "صاحبه" : "المؤلف", `${esc(au)}${died(w) ? "، " + died(w) : ""}`], ["رقمه", num(n)]], src: stands(P.agree + 1, whyOf(P, `النص من «${esc(w.title)}» كما هو`)), act: useBtn(at + "?use=1", "استخدم المثل"), rd, note: margin, next: beside(side(n - 1), side(n + 1), "الأمثال"), credits: await workers(env, { "تقسيم المثل وقصته": S.length ? [id] : [] }), left: leftBox([S.length ? "" : "proverb", other.length ? "" : "pacross"].filter(Boolean), "هذا المثل"), facts: factsBox([sourceFact(d.task.source)]), cite: `${cite}. ضاد، dhadproject.org`, err: errBtn(at, cite) }),
  };
}
