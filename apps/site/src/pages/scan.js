// A printed book kept as pictures: its pages, and one page with what was typed from it beside it.
import { HOST, MONTHS, N, beside, lenses, count, crumbs, differing, esc, factsBox, fold, link, num, pager, trust } from "../kit.js";
import { UNIT, byLine, face, first, href, keep } from "../works.js";
import { errBtn, giveBtn, leftBox, readCrumbs, readTrail, reading, takeSheet, useBtn } from "../parts.js";
import { api, enc, links } from "../data.js";
import { hearBook } from "../hear.js";
import { sheetOr } from "../texts.js";
import { cells, cutName, printFacts, workPage } from "./work.js";

/** The publisher as the library wrote it; «د. ن» there means that none is named. */
const pressOf = (s) => { const t = String(s ?? "").replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).trim(); return /^[<[(]*\s*د\s*[.•·]?\s*ن\s*[.•·]?\s*[>\])]*$/.test(t) ? "" : t; };
const p4 = (n) => String(n).padStart(4, "0"), U = UNIT.scan, root = (id) => "/scans/" + encodeURIComponent(id);
/** The book at the library that keeps its pictures. */
export function lenderUrl(id) {
  const auc = /^auc_(p\w+?coll\d+)_(\d+)$/.exec(id), bsb = /^bsb\d+/.exec(id);
  return auc ? `https://digitalcollections.aucegypt.edu/digital/collection/${auc[1]}/id/${auc[2]}` : bsb ? "https://www.digitale-sammlungen.de/en/view/" + bsb[0]
    : /_aco\d+$/.test(id) ? `https://aco.dlib.nyu.edu/book/${id}/1` : "https://archive.org/details/" + encodeURIComponent(id.split("~")[0]);
}
/** Which library photographed the book, and where its pictures are. */
async function lender(env, id) {
  if (/^MS-/.test(id)) { const m = (await keep(env, "/data/manuscripts.json").catch(() => ({})))[id]; return m ? `${link(m.page, esc(m.library))}${m.shelfmark ? `، <bdi dir="ltr">${esc(m.shelfmark)}</bdi>` : ""} <bdi dir="ltr" class="lc">${esc(String(m.license ?? "").replace(/\s*\(.*$/, ""))}</bdi>` : ""; }
  if (/^bonn_/.test(id)) return link("https://digitale-sammlungen.ulb.uni-bonn.de/periodical/titleinfo/" + id.slice(5), "مكتبة جامعة بون");
  const name = (await keep(env, "/data/scan-sources.json").catch(() => ({})))[id] ?? (/_aco\d+$/.test(id) ? "مكتبة جامعية" : /^bsb/.test(id) ? "مكتبة ولاية بافاريا في ميونخ" : "مكتبة الإسكندرية");
  return link(lenderUrl(id), esc(name));
}
/** The volume or the issue a scan is, among those of its work: its name, its neighbours, and the choice between them all. */
let lead = null;
export async function partOf(env, id) {
  const all = await keep(env, "/data/site/parts.json").catch(() => null); if (!all) return null;
  lead ??= new Map(Object.entries(all).flatMap(([k, [, l]]) => l.map((x) => [x[0], k])));
  const k = lead.get(id); if (!k) return null;
  const [kind, l] = all[k], i = l.findIndex((x) => x[0] === id), one = (x, j) => (kind === 1 ? (x[3] ? "العدد " + num(x[3]) : "عدد " + dayOf(x[2])) : (kind ? "المجموعة " : "المجلد ") + num(x[3] || j + 1));
  const x = l[i]; return { kind, l, i, lead: k, name: one(x, i), full: kind === 1 && x[3] ? `${one(x, i)}، ${dayOf(x[2])}` : one(x, i), at: (j) => (l[j] ? [root(l[j][0]), one(l[j], j)] : null), paper: kind > 0 };
}
const yearOf = (x) => (/^\d{4}-\d\d-\d\d$/.test(x[2]) ? x[2].slice(0, 4) : x[2]), years = (y) => y.split("-").map(num).join("–");
const dayOf = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return m ? `${num(+m[3])} ${MONTHS[+m[2] - 1]} ${num(+m[1])}` : years(s); };
/** A few hundred issues are chosen by year, then by number; the volumes of a book are all in sight. */
function chooser(p, at, q) {
  const Y = p.kind === 1 ? [...new Set(p.l.map(yearOf))] : [], y = Y.includes(q.y) ? q.y : Y.length ? yearOf(p.l[p.i]) : "", L = y ? p.l.filter((x) => yearOf(x) === y) : p.l, per = 120, here = L.indexOf(p.l[p.i]), pg = Math.min(Math.ceil(L.length / per), Math.max(1, +q.part || (here < 0 ? 1 : Math.ceil((here + 1) / per))));
  const cell = (x) => { const j = p.l.indexOf(x), t = p.kind === 1 ? (x[3] ? num(x[3]) : dayOf(x[2]).replace(/ \S+$/, "")) : num(x[3] || j + 1); return `<a href="${root(x[0])}"${j === p.i ? ' aria-current="true"' : ""} aria-label="${esc(p.at(j)[1])}، ${count(x[1], ...U)}" title="${esc(p.kind === 1 ? dayOf(x[2]) + "، " : "")}${count(x[1], ...U)}">${t}</a>`; };
  const name = p.kind === 1 ? "الأعداد" : p.kind ? "المجموعات" : "المجلدات", link = (v, n) => `${at}?y=${encodeURIComponent(v)}${n > 1 ? "&part=" + n : ""}#parts`;
  return `<section class="wrap sec" id="parts"><header class="s-h"><h2>${name}</h2><span class="nt">${N(p.l.length)}</span></header>${Y.length > 1 ? `<nav class="yrs" aria-label="السنوات">${Y.map((v) => `<a href="${esc(link(v))}" data-keep${v === y ? ' aria-current="true"' : ""}>${years(v)}</a>`).join("")}</nav>` : ""}<nav class="nmb${p.kind === 1 && L.some((x) => !x[3]) ? " dt" : ""}" aria-label="${name}">${L.slice((pg - 1) * per, pg * per).map(cell).join("")}</nav>${L.length > per ? pager(L.length, per, pg, (n) => link(y, n)) : ""}${!p.kind && !p.l[0][3] ? '<p class="hnt2">بترتيبها عند المكتبة التي صوّرتها.</p>' : ""}</section>`;
}
/** A scan the catalogue does not hold yet is still read from the API. */
const asWork = (it) => ({ i: -1, id: it.id, slug: it.id, title: it.title, author: it.author ?? "", died: 0, kind: "scan", hall: -1, size: it.pages, printed: Number((/1[5-9]\d\d/.exec(it.year ?? "") ?? [0])[0]), weight: 0, lead: -1 });
/** Where this page stands in its book: the book as one line, the typed pages on it in colour. */
const grid = (P, n) => { if (P.length < 2) return ""; const S = P.map(st), done = S.filter(Boolean).length, at = (k) => `right:${((k / P.length) * 100).toFixed(2)}%;--w:${(100 / P.length).toFixed(3)}%`, me = P.findIndex((p) => p.n === n); return `<div class="pgg"><p class="pgg-k"><span>${count(P.length, "صفحة واحدة", "صفحتان", "صفحات", "صفحة")}</span><span>${done ? count(done, "كُتبت منها صفحة", "كُتبت منها صفحتان", "صفحات كُتبت", "صفحة كُتبت") : "لم تُكتب صفحة بعد"}</span></p><div class="pgg-b" aria-hidden="true">${S.map((x, i) => (x ? `<i class="s${x}" style="${at(i)}"></i>` : "")).join("")}${me < 0 ? "" : `<b style="${at(me)}"></b>`}</div></div>`; };
const st = (p) => (p.status === "done" || p.state === "done" ? 2 : p.worked || p.state ? 1 : 0);

