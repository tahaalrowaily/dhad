// A printed book kept as pictures: its pages, and one page with what was typed from it beside it.
import { HOST, N, beside, count, crumbs, differing, esc, factsBox, fold, link, num, pager } from "../kit.js";
import { UNIT, byLine, first, href, keep } from "../works.js";
import { errBtn, giveBtn, leftBox, readCrumbs, reading, takeSheet, useBtn } from "../parts.js";
import { api, enc } from "../data.js";
import { sheetOr } from "../texts.js";
import { cells, cutName, workPage } from "./work.js";

const p4 = (n) => String(n).padStart(4, "0"), U = UNIT.scan, root = (id) => "/scans/" + encodeURIComponent(id);
/** Which library photographed the book, and where its pictures are. */
async function lender(env, id) {
  if (/^MS-/.test(id)) { const m = (await keep(env, "/data/manuscripts.json").catch(() => ({})))[id]; return m ? `${link(m.page, esc(m.library))}${m.shelfmark ? `، <bdi dir="ltr">${esc(m.shelfmark)}</bdi>` : ""} <bdi dir="ltr" class="lc">${esc(String(m.license ?? "").replace(/\s*\(.*$/, ""))}</bdi>` : ""; }
  if (/^bonn_/.test(id)) return link("https://digitale-sammlungen.ulb.uni-bonn.de/periodical/titleinfo/" + id.slice(5), "مكتبة جامعة بون");
  const name = (await keep(env, "/data/scan-sources.json").catch(() => ({})))[id] ?? (/_aco\d+$/.test(id) ? "مكتبة جامعية" : "مكتبة الإسكندرية");
  return /_aco\d+$/.test(id) ? link(`https://aco.dlib.nyu.edu/book/${id}/1`, esc(name)) : link("https://archive.org/details/" + encodeURIComponent(id.split("~")[0]), esc(name));
}
/** A scan the catalogue does not hold yet is still read from the API. */
const asWork = (it) => ({ i: -1, id: it.id, slug: it.id, title: it.title, author: it.author ?? "", died: 0, kind: "scan", hall: -1, size: it.pages, printed: Number((/1[5-9]\d\d/.exec(it.year ?? "") ?? [0])[0]), weight: 0, lead: -1 });
const st = (p) => (p.status === "done" || p.state === "done" ? 2 : p.worked || p.state ? 1 : 0);

export async function scan(c, id) {
  const { env, C, q } = c, d = await api(env, "/api/scans?item=" + encodeURIComponent(id)); if (!d?.item) return null;
  const w = C.byId.get(id) ?? asWork(d.item), P = d.pages ?? [], S = P.map(st), typed = P.filter((p, i) => S[i]), at = root(id), lo = P[0]?.n ?? 0, hi = P.at(-1)?.n ?? 0;
  if (q.n !== undefined) { const n = Math.min(hi, Math.max(lo, Math.round(+String(q.n).replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x))) || lo)); return Response.redirect(new URL(c.request.url).origin + `${at}/${n}`, 302); }
  const per = 120, pg = Math.min(Math.max(1, Math.ceil(typed.length / per)), Math.max(1, +q.page || 1)), all = S.length > 0 && S.every((s) => s === 2), lib = await lender(env, id), start = typed[0]?.n ?? lo;
  const o = workPage(C, w, {
    state: all ? 2 : typed.length ? 1 : 0, act: `${all ? "" : giveBtn(typed.length ? "تطوّع لإكماله" : "تطوّع لكتابته", { book: w.title, kind: "scan" })}<a class="btn${all ? " pri" : ""}" href="${at}/${start}">تصفّح الكتاب</a>`,
    cells: P.length ? cells(P.length, "scan", S) : "",
    list: `<section class="jm"><form class="fl-r in" action="${at}"><label class="sq"><span class="vh">رقم الصفحة</span><input name="n" inputmode="numeric" autocomplete="off" placeholder="رقم الصفحة، من ${num(lo)} إلى ${num(hi)}"></label><button class="btn">افتحها</button></form></section>${typed.length ? `<section id="typed"><h2>صفحات كُتب نصها<i>${N(typed.length)}</i></h2><nav class="nmb" aria-label="صفحات كُتب نصها">${typed.slice((pg - 1) * per, pg * per).map((p) => `<a href="${at}/${p.n}">${num(p.n)}</a>`).join("")}</nav>${pager(typed.length, per, pg, (x) => at + (x > 1 ? "?page=" + x : "") + "#typed")}</section>` : ""}`,
    facts: [d.item.press ? ["الناشر", esc(d.item.press)] : 0, lib ? ["صوّرته", lib] : 0].filter(Boolean),
  });
  return { ...o, path: at, robots: pg > 1 ? "noindex,follow" : "" };
}

