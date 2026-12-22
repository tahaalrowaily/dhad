// A diwan, and a poem: the text first, then its sense, its meter, its parsing, and what the books say of it.
import { HOST, HUE, N, bare, beside, copyBtn, count, crumbs, dot, esc, factsBox, foot as beat, lensKey, lenses, mk, num, pager, pairs, part, rootChips, seg, url } from "../kit.js";
import { died, first, href } from "../works.js";
import { CARD, bq, errBtn, foldQ, giveBtn, leftBox, note, readCrumbs, readTrail, reading, sourceFact, takeSheet, useBtn, v2 } from "../parts.js";
import { api, enc, often } from "../data.js";
import { MARK, arabic, irabOf, irabRow, linkQ, linksOf, printsFor, printsPart, quotes, refAt, rootName, sheetOr, sourcesOf, standsOn, workers } from "../texts.js";
import { printOf, sect, workPage } from "./work.js";

const P = (n) => "p" + String(n).padStart(4, "0"), VERSES = ["بيت واحد", "بيتان", "أبيات", "بيتاً"];
const rawOf = (id) => { const m = /\/p0*(\d+)$/.exec(id); return m ? +m[1] : 0; };
const ws = (s) => String(s ?? "").split(/\s+/).filter(Boolean);
const sadr = (l) => l.sadr_v || l.sadr, ajuz = (l) => l.ajuz_v || l.ajuz;

/* ---------- a diwan ---------- */
const listOf = async (env, w) => (await often(env, "/api/poems?collection=" + encodeURIComponent(w.id), 3600e3))?.poems ?? [];
const poemRow = (w, p) => `<a class="pl" href="/poetry/${w.slug}/${rawOf(p.id)}"><b>${esc(p.opening)}</b><i>${[count(p.lines, ...VERSES), p.meter_ar ? "بحر " + p.meter_ar : ""].filter(Boolean).join("، ")}</i></a>`;
export async function diwan(c, w) {
  const { env, C, q } = c, L = await listOf(env, w), s = bare(q.q), m = q.m ?? "", r = q.r ?? "", per = 40;
  const tally = (f) => { const n = {}; for (const p of L) if (p[f]) n[p[f]] = (n[p[f]] ?? 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1]); }, meters = tally("meter_ar"), rhymes = tally("rhyme").sort((a, b) => a[0].localeCompare(b[0], "ar"));
  const R = L.filter((p) => (!s || bare(p.opening).includes(s)) && (!m || p.meter_ar === m) && (!r || p.rhyme === r)), p = Math.min(Math.max(1, Math.ceil(R.length / per)), Math.max(1, +q.page || 1)), at = (o) => url(href(w), { q: q.q, m, r, ...o });
  const pickOf = (f, v, t, O) => (O.length > 1 ? `<label class="sl${v ? " set" : ""}"><span class="vh">${t}</span><select name="${f}" data-f="${f}"><option value="">${t}</option>${O.map(([x, n]) => `<option value="${esc(x)}"${x === v ? " selected" : ""}>${esc(x)} (${N(n)})</option>`).join("")}</select></label>` : "");
  const list = sect("القصائد", `${L.length > 12 ? `<form class="fl-r in" action="${href(w)}" data-trim><label class="sq"><span class="vh">مطلع القصيدة</span><input type="search" name="q" placeholder="ابحث في المطالع" value="${esc(q.q ?? "")}"></label>${pickOf("m", m, "البحر", meters)}${pickOf("r", r, "القافية", rhymes)}<noscript><button class="btn">اعرض</button></noscript></form>` : ""}${R.length ? `<div class="pls">${R.slice((p - 1) * per, p * per).map((x) => poemRow(w, x)).join("")}</div>${pager(R.length, per, p, (x) => at({ page: x > 1 ? x : "" }) + "#poems")}` : `<p class="nt">لا قصيدة بهذا الوصف في هذا الديوان.</p>`}`, { id: "poems", n: count(R.length, "قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة") });
  const firstOne = L[0] && rawOf(L[0].id), verses = L.reduce((a, x) => a + x.lines, 0), o = workPage(C, w, { act: firstOne ? `<a class="btn pri go" data-go="${href(w)}" href="${href(w)}/${firstOne}">اقرأ</a>${giveBtn("تطوّع لشرحه", { at: href(w), cls: "btn" })}` : "", list, facts: [["الأبيات", N(verses)], ...(await printOf(env, w))] });
  return { ...o, robots: s || m || r || p > 1 ? "noindex,follow" : "", desc: `${w.title}${w.author ? "، " + first(w.author) : ""}: ${count(L.length, "قصيدة", "قصيدتان", "قصائد", "قصيدة")} في ${count(verses, "بيت", "بيتين", "أبيات", "بيتاً")}، بنصها ووزنها ومصادرها.` };
}