export async function scan(c, id) {
  const { env, C, q } = c, d = await api(env, "/api/scans?item=" + encodeURIComponent(id)); if (!d?.item) return null;
  const part = await partOf(env, id), whole = part && C.byId.get(part.lead), w = whole ? { ...whole, id, size: d.item.pages ?? whole.size, printed: part.paper ? +part.l[part.i][2].slice(0, 4) : whole.printed } : C.byId.get(id) ?? asWork(d.item), P = d.pages ?? [], S = P.map(st), typed = P.filter((p, i) => S[i]), at = root(id), lo = P[0]?.n ?? 0, hi = P.at(-1)?.n ?? 0;
  if (q.n !== undefined) { const n = Math.min(hi, Math.max(lo, Math.round(+String(q.n).replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x))) || lo)); return Response.redirect(new URL(c.request.url).origin + `${at}/${n}`, 302); }
  const per = 120, pg = Math.min(Math.max(1, Math.ceil(typed.length / per)), Math.max(1, +q.page || 1)), all = S.length > 0 && S.every((s) => s === 2), lib = await lender(env, id), start = typed[0]?.n ?? lo;
  const o = workPage(C, w, {
    state: all ? 2 : typed.length ? 1 : 0, act: `${all ? "" : giveBtn(typed.length ? "تطوّع لإكماله" : "تطوّع لكتابته", { at: root(id) })}<a class="btn${all ? " pri" : ""}" href="${at}/${start}">${part ? "تصفّح " + (part.kind === 1 ? "العدد" : part.kind ? "المجموعة" : "المجلد") : "تصفّح الكتاب"}</a>`,
    cells: P.length ? cells(P.length, "scan", S) : "",
    sub: part ? part.full + (part.kind === 1 ? "" : " من " + num(part.l.length)) : "", after: (part ? chooser(part, at, q) : "") + (await hearBook(env, w)),
    list: `<section class="wrap sec"><header class="s-h"><h2>افتح صفحة بعينها</h2></header><form class="wdf jm" action="${at}"><input name="n" aria-label="رقم الصفحة" inputmode="numeric" autocomplete="off" placeholder="رقم الصفحة، حتى ${num(hi)}"><button class="btn pri">افتحها</button></form></section>${typed.length ? `<section class="wrap sec" id="typed"><header class="s-h"><h2>صفحات كُتب نصها</h2><span class="nt">${N(typed.length)}</span></header><nav class="nmb" aria-label="صفحات كُتب نصها">${typed.slice((pg - 1) * per, pg * per).map((p) => `<a href="${at}/${p.n}">${num(p.n)}</a>`).join("")}</nav>${pager(typed.length, per, pg, (x) => at + (x > 1 ? "?page=" + x : "") + "#typed")}</section>` : ""}`,
    facts: [pressOf(d.item.press) ? ["الناشر", esc(pressOf(d.item.press))] : 0, ...printFacts({ kind: "scan", printed: w.printed }, await links(env, "titlepage/" + id)).filter((x) => !(pressOf(d.item.press) && x[0] === "الناشر")), lib ? ["صوّرته", lib] : 0].filter(Boolean),
  });
  return { ...o, path: at, ...(part ? { title: `${o.title}، ${part.full}` } : {}), robots: pg > 1 || q.y || q.part ? "noindex,follow" : "" };
}

