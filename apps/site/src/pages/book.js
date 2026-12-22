// A book of the heritage and one part of it: prose to read, with what it quotes named beside it.
import { HOST, N, beside, count, crumbs, esc, factsBox, lenses, num, pager, pairs, seg, stands, trust, url } from "../kit.js";
import { died, face, first, href } from "../works.js";
import { errBtn, giveBtn, leftBox, note, readCrumbs, readTrail, reading, srcList, sourceFact, takeBox, takeSheet, useBtn } from "../parts.js";
import { api, enc, often } from "../data.js";
import { MARK, arabic, comparedFor, diffList, diffsIn, linksOf, printsFor, quotes, refAt, rootName, sheetOr, workers } from "../texts.js";
import { blocks, plain } from "../prose.js";
import { refHref, refName } from "./library.js";
import { printOf, workPage } from "./work.js";
import { hearBook, hearChip } from "../hear.js";
import { fork, saidAt, takenIn } from "./topic.js";

const pad = (n) => "part" + String(n).padStart(3, "0"), QUO = ["موضع واحد", "موضعان", "مواضع", "موضعاً"], WORDS = ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"];
const cutTo = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t);

export async function book(c, w) {
  const { env, C, q } = c, b = (await often(env, "/api/books?book=" + encodeURIComponent(w.id), 3600e3))?.books?.[0], P = b?.parts ?? Array.from({ length: w.size || 1 }, (_, i) => ({ n: i + 1 })), per = 240, p = Math.min(Math.max(1, Math.ceil(P.length / per)), Math.max(1, +q.page || 1)), found = P.reduce((a, x) => a + (x.baseline ?? 0), 0), most = P.filter((x) => x.baseline).sort((a, b) => b.baseline - a.baseline).slice(0, 3);
  const list = P.length > 1 ? `<section class="wrap sec" id="parts"><header class="s-h"><h2>الأجزاء</h2><span class="nt">${count(P.length, "جزء واحد", "جزآن", "أجزاء", "جزءاً", "جزء")}</span></header><nav class="nmb" aria-label="أجزاء الكتاب">${P.slice((p - 1) * per, p * per).map((x) => `<a href="${href(w)}/${x.n}">${num(x.n)}</a>`).join("")}</nav>${most.length > 1 ? `<p class="qmt"><span>أكثر الأجزاء نقلاً للآيات والأبيات: ${most.map((x) => `<a class="lk" href="${href(w)}/${x.n}">الجزء ${num(x.n)}</a> (${count(x.baseline, ...QUO)})`).join("، ")}</span></p>` : ""}${pager(P.length, per, p, (x) => url(href(w), { page: x > 1 ? x : "" }) + "#parts")}</section>` : "";
  const o = workPage(C, w, { act: `<a class="btn pri go" data-go="${href(w)}" href="${href(w)}/1">اقرأ</a>${giveBtn("تطوّع له", { at: href(w), cls: "btn" })}`, after: await hearBook(env, w), list, facts: [b?.words ? ["الكلمات", N(b.words)] : 0, found ? ["آيات وأبيات فيه", N(found)] : 0, ...(await printOf(env, w))].filter(Boolean) });
  return { ...o, robots: p > 1 ? "noindex,follow" : "", desc: `${w.title}، ${first(w.author)}${w.died > 1 ? ` (ت ${num(w.died)} هـ)` : ""}: النص الكامل${b?.words ? `، ${count(b.words, ...WORDS)}` : ""}، للقراءة على الشاشة والاستخدام بلا مقابل.` };
}

/** Verses inside the prose, vowelled where a volunteer vowelled them. */
const verses = (L, F) => `<ol class="pm">${L.map((l, i) => { const f = F?.[i]; return `<li class="by"><div class="hs s">${f ? esc(f.sadr_v) : l.h[0]}</div><div class="hs j">${f ? esc(f.ajuz_v) : l.h[1]}</div></li>`; }).join("")}</ol>`;

