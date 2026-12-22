// The page of one branch whose tasks lie in the old books: what it holds, a real passage with what is taken down from it in the
// margin, what volunteers have taken down so far, and the books that still wait.
import { count, crumbs, esc, link, more, num, pager, trust, url } from "../kit.js";
import { WK } from "../work-names.js";
import { DOOR, doorHead, doorOf } from "../doors.js";
import { died, first, href } from "../works.js";
import { bookLine, giveBtn } from "../parts.js";
import { maybe, often } from "../data.js";
import { AMIYA, MODERN, TOPICS, reads } from "../topics.js";
import { MS, MS_LIB } from "../manuscripts.js";

export const topicHref = (k) => "/topics/" + k;
/** What one task of a branch is: a passage of a book, a page of a manuscript, a manuscript, a word. */
const UNIT = { hand: ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"], colophon: ["مخطوط واحد", "مخطوطان", "مخطوطات", "مخطوطاً", "مخطوط"], amiya: ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"], modern: ["مصطلح واحد", "مصطلحان", "مصطلحات", "مصطلحاً", "مصطلح"] }, PASS = ["مقطع واحد", "مقطعان", "مقاطع", "مقطعاً", "مقطع"], BOOKS = ["كتاب واحد", "كتابان", "كتب", "كتاباً", "كتاب"];
const IN = { hand: ["مخطوط واحد", "مخطوطين", "مخطوطات", "مخطوطاً", "مخطوط"], amiya: ["لهجة واحدة", "لهجتين", "لهجات", "لهجة"], modern: ["مجال واحد", "مجالين", "مجالات", "مجالاً", "مجال"] }, INB = ["كتاب واحد", "كتابين", "كتب", "كتاباً", "كتاب"];