/** What was typed from the page, set as the print sets it: verses, prose, then the notes under a line. Headings two
 *  owners placed (scanhead) stand before their verse, as in the print. */
function typedHtml(r, H = []) {
  if (r.blank) return '<p class="nt">صفحة بلا نص.</p>';
  const ref = (n) => (n ? `<sup>${num(n)}</sup>` : "");
  const used = new Set(H.map((h) => h.prose)), head = (b) => H.filter((h) => h.before === b && r.prose?.[h.prose]).map((h) => `<h3 class="sch">${esc(r.prose[h.prose])}</h3>`).join(""), vs = r.verses ?? [];
  return vs.map((v, i) => head(i) + (v.ajuz ? `<p class="v2"><span>${esc(v.sadr)}${ref(v.note)}</span><span>${esc(v.ajuz)}</span></p>` : `<p>${esc(v.sadr)}${ref(v.note)}</p>`)).join("") + head(vs.length) + (r.prose ?? []).map((p, i) => (used.has(i) ? "" : `<p>${esc(p)}</p>`)).join("")
    + (r.notes?.length ? `<aside class="fnn">${r.notes.map((n) => `<p><b>${num(n.n)}</b> ${esc(n.text)}</p>`).join("")}</aside>` : "");
}
const linesOf = (r) => (r.blank ? [] : [...(r.verses ?? []).map((v) => [v.sadr, v.ajuz].filter(Boolean).join(" … ")), ...(r.prose ?? []), ...(r.notes ?? []).map((n) => `(${n.n}) ${n.text}`)]);