/* ---------- a poem ---------- */
const feet = (l) => `<div class="feet">${[l.sadr_feet, l.ajuz_feet].map((f) => `<div>${ws(f).map((x) => `<span>${esc(x)}</span>`).join("")}</div>`).join("")}</div>`;
const irabHalves = (l) => {
  const a = ws(sadr(l)), b = ws(ajuz(l)), I = l.irab, two = I.length === a.length + b.length, box = (L) => `<dl class="irb">${L.map(([w, m]) => `<div><dt>${w}</dt><dd>${m}</dd></div>`).join("")}</dl>`;
  return two ? `<div class="ir2">${box(a.map((w, i) => irabRow(w, I[i])))}${box(b.map((w, i) => irabRow(w, I[a.length + i])))}</div>` : `<div class="ir2">${box(I.flatMap((x) => irabOf(x).map(([w, m]) => [esc(w), esc(m)])))}</div>`;
};
const glosses = (C, l) => (l.glosses ?? []).map((g) => { const h = refAt(C, g.entry); return [esc(g.word), `${esc(arabic(g.explain))}${h ? ` <a class="lk" href="${h}">مادة «${esc(rootName(g.root))}»</a>` : ""}`]; }).filter((x) => x[1]);
const span = (l, m) => ws(m.half === "sadr" ? sadr(l) : ajuz(l)).slice(m.from, m.to + 1).join(" ");
const marks = (l, layer) => (l.marks ?? []).filter((m) => m.layer === layer && MARK[m.label] && !m.pair);
const rhet = (l) => marks(l, "rhetoric").map((m) => { const p = (l.marks ?? []).find((x) => x.pair && x.label === m.label); return `${MARK[m.label]}: «${esc(span(l, m))}»${p ? ` و«${esc(span(l, p))}»` : ""}`; });
const rootsOf = (l) => rootChips(["sadr", "ajuz"].flatMap((h) => { const w = ws(h === "sadr" ? sadr(l) : ajuz(l)); return (l.roots?.[h] ?? []).map((x, i) => [w[i] ?? "", x?.r ? rootName(x.r) : ""]); }));
const readingsOf = (l) => (l.readings ?? []).map((x) => `<p class="st-n">في الطبعة «${esc(x.edition ?? "")}»، والقراءة المعتمدة «${esc(x.ajuz || x.sadr || "")}»${l.read ? "، وعليها التشكيل" : ""}. ${esc(arabic(x.why))}</p>`).join("");
const verse = (l, at, under = "") => `<li class="by${l.ajuz ? "" : " one"}" id="v${l.n}" data-u><a class="by-n" href="${at}?line=${l.n}" data-note aria-label="ما وراء البيت ${num(l.n)}">${num(l.n)}</a><div class="hs s">${esc(sadr(l))}</div><div class="hs j">${esc(ajuz(l))}</div>${under ? `<div class="un">${under}</div>` : ""}</li>`;
const wazn = (l, at) => `<li class="by" id="v${l.n}" data-u><a class="by-n" href="${at}?line=${l.n}" data-note aria-label="ما وراء البيت ${num(l.n)}">${num(l.n)}</a>${[["s", sadr(l), l.sadr_feet], ["j", ajuz(l), l.ajuz_feet]].map(([k, t, f]) => `<div><div class="hs ${k}">${esc(t)}</div>${f ? `<div class="wz-f">${ws(f).map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}</div>`).join("")}</li>`;

/** The words of one half, with the marks volunteers put on them, and the numbers of the words explained under the verse. */
const halfOf = (l, h, notes, rh = "") => {
  const W = ws(h === "sadr" ? sadr(l) : ajuz(l)), o = W.map(() => ""), z = W.map(() => ""), K = [];
  const M = (l.marks ?? []).filter((m) => m.half === h && MARK[m.label] && (m.layer === "names" || m.layer === "rhetoric") && m.from >= 0 && m.from <= m.to && m.to < W.length).sort((a, b) => a.to - a.from - (b.to - b.from));
  for (const m of M) { if (K.some(([a, b]) => m.from <= b && m.to >= a && !(m.from >= a && m.to <= b) && !(a >= m.from && b <= m.to))) continue; K.push([m.from, m.to]); o[m.from] = mk(m.layer === "names" ? "n" : "r", MARK[m.label], HUE[m.label]) + o[m.from]; z[m.to] += "</span>"; }
  for (const x of notes) if (x.h === h) z[x.i] = `<sup class="fnr">${num(x.k)}</sup>` + z[x.i];
  const last = (w) => { const m = /([\p{L}])([\u064b-\u0652\u0670]*)$/u.exec(w); return rh && m && bare(m[1]) === bare(rh) ? esc(w.slice(0, m.index)) + `<span class="rh">${esc(m[0])}</span>` : esc(w); };
  return W.map((w, i) => o[i] + (h === "ajuz" && i === W.length - 1 ? last(w) : esc(w)) + z[i]).join(" ");
};
/** A verse as the diwan prints it, and under it what each lens shows: the words explained, the feet, the prints that differ, the books that quote it. */
const verseFull = (C, d, l, at, mode = {}) => {
  const notes = []; let k = 0;
  for (const x of (l.glosses ?? []).filter((x) => x.explain)) { let p = null; for (const h of ["sadr", "ajuz"]) { const i = ws(h === "sadr" ? sadr(l) : ajuz(l)).findIndex((w, j) => bare(w) === bare(x.word) && !notes.some((n) => n.h === h && n.i === j)); if (i >= 0) { p = { h, i }; break; } } notes.push({ ...(p ?? {}), k: ++k, x }); }
  const wit = new Set((d.witnesses ?? []).filter((x) => x.line === l.n).map((x) => x.book)).size, foot = (f, k) => `<div class="wz-f">${ws(f).map((x, i) => beat(x, mode[k]?.[i] && mode[k][i] !== x)).join("")}</div>`;
  const under = `${notes.length ? `<ol class="fnl">${notes.map(({ k, x }) => `<li><span>${num(k)}</span><b>${esc(x.word)}</b> ${esc(arabic(x.explain))}${refAt(C, x.entry) ? ` <a class="lk" href="${refAt(C, x.entry)}">مادة «${esc(rootName(x.root))}»</a>` : ""}</li>`).join("")}</ol>` : ""}${l.sadr_feet ? `<div class="wzu">${foot(l.sadr_feet, "s")}${l.ajuz_feet ? foot(l.ajuz_feet, "a") : ""}</div>` : ""}${(l.readings ?? []).length ? `<a class="wit" href="${at}?line=${l.n}" data-note="s">تختلف فيه الطبعات</a>` : ""}${wit ? `<a class="wit" href="${at}?line=${l.n}" data-note="s">استشهد به في ${wit === 1 ? "كتاب واحد" : wit === 2 ? "كتابين" : count(wit, "كتاب", "كتابين", "كتب", "كتاباً")}</a>` : ""}`;
  return `<li class="by${l.ajuz ? "" : " one"}" id="v${l.n}" data-u data-arc><a class="by-n" href="${at}?line=${l.n}" data-note aria-label="ما وراء البيت ${num(l.n)}">${num(l.n)}</a><div class="hs s">${halfOf(l, "sadr", notes)}</div><div class="hs j">${halfOf(l, "ajuz", notes, d.rhyme)}</div>${under ? `<div class="un">${under}</div>` : ""}</li>`;
};

export async function poem(c, w, n) {
  const { env, C, q } = c, id = `meter/${w.id}/${P(n)}`, d = await api(env, "/api/poem/" + enc(id)); if (!d?.lines?.length) return null;
  const modeOf = (k) => { const F = d.lines.map((l) => ws(l[k] ?? "")); return Array.from({ length: Math.max(0, ...F.map((f) => f.length)) }, (_, i) => { const n = {}; for (const f of F) if (f[i]) n[f[i]] = (n[f[i]] ?? 0) + 1; return Object.entries(n).sort((x, y) => y[1] - x[1])[0]?.[0]; }); }, modes = { s: modeOf("sadr_feet"), a: modeOf("ajuz_feet") };
  const at = `${href(w)}/${n}`, Y = d.layers ?? {}, L = d.lines, poet = first(w.author) || d.poem?.poet || "", name = L[0].sadr, cite = `${poet ? poet + "، " : ""}${w.title}، القصيدة ${num(n)}`, has = (k) => (Y[k]?.owners ?? 0) > 0 && Y[k].n > 0, feetOn = L.some((l) => l.sadr_feet);
  const back = [...readCrumbs("diwan"), [esc(w.title), href(w)]], prints = await printsFor(env, "poem", w.id, id);

  if (q.line) { const l = L.find((x) => x.n === +q.line); return l ? sheetOr(c, study(C, d, l, { at, cite, poet, w, n, prints, sharh: await linksOf(env, "sharh", `${w.id}/${P(n)}`) }), { path: at, title: `البيت ${num(l.n)} من «${name}»`, crumbs: [...back, [esc(name), at], ["البيت " + num(l.n)]] }) : null; }
  if (q.use) return sheetOr(c, takeSheet(takeOf(d, L.some((x) => x.n === +q.l) ? L.filter((x) => x.n === +q.l) : L, { at, cite, poet, w, n }, L.some((x) => x.n === +q.l) ? +q.l : 0)), { path: at, title: `استخدم «${name}»`, crumbs: [...back, [esc(name), at]] });

  const base = `${w.id}/${P(n)}`, [occ, sharh, lost, place, difev] = await Promise.all(["occasion", "sharh", "lost", "place", "difev"].map((k) => linksOf(env, k, base)));
  const inBooks = sharh.length || (d.witnesses ?? []).length || (d.quoted_in ?? []).length || lost.length || place.length || difev.length || prints.rows.length;
  const views = [["", "النص", at], ...(has("irab") ? [["irab", "الإعراب", at + "?v=irab"]] : []), ...(inBooks ? [["books", "في الكتب", at + "?v=books"]] : [])], v = views.some((x) => x[0] === q.v) ? q.v : "";
  const RH = L.flatMap((l) => (l.marks ?? []).filter((m) => m.layer === "rhetoric" && MARK[m.label])), hasN = L.some((l) => marks(l, "names").length), hasG = L.some((l) => (l.glosses ?? []).some((x) => x.explain));
  const LZ = [["", "النص"], ...(feetOn ? [["w", "الوزن"]] : []), ...(hasG ? [["g", "الكلمات"]] : []), ...(RH.length ? [["r", "البلاغة"]] : []), ...(hasN ? [["n", "الأعلام"]] : [])], lz = q.v === "wazn" && feetOn ? "w" : q.v === "sharh" ? (hasG ? "g" : RH.length ? "r" : hasN ? "n" : "") : "";
  const pm = (cls, f) => `<ol class="pm${cls}">${L.map(f).join("")}</ol>`, names = L.flatMap((l) => marks(l, "names").map((m) => [esc(span(l, m)), `${MARK[m.label]}، في البيت ${num(l.n)}`]));
  const rd = {
    "": () => `${occ.length ? `<p class="occ">${esc(occ[0].quote)}<span>${esc(occ[0].source?.title ?? "")}</span></p>` : ""}${lenses(LZ, lz, views.slice(1).map((x) => [x[1], x[2]]))}${RH.length ? `<div class="lzl lzl-r lzl-k">${lensKey("r", RH.map((m) => [MARK[m.label], HUE[m.label]]))}</div>` : ""}${pm("", (l) => verseFull(C, d, l, at, modes))}${names.length ? `<div class="lzl lzl-n">${pairs(names)}</div>` : ""}`,
    sharh: () => `${pm(" shr", (l) => { const g = glosses(C, l), r = rhet(l); return verse(l, at, `${g.length ? pairs(g) : ""}${r.length ? `<p class="rh"><b>البلاغة</b> ${r.join("، ")}</p>` : ""}`); })}${names.length ? `<section class="nms"><h3>الأعلام</h3>${pairs(names)}</section>` : ""}${quotes(C, sharh, "في شروح الديوان")}`,
    wazn: () => pm(" wz", (l) => wazn(l, at)),
    irab: () => pm(" shr", (l) => verse(l, at, l.irab?.length ? irabHalves(l) : `<p class="nt">لم يُعرب بعد.</p>`)),
    books: () => `<div class="ibk">${quotes(C, occ, "خبر القصيدة")}${quotes(C, sharh, "في شروح الديوان")}${witnesses(C, d, L)}${lost.length ? part("أبيات تنسبها الكتب إليه، وليست في هذا الديوان", lost.map((l) => { const [a, b] = String(l.quote).split(" ... "); return `<div class="cv-v">${v2(a, b ?? "")}<div>${foldQ({ ...linkQ(C, l), t: l.said ?? l.quote })}</div></div>`; }).join("")) : ""}${quotes(C, difev, "حيث تختلف الطبعات")}${quotes(C, place, "موضعها في طبعات أخرى")}${(d.quoted_in ?? []).length ? part("في المعاجم", `<div class="lks">${d.quoted_in.map((x) => `<a class="lk" href="${esc(refAt(C, x.entry))}">${esc(x.dictionary)}، مادة ${esc(rootName(x.root))}، البيت ${num(x.line)}</a>`).join("")}</div>`) : ""}${printsPart(prints)}</div>`,
  }[v]();

  const list = await listOf(env, w), i = list.findIndex((x) => rawOf(x.id) === n), side = (x) => (x ? [`${href(w)}/${rawOf(x.id)}`, esc(x.opening)] : null), open = Object.entries(Y).filter(([k, y]) => k !== "meter" && y.tasks?.length && !y.owners).map(([k]) => k), part1 = L.filter((l) => l.checked).length;
  const credits = await workers(env, { "التشكيل والوزن": part1 ? [id] : [], "شرح الكلمات": has("gloss") ? [Y.gloss.tasks[0]] : [], "الإعراب": has("irab") ? [Y.irab.tasks[0]] : [], "جذور الكلمات": has("lemma") ? [Y.lemma.tasks[0]] : [], "البلاغة": has("rhetoric") ? [Y.rhetoric.tasks[0]] : [], "الأعلام": has("names") ? [Y.names.tasks[0]] : [], "غرض القصيدة": has("purpose") ? [Y.purpose.tasks[0]] : [] });
  if (!credits.length && d.checked_by?.length) credits.push(["التشكيل والوزن", [...new Set(d.checked_by.map((x) => x.owner))]]);
  const purposes = (Y.purpose?.labels ?? []).map((x) => esc(x.label)), show = L.slice(0, 3).map((l) => `${l.sadr} … ${l.ajuz}`).join("، ");
  return {
    view: "read", path: at, title: `${name}، ${poet || w.title}`, desc: `قصيدة ${poet} كاملة: ${show}. ${[d.meter_ar ? "بحر " + d.meter_ar : "", count(L.length, ...VERSES)].filter(Boolean).join("، ")}.`, ttl: 3600, image: `/card/poem.png?id=${encodeURIComponent(id)}&v=${CARD}-${(d.checked_by?.[0]?.at ?? "0").replace(/\D/g, "")}`,
    trail: readTrail("diwan", [[w.title, href(w)], [name]]),
    ld: { "@context": "https://schema.org", "@type": "CreativeWork", additionalType: "https://schema.org/Poem", name, headline: name, genre: "شعر", inLanguage: "ar", url: HOST + at, author: { "@type": "Person", name: poet }, isPartOf: { "@type": "Book", name: w.title, url: HOST + href(w) }, text: L.map((l) => `${sadr(l)}\n${ajuz(l)}`).join("\n").slice(0, 5000), isAccessibleForFree: true },
    body: reading({
      type: "poem", crumbs: crumbs([...back, ["القصيدة " + num(n)]]), title: esc(name), sub: [poet ? esc(poet) : "", died(w)].filter(Boolean).join("، "), src: standsOn(prints), act: useBtn(at + "?use=1"),
      head: [d.meter_ar ? ["البحر", `<a href="/meters#${encodeURIComponent(d.meter_ar)}">${esc(d.meter_ar)}</a>`] : 0, d.rhyme_detail?.name || d.rhyme ? ["القافية", esc(d.rhyme_detail?.name ?? d.rhyme)] : 0, purposes.length ? ["الغرض", purposes.join("، ")] : 0, ["الأبيات", N(L.length)]],
      note: v ? "" : study(C, d, L[0], { at, cite, poet, w, n, prints, sharh }),
      views: v ? seg(views, v) : "", lens: v ? "" : lz, rd, next: beside(side(list[i - 1]), side(list[i + 1]), "القصائد"), credits,
      left: part1 < L.length ? leftBox(["meter", ...open], "هذه القصيدة") : leftBox(open, "هذه القصيدة"),
      facts: factsBox([["الديوان", `<a class="lk" href="${href(w)}">${esc(w.title)}</a>`], sourceFact(d.source)]),
      cite, err: errBtn(at, `${name}، ${w.title}`),
    }),
  };
}
const takeOf = (d, L, { at, cite, poet, w, n }, line) => ({ path: at + (line ? "#v" + line : ""), rows: L.slice(0, 120).flatMap((l) => [esc(sadr(l)), esc(ajuz(l))]).filter(Boolean), by: esc(poet || w.title), text: L.map((l) => `${sadr(l)} … ${ajuz(l)}`).join("\n") + `\n${cite}${line ? "، البيت " + num(line) : ""}. ضاد، dhadproject.org`, data: { text: L.slice(0, 120).map((l) => [sadr(l), ajuz(l)]), poet, work: w.title, poem: n, ...(line ? { line } : {}), ...(d.meter_ar ? { meter: d.meter_ar } : {}), url: HOST + at } });
const DIFF = { same: "بلفظ الديوان", order: "بترتيب آخر", spelling: "بخلاف في الرسم", dots: "بخلاف في النقط", letters: "بخلاف في حرف", word: "بكلمة أخرى", missing: "وتنقصه كلمة", added: "وفيه كلمة زائدة" };
function witnesses(C, d, L) {
  const by = new Map(); for (const x of d.witnesses ?? []) by.set(x.line, [...(by.get(x.line) ?? []), x]); if (!by.size) return "";
  return part("من استشهد بأبياتها", [...by].map(([n, W]) => { const l = L.find((x) => x.n === n); return l ? `<div class="cv-v">${v2(sadr(l), ajuz(l))}<div>${W.map((x) => foldQ(linkQ(C, { quote: x.quote, source: { title: x.book, ref: x.part } }), esc([...(x.diff ?? []).map((k) => DIFF[k]).filter(Boolean), x.poet === "other" ? `وينسبه إلى ${x.said}` : ""].filter(Boolean).join("، ")))).join("")}</div></div>` : ""; }).join(""));
}
/** What stands behind one verse: its margin. */
function study(C, d, l, o) {
  const g = glosses(C, l), r = marks(l, "rhetoric").map((m) => { const q = (l.marks ?? []).find((x) => x.pair && x.label === m.label); return [`<span style="--c:${HUE[m.label]}" class="hue">${MARK[m.label]}</span>`, `«${esc(span(l, m))}»${q ? ` و«${esc(span(l, q))}»` : ""}`]; }), nm = marks(l, "names").map((m) => [esc(span(l, m)), MARK[m.label]]);
  const W = (d.witnesses ?? []).filter((x) => x.line === l.n), said = (o.sharh ?? []).filter((x) => x.line === l.n || x.verse === l.n);
  const wazn = l.sadr_feet ? `<div class="wz"><p>${esc(sadr(l))}</p><div class="wz-f">${ws(l.sadr_feet).map((x) => beat(x)).join("")}</div>${l.ajuz_feet ? `<p>${esc(ajuz(l))}</p><div class="wz-f">${ws(l.ajuz_feet).map((x) => beat(x)).join("")}</div>` : ""}</div>${KEY}${l.mudawwar ? '<p class="nt">بيت مدوَّر: تمتد كلمة من شطره الأول إلى الثاني.</p>' : ""}${d.meter_ar ? `<a class="lk" href="/meters#${encodeURIComponent(d.meter_ar)}">بحر ${esc(d.meter_ar)}</a>` : ""}` : l.unscannable ? `<p class="nt">لم يستقم وزنه كما ورد في الطبعة. ${esc(arabic(l.reason))}</p>` : "";
  return note({ t: `البيت ${num(l.n)}`, tabs: [
    ["m", "المعنى", (said.length ? said.map((x) => bq(linkQ(C, x))).join("") : "") + (g.length ? pairs(g) : "") + (nm.length ? `<h4>الأعلام</h4>${pairs(nm)}` : "") + rootsOf(l), "gloss"],
    ["z", "الوزن", wazn, "meter"],
    ["i", "الإعراب", l.irab?.length ? irabHalves(l) : "", "irab"],
    ["b", "البلاغة", r.length ? pairs(r) : "", "rhetoric"],
    ["s", "المصادر", sourcesOf(o.prints, [esc(o.w.title), "النص المعروض هنا"], d.found_sources) + (l.readings?.length ? `<h4>اختلاف الطبعات في هذا البيت</h4>${readingsOf(l)}` : "") + (W.length ? `<h4>من ذكره في كتابه</h4>${W.map((x) => bq(linkQ(C, { quote: x.quote, source: { title: x.book, ref: x.part } }))).join("")}` : "")],
  ], foot: `<div class="hsh-f">${copyBtn(`${sadr(l)}\n${ajuz(l)}\n${o.cite}، البيت ${num(l.n)}. ضاد، dhadproject.org`, "انسخ البيت بمصدره", "chip")}<a class="chip" href="${o.at}?use=1&l=${l.n}" data-sheet>طرق أخرى</a></div>` });
}
const KEY = '<p class="bt-k"><span class="bt"><i class="l"></i></span>صوت طويل<span class="bt"><i class="s"></i></span>صوت قصير</p>';
export { dot, copyBtn };