export async function bookPart(c, w, n) {
  const { env, C, q } = c, id = `${w.id}/${pad(n)}`, ed = /^[\w.-]{2,90}$/.test(q.ed ?? "") ? q.ed : "", d = await api(env, "/api/part/" + enc(id) + (ed ? "?edition=" + encodeURIComponent(ed) : ""));
  if (!d?.text && !d?.view) return null;
  const at = `${href(w)}/${n}`, b = d.book, Y = d.layers ?? {}, poet = first(w.author), here = `الجزء ${num(n)}`, cite = `${poet ? poet + "، " : ""}${w.title}، ${here}`, back = [...readCrumbs("book"), [esc(w.title), href(w)]];
  const found = (d.found ?? []).slice().sort((a, x) => a.start - x.start), runs = d.saj?.runs ?? [], slips = d.slips ?? [], view = ed && d.view, v = view ? "books" : q.v === "saj" ? "saj" : "";
  const said = view || !d.text ? [] : [...d.text.matchAll(/«[^«»0-9٠-٩]*[^«»0-9٠-٩\s]\s[^«»0-9٠-٩]{3,}»/g)].filter((m) => /(?:[:：]|(?:^|\s)[فو]?(?:قال|قالت|قالوا|يقول|يقولون|تقول|قلت|قلنا|قيل|يقال|سمعته يقول))\s*$/.test(d.text.slice(Math.max(0, m.index - 24), m.index))).map((m) => ({ start: m.index, end: m.index + m[0].length, say: 1 })).filter((x) => !found.some((f) => f.start < x.end && f.end > x.start));
  const unit = id.replace(/^citation\//, ""), key = w.id.replace(/^citation\//, ""), I = view || (q.use && !q.p) ? [] : await saidAt(env, key, n), forks = d.text ? forksIn(d.text, I) : [];
  const spans = (view ? view.diffs.map((x) => ({ s: x.start, e: x.end, open: '<em class="df">', close: "</em>" }))
    : v === "saj" ? runs.flatMap((r) => r.clauses.map(([s, e]) => ({ s, e, open: '<span class="sj1">', close: "</span>" })))
      : found.map((f) => { const r = f.refs?.[0] ?? "", k = /^quran\//.test(r) || f.kind === "quran" ? "q" : /^hadith\//.test(r) ? "h" : /^(?:poem|meter)\//.test(r) ? "p" : "o", tag = refTag(C, d, f); return { s: f.start, e: f.end, open: k === "q" ? '<q class="qa cq-q">' : `<span class="qt cq-${k}">`, close: (k === "q" ? "</q>" : "</span>") + (tag ? `<span class="ctag">${tag}</span>` : "") }; }).concat(said.map((x) => ({ s: x.start, e: x.end, open: '<span class="say">', close: "</span>" })))).concat(v || view ? [] : forks.filter((x) => !found.some((f) => f.start < x.e && f.end > x.s)).map((x) => ({ s: x.s, e: x.e, open: '<span class="vw">', close: "</span>" })));
  const src = view ? view.text : d.text, B = blocks(src, spans), vow = (Y.verse?.verses ?? []).filter((x) => x.sadr_v), vowOf = (l) => vow.find((x) => x.at[0] < l.e && x.at[1] > l.s);
  if (q.p && q.use) { const u = B.find((x) => x.n === +q.p); return u ? sheetOr(c, para(C, d, u, { at, cite, w, poet, n, found }), { path: at, title: `فقرة من ${w.title}`, crumbs: [...back, [here, at]] }) : null; }
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: B.slice(0, 40).map((x) => esc(plain(src, x.s, x.e))), by: esc(poet || w.title), text: `${plain(src, 0, src.length)}\n${cite}. ضاد، dhadproject.org`, data: { title: w.title, author: poet, part: n, text: plain(src, 0, 4000), url: HOST + at } }), { path: at, title: "استخدم " + w.title, crumbs: [...back, [here, at]] });

  const [prints, from, differ] = await Promise.all([printsFor(env, "part", key, id).then((p) => (p.rows.length || view ? p : comparedFor(env, w.id, n))), linksOf(env, "quotedby", unit), linksOf(env, "difev", unit)]), taken = view || q.p ? "" : takenIn(I), eds = d.editions ?? [];
  const tabs = [["", "النص", at], ...(runs.length ? [["saj", "السجع", at + "?v=saj"]] : [])], on = tabs.some((x) => x[0] === v) ? v : "";
  const open = (u) => (view ? "" : `<a class="vh" href="${at}?p=${u.n}" data-note>حاشية الفقرة ${num(u.n)}</a>`);
  const one = (u) => (u.t === "h" ? `<h2 class="ph" id="h${u.s}">${u.html}</h2>` : u.t === "vs" ? `<figure class="mqv" id="p${u.n}" data-u>${verses(u.L, u.L.map(vowOf))}${open(u)}</figure>` : `<p id="p${u.n}" data-u>${u.html}${open(u)}</p>`);
  const notesOf = (u) => [
    ...found.filter((f) => f.start < u.e && f.end > u.s).map((f) => noteRow(C, d, f)),
    ...slips.filter((s) => s.kind !== "edition" && s.start < u.e && s.end > u.s).map((s) => [esc(s.book_words || "هنا"), `في المصدر «${esc(s.ref_words || "لا شيء")}»`]),
    ...(Y.gloss?.list ?? []).filter((g) => g.start < u.e && g.end > u.s).map((g) => [esc(g.word), esc(arabic(g.explain)) + (refAt(C, g.entry) ? ` <a class="lk" href="${refAt(C, g.entry)}">مادة «${esc(rootName(g.root))}»</a>` : "")]),
    ...(Y.isnad?.marks ?? []).filter((m) => m.label === "narrator" && m.start < u.e && m.end > u.s).map((m) => [esc(m.text), "راوٍ"]),
    ...(Y.names?.marks ?? []).filter((m) => MARK[m.label] && m.start < u.e && m.end > u.s).map((m) => [esc(m.text), MARK[m.label]]),
  ];
  const kindOf = (f) => { const r = f.refs?.[0] ?? ""; return /^quran\//.test(r) || f.kind === "quran" ? "q" : /^hadith\//.test(r) ? "h" : /^(?:poem|meter)\//.test(r) ? "p" : "o"; };
  const kinds = { q: 0, h: 0, p: 0, o: 0, s: said.length }; for (const f of found) kinds[kindOf(f)]++; const all2 = [...found, ...said].sort((a, x) => a.start - x.start), kindOf2 = (f) => (f.say ? "s" : kindOf(f));
  const KN = { q: ["آية واحدة", "آيتان", "آيات", "آية"], h: ["حديث واحد", "حديثان", "أحاديث", "حديثاً"], p: ["بيت واحد", "بيتان", "أبيات", "بيتاً"], o: ["اقتباس واحد", "اقتباسان", "اقتباسات", "اقتباساً"], s: ["قول واحد", "قولان", "أقوال", "قولاً"] }, len = Math.max(1, src.length), blockAt = (s) => (B.find((u) => u.e > s && u.n) ?? B.at(-1))?.n;
  const qmap = !view && all2.length > 1 ? `<div class="qmap"><div class="qm-b" aria-label="الأقوال والاقتباسات في هذا الجزء">${all2.map((f) => `<a class="qm-${kindOf2(f)}" style="right:${((f.start / len) * 100).toFixed(2)}%;width:max(4px,${(((f.end - f.start) / len) * 100).toFixed(2)}%)" href="#p${blockAt(f.start)}" aria-label="${KN[kindOf2(f)][0].split(" ")[0]}"></a>`).join("")}<i class="qm-f" aria-hidden="true"></i></div><p class="qm-k">${["s", "q", "h", "p", "o"].filter((k) => kinds[k]).map((k) => `<span class="qm-${k}">${count(kinds[k], ...KN[k])}</span>`).join("")}</p></div>` : "";
  const sum = [kinds.q ? count(kinds.q, "آية واحدة", "آيتان", "آيات", "آية") : "", kinds.h ? count(kinds.h, "حديث واحد", "حديثان", "أحاديث", "حديثاً") : "", kinds.p ? count(kinds.p, "بيت واحد", "بيتان", "أبيات", "بيتاً") : ""].filter(Boolean);
  // The part in its author's own sentences (gist): where two owners marked the same, in the order of the text.
  const G = !view && v === "" ? (Y.gist?.marks ?? []).filter((m) => m.owners >= 2).sort((a, b) => a.start - b.start) : [];
  const at2 = (m) => { const u = B.find((x) => x.s <= m.start && m.start < x.e); return u ? (u.t === "h" ? "#h" + u.s : "#p" + u.n) : ""; };
  const gist = G.length ? `<div class="gs"><p class="gs-k">الجزء في ${G.length === 1 ? "جملة" : "جمل"} من كلام مؤلفه</p><ol>${G.map((m) => `<li><a href="${at2(m)}">${esc(src.slice(m.start, m.end).trim())}</a></li>`).join("")}</ol></div>` : "";
  const all = () => `${v === "" ? gist + qmap : ""}${!view && v === "" && sum.length ? `${lenses([["", "النص"], ["c", "لوّن الاقتباسات"]], "")}<p class="lzl lzl-c cq-sum">في هذا الجزء ${sum.join("، ")}</p>` : ""}<div class="pro">${B.map(one).join("")}</div>`;
  const rd = view ? `<p class="nt edn">هذا النص كما في ${esc(view.label)}، وما اختلف عن النص المعتمد <em class="df">مميَّز هكذا</em>. <a class="lk" href="${at}">النص المعتمد</a></p>${all()}` : all();
  /** What the margin says of one paragraph: what it quotes and explains, who copied from this part, and the prints the text stands on. */
  const noteFor = (u) => {
    const L = notesOf(u), S = sourceFact(d.source), byBooks = quotes(C, from, ""), D = diffsIn(prints, plain(src, u.s, u.e)), in1 = D.filter((x) => x.here.length), rest = D.filter((x) => !x.here.length && x.some.length);
    const K = forks.filter((x) => x.s < u.e && x.e > u.s);
    return note({ t: "الفقرة " + num(u.n), tabs: [["n", "ما فيها", (K.length ? `<h4>كلمات تختلف فيها النسخ</h4><ul class="fks">${K.map(({ p }) => `<li>${fork(p.f)}<div>${p.f.why ? `<p>${esc(p.f.why)}</p>` : ""}${trust(p.state === "one" ? 1 : p.state === "settled" ? 3 : p.state === "open" ? 0 : 2, p.state === "open" ? "اختلف فيها ذكاءان" : undefined)}${p.f.here && !p.f.both ? `<p class="fks-h">في النص المعروض «${esc(p.f.here)}»${p.f.copy ? `، والأصح في ${esc(p.f.copy[0])}` : ""}</p>` : ""}</div></li>`).join("")}</ul>${L.length ? "<h4>ما ينقله وما شُرح منه</h4>" : ""}` : "") + (L.length ? pairs(L) : K.length ? "" : '<p class="st-n">لا آية هنا ولا بيت ولا كلمة مشروحة.</p>')], byBooks ? ["x", "من نقل عنه", byBooks] : 0,
      ["p", "المصادر", srcList([["النص المعروض هنا", S ? S[1] : ""], ...prints.rows.map(([n, s, at]) => [n, [s, at].filter(Boolean).join("، "), !/^لم يجده/.test(s)]), ...eds.map((e) => [esc(e.label), `<a class="lk" href="${at}?ed=${encodeURIComponent(e.id)}">اقرأ هذه النسخة وما تختلف فيه</a>`])]) + in1.map((x) => `<h4>في هذه الفقرة${in1.length > 1 ? `، وفي ${x.n}` : ""}</h4>${diffList(x.here)}`).join("") + (in1.length ? "" : rest.slice(0, 1).map((x) => `<h4>من مواضع الاختلاف في هذا الجزء</h4>${diffList(x.some)}`).join("")) + (differ.length ? quotes(C, differ, "حيث تختلف الطبعات") : "")]],
      foot: `<p class="hsh-f"><a class="chip" href="${at}?p=${u.n}&use=1" data-sheet>استخدم الفقرة</a></p>` });
  };
  if (q.p && !view) { const u = B.find((x) => x.n === +q.p); return u ? sheetOr(c, noteFor(u), { path: at, title: `الفقرة ${num(u.n)} من ${w.title}`, crumbs: [...back, [here, at]] }) : null; }
  const heads = B.filter((x) => x.t === "h"), side = (k) => (k >= 1 && k <= b.parts ? [`${href(w)}/${k}${on ? "?v=" + on : ""}`, "الجزء " + num(k)] : null), byHand = found.some((f) => f.by && f.by !== "baseline");
  const waits = [d.status !== "done" && !byHand ? "citation" : "", Y.structure?.owners ? "" : "structure", Y.saj?.task && !Y.saj.owners ? "saj" : "", Y.gloss?.task && !Y.gloss.owners ? "gloss" : "", Y.names?.task && !Y.names.owners ? "names" : "", Y.verse?.total > Y.verse?.n ? "verse" : ""].filter(Boolean);
  const credits = await workers(env, { "مصادر الاقتباسات": byHand ? [id] : [], "السجع": Y.saj?.owners ? [Y.saj.task] : [], "أبواب الكتاب": Y.structure?.owners ? [Y.structure.task] : [], "الرواة": Y.isnad?.owners ? [Y.isnad.task] : [], "شرح الكلمات": Y.gloss?.owners ? [Y.gloss.task] : [], "الأعلام": Y.names?.owners ? [Y.names.task] : [], "ضبط الأبيات": Y.verse?.n ? Y.verse.tasks.slice(0, 5) : [] });
  return {
    view: "read", path: at, card: { t: w.title, b: [b.parts > 1 ? here : "", poet || first(w.author ?? "")].filter(Boolean).join("، "), ...face(w) }, title: `${w.title}${b.parts > 1 ? "، " + here : ""}${poet ? "، " + poet : ""}`, robots: view ? "noindex,follow" : "", ttl: 6 * 3600,
    trail: readTrail("book", [[w.title, href(w)], [here]]), desc: `${heads[0] ? heads[0].text + ". " : ""}${plain(src, 0, 700)}`,
    ld: { "@context": "https://schema.org", "@type": "Chapter", name: `${w.title}، ${here}`, position: n, inLanguage: "ar", url: HOST + at, isPartOf: { "@type": "Book", name: w.title, author: { "@type": "Person", name: poet }, url: HOST + href(w) }, isAccessibleForFree: true },
    body: reading({
      type: "prose", crumbs: crumbs([...back, [here]]), title: esc(w.title), sub: [poet ? esc(poet) : "", died(w)].filter(Boolean).join("، "), head: [["الجزء", `${num(n)} من ${N(b.parts)}`], w.hall >= 0 ? ["العلم", `<a href="/library?h=${C.halls[w.hall].id}">${C.halls[w.hall].name}</a>`] : 0], src: stands(1 + prints.agree, prints.agree ? "النص من طبعته، ووافقته نسخة أخرى" : "النص من طبعته كما هو"), act: useBtn(at + "?use=1"), tools: await hearChip(env, w),
      views: tabs.length > 1 ? seg(tabs, on) : "", note: view || on || !B.some((x) => x.n) ? "" : noteFor(B.find((x) => x.n)), rd, next: (on ? "" : taken) + beside(side(n - 1), side(n + 1), "أجزاء الكتاب"), credits, left: leftBox(waits, "هذا الجزء"),
      toc: !on && heads.length > 2 ? heads.slice(0, 120).map((h, i) => [`#h${h.s}`, num(i + 1), h.html]) : null,
      facts: factsBox([["الكتاب", `<a href="${href(w)}">${esc(w.title)}</a>`], b.words ? ["كلمات هذا الجزء", N(b.words)] : 0, sourceFact(view?.source ?? d.source)]), cite: `${cite}. ضاد، dhadproject.org`, err: errBtn(at, cite),
    }),
  };
}
/** Where the words two copies differ in stand in the part: each is looked for in its own passage, at the place nearest to where it was. */
function forksIn(t, I) {
  return I.filter((it) => it.kind === "variant").flatMap((it) => it.places.flatMap((p) => {
    if (!p.word || p.from === undefined) return [];
    let best = null; const end = Math.min(t.length, p.from + 6000);
    for (let i = t.indexOf(p.word, p.from); i >= 0 && i < end; i = t.indexOf(p.word, i + 1)) {
      if (/[ء-ي]/.test(t[i - 1] ?? " ") || /[ء-ي\u064B-\u0652]/.test(t[i + p.word.length] ?? " ")) continue;
      const off = Math.abs(plain(t, p.from, i).length - p.at); if (!best || off < best.off) best = { s: i, e: i + p.word.length, off, p };
    }
    return best && best.off < 60 ? [best] : [];
  }));
}
/** The short name of a quotation's source, set at its end: the sura and ayah, the book of hadith, the poet. */
function refTag(C, d, f) { const id = f.refs?.[0] ?? ""; if (!id) return ""; const r = d.refs?.[id], name = refName(C, id, (r?.source ?? "").replace(/\s*\([^()]*\)\s*$/, "")); return String(name).split("،").slice(0, /^سورة/.test(name) ? 2 : 1).join("،").trim(); }
/** Where a quotation comes from: the words, then the sura or the poet. */
function noteRow(C, d, f) {
  const id = f.refs?.[0] ?? "", r = d.refs?.[id], h = refHref(C, id), name = refName(C, id, (r?.source ?? "").replace(/\s*\([^()]*\)\s*$/, ""));
  return [esc(cutTo(plain(d.text, f.start, f.end), 34)), (h ? `<a class="lk" href="${esc(h)}">${name}</a>` : name) + (f.label === "near" ? "، بخلاف يسير في اللفظ" : "")];
}
function para(C, d, u, o) {
  const t = plain(d.text, u.s, u.e), L = o.found.filter((f) => f.start < u.e && f.end > u.s).map((f) => noteRow(C, d, f)), cite = `${o.cite}، الفقرة ${num(u.n)}`, at = `${o.at}#p${u.n}`;
  return `<div class="st"><p class="st-k">${esc(cite)}</p><p class="st-v prq">${esc(cutTo(t, 520))}</p>${L.length ? `<h3>ما فيها من اقتباسات</h3>${pairs(L)}` : ""}<h3>استخدمها</h3>${takeBox({ path: at, rows: [esc(t)], by: esc(o.poet || o.w.title), text: `«${t}» ${cite}. ضاد، dhadproject.org`, data: { text: t, title: o.w.title, author: o.poet, part: o.n, paragraph: u.n, url: HOST + at } })}</div>`;
}