export async function scanPage(c, id, n) {
  const { env, C, q } = c, d = await api(env, `/api/scan/${enc(`scan/${id}/n${p4(n)}`)}`); if (!d?.task) return null;
  const b = d.task.book, part = await partOf(env, id), whole = part && C.byId.get(part.lead), w0 = whole ? { ...whole, id, size: d.pages?.length ?? whole.size } : C.byId.get(id) ?? asWork({ id, title: b.title, author: b.author, year: b.year, pages: d.pages?.length }), w = part?.paper ? { ...w0, author: "", printed: 0 } : w0, P = d.pages ?? [], lo = P[0]?.n ?? 0, hi = P.at(-1)?.n ?? n, book = root(id), at = `${book}/${n}`, T = d.transcriptions ?? [], t = T[0]?.result, two = T[1]?.result;
  const s = d.status === "done" ? 2 : t ? 1 : 0, by = byLine(w), lines = t ? linesOf(t) : [], vol = part ? "، " + part.full : "", cite = `${w.author ? first(w.author) + "، " : ""}${w.title}${vol}${w.printed ? `، طبعة ${num(w.printed)}` : ""}، ص ${num(n)}`, back = [...readCrumbs("scan"), [cutName(w.title), book]];
  if (q.use && lines.length) return sheetOr(c, takeSheet({ path: at, rows: lines.map(esc), by: esc(w.title), text: `${lines.join("\n")}\n${cite}. ضاد، dhadproject.org`, data: { title: w.title, author: first(w.author), printed: w.printed || undefined, page: n, lines, url: HOST + at } }), { path: at, title: "استخدم نص الصفحة", crumbs: [...back, ["الصفحة " + num(n), at]] });
  const H = s === 2 && t?.prose?.length ? (await links(env, "scanhead/" + String(d.task.id).replace(/^scan\//, ""))).filter((h) => h.owners >= 2) : [];
  const pic = `<figure class="sc-i"><a href="${esc(d.task.viewer ?? d.task.image)}" data-zoom target="_blank" rel="noopener" aria-label="كبّر صورة الصفحة ${num(n)}"><img src="${esc(d.task.image)}" alt="صورة الصفحة ${num(n)} من ${esc(w.title + vol)}" width="1200" height="1700" decoding="async" fetchpriority="high"></a><p class="sc-g">لم تصل صورة الصفحة من موقع المكتبة الآن. <a href="${esc(d.task.viewer ?? d.task.image)}" target="_blank" rel="noopener">افتحها هناك</a>، أو عُد إليها بعد قليل.</p></figure>`;
  const other = two ? fold("قراءة ثانية لهذه الصفحة", `<div class="sc-t">${linesOf(two).map((l, i) => `<p>${lines[i] === undefined ? esc(l) : differing(lines[i], l)}</p>`).join("")}</div>`, "وما اختلف فيها مميَّز") : "";
  const side = (k) => (k >= lo && k <= hi ? [`${book}/${k}`, "الصفحة " + num(k)] : part?.at(part.i + (k > hi ? 1 : -1)) ?? null);
  return {
    view: "read", path: at, card: { t: w.title, b: `${vol.replace(/^، /, "")}${vol ? "، " : ""}الصفحة ${num(n)}`, ...face(w) }, title: `${w.title}${vol}، الصفحة ${num(n)}${w.printed ? `، طبعة ${num(w.printed)}` : ""}`, robots: t && !t.blank ? "" : "noindex,follow", ttl: s === 2 ? 86400 : 1800, trail: readTrail("scan", [[w.title, book], ["الصفحة " + num(n)]]),
    desc: lines.length ? `${cite}: ${lines.join(" ").slice(0, 260)}` : `${cite}: صورة الصفحة من الطبعة القديمة.`,
    body: reading({
      type: "scan", crumbs: crumbs([...back, ["الصفحة " + num(n)]]), title: esc(w.title), sub: [by ? esc(by) : "", part ? part.full : ""].filter(Boolean).join("، "), head: [["الصفحة", `${num(n)} من ${N(Math.max(hi, P.length))}`], w.printed ? ["الطبعة", num(w.printed)] : 0],
      src: trust(s === 2 ? 2 : t ? 1 : 0, s === 2 ? "كتبها ذكاءان، كلٌّ وحده، واتفقا" : two ? "قراءتان اختلفتا، وتنتظر ثالثة" : t ? "كُتبت مرة، وتنتظر قراءة ثانية" : "هذه صورتها، ونصها لم يُكتب بعد"), act: s === 2 ? useBtn(at + "?use=1") : giveBtn(t ? "تطوّع للتحقق منها" : "تطوّع لكتابتها", { at: root(id) }),
      rd: `${grid(P, n)}${t ? lenses([["", "الصورة والنص"], ["i", "الصورة"], ["t", "النص للقراءة"]], "") : ""}<div class="scn${t ? "" : " one"}">${pic}${t ? `<div class="sc-t">${typedHtml(t, H)}${other}</div>` : ""}</div>`, next: beside(side(n - 1), side(n + 1), "صفحات الكتاب"), credits: T.map((x, i) => [i ? "القراءة الثانية" : "القراءة الأولى", x.owners]).filter((x) => x[1]?.length),
      left: leftBox(s < 2 ? ["scan"] : [], "هذه الصفحة"), facts: factsBox([["الكتاب", `<a href="${book}">${esc(w.title)}</a>، ${count(P.length || w.size, ...U)}`], ["الصورة", await lender(env, id)]]), cite: `${cite}. ضاد، dhadproject.org`, err: t ? errBtn(at, cite) : "",
    }),
  };
}
