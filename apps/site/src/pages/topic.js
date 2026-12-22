// The page of one branch whose tasks lie in the old books: what it holds, a real passage with what is taken down from it in the
// margin, what volunteers have taken down so far, and the books that still wait.
import { count, crumbs, esc, more, trust } from "../kit.js";
import { WK } from "../work-names.js";
import { DOOR, doorHead, doorOf } from "../doors.js";
import { died, first, href } from "../works.js";
import { bookLine, giveBtn } from "../parts.js";
import { maybe, often } from "../data.js";
import { AMIYA, TOPICS, reads } from "../topics.js";

export const topicHref = (k) => "/topics/" + k;
/** What one task of a branch is: a passage of a book, a page of a manuscript, a manuscript, a word. */
const UNIT = { hand: ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"], colophon: ["مخطوط واحد", "مخطوطان", "مخطوطات", "مخطوطاً", "مخطوط"], amiya: ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"] }, PASS = ["مقطع واحد", "مقطعان", "مقاطع", "مقطعاً", "مقطع"], BOOKS = ["كتاب واحد", "كتابان", "كتب", "كتاباً", "كتاب"];
const IN = { hand: ["مخطوط واحد", "مخطوطين", "مخطوطات", "مخطوطاً", "مخطوط"], amiya: ["لهجة واحدة", "لهجتين", "لهجات", "لهجة"] }, INB = ["كتاب واحد", "كتابين", "كتب", "كتاباً", "كتاب"];