/** A record as a sentence: the book's words large, the page's own between them. */
export function line(kind, f, about) {
  const r = reads(kind, f, about), s = r.L.map(([x, own]) => (own ? `<b>${esc(x)}</b>` : `<i>${x}</i>`)).join(" ");
  return { ...r, html: r.quote ? `<blockquote class="sy q">${s.replace(/<\/?b>/g, "")}</blockquote>` : `<p class="sy">${s}</p>` };
}
/** Where a record's words stand in the passage: each is marked once, the longest first, and nothing is marked inside another. */
export function marked(t, f) {
  const W = [...new Set(Object.values(f).flat().filter((x) => typeof x === "string" && x.length > 1))].sort((a, b) => b.length - a.length), at = [];
  for (const w of W) { let i = -1; do { i = t.indexOf(w, i + 1); } while (i >= 0 && at.some(([s, e]) => i < e && i + w.length > s)); if (i >= 0) at.push([i, i + w.length]); }
  at.sort((a, b) => a[0] - b[0]); let o = "", p = 0; for (const [s, e] of at) { o += esc(num(t.slice(p, s))) + `<mark>${esc(num(t.slice(s, e)))}</mark>`; p = e; }
  return (o + esc(num(t.slice(p)))).replace(/ \.\.\. /g, ' <span class="gp">…</span> ');
}
/** One thing taken down: the sentence, what else is known, and where it is from. */
const entry = (kind, it, p, at) => { const r = line(kind, p.f, it.about); return `<li class="sd">${r.html}${r.rest.length ? `<dl class="dls">${r.rest.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}<p class="sd-f">${trust(p.state === "one" ? 1 : p.state === "settled" ? 3 : p.state === "open" ? 0 : 2, p.state === "open" ? "اختلف فيه ذكاءان" : undefined)}${at === null ? "" : at ? `<a href="${esc(at)}">${esc(it.title)}</a>` : `<span>${esc(it.title)}</span>`}</p></li>`; };
/** Two words of two copies, one over the other: the one that was held right, and the other. */
export const fork = (f) => { const [a, ...b] = f.both ? (String(f.right).match(/«[^»]+»/g) ?? [f.right]).map((x) => x.replace(/[«»]/g, "")) : [f.right, ...[f.other ?? []].flat()]; return `<span class="fk${f.both ? " bo" : ""}"><b>${esc(a)}</b>${b.map((x) => (f.both ? `<b>${esc(x)}</b>` : `<s>${esc(x)}</s>`)).join("")}</span>`; };
/** What volunteers took down in one part of a book, under the text itself: kind after kind, each with the way to its page. */
export const saidAt = async (env, work, part) => (await maybe(env, `/api/said?of=${encodeURIComponent(work)}&part=${part}`))?.items ?? [];
export function takenIn(I) {
  const by = new Map(); for (const it of I) if (Object.hasOwn(TOPICS, it.kind) && it.kind !== "variant") (by.get(it.kind) ?? by.set(it.kind, []).get(it.kind)).push(it);
  return by.size ? `<section class="tkn"><h2>جمعه المتطوّعون من هذا الجزء</h2>${[...by].map(([k, L]) => `<h3><a href="${topicHref(k)}">${WK[k]}</a></h3><ol class="sds">${L.flatMap((it) => it.places.map((p) => entry(k, it, p, null))).join("")}</ol>`).join("")}</section>` : "";
}
/* The page of a manuscript that shows what is asked of a volunteer's AI. Its script and lines are as the library that keeps it describes them. */
const HAND = { photo: "/a/ms/example.jpg", say: "صفحة من «البيان والتذكار» لأبي بكر الحصار، نُسخت سنة ٥٩٠\u00a0هـ، وفيها رسم أرقام الغبار التسعة", from: "https://openn.library.upenn.edu/Data/0001/html/ljs293.html", hand: ["نسخ", [["عدد الأسطر", "١٥"], ["محفوظ في", "جامعة بنسلفانيا"]]] };
const photo = () => `<section class="wrap sec"><header class="s-h"><h2>مثال من مخطوط</h2><p class="lede">ينظر الذكاء الاصطناعي في صورة الصفحة، ويكتب في الحاشية نوع خطها وعدد أسطرها.</p></header>
<div class="ex1 ph"><div class="ex1-m"><img src="${HAND.photo}" width="900" height="1325" alt="${HAND.say}"></div><div class="ex1-n"><p class="sy"><i>خط</i> <b>${HAND.hand[0]}</b></p><dl class="dls">${HAND.hand[1].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("")}</dl><p class="ex1-b">${HAND.say}. ${link(HAND.from, "المخطوط كله في موقع الجامعة")}</p></div></div></section>`;
const example = (kind, C) => {
  if (kind === "hand") return photo();
  const x = TOPICS[kind], w = x.w && C.byId.get("citation/" + x.w); if (!x.t) return "";
  if (kind === "variant") { const [a, b] = x.t.split(x.f.right); return `<section class="wrap sec"><header class="s-h"><h2>مثال من كتاب</h2><p class="lede">في كل نسخة كلمة. يختار الذكاء الاصطناعي ما يستقيم به الكلام، ويذكر السبب، ولا يُقال له أيهما في نصنا.</p></header>
<div class="ex1"><div class="ex1-m"><p>${esc(a)}${fork(x.f)}${esc(b)}</p>${w ? `<p class="ex1-b">${esc(first(w.author))}، <a href="${esc(href(w))}">${esc(w.title)}</a>${w.died > 1 ? `، ${died(w)}` : ""}</p>` : ""}</div><div class="ex1-n">${line(kind, x.f).html}<dl class="dls"><div><dt>السبب</dt><dd>${esc(x.f.why)}</dd></div></dl></div></div></section>`; }
  const r = line(kind, x.f), rest = r.rest;
  return `<section class="wrap sec"><header class="s-h"><h2>مثال من كتاب</h2><p class="lede">يقرأ الذكاء الاصطناعي الكلام في موضعه، ويكتب في الحاشية ما قاله المؤلف بلفظه.</p></header>
<div class="ex1"><div class="ex1-m"><p>${marked(x.t, x.f)}</p>${w ? `<p class="ex1-b">${esc(first(w.author))}، <a href="${esc(href(w))}">${esc(w.title)}</a>${w.died > 1 ? `، ${died(w)}` : ""}</p>` : ""}</div><div class="ex1-n">${r.html}${rest.length ? `<dl class="dls">${rest.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}</div></div></section>`;
};

const SHOW = 24, shot = (s) => (s.startsWith("o/") ? `/a/ms/${s.slice(2).split("/").slice(0, 2).join("-")}.jpg` : `https://iiif.wellcomecollection.org/image/${s.slice(2)}/${s[0] === "h" ? "pct:48,0,52,100" : "full"}/360,/0/default.jpg`), home = (s) => (s[0] === "o" ? "https://openn.library.upenn.edu/Data/" : "https://wellcomecollection.org/works/") + s.slice(2);
const manuscript = ([, t, who, lib, year, n, s, at]) => `<li><a href="${esc(home(at))}" target="_blank" rel="noopener"><img src="${esc(shot(s))}" width="360" height="480" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><b>${esc(t)}</b><i>${esc([who, year ? "نُسخ سنة " + num(year) + "\u00a0هـ" : ""].filter(Boolean).join("، "))}</i><u>${esc(MS_LIB[lib])}، ${count(n, ...UNIT.hand)}</u></a></li>`;

export async function topic({ env, C, q }, kind) {
  if (!Object.hasOwn(TOPICS, kind)) return null;
  const from = String(q.after ?? "").slice(0, 200), [all, S] = await Promise.all([often(env, "/api/made?kind=" + kind, 3600e3), maybe(env, `/api/made?kind=${kind}&said=1&n=24${from ? "&after=" + encodeURIComponent(from) : ""}`)]);
  const L = all?.works ?? [], n = L.reduce((a, x) => a + x.n, 0), k = doorOf(kind), d = DOOR[k], t = WK[kind], say = TOPICS[kind].say;
  const known = L.map((x) => [C.byId.get("citation/" + x.work), x.n]).filter((x) => x[0]).sort((a, b) => b[1] - a[1]), items = S?.items ?? [];
  const many = n ? `${count(n, ...(UNIT[kind] ?? PASS))}${kind === "colophon" ? "" : " في " + count(L.length, ...(IN[kind] ?? INB))}` : "";
  const list = items.flatMap((it) => { const w = C.byId.get("citation/" + it.work), at = w ? href(w) + (it.part ? "/" + it.part : "") : ""; return it.places.map((p) => entry(kind, it, p, at)); });
  const ms = kind === "hand" || kind === "colophon", p = Math.min(Math.max(1, Math.floor(+q.page) || 1), Math.ceil(MS.length / SHOW));
  const waits = ms ? `<ul class="msl">${MS.slice((p - 1) * SHOW, p * SHOW).map(manuscript).join("")}</ul>${pager(MS.length, SHOW, p, (x) => url(topicHref(kind), { page: x > 1 ? x : "" }) + "#waits")}`
    : kind === "amiya" ? `<ul class="tp-a">${Object.entries(AMIYA).map(([k, [t, say]]) => `<li><b>${t}</b><p>${say}</p><span>${count(L.find((x) => x.work === k)?.n ?? 0, ...UNIT.amiya)}</span></li>`).join("")}</ul>`
    : kind === "modern" ? `<ul class="tp-a">${Object.entries(MODERN).map(([k, [t, ...W]]) => `<li><b>${t}</b><p lang="en" dir="ltr">${W.map(esc).join("<br>")}</p><span>${count(L.find((x) => x.work === k)?.n ?? 0, ...UNIT.modern)}</span></li>`).join("")}</ul>`
    : known.length ? `<div class="bls">${known.slice(0, 12).map(([w, m]) => bookLine(w, false, count(m, ...PASS))).join("")}</div>` : "";
  const near = d.kinds.filter((x) => x !== kind && Object.hasOwn(TOPICS, x));
  const body = `${doorHead(k, { crumbs: crumbs([["أبواب العربية", "/library"], [d.t, d.h], [t]]), title: t, say, more: many ? `<p class="tp-n">${many}</p>` : "", cls: "sm" })}
${example(kind, C)}
${list.length ? `<section class="wrap sec"><header class="s-h"><h2>${from ? "ما كُتب منها، تتمة" : "ما كُتب منها حتى الآن"}</h2></header><ol class="sds">${list.join("")}</ol>${S.next ? more(`${topicHref(kind)}?after=${encodeURIComponent(S.next)}`, "التالي") : ""}</section>` : ""}
${from ? "" : `<section class="wrap sec" id="waits"><header class="s-h"><h2>${ms ? "مخطوطات تنتظر من يقرؤها" : kind === "amiya" ? "كلمات تنتظر، من سبع لهجات" : kind === "modern" ? "مصطلحات تنتظر اسمها العربي" : "كتب تنتظر من يقرؤها"}</h2>${giveBtn("تطوّع بذكائك الاصطناعي", { kind })}${list.length ? "" : `<p class="lede">لم يُكتب منها شيء بعد، فكن أول من يبدأ.</p>`}</header>${waits}${!ms && known.length > 12 ? `<p class="nt">و${count(known.length - 12, ...BOOKS)} غيرها.</p>` : ""}</section>`}
${near.length ? `<section class="wrap sec"><header class="s-h"><h2>في باب ${d.t} أيضاً</h2></header><div class="chips">${near.map((x) => `<a class="chip" href="${topicHref(x)}">${WK[x]}</a>`).join("")}</div></section>` : ""}`;
  return { view: "topic", og: "website", ttl: 1800, path: topicHref(kind), ...(from || p > 1 ? { robots: "noindex,follow" } : {}), title: t, desc: `${say}.${TOPICS[kind].w ? " من كتب التراث العربي، بنصها ومصدرها." : ""}${many ? ` ${many}، يقرؤها متطوّعون بذكائهم الاصطناعي.` : ""}`, trail: [["ضاد", "/"], ["أبواب العربية", "/library"], [d.t, d.h], [t]], body };
}
