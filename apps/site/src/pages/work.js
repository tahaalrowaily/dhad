// The frame of a work's own page: what it is, how much of it is open, the facts, and the author's other books.
import { HOST, N, badge, bare, count, crumbs, dot, esc, factsBox, few, more, num } from "../kit.js";
import { atHead, KIND_AR, UNIT, authorHref, byLine, copiesOf, cover, died, face, first, href, isText, kindKey, sameAuthor, sizeOf, stateOf, whoOf } from "../works.js";
import { bookLine, readCrumbs, readTrail } from "../parts.js";
import { doorOf } from "../doors.js";
import { links } from "../data.js";

export const workFacts = (C, w) => [w.press && !w.author ? 0 : ["المؤلف", whoOf(C, w) ? `<a href="${esc(authorHref(whoOf(C, w)))}">${esc(first(w.author))}</a>` : "غير معروف"], w.died > 1 ? ["وفاته", num(w.died) + " هـ"] : 0, w.hall >= 0 ? ["العلم", `<a href="/library?h=${C.halls[w.hall].id}">${C.halls[w.hall].name}</a>`] : 0, ["النوع", w.press ? "صحيفة أو مجلة ممسوحة ضوئياً" : KIND_AR[w.kind]], w.size ? ["الحجم", sizeOf(w)] : 0, w.printed ? ["سنة الطبع", num(w.printed)] : 0, C.extra.copy?.[w.id] ? ["النسخة", esc(C.extra.copy[w.id])] : 0, coverFact(C, w)];
/** A typed book whose cover is the title page of one of its scanned prints: which print, linked. */
const coverFact = (C, w) => { const p = w.cover?.[2] && C.byId.get(w.cover[2]); return p ? ["الغلاف", `<a href="${esc(href(p))}">صفحة العنوان من طبعة ${p.printed ? num(p.printed) : "قديمة"}</a>`] : 0; };
const rawId = (w) => w.id.replace(/^citation\//, "");
const PRINT = [["editor", "المحقق"], ["publisher", "الناشر"], ["place", "مكان الطبع"], ["year", "سنة الطبع"]];
/** The print a text was made from, or a scanned book's own title page, as volunteers copied it (the tasks «سجل الطبعة» and «صفحة العنوان»). L: what /api/links says. */
export function printFacts(w, L) {
  const mine = L.filter((l) => w.kind === "scan" || l.source?.ref === "version/" + rawId(w));
  return PRINT.map(([f, t]) => { const l = mine.filter((x) => x.field === f).sort((a, b) => b.owners - a.owners)[0]; return l && !(f === "year" && w.printed) ? [t, esc(l.quote) + (l.owners > 1 ? "" : " (ينتظر التحقق)")] : 0; }).filter(Boolean);
}
export const printOf = async (env, w) => printFacts(w, await links(env, "record/" + rawId(w)));
export const copyList = (C, w) => { const P = C.extra.prints?.[w.id] ?? [], F = w.cover?.[2] && C.byId.get(w.cover[2]), L = [...copiesOf(C, w).filter((x) => !P.some((y) => y[0] === x.id)), ...P.map(([id, y]) => C.byId.get(id) ?? { kind: "scan", slug: id, id, printed: y, size: 0 })];
  if (F && !L.includes(F)) L.push(F); L.sort((a, b) => (a.kind === "scan") - (b.kind === "scan") || (a.printed || 9999) - (b.printed || 9999) || (a.title ?? "").localeCompare(b.title ?? "", "ar", { numeric: true })); return L.length ? `<div class="cpy"><h2>${L.every((x) => x.kind === "scan") ? "طبعاته الممسوحة ضوئياً" : "نسخ أخرى منه"}</h2>${few(L.map((x) => `<a href="${esc(href(x))}"><span>${x.kind === "scan" ? (x.printed ? `طبعة ${num(x.printed)}` : "طبعة بلا تاريخ") : "نسخة مكتوبة أخرى"}<small>${[x.title && bare(x.title) !== bare(w.title) ? esc(x.title) : "", sizeOf(x)].filter(Boolean).join("، ")}</small></span></a>`), "الطبعات كلها")}</div>` : ""; };
export const cutName = (t, n = 30) => esc(t.length > n ? t.slice(0, n - 2).replace(/\s\S*$/, "") + "…" : t);
/** A book as its pages: each cell is a page, or an equal share of a long book. states: one 0, 1 or 2 for each page. */
export function cells(size, unit, states) {
  const per = Math.ceil(size / 240), c = Math.ceil(size / per), u = UNIT[unit], n = [0, 0, 0]; for (const s of states) n[s]++;
  const at = (i) => { const part = states.slice(i * per, (i + 1) * per); return part.every((s) => s === 2) ? 2 : part.some((s) => s > 0) ? 1 : 0; };
  return `<figure class="cel"><div aria-hidden="true">${Array.from({ length: c }, (_, i) => `<i class="s${at(i)}"></i>`).join("")}</div><figcaption>${n[2] ? `<span>${dot(2)}${count(n[2], ...u)} ${n[2] === size ? "موثوقة كلها" : "موثوقة"}</span>` : ""}${n[1] ? `<span>${dot(1)}${count(n[1], ...u)} كُتبت مرة وتنتظر التحقق</span>` : ""}${n[0] ? `<span>${dot(0)}${count(n[0], ...u)} تنتظر متطوّعاً</span>` : ""}${per > 1 ? `<span>كل مربع ${count(per, ...u)}</span>` : ""}</figcaption></figure>`;
}
/** A year of the hijra as the Christian year it began in. */
export const ce = (h) => String(Math.floor(h * 0.970229 + 621.5643)).padStart(4, "0");
export const bookLd = (w) => ({ "@context": "https://schema.org", "@type": "Book", name: w.title, inLanguage: "ar", url: HOST + href(w), ...(w.author ? { author: { "@type": "Person", name: first(w.author), ...(w.died > 1 ? { deathDate: ce(w.died) } : {}) } } : {}), ...(w.printed ? { datePublished: String(w.printed) } : {}), ...(w.kind === "scan" && w.size ? { numberOfPages: w.size } : {}), isAccessibleForFree: true, publisher: { "@type": "Organization", name: "ضاد", url: HOST } });
export const sect = (t, h, { go = "", id = "", n = "" } = {}) => `<section class="wrap sec"${id ? ` id="${id}"` : ""}><header class="s-h"><h2>${t}</h2>${n ? `<span class="nt">${n}</span>` : ""}${go}</header>${h}</section>`;
/** o: { state, act, cells, list, facts, side, sub, after }. Its head stands in the colour of its door with its cover on it. */
export function workPage(C, w, o = {}) {
  const k = kindKey(w), same = sameAuthor(C, w), s = o.state ?? stateOf(w), by = byLine(w), title = w.author && !w.title.includes(first(w.author)) ? `${w.title}، ${first(w.author)}` : w.title, d = doorOf(k), sec = (t, h, go) => sect(t, h, { go }), facts = [...workFacts(C, w), ...(o.facts ?? [])], copies = copyList(C, w);
  return { view: "work", path: href(w), title, card: { t: w.title, b: [by, died(w)].filter(Boolean).join("، "), ...face(w) }, og: "book", ttl: 3600, ld: bookLd(w), trail: readTrail(k, [[w.title]]),
    desc: `${w.title}${w.author ? "، " + first(w.author) : ""}${w.died > 1 ? ` (ت ${num(w.died)} هـ)` : ""}: ${isText(w) ? `النص الكامل، ${sizeOf(w)}، للقراءة والاستخدام بلا مقابل.` : `كتاب ممسوح ضوئياً${w.printed ? ` طُبع سنة ${num(w.printed)}` : ""}، ${sizeOf(w)}.`}`,
    body: `<article class="d-${d}"><header class="wk"><div class="wrap"><div>${crumbs([...readCrumbs(k), [cutName(w.title, 44)]])}<h1${w.title.length > 40 ? ' class="lg"' : ""}>${esc(w.title)}</h1>${by ? `<p>${whoOf(C, w) ? `<a class="lk" href="${esc(authorHref(whoOf(C, w)))}">${esc(by)}</a>` : esc(by)}${died(w) ? "، " + died(w) : ""}${o.sub ? "، " + esc(o.sub) : ""}</p>` : o.sub ? `<p>${esc(o.sub)}</p>` : ""}${badge(s, o.state === 2 ? "موثوق" : undefined)}${o.act ? `<div class="acts">${o.act}</div>` : ""}</div>${atHead(cover(w))}</div></header>
${o.after ?? ""}${o.cells ? sec(o.cellsTitle ?? "ما كُتب منه وما بقي", o.cells) : ""}${o.list ?? ""}
${facts.filter(Boolean).length || copies || o.side ? `<section class="wrap sec w-2"><div><h2>${w.press ? "عنها" : "عن الكتاب"}</h2>${factsBox(facts)}</div>${copies || o.side ? `<div>${o.side ?? ""}${copies}</div>` : ""}</section>` : ""}
${same.length ? sec("للمؤلف نفسه", `<div class="bls">${same.slice(0, 4).map((x, i, L) => bookLine(x, L.some((y) => stateOf(y) !== 2))).join("")}</div>`, same.length > 4 ? more(authorHref(whoOf(C, w)), `كل أعماله، ${N(C.W.filter((x) => x.who === whoOf(C, w)).length)}`) : "") : ""}</article>` };
}