/** A record as a sentence: the book's words large, the page's own between them. */
export function line(kind, f, about) {
  const r = reads(kind, f, about), s = r.L.map(([x, own]) => (own ? `<b>${esc(x)}</b>` : `<i>${x}</i>`)).join(" ");
  return { ...r, html: r.quote ? `<blockquote class="sy q">${s.replace(/<\/?b>/g, "")}</blockquote>` : `<p class="sy">${s}</p>` };
}
/** Where a record's words stand in the passage: each is marked once, the longest first, and nothing is marked inside another. */
export function marked(t, f) {
  const W = [...new Set(Object.values(f).flat().filter((x) => typeof x === "string" && x.length > 1))].sort((a, b) => b.length - a.length), at = [];
  for (const w of W) { let i = -1; do { i = t.indexOf(w, i + 1); } while (i >= 0 && at.some(([s, e]) => i < e && i + w.length > s)); if (i >= 0) at.push([i, i + w.length]); }
  at.sort((a, b) => a[0] - b[0]); let o = "", p = 0; for (const [s, e] of at) { o += esc(t.slice(p, s)) + `<mark>${esc(t.slice(s, e))}</mark>`; p = e; }
  return (o + esc(t.slice(p))).replace(/ \.\.\. /g, ' <span class="gp">…</span> ');
}
/** One thing taken down: the sentence, what else is known, and where it is from. */
const entry = (kind, it, p, at) => { const r = line(kind, p.f, it.about); return `<li class="sd">${r.html}${r.rest.length ? `<dl class="dls">${r.rest.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}<p class="sd-f">${trust(p.state === "one" ? 1 : p.state === "settled" ? 3 : p.state === "open" ? 0 : 2, p.state === "open" ? "اختلف فيه ذكاءان" : undefined)}${at ? `<a href="${esc(at)}">${esc(it.title)}</a>` : `<span>${esc(it.title)}</span>`}</p></li>`; };
const example = (kind, C) => {
  const x = TOPICS[kind], w = x.w && C.byId.get("citation/" + x.w); if (!x.t) return "";
  const r = line(kind, x.f), rest = r.rest;
  return `<section class="wrap sec"><header class="s-h"><h2>مثال من كتاب</h2><p class="lede">يقرأ الذكاء الاصطناعي الكلام في موضعه، ويكتب في الحاشية ما قاله المؤلف بلفظه.</p></header>
<div class="ex1"><div class="ex1-m"><p>${marked(x.t, x.f)}</p>${w ? `<p class="by">${esc(first(w.author))}، <a href="${esc(href(w))}">${esc(w.title)}</a>${w.died > 1 ? `، ${died(w)}` : ""}</p>` : ""}</div><div class="ex1-n">${r.html}${rest.length ? `<dl class="dls">${rest.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}</div></div></section>`;
};

export async function topic({ env, C, q }, kind) {
  if (!Object.hasOwn(TOPICS, kind)) return null;
  const from = String(q.after ?? "").slice(0, 200), [all, S] = await Promise.all([often(env, "/api/made?kind=" + kind, 3600e3), maybe(env, `/api/made?kind=${kind}&said=1&n=24${from ? "&after=" + encodeURIComponent(from) : ""}`)]);
  const L = all?.works ?? [], n = L.reduce((a, x) => a + x.n, 0), k = doorOf(kind), d = DOOR[k], t = WK[kind], say = TOPICS[kind].say;
  const known = L.map((x) => [C.byId.get("citation/" + x.work), x.n]).filter((x) => x[0]).sort((a, b) => b[1] - a[1]), items = S?.items ?? [];
  const many = n ? `${count(n, ...(UNIT[kind] ?? PASS))}${kind === "colophon" ? "" : " في " + count(L.length, ...(IN[kind] ?? INB))}` : "";
  const list = items.flatMap((it) => { const w = C.byId.get("citation/" + it.work), at = w ? href(w) + (it.part ? "/" + it.part : "") : ""; return it.places.map((p) => entry(kind, it, p, at)); });
  const waits = kind === "amiya" ? `<ul class="tp-a">${L.map((x) => `<li><b>${esc(AMIYA[x.work] ?? x.work)}</b><span>${count(x.n, ...UNIT.amiya)}</span></li>`).join("")}</ul>` : known.length ? `<div class="bls">${known.slice(0, 12).map(([w, m]) => bookLine(w, false, count(m, ...PASS))).join("")}</div>` : "";
  const near = d.kinds.filter((x) => x !== kind && Object.hasOwn(TOPICS, x));
  const body = `${doorHead(k, { crumbs: crumbs([["أبواب العربية", "/library"], [d.t, d.h], [t]]), title: t, say, more: many ? `<p class="tp-n">${many}</p>` : "", cls: "sm" })}
${example(kind, C)}
${list.length ? `<section class="wrap sec"><header class="s-h"><h2>${from ? "ما كُتب منها، تتمة" : "ما كُتب منها حتى الآن"}</h2></header><ol class="sds">${list.join("")}</ol>${S.next ? more(`${topicHref(kind)}?after=${encodeURIComponent(S.next)}`, "التالي") : ""}</section>` : ""}
${from ? "" : `<section class="wrap sec"><header class="s-h"><h2>${kind === "hand" || kind === "colophon" ? "مخطوطات تنتظر من يقرؤها" : kind === "amiya" ? "لهجات تنتظر" : "كتب تنتظر من يقرؤها"}</h2>${giveBtn(list.length ? "تطوّع بذكائك الاصطناعي" : "ابدأ بأول واحد", { kind })}${list.length ? "" : `<p class="lede">لم يُقرأ شيء منها بعد. اختر الموضوع، ويتولى ذكاؤك الاصطناعي الباقي.</p>`}</header>${waits}${known.length > 12 ? `<p class="nt">و${count(known.length - 12, ...BOOKS)} غيرها.</p>` : ""}</section>`}
${near.length ? `<section class="wrap sec"><header class="s-h"><h2>في باب ${d.t} أيضاً</h2></header><div class="chips">${near.map((x) => `<a class="chip" href="${topicHref(x)}">${WK[x]}</a>`).join("")}</div></section>` : ""}`;
  return { view: "topic", og: "website", ttl: 1800, path: topicHref(kind), ...(from ? { robots: "noindex,follow" } : {}), title: t, desc: `${say}.${many ? ` ${many}، يقرؤها متطوّعون بذكائهم الاصطناعي.` : ""}`, trail: [["ضاد", "/"], ["أبواب العربية", "/library"], [d.t, d.h], [t]], body };
}