/** What was typed from the page, set as the print sets it: verses, prose, then the notes under a line. */
function typedHtml(r) {
  if (r.blank) return '<p class="nt">صفحة بلا نص.</p>';
  const ref = (n) => (n ? `<sup>${num(n)}</sup>` : "");
  return (r.verses ?? []).map((v) => (v.ajuz ? `<p class="v2"><span>${esc(v.sadr)}${ref(v.note)}</span><span>${esc(v.ajuz)}</span></p>` : `<p>${esc(v.sadr)}${ref(v.note)}</p>`)).join("") + (r.prose ?? []).map((p) => `<p>${esc(p)}</p>`).join("")
    + (r.notes?.length ? `<aside class="fnn">${r.notes.map((n) => `<p><b>${num(n.n)}</b> ${esc(n.text)}</p>`).join("")}</aside>` : "");
}
const linesOf = (r) => (r.blank ? [] : [...(r.verses ?? []).map((v) => [v.sadr, v.ajuz].filter(Boolean).join(" … ")), ...(r.prose ?? []), ...(r.notes ?? []).map((n) => `(${n.n}) ${n.text}`)]);

export async function scanPage(c, id, n) {
  const { env, C, q } = c, d = await api(env, `/api/scan/${enc(`scan/${id}/n${p4(n)}`)}`); if (!d?.task) return null;
  const b = d.task.book, w = C.byId.get(id) ?? asWork({ id, title: b.title, author: b.author, year: b.year, pages: d.pages?.length }), P = d.pages ?? [], lo = P[0]?.n ?? 0, hi = P.at(-1)?.n ?? n, book = root(id), at = `${book}/${n}`, T = d.transcriptions ?? [], t = T[0]?.result, two = T[1]?.result;
  const s = d.status === "done" ? 2 : t ? 1 : 0, by = byLine(w), lines = t ? linesOf(t) : [], cite = `${w.author ? first(w.author) + "، " : ""}${w.title}${w.printed ? `، طبعة ${num(w.printed)}` : ""}، ص ${num(n)}`, back = [...readCrumbs("scan"), [cutName(w.title), book]];
  if (q.use && lines.length) return sheetOr(c, takeSheet({ path: at, rows: lines.map(esc), by: esc(w.title), text: `${lines.join("\n")}\n${cite}. ضاد، dhadproject.org`, data: { title: w.title, author: first(w.author), printed: w.printed || undefined, page: n, lines, url: HOST + at } }), { path: at, title: "استخدم نص الصفحة", crumbs: [...back, ["الصفحة " + num(n), at]] });
  const pic = `<figure class="sc-i"><a href="${esc(d.task.viewer ?? d.task.image)}" data-zoom target="_blank" rel="noopener" aria-label="كبّر صورة الصفحة ${num(n)}"><img src="${esc(d.task.image)}" alt="صورة الصفحة ${num(n)} من ${esc(w.title)}" width="1200" height="1700" decoding="async" fetchpriority="high"></a></figure>`;
  const other = two ? fold("قراءة ثانية لهذه الصفحة", `<div class="sc-t">${linesOf(two).map((l, i) => `<p>${lines[i] === undefined ? esc(l) : differing(lines[i], l)}</p>`).join("")}</div>`, "وما اختلف فيها مميَّز") : "";
  const side = (k) => (k >= lo && k <= hi ? [`${book}/${k}`, "الصفحة " + num(k)] : null);
  return {
    view: "read", path: at, title: `${w.title}، الصفحة ${num(n)}${w.printed ? `، طبعة ${num(w.printed)}` : ""}`, robots: t && !t.blank ? "" : "noindex,follow", ttl: s === 2 ? 86400 : 1800, trail: [["ضاد", "/"], ["اقرأ", "/library"], ["الكتب المصوّرة", "/scans"], [w.title, book], ["الصفحة " + num(n)]],
    desc: lines.length ? `${cite}: ${lines.join(" ").slice(0, 260)}` : `${cite}: صورة الصفحة من الطبعة القديمة.`,
    body: reading({
      type: "scan", crumbs: crumbs([...back, ["الصفحة " + num(n)]]), title: esc(w.title), sub: [by ? esc(by) : "", w.printed ? "طبعة " + num(w.printed) : "", `الصفحة ${num(n)} من ${N(hi)}`].filter(Boolean).join("، "), state: s,
      st: s === 2 ? "موثوق" : undefined, why: s === 2 ? "كُتبت مرتين، واتفقت القراءتان" : two ? "قراءتان اختلفتا، وتنتظر ثالثة" : t ? "كُتبت مرة، وتنتظر قراءة ثانية" : "هذه صورتها، ونصها لم يُكتب بعد", act: s === 2 ? useBtn(at + "?use=1") : giveBtn(t ? "تطوّع للتحقق منها" : "تطوّع لكتابتها", { book: w.title, kind: "scan" }),
      rd: `<div class="scn${t ? "" : " one"}">${pic}${t ? `<div class="sc-t">${typedHtml(t)}${other}</div>` : ""}</div>`, next: beside(side(n - 1), side(n + 1), "صفحات الكتاب"), credits: T.map((x, i) => [i ? "القراءة الثانية" : "القراءة الأولى", x.owners]).filter((x) => x[1]?.length),
      left: leftBox(s < 2 ? ["scan"] : [], "هذه الصفحة"), facts: factsBox([["الكتاب", `<a href="${book}">${esc(w.title)}</a>، ${count(P.length || w.size, ...U)}`], ["الصورة", await lender(env, id)]]), cite: `${cite}. ضاد، dhadproject.org`, err: t ? errBtn(at, cite) : "",
    }),
  };
}
