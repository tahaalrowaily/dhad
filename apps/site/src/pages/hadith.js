// A collection of hadith, a chapter of it, and one narration: the words first, then the way they reached us.
// Nothing here is the site's own judgement: every word, and every grade, is the book's or a named partner's.
import { HOST, HUE, I, N, bare, beside, copyBtn, copied, count, crumbs, differing, esc, factsBox, lensKey, lenses, link, mk, more, num, pager, pairs, spanned, stands, url } from "../kit.js";
import { COL, colOf, died, first, href } from "../works.js";
import { bq, errBtn, leftBox, note, readCrumbs, readTrail, reading, sourceFact, takeSheet, useBtn } from "../parts.js";
import { api, enc, often } from "../data.js";
import { MARK, arabic, linkQ, linksOf, printsFor, refAt, rootName, sheetOr, sourcesOf, standsOn, workers } from "../texts.js";
import { doorHead } from "../doors.js";
import { sect, workPage } from "./work.js";

const R4 = ["رواية واحدة", "روايتان", "روايات", "رواية"], PER = 20;
/** The book's words without the marks of its digital file; the Quran between its brackets. */
/** A part with no words of its own: a heading the digital file kept as a hadith. */
const empty = (h) => !clean(h.matn) && !clean(h.comment);
export const clean = (t) => String(t ?? "").replace(/@QB@\s*/g, "﴿").replace(/\s*@QE@/g, "﴾").replace(/\{\s*/g, "﴿").replace(/\s*\}/g, "﴾").replace(/@\d+@|%~%|[%|~#<>]|\bms\d+|PageV\d+P\d+/g, " ").replace(/\s+/g, " ").trim();
const shown = (t) => esc(clean(t).replace(/^\d{4} (?=و?(?:حدث|أخبر))/, "")).replace(/﴿[^﴾]+﴾/g, (x) => `<q class="qa">${x}</q>`);
const title = (t) => clean(t).replace(/\s*[·•]\s*/g, " ").replace(/^[-\s]+/, "").trim(), cutTo = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t);
const no = (h) => `${h.n}${h.k > 1 ? "-" + h.k : ""}`, nAr = (n) => (n > 99999 ? num(String(n).match(/.{4}/g).sort().join(" و")) : num(n)), noAr = (h) => nAr(h.n) + (h.k > 1 ? `، الرواية ${num(h.k)}` : ""), idOf = (s) => s.split("/")[1];
/** The chain ends at the Prophet's own words: «سمعت رسول الله صلى الله عليه وسلم يقول». */
const PROPHET = /(?:رسول الله|النبي|نبي الله) صلي الله عليه وسلم(?: انه)?(?: (?:قال|يقول|قال قال))?$/;
const said = (h) => PROPHET.test(bare(h.isnad));

/* ---------- a collection ---------- */
async function chaptersOf(env, col) {
  const L = (await often(env, "/api/hadith?col=" + col, 6 * 3600e3))?.chapters ?? [], G = [];
  for (const c of L) { const g = G.at(-1); if (g && (g.book === c.book || (!c.book && !g.book))) { g.chapters.push(c); g.count += c.count; } else G.push({ book: c.book, chapters: [c], count: c.count }); }
  return G.map((g, i) => ({ ...g, i: i + 1, title: title(g.book) || (g.chapters.length === 1 && title(g.chapters[0].chapter)) || "أول الكتاب" }));
}
const groupHref = (col, g) => (g.chapters.length === 1 ? `/hadith/${col}/c${g.chapters[0].ch}` : `/hadith/${col}/b${g.i}`);
const rows = (L) => `<div class="pls hl">${L.map(([t, h, n]) => `<a class="pl" href="${h}"><b>${esc(t)}</b><i>${count(n, ...R4)}</i></a>`).join("")}</div>`;
const goForm = (col) => `<form class="wdf jm" action="/hadith/${col}"><input inputmode="numeric" name="n" aria-label="رقم الحديث" autocomplete="off" placeholder="رقم الحديث"><button class="btn pri">افتحه</button></form>`;
export async function collection(c, w) {
  const { env, C, q } = c, col = colOf(w), n = String(q.n ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  if (/^\d{1,5}(-\d{1,2})?$/.test(n)) return Response.redirect(`${new URL(c.request.url).origin}/hadith/${col}/${n}`, 302);
  const G = await chaptersOf(env, col), per = 60, p = Math.min(Math.max(1, Math.ceil(G.length / per)), Math.max(1, +q.page || 1));
  const list = sect(col === "ahmad" ? "المسانيد" : "الكتب", `${goForm(col)}${rows(G.slice((p - 1) * per, p * per).map((g) => [g.title, groupHref(col, g), g.count]))}${pager(G.length, per, p, (x) => url(href(w), { page: x > 1 ? x : "" }) + "#kutub")}`, { id: "kutub", n: count(G.length, "كتاب واحد", "كتابان", "كتب", "كتاباً", "كتاب") });
  const o = workPage(C, w, { act: `<a class="btn pri go" data-go="${href(w)}" href="${G[0] ? groupHref(col, G[0]) : href(w)}">اقرأ</a>`, list });
  return { ...o, robots: p > 1 ? "noindex,follow" : "", desc: `${COL[col]}، ${first(w.author)}: ${count(w.size, ...R4)} بنصها من الطبعة، وكل رواية بسندها ورواتها وشرحها ومواضعها في الكتب الأخرى.` };
}
export async function group(c, w, i) {
  const { env, C, q } = c, col = colOf(w), G = await chaptersOf(env, col), g = G[i - 1]; if (!g) return null;
  if (g.chapters.length === 1) return new Response(null, { status: 301, headers: { location: groupHref(col, g), "cache-control": "public, max-age=3600" } });
  const at = `/hadith/${col}/b${i}`, per = 80, p = Math.min(Math.ceil(g.chapters.length / per), Math.max(1, +q.page || 1)), side = (x) => (x ? [groupHref(col, x), esc(x.title)] : null);
  return { view: "kind", path: at, title: `${g.title}، ${COL[col]}`, robots: p > 1 ? "noindex,follow" : "", ttl: 6 * 3600, trail: readTrail("hadith", [[COL[col], href(w)], [g.title]]), desc: `${g.title} من ${COL[col]}: ${count(g.chapters.length, "باب", "بابان", "أبواب", "باباً")} فيها ${count(g.count, ...R4)}.`,
    body: `${doorHead("hadith", { cls: "sm", crumbs: crumbs([...readCrumbs("hadith"), [COL[col], href(w)], [esc(cutTo(g.title, 44))]]), title: esc(g.title), say: `${count(g.chapters.length, "باب واحد", "بابان", "أبواب", "باباً")}، ${count(g.count, ...R4)}` })}<div class="wrap sec">${rows(g.chapters.slice((p - 1) * per, p * per).map((x) => [title(x.chapter) || g.title, `/hadith/${col}/c${x.ch}`, x.count]))}${pager(g.chapters.length, per, p, (x) => url(at, { page: x > 1 ? x : "" }))}${beside(side(G[i - 2]), side(G[i]), "كتب الحديث")}</div>` };
}
/** The narrations of a chapter, each whole, as the book has them. */
export async function chapter(c, w, ch) {
  const { env, C, q } = c, col = colOf(w), G = await chaptersOf(env, col), g = G.find((x) => x.chapters.some((y) => y.ch === ch)), k = g?.chapters.find((x) => x.ch === ch); if (!k) return null;
  const at = `/hadith/${col}/c${ch}`, all = G.flatMap((x) => x.chapters), i = all.indexOf(k), p = Math.min(Math.ceil(k.count / PER), Math.max(1, +q.page || 1)), from = k.first + (p - 1) * PER, d = await api(env, `/api/hadith?col=${col}&from=${from}&to=${Math.min(k.last, from + PER - 1)}`);
  const t = title(k.chapter) || g.title, up = title(g.book), side = (x) => (x ? [`/hadith/${col}/c${x.ch}`, esc(title(x.chapter) || title(x.book) || "أول الكتاب")] : null);
  return { view: "read", path: at, card: { t, b: COL[col] }, title: `${cutTo(t, 90)}، ${COL[col]}`, robots: p > 1 ? "noindex,follow" : "", ttl: 6 * 3600, trail: readTrail("hadith", [[COL[col], href(w)], ...(up && up !== t ? [[up, groupHref(col, g)]] : []), [cutTo(t, 60)]]), desc: `${cutTo(t, 120)}، من ${up ? up + " في " : ""}${COL[col]}: ${count(k.count, ...R4)} بأسانيدها.`,
    body: reading({ type: "hadith", crumbs: crumbs([...readCrumbs("hadith"), [COL[col], href(w)], up && up !== t ? [esc(up), groupHref(col, g)] : 0]), title: esc(t), sub: COL[col], src: stands(1, "النص من طبعته كما هو"), head: [["الروايات", N(k.count)]],
      rd: `<div class="hd hds">${(d?.hadiths ?? []).filter((h) => !empty(h)).map((h) => `<section id="h${no(h)}"><p class="nar">${shown(h.isnad)} <strong>${said(h) ? "«" : ""}${shown(h.matn)}${said(h) ? "»" : ""}</strong></p>${h.comment ? `<p class="nt hc">${shown(h.comment)}</p>` : ""}<p class="hl-f"><a class="more" href="/hadith/${h.id}">${num(h.n)}${h.k > 1 ? "، " + num(h.k) : ""}${I.go}</a><span>${[h.explained ? "مشروح" : "", h.links ? `في ${count(h.links, "موضع آخر", "موضعين آخرين", "مواضع أخرى", "موضعاً آخر")}` : ""].filter(Boolean).join("، ")}</span></p></section>`).join("")}</div>${pager(k.count, PER, p, (x) => url(at, { page: x > 1 ? x : "" }))}`,
      next: beside(side(all[i - 1]), side(all[i + 1]), "الأبواب"), facts: "" }) };
}

/* ---------- narrators as a chain shows them ---------- */
export const TABAQA = ["", "الأولى، الصحابة", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
const LATEST = [0, 120, 120, 140, 145, 170, 180, 200, 215, 245, 265, 285, 320];
/** A year the program read from the entry, only where it fits the man's generation: the entry often gives the tens without the hundreds. */
export const deathOf = (m) => (m?.death && m.tabaqa && m.death <= LATEST[m.tabaqa] ? m.death : 0);
const STOP = /^(?:ثقة|صدوق|مقبول|مجهول|ضعيف|متروك|مستور|لين|صحابي|صحابية|ثبت|حافظ|إمام|الإمام|الحافظ|الفقيه|كذاب|منكر|ليس|لا|قيل|يقال|ويقال|وقيل|أحد|أمير|ولد|مات|من|له|رمي|كان|وكان|بفتح|بضم|بكسر|بمعجمة|بمهملة|بالفتح|بالضم|بالتصغير|مصغر|تقدم|هو|يأتي|صاحب|المعروف|مشهور|نزيل|مختلف|ثم|أصله|بعد|وقد|لقبه|وثقه|واه|معروف|شيخ|مخضرم|الصحابي|باسم|آخر|خلطه|يقبل|نسبه|يحتمل|بال(?:معجمة|مهملة|جيم|حاء|خاء|دال|ذال|راء|زاي|سين|شين|صاد|ضاد|طاء|عين|غين|فاء|قاف|كاف|لام|ميم|نون|هاء|واو|ياء|موحدة|مثناة|مثلثة|تحتانية|فوقانية|تخفيف|تشديد|تكبير))$/, HANGS = /(?:\s+(?:بن|ابن|أبو|أبي|بنت|أم|من|عن|في|و|عبد|مولى|إلى|على|ابنة))+$/;
/** The man's name at the head of his entry, before what is said of him. */
export function manName(text) { const w = String(text ?? "").replace(/\s+/g, " ").trim().split(" "), i = w.findIndex((x, j) => j > 1 && STOP.test(x)); return (i < 0 ? w.slice(0, 12) : w.slice(0, Math.min(i, 14))).join(" ").replace(/[،\s]+و?$/, "").replace(HANGS, ""); }
const VERB = /(حدثنا|ثنا|حدثني|أخبرنا|أنا|أخبرني|أنبأنا|نا|سمعت|سمع|عن)(?=\s|$)/g;
const took = (chain, j) => { const s = chain.text.slice(j ? chain.men[j - 1].end : 0, chain.men[j].start); return (s.match(VERB) ?? []).at(-1) ?? ""; };
const idMan = (who) => "/narrators/" + Number(String(who).split("/").pop());
/** The men it came through, from the first who heard it to the author of the book: the gap between two is the years between their deaths. */
function sanadList(chain, w, prophet) {
  const M = chain.men, many = /(^|\s)ح(\s|$)/.test(chain.text), who = (j) => (j ? M[j - 1].text.split(" ").slice(0, 3).join(" ").replace(/ بن$/, "") : first(w.author)), own = colOf(w) !== "ahmad"; let last = 0;
  const gap = (y) => { const d = y && last ? y - last : 0; if (y) last = y; return d > 0 ? Math.min(72, 10 + Math.round(d * 0.9)) : 12; };
  const man = (m, r) => { const l = m.links?.[0], j = M.length - 1 - r, y = l ? deathOf(l) : 0, v = many ? "" : took(chain, j), in_ = `<i aria-hidden="true"></i><span><b>${esc(m.text)}</b><small>${l ? [TABAQA[l.tabaqa] ? "الطبقة " + TABAQA[l.tabaqa].split("،")[0] : "", y ? `ت ${num(y)}\u00a0هـ` : ""].filter(Boolean).join("، ") : ""}</small></span><em>${v && (j || own) ? `قال ${esc(who(j))}: «${v}»` : ""}</em>`; return `<li style="--y:${many ? 6 : gap(y)}"${l ? " data-u" : ""}>${l ? `<a href="${idMan(l.who)}" data-note="t">${in_}</a>` : `<span>${in_}</span>`}</li>`; };
  return `<section class="snd" id="sanad"><h2>كيف وصل إلينا</h2><p class="nt">${many ? "له أكثر من طريق، ورواته هنا على ترتيبهم في النص." : "كل رجل سمعه ممن فوقه. والمسافة بين اسمين بقدر ما بين وفاتيهما."}</p><ol>${prophet && !many ? '<li class="pbuh"><span><i aria-hidden="true"></i><span><b>النبي ﷺ</b></span></span></li>' : ""}${(many ? M : [...M].reverse()).map((m, r) => man(m, many ? M.length - 1 - r : r)).join("")}${own && !many ? `<li class="imam" style="--y:${gap(w.died)}"><span><i aria-hidden="true"></i><span><b>${esc(first(w.author))}</b><small>${died(w)}، وهذا كتابه</small></span></span></li>` : ""}</ol></section>`;
}
/** The chain in the book's own words, each man linked to his entry. */
const narration = (h, chain) => { const t = h.isnad; let at = 0, o = ""; if (chain?.men?.length && chain.text === t.slice(0, chain.text.length)) for (const m of chain.men) { const l = m.links?.[0]; o += shown(t.slice(at, m.start)) + (t[m.start - 1] === " " ? " " : "") + (l ? `<a href="${idMan(l.who)}" data-note="t">${esc(t.slice(m.start, m.end))}</a>` : esc(t.slice(m.start, m.end))) + (t[m.end] === " " ? " " : ""); at = m.end; } return o + shown(t.slice(at)); };

/* ---------- one narration ---------- */
export async function hadith(c, w, id) {
  const { env, C, q } = c, col = colOf(w), h = await api(env, "/api/hadith?id=" + enc(`${col}/${id}`)); if (!h?.id) return null;
  // A book's heading kept in the file as a part with no words of its own («كتاب الطهارة»): its hadith is the next part.
  const near = await often(env, `/api/hadith?col=${col}&from=${Math.max(1, h.pos - 3)}&to=${h.pos + 3}`, 600e3), L = (near?.hadiths ?? []).filter((y) => y.id === h.id || !empty(y));
  if (empty(h)) { const y = L.slice(L.findIndex((z) => z.id === h.id) + 1)[0]; return y ? Response.redirect(`${new URL(c.request.url).origin}/hadith/${y.id}${q.v ? "?v=" + encodeURIComponent(q.v) : ""}`, 301) : null; }
  const at = `/hadith/${h.id}`, name = COL[col], X = h.explained ?? [], x = X[0], matn = clean(h.matn), take = { path: at, rows: [shown(h.matn)], by: `${name}، ${noAr(h)}`, text: `${said(h) ? "قال رسول الله صلى الله عليه وسلم: " : ""}«${matn}» ${first(w.author)}، ${name}، الحديث ${noAr(h)}`, data: { text: matn, isnad: clean(h.isnad), book: name, n: h.n, ...(h.k > 1 ? { part: h.k } : {}), url: HOST + at } };
  const back = [...readCrumbs("hadith"), [name, href(w)]], G = await chaptersOf(env, col), g = G.find((y) => y.chapters.some((z) => z.ch === h.ch)), label = `الحديث ${noAr(h)}`;
  if (q.use) return sheetOr(c, takeSheet(take), { path: at, title: `استخدم ${label} من ${name}`, crumbs: [...back, [label, at]] });
  const W = h.work ?? {}, XW = X.find((y) => (y.words_meanings ?? []).length), words = [...new Map([...X.flatMap((y) => (y.words_meanings ?? []).map((m) => [String(m.word ?? "").trim().replace(/:$/, ""), String(m.meaning ?? "").trim()])).filter((y) => y[0] && y[1]).map(([a, b]) => [bare(a), [esc(a), esc(b)]]), ...(W.gloss?.list ?? []).map((y) => [bare(y.word), [esc(y.word), esc(arabic(y.explain)) + (refAt(C, y.entry) ? ` <a class="lk" href="${refAt(C, y.entry)}">مادة «${esc(rootName(y.root))}»</a>` : "")]])]).values()].filter((y) => y[1]);
  const style = (W.rhetoric?.marks ?? []).filter((m) => MARK[m.label]).map((m) => [MARK[m.label], `«${esc(m.text)}»`]), nm = (W.names?.marks ?? []).filter((m) => MARK[m.label]).map((m) => [esc(m.text), MARK[m.label]]);
  const roots = (W.lemma?.roots ?? []).map((y) => [esc(y.word), `<a class="lk" href="/word/${encodeURIComponent(y.root)}">${esc(rootName(y.root))}</a>`]);
  const key = `hadith/${h.id}`, [differ, nihaya, sharh, takhrij, prints] = await Promise.all([linksOf(env, "difev", key), linksOf(env, "nihaya", key), linksOf(env, "sharh", key), linksOf(env, "takhrij", h.id), printsFor(env, "hadith", col, key)]), P = prints.rows.length ? prints : await printsFor(env, "hadith", col, h.id);
  const long = matn.length > 420;
  // The words, and on them what volunteers found: the hard words, the figures of speech, the names, his own words ﷺ. Each kind is a lens over the text; what explains it stands in the margin.
  const T = String(W.text || clean(h.matn)), ok = (k) => (W[k]?.marks ?? []).filter((m) => m.end > m.start && m.end <= T.length), toks = [...T.matchAll(/\S+/g)];
  const GL = (W.gloss?.list ?? []).map((g) => ({ ...g, at: toks[g.i] })).filter((g) => g.at && g.explain), RH = ok("rhetoric").filter((m) => MARK[m.label]), NM = ok("names").filter((m) => MARK[m.label]), SD = ok("said");
  const marksOn = [...SD.map((m) => [m.start, m.end, mk("s", "كلام النبي ﷺ")]), ...RH.map((m) => [m.start, m.end, mk("r", MARK[m.label], HUE[m.label])]), ...NM.map((m) => [m.start, m.end, mk("n", MARK[m.label], HUE[m.label])]), ...GL.map((g) => [g.at.index, g.at.index + g.at[0].length, mk("g", arabic(g.explain))])];
  const LZ = [["", "النص"], ...(GL.length ? [["g", "الكلمات"]] : []), ...(RH.length ? [["r", "البلاغة"]] : []), ...(NM.length ? [["n", "الأعلام"]] : []), ...(SD.length ? [["s", "كلامه ﷺ"]] : [])];
  const M = h.chain?.men ?? [], hue = (m) => `<span class="hue" style="--c:${HUE[m.label]}">${MARK[m.label]}</span>`;
  const margin = note({ t: "نص الحديث", on: { books: "o", words: "w", prints: "s" }[q.v], tabs: [
    ["m", "الشرح", X.map((y, i) => `<div class="hd-x">${i ? `<h3>${esc(y.title)}</h3>` : ""}${String(y.explanation ?? "").split(/\n+/).filter(Boolean).map((s) => `<p>${esc(s)}</p>`).join("")}${(y.hints ?? []).length ? `<h4>من فوائده</h4><ul>${y.hints.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}<p class="st-src">من ${link(y.url, "موسوعة الأحاديث النبوية")}${copied(y.fetched)}</p></div>`).join("") + (sharh.length ? `${X.length ? "<h4>في كتب الشروح</h4>" : ""}${sharh.map((l) => bq(linkQ(C, l))).join("")}` : "")],
    ["w", "الكلمات", (words.length ? pairs(words) + (XW ? `<p class="st-src">معاني الكلمات من ${link(XW.url, "موسوعة الأحاديث النبوية")}${copied(XW.fetched)}</p>` : "") : "") + (nihaya.length ? `<h4>في كتب غريب الحديث</h4>${nihaya.map((l) => bq(linkQ(C, l))).join("")}` : "") + (roots.length ? `<h4>جذور كلماته</h4>${pairs(roots)}` : "") + (NM.length ? `<h4>الأعلام</h4>${pairs([...new Map(NM.map((m) => [esc(T.slice(m.start, m.end)), MARK[m.label]]))])}` : ""), "gloss"],
    RH.length ? ["b", "البلاغة", pairs(RH.map((m) => [hue(m), `«${esc(T.slice(m.start, m.end))}»`]))] : 0,
    ["o", "في كتب أخرى", `${(h.links ?? []).length ? `<p class="nt">ما اختلف عن لفظ ${name} <em class="df">مميَّز هكذا</em></p><div class="wrd">${h.links.map((l) => `<div><p>${differing(clean(h.matn), clean(l.matn))}</p><span><b><a href="/hadith/${esc(l.id)}">${COL[l.col] ?? ""}</a></b>${num(idOf(l.id))}</span></div>`).join("")}</div>` : ""}${takhrij.length ? `<h4>في كتب التخريج</h4>${takhrij.map((l) => bq(linkQ(C, l))).join("")}` : ""}`, "takhrij"],
    ["s", "المصادر", sourcesOf(P, [`${name}، ${esc(first(w.author))}`, "النص المعروض هنا"]) + (differ.length ? `<h4>حيث تختلف الطبعات</h4>${differ.map((l) => bq(linkQ(C, l))).join("")}` : "")],
  ], foot: `<div class="hsh-f">${copyBtn(take.text, "انسخ الحديث بمصدره", "chip")}<a class="chip" href="${at}?use=1" data-sheet>طرق أخرى</a></div>` });
  if (c.frag) return margin;
  const lists = `${RH.length ? `<div class="lzl lzl-r">${lensKey("r", RH.map((m) => [MARK[m.label], HUE[m.label]]))}</div>` : ""}${NM.length ? `<div class="lzl lzl-n">${lensKey("n", NM.map((m) => [MARK[m.label], HUE[m.label]]))}</div>` : ""}`;
  const rd = `<div class="hd">${lenses(LZ, q.v === "words" && GL.length ? "g" : "")}${lists}${h.isnad ? `<p class="nar">${narration(h, h.chain)}</p>` : ""}<div data-u><blockquote class="mat${long ? " sm" : ""}" data-arc>${said(h) ? "«" : ""}${spanned(T, marksOn)}${said(h) ? "»" : ""}</blockquote><a class="vh" href="${at}" data-note>شرح الحديث في الحاشية</a></div>${h.comment ? `<div class="hc"><p class="nt">${col === "bukhari" ? "وبعده في الكتاب" : "قال بعده صاحب الكتاب"}</p><p class="nar">${shown(h.comment)}</p></div>` : ""}${M.length ? sanadList(h.chain, w, said(h)) + (h.chain.owners < 3 ? `<p class="nt hd">عرّف بالرواة ${h.chain.owners === 1 ? "ذكاء واحد، وينتظرون قراءة ثانية" : "ذكاءان"}.</p>` : "") : ""}</div>`;
  const i = L.findIndex((y) => y.id === h.id), side = (y) => (y ? [`/hadith/${y.id}`, `الحديث ${noAr(y)}`] : null);
  const waits = [h.chain?.owners ? "" : "isnad", W.gloss?.owners ? "" : "gloss", W.rhetoric?.owners ? "" : "rhetoric", W.names?.owners ? "" : "names", W.lemma?.task && !W.lemma.owners ? "lemma" : "", W.said?.task && !W.said.owners ? "said" : ""].filter(Boolean), ch = title(h.chapter), bk = title(h.book);
  return {
    view: "read", path: at, card: { t: name, b: label }, title: `${cutTo(x?.title || matn, 80)}، ${name} ${h.n > 99999 ? nAr(h.n) : num(no(h))}`, ttl: 6 * 3600, trail: readTrail("hadith", [[name, href(w)], [label]]), desc: `${said(h) ? "قال رسول الله صلى الله عليه وسلم: " : ""}«${cutTo(matn, 190)}» ${name}، ${label}. السند والرواة والشرح.`,
    ld: { "@context": "https://schema.org", "@type": "Quotation", text: matn.slice(0, 4000), inLanguage: "ar", url: HOST + at, position: String(no(h)), isPartOf: { "@type": "Book", name, author: { "@type": "Person", name: first(w.author) }, url: HOST + href(w) } },
    body: reading({ type: "hadith", crumbs: crumbs([...back, [label]]), title: esc(x?.title && x.title.length <= 110 ? x.title : `${name}، ${label}`), sub: x?.title && x.title.length <= 110 ? `${name}، ${label}` : esc(ch || bk || ""), src: standsOn(P, "النص من طبعته كما هو"), act: useBtn(at + "?use=1", "استخدم الحديث"), lens: q.v === "words" && GL.length ? "g" : "", rd, note: margin,
      head: [bk ? ["الكتاب", `<a href="${g ? groupHref(col, g) : href(w)}">${esc(cutTo(bk, 40))}</a>`] : 0, M.length ? ["رواته", N(M.length)] : 0, (h.links ?? []).length ? ["في كتب أخرى", count(h.links.length, "موضع", "موضعان", "مواضع", "موضعاً")] : 0],
      next: beside(side(L[i - 1]), side(L[i + 1]), "الأحاديث"), credits: await workers(env, { "التعريف بالرواة": h.chain?.owners ? [h.chain.task] : [], "شرح الكلمات": W.gloss?.owners ? [W.gloss.task] : [], "البلاغة": W.rhetoric?.owners ? [W.rhetoric.task] : [], "الأعلام": W.names?.owners ? [W.names.task] : [], "جذور الكلمات": W.lemma?.owners ? [W.lemma.task] : [] }), left: leftBox(waits, "هذا الحديث"),
      facts: factsBox([["الكتاب", `<a href="${href(w)}">${name}</a>، ${esc(first(w.author))}`], bk && bk.length > 40 ? ["قسمه", `<a href="${g ? groupHref(col, g) : href(w)}">${esc(bk)}</a>`] : 0, ch ? ["الباب", `<a href="/hadith/${col}/c${h.ch}#h${no(h)}">${esc(ch)}</a>`] : 0, ["رقمه", noAr(h)], x?.attribution && x.attribution.length < 90 ? ["من رواه", `${esc(String(x.attribution).replace(/[.\s]+$/, ""))}، كما في ${link(x.url, "موسوعة الأحاديث النبوية")}`] : 0, sourceFact(h.source)]), cite: take.text, err: errBtn(at, `${name}، ${label}`) }),
  };
}

/* ---------- the narrators ---------- */
const CODES = { ع: "أصحاب الكتب الستة", 4: "أصحاب السنن الأربعة", خ: "البخاري", خت: "البخاري تعليقاً", بخ: "البخاري في «الأدب المفرد»", عخ: "البخاري في «خلق أفعال العباد»", ز: "البخاري في «جزء القراءة»", ي: "البخاري في «رفع اليدين»", م: "مسلم", مق: "مسلم في مقدمة صحيحه", د: "أبو داود", مد: "أبو داود في «المراسيل»", صد: "أبو داود في «فضائل الأنصار»", خد: "أبو داود في «الناسخ»", قد: "أبو داود في «القدر»", ف: "أبو داود في «التفرد»", ل: "أبو داود في «المسائل»", كد: "أبو داود في «مسند مالك»", ت: "الترمذي", تم: "الترمذي في «الشمائل»", س: "النسائي", عس: "النسائي في «مسند علي»", كن: "النسائي في «مسند مالك»", ق: "ابن ماجه", فق: "ابن ماجه في «التفسير»" };
const pad = (n) => String(n).padStart(4, "0");
/** Ibn Hajar's twelve ranks, as he sets them out at the head of «تقريب التهذيب». */
const LADDER = ["الصحابة", "أوثق الناس، ثقة ثقة، ثقة حافظ", "ثقة، متقن، ثبت، عدل", "صدوق، لا بأس به", "صدوق سيئ الحفظ، يهم، له أوهام، يخطئ", "مقبول، لين الحديث", "مستور، مجهول الحال", "ضعيف", "مجهول", "متروك، واهي الحديث، ساقط", "متهم بالكذب", "كذاب، وضّاع"];
/** His rank for a man, only where the word he used is one of the rank's own words; anything else stays unplaced. */
const rankOf = (g) => { const x = bare(g).replace(/\s+/g, " ").trim(); return /^(?:صحابي|صحابيه|له صحبه)$/.test(x) ? 1 : /^(?:ثقه ثقه|اوثق الناس|ثقه حافظ|ثقه ثبت|ثقه متقن|ثقه حجه|ثقه ثبت حافظ|ثقه حافظ ثبت)$/.test(x) ? 2 : /^(?:ثقه|متقن|ثبت|عدل)$/.test(x) ? 3 : /^(?:صدوق|لا باس به|ليس به باس)$/.test(x) ? 4 : /^صدوق (?:سيئ الحفظ|سيء الحفظ|يهم|له اوهام|يخطئ|ربما وهم|يخطئ كثيرا)$/.test(x) ? 5 : /^(?:مقبول|لين الحديث)$/.test(x) ? 6 : /^(?:مستور|مجهول الحال)$/.test(x) ? 7 : /^ضعيف$/.test(x) ? 8 : /^مجهول$/.test(x) ? 9 : /^(?:متروك|متروك الحديث|واهي الحديث|ساقط)$/.test(x) ? 10 : /^متهم بالكذب$/.test(x) ? 11 : /^(?:كذاب|وضاع)$/.test(x) ? 12 : 0; };
const ladder = (k) => { if (!k) return ""; const row = (t, i) => `<li${i + 1 === k ? ' class="on"' : ""}><span>${num(i + 1)}</span>${t}</li>`, near = LADDER.map(row).filter((_, i) => Math.abs(i + 1 - k) <= 1).join(""); return `<div class="lad"><ol start="${Math.max(1, k - 1)}">${near}</ol><details><summary>مراتب ابن حجر الاثنتا عشرة</summary><ol>${LADDER.map(row).join("")}</ol></details></div>`; };
/** The six books: lit where they narrate from him, dashed where only another book of the same author does. */
const SIX = [["خ", "البخاري", ["خت", "بخ", "عخ", "ز", "ي"]], ["م", "مسلم", ["مق"]], ["د", "أبو داود", ["مد", "صد", "خد", "قد", "ف", "ل", "كد"]], ["ت", "الترمذي", ["تم"]], ["س", "النسائي", ["عس", "كن"]], ["ق", "ابن ماجه", ["فق"]]];
const sixOf = (codes) => { const C_ = new Set(codes ?? []); if (!C_.size) return ""; return `<ul class="six" aria-label="روى له">${SIX.map(([k, name, other], i) => { const on = C_.has(k) || C_.has("ع") || (i > 1 && C_.has("4")), part = !on && other.find((o) => C_.has(o)); return `<li class="${on ? "on" : part ? "pt" : ""}"><b>${name}</b><small>${on ? "روى له" : part ? esc(CODES[part].replace(/^.*?(?=في «|تعليقاً)/, "")) : "لم يرو له"}</small></li>`; }).join("")}</ul>`; };
export async function narrators(c) {
  const { env, C, q } = c, s = String(q.q ?? "").trim().slice(0, 80), at = "/narrators", w = C.byId.get("bio/taqrib"), p = Math.max(1, +q.page || 1), d = s ? await api(env, "/api/narrators?q=" + encodeURIComponent(s)) : await often(env, `/api/texts?section=bio&page=${p}`, 6 * 3600e3);
  const L = s ? (d?.narrators ?? []).map((m) => [idMan(m.id), manName(m.name), [TABAQA[m.tabaqa] ? "الطبقة " + TABAQA[m.tabaqa].split("،")[0] : "", deathOf(m) ? `ت ${num(deathOf(m))}\u00a0هـ` : ""].filter(Boolean).join("، ")]) : (d?.items ?? []).map((m) => [idMan(m.id), manName(m.title), ""]);
  return { view: "kind", path: at, title: "رواة الحديث", robots: s || p > 1 ? "noindex,follow" : "", ttl: 6 * 3600, trail: [["ضاد", "/"], ["الناس والأماكن", "/authors"], ["الرواة"]], desc: `${N(w?.size)} راوياً من رواة الكتب الستة في «تقريب التهذيب» لابن حجر: الاسم والكنية والطبقة والوفاة وما قيل فيه.`,
    body: `${doorHead("people", { cls: "sm", crumbs: crumbs([["الناس والأماكن", "/authors"], ["الرواة"]]), title: "رواة الحديث", say: `${count(w?.size ?? 0, "راوٍ", "راويان", "رواة", "راوياً", "راوٍ")} من «تقريب التهذيب» لابن حجر، كما وصفهم.` })}<div class="wrap sec"><form class="wdf" action="${at}" data-trim><input type="search" name="q" aria-label="اسم الراوي" placeholder="اسم الراوي، مثل: نافع" value="${esc(s)}"><button class="btn pri">ابحث</button></form>${L.length ? `<div class="pls">${L.map(([h, t, x]) => `<a class="pl" href="${h}"><b>${esc(t)}</b>${x ? `<i>${x}</i>` : ""}</a>`).join("")}</div>` : `<p class="nt">لا راوي بهذا الاسم في الكتاب.</p>`}${s ? "" : pager(d?.total ?? 0, 50, p, (x) => url(at, { page: x > 1 ? x : "" }))}</div>` };
}
/** The men the chains link, then those al-Mizzi lists that two owners linked to the same entry (rijal), each once. */
const withMizzi = (L, RJ, role) => { const have = new Set(L.map((m) => m.who)); return [...L, ...RJ.filter((l) => l.role === role && !have.has(l.who) && have.add(l.who)).map((l) => ({ who: l.who, name: l.name }))]; };
export async function narrator(c, n) {
  const { env, C } = c, w = C.byId.get("bio/taqrib"), d = await api(env, "/api/text/bio/taqrib/" + pad(n)); if (!d?.task?.text) return null;
  const at = `/narrators/${n}`, t = d.task.text, name = manName(t), r = d.results?.[0]?.result ?? {}, R = d.reading ?? {}, books = (R.books ?? []).map((b) => CODES[b]).filter(Boolean), text = t.replace(/(?:\s+(?:ع|4|٤|[خمدتسقزيفل]|خت|بخ|عخ|مق|مد|صد|خد|قد|كد|تم|عس|كن|فق|تمييز))+$/, "");
  const RJ = (await linksOf(env, "rijal", "taqrib/" + pad(n))).filter((l) => l.owners >= 2), mz = RJ.length ? "من الأسانيد، ومن «تهذيب الكمال» للمزي" : "";
  const across = await linksOf(env, "across", "taqrib/" + pad(n)), wd = (d.wikidata ?? [])[0], T = withMizzi(d.chains?.teachers?.men ?? [], RJ, "teacher"), S = withMizzi(d.chains?.students?.men ?? [], RJ, "student"), men = (L) => `<div class="lks">${L.slice(0, 24).map((m) => `<a class="lk" href="${idMan(m.who)}">${esc(manName(m.name))}</a>`).join("")}</div>`, dth = deathOf(R), cite = `${name}، تقريب التهذيب، ابن حجر العسقلاني، رقم ${num(n)}`, side = (k) => (k > 0 && k <= (d.count || 8826) ? [`/narrators/${k}`, "رقم " + num(k)] : null);
  const F = [r.kunya ? ["الكنية", esc(r.kunya)] : 0, (r.nisbas ?? []).length ? ["النسب", r.nisbas.map(esc).join("، ")] : 0, TABAQA[R.tabaqa] ? ["الطبقة", TABAQA[R.tabaqa]] : 0, dth ? ["الوفاة", num(dth) + " هـ"] : 0, r.grade ? ["قال ابن حجر", esc(r.grade)] : 0].filter(Boolean);
  const place = `${r.grade ? `<p class="gr"><span>قال ابن حجر</span><b>${esc(r.grade)}</b></p>${ladder(rankOf(r.grade))}` : ""}`, own = F.filter((x) => !["قال ابن حجر", "الطبقة", "الوفاة"].includes(x[0])), books_ = across.length ? `<dl class="wd">${across.map((l) => { const q = linkQ(C, l); return `<div><dt>${q.h ? `<a class="lk" href="${esc(q.h)}">${esc(q.b)}</a>` : esc(q.b)}<small>${esc([q.a, q.d > 1 ? `ت ${num(q.d)}\u00a0هـ` : ""].filter(Boolean).join("، "))}</small></dt><dd>${esc(String(q.t).slice(0, 600))}</dd></div>`; }).join("")}</dl>` : "";
  // In the margin of a hadith: who he is, whom he heard, and what the other books say of him.
  const margin = (whole) => note({ t: whole ? "ما قيل عنه" : esc(name), tabs: [
    whole ? 0 : ["t", "ترجمته", `${place}<p class="tq">${shown(text)}</p>${own.length ? pairs(own) : ""}<p class="src">تقريب التهذيب، ابن حجر العسقلاني</p>`],
    ["b", "في كتب التراجم", books_, "across"],
    ["r", "شيوخه وتلاميذه", `${T.length ? `<h4>روى عن</h4>${men(T)}` : ""}${S.length ? `<h4>روى عنه</h4>${men(S)}` : ""}${mz ? `<p class="src">${mz}</p>` : ""}`, "rijal"],
  ], foot: whole ? "" : `<div class="hsh-f"><a class="chip" href="${at}">صفحته كاملة</a></div>` });
  if (c.frag) return margin(false);
  return { view: "read", path: at, title: `${name}، من رواة الحديث`, ttl: 6 * 3600, trail: [["ضاد", "/"], ["الناس والأماكن", "/authors"], ["الرواة", "/narrators"], [name]], desc: `${clean(t).slice(0, 260)}. تقريب التهذيب، ابن حجر.`, ld: { "@context": "https://schema.org", "@type": "Person", name, description: clean(text), url: HOST + at, ...(wd?.item ? { sameAs: "https://www.wikidata.org/wiki/" + wd.item } : {}) },
    body: reading({ type: "narrators", crumbs: crumbs([["الناس والأماكن", "/authors"], ["الرواة", "/narrators"], ["رقم " + num(n)]]), title: esc(name), sub: "من رواة الحديث", src: stands(1, "النص من «تقريب التهذيب» كما هو"), head: [TABAQA[R.tabaqa] ? ["الطبقة", TABAQA[R.tabaqa]] : 0, dth ? ["الوفاة", num(dth) + " هـ"] : 0], note: margin(true),
      rd: `<div class="hd">${place}${TABAQA[R.tabaqa] ? `<div class="tqs" role="img" aria-label="الطبقة ${TABAQA[R.tabaqa]} من اثنتي عشرة">${TABAQA.slice(1).map((_, i) => `<i${i + 1 === R.tabaqa ? ' class="on"' : ""}></i>`).join("")}</div><p class="tqs-l"><span>الصحابة</span><span>${["الطبقة " + TABAQA[R.tabaqa].split("،")[0], dth ? `ت ${num(dth)}\u00a0هـ` : ""].filter(Boolean).join("، ")}</span><span>الطبقة الثانية عشرة</span></p>` : ""}${sixOf(R.books)}<blockquote class="tq">${shown(text)}</blockquote>${own.length ? pairs(own) : ""}</div>`,
      next: beside(side(n - 1), side(n + 1), "الرواة"), credits: await workers(env, { "ترجمته": d.results?.length ? [d.id] : [] }), left: leftBox([d.results?.length ? "" : "bio", across.length ? "" : "across"].filter(Boolean), "هذا الراوي"), facts: factsBox([["الكتاب", `<a href="/narrators">تقريب التهذيب</a>، ورقمه فيه ${num(n)}`], wd?.item ? ["ويكي بيانات", link("https://www.wikidata.org/wiki/" + wd.item, wd.item)] : 0, sourceFact(d.task.source)]), cite, err: errBtn(at, cite) }) };
}

