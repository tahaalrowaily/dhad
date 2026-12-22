// A sura and an ayah. The text is Tanzil's, letter for letter; what explains it stands under it and never inside it.
import { CASE, CASE_KEY, HOST, I, beside, copied, copyBtn, count, crumbs, esc, link, margin, more, num, pager, pairs, part, rootChips, seg, stands, url, wordRow } from "../kit.js";
import { asset, keep } from "../works.js";
import { errBtn, leftBox, note, readCrumbs, readTrail, reading, takeSheet, useBtn } from "../parts.js";
import { api, maybe } from "../data.js";
import { MARK, arabic, linksOf, linkQ, printsFor, printsPart, refAt, rootName, sheetOr, sourcesOf, workers } from "../texts.js";
import { bq } from "../parts.js";

/** A pause mark stays on the line of its word. The letters and the marks are the source's own, untouched: only where a line may break changes. */
const held = (t) => esc(t).replace(/(\S+)( [\u06d6-\u06dc\u06de\u06e9]+)(?=\s|$)/g, '<span class="wq">$1$2</span>');
/** The same text, each word carrying the state its parsing gives it, for the colours the reader may turn on. Not a letter changes. */
const cased = (x) => { const W = x.t.split(" "); let k = 0; if (!x.irab.length || W.filter(lettered).length !== x.irab.length) return held(x.t); return held(x.t).replace(/[^\s<>]+(?![^<]*>)/g, (w) => { if (!lettered(w)) return w; const s = x.irab[k++]; const c = s ? CASE(s[1]) : "bn"; return c === "bn" ? w : `<span class="c-${c}">${w}</span>`; }); };
const PER = 40, TAF = ["من تفسير واحد", "من تفسيرين", "تفاسير", "تفسيراً"], AYAT = ["آية واحدة", "آيتان", "آيات", "آية"], MEANS = "arabic_seraj";
const ws = (s) => String(s).split(/\s+/).filter(Boolean), lettered = (w) => /[ء-يٱ]/.test(w);
/** The basmala the source joins to the first ayah is shown above it, as the mushaf has it. */
const BSM = { exec: (t) => { const m = /^(?:\S+\s+){4}/.exec(t); return m && m[0].replace(/[^ء-غف-يٱ ]/g, "").replace(/ٱ/g, "ا").trim().replace(/\s+/g, " ") === "بسم الله الرحمن الرحيم" ? m : null; } };
export function verseOf(sura, v) {
  const m = sura !== 1 && v.n === 1 ? BSM.exec(v.text) : null, t = m ? v.text.slice(m[0].length) : v.text, skip = m ? 4 : 0, words = ws(v.text), w = words.filter(lettered);
  // The parsing has one row for each word; the roots have one for each word, or one for each token with the pause marks.
  const irab = (v.irab ?? []).map((x, i) => [w[i] ?? "", x.slice(x.indexOf(": ") + 2)]).slice(skip), R = v.roots ?? [], roots = (R.length === w.length ? R : R.filter((_, i) => lettered(words[i] ?? ""))).map((r, i) => [w[i] ?? "", r?.r ? rootName(r.r) : ""]).slice(skip);
  return { ...v, t, basmala: m ? m[0].trim() : "", irab, roots };
}

/* ---------- the tafsirs ---------- */
const SHORT = { arabic_mokhtasar: "المختصر في التفسير", arabic_moyassar: "التفسير الميسر", arabic_nafahat: "النفحات المكية", arabic_yaseer: "بيان معاني القرآن", tabari: "الطبري", ibnkathir: "ابن كثير", baghawi: "البغوي", qurtubi: "القرطبي", ibnatiyya: "ابن عطية", zamakhshari: "الزمخشري", nasafi: "النسفي", jalalayn: "الجلالين", abussuud: "أبو السعود", shawkani: "الشوكاني", saadi: "السعدي", shinqiti: "الشنقيطي" };
const tafsirs = async (env) => (await keep(env, "/data/tafsir/index.json")).filter((t) => t.key !== MEANS && SHORT[t.key]);
const body = (t) => String(t).split(/\n+/).filter((s) => s.trim()).map((s) => `<p class="st-t${/^\(?[\d٠-٩]{1,3}\)\.?\s/.test(s.trim()) ? " fn" : ""}">${num(esc(s.trim())).replace(/﴿[^﴾]+﴾/g, (x) => `<q class="qa">${x}</q>`)}</p>`).join("");
const tfSource = (t, s) => `<p class="st-src">${esc(t.name)}${t.by ? "، " + esc(t.by) : ""}${t.died ? ` (ت ${esc(t.died)}\u00a0هـ)` : ""}، من ${/QuranEnc/.test(t.site ?? "") ? link(`${t.url}/${s}`, "موسوعة القرآن الكريم") + copied(t.fetched) : link("https://quranpedia.net", "الموسوعة القرآنية")}</p>`;
const file = (env, k, s) => asset(env, `/data/tafsir/${k}/${s}.json`).catch(() => null);
/** What one tafsir says of the ayat from..to: [{ from, to, text, cut }]. A piece on several ayat together is one row. */
async function tafsirRows(env, t, s, V, from, to, whole = false) {
  if (t.db) return V.filter((v) => v.n >= from && v.n <= to).map((v) => ({ from: v.n, to: v.n, text: (v.tafsir ?? []).find((x) => x.source === t.key)?.text ?? "", notes: (v.tafsir ?? []).find((x) => x.source === t.key)?.footnotes }));
  const f = await file(env, t.key, s), rows = (f?.verses ?? []).filter((x) => (x.text || x.head) && x.aya <= to && (x.to ?? x.aya) >= from).map((x) => ({ from: x.aya, to: x.to ?? x.aya, text: x.text || x.head, cut: !x.text, p: x.p, notes: x.footnotes }));
  if (whole) for (const r of rows) if (r.cut && r.p) { const full = (await file(env, t.key, `${s}-${r.p}`))?.verses.find((x) => x.aya === r.from); if (full?.text) { r.text = full.text; r.cut = false; } }
  return rows;
}
/** Every tafsir by its name, one touch away: a row to slide on a phone. */
const pickTafsir = (L, on, to, sheet = "") => `<nav class="yrs tfs" aria-label="التفاسير">${L.map((x) => `<a href="${esc(to(x.key))}" rel="nofollow" ${sheet ? `data-note="${sheet}"` : "data-keep"}${x.key === on ? ' aria-current="true"' : ""}>${SHORT[x.key]}</a>`).join("")}</nav>`;
/** The beginning of a long tafsir, cut between two words and never inside an ayah. */
/** «سبب النزول»: what al-Wahidi's Asbab al-Nuzul gives under this verse (tools/nuzul.ts), and the report two owners copied from it. */
async function nuzulHere(env, s, n) {
  const d = await keep(env, `/data/tafsir/wahidi/${s}.json`).catch(() => null), P = (d?.verses ?? []).filter((v) => v.aya <= n && n <= (v.to ?? v.aya));
  if (!P.length) return "";
  const L = (await Promise.all(P.map((p) => linksOf(env, "nuzul", `quran/s${String(s).padStart(3, "0")}a${String(p.aya).padStart(4, "0")}`)))).flat().filter((l) => l.owners >= 2 && l.quote);
  const said = L.length ? `<blockquote class="nz-q">${num(esc(L[0].quote))}</blockquote><p class="nz-by">الواحدي، أسباب النزول</p>` : "";
  const whole = P.map((p) => (p.whole ? `<p class="nt">كلامه هنا على السورة كلها.</p>` : p.to > p.aya ? `<p class="nt">كلامه هنا على الآيات من ${num(p.aya)} إلى ${num(p.to)}.</p>` : "") + body(p.text.replace(/^\(\s*[\d٠-٩]+\s*\)\s*-\s*/gm, ""))).join("");
  return `<section class="bs nz" id="nuzul"><h2>سبب النزول</h2>${said}<details class="nz-all"${said ? "" : " open"}><summary>${said ? "كلام الواحدي كاملاً" : "ما ذكره الواحدي"}</summary>${whole}</details></section>`;
}
const begin = (t, n = 900) => { if (t.length <= n * 1.25) return t; let s = t.slice(0, n).replace(/\s\S*$/, ""); const o = s.lastIndexOf("﴿"); if (o > s.lastIndexOf("﴾")) s = s.slice(0, o).trimEnd(); return s + "…"; };
const means = async (env, s) => { const f = await file(env, MEANS, s), by = f ? meansBy(f) : ""; return Object.assign(new Map((f?.verses ?? []).map((x) => [x.aya, String(x.text ?? "").split("\n").filter(Boolean).map((l) => { const k = l.indexOf(":"); return k < 0 ? null : [esc(l.slice(0, k).trim()), esc(l.slice(k + 1).trim())]; }).filter(Boolean)])), { by }); };
const meansBy = (f) => `<p class="st-src">معاني الكلمات من «السراج في بيان غريب القرآن»، من ${link(f.url, "موسوعة القرآن الكريم")}${copied(f.fetched)}</p>`;
const glosses = (C, v) => (v.glosses ?? []).map((g) => [esc(g.word), esc(arabic(g.explain)) + (refAt(C, g.entry) ? ` <a class="lk" href="${refAt(C, g.entry)}">مادة «${esc(rootName(g.root))}»</a>` : "")]).filter((x) => x[1]);
const names = (v) => (v.names ?? []).filter((m) => MARK[m.label]).map((m) => [esc(m.text), MARK[m.label]]);

/* ---------- a sura ---------- */
const mark = (s, n) => `<a class="ay-n" href="/quran/${s}/${n}" data-note aria-label="معنى الآية ${num(n)} وإعرابها"><span aria-hidden="true">${num(n)}</span></a>`;
const ayah = (s, v) => `<p class="q">${held(v.t)} ${mark(s, v.n)}</p>`;
async function load(env, s) { const d = await api(env, "/api/quran?sura=" + s); return d?.verses?.length ? { ...d, V: d.verses.map((v) => verseOf(s, v)) } : null; }
const openOf = (g, ks = ["irab", "gloss", "lemma", "names"]) => ks.filter((k) => g.some((x) => x[k]?.id && !x[k].owners));
export async function sura(c, s) {
  const { env, C, q } = c, name = C.suras[s - 1]?.[0]; if (!name) return null;
  const at = "/quran/" + s, title = "سورة " + name, who = suraWorkers(env, s), d = await load(env, s); if (!d) return null;
  const { V } = d, n = V.length, cite = `القرآن الكريم، ${title}`;
  if (q.use) return sheetOr(c, takeSheet({ path: at, rows: V.slice(0, 80).map((v) => `﴿${esc(v.t)}﴾`), by: title, text: `${V.map((v) => `${v.t} ﴿${num(v.n)}﴾`).join(" ")}\n[${title}]`, data: { sura: s, name, text: V.slice(0, 80).map((v) => v.t), source: "tanzil.net", url: HOST + at } }), { path: at, title: "استخدم " + title, crumbs: [...readCrumbs("quran"), [title, at]] });
  const has = { irab: V.some((v) => v.irab.length) };
  const views = [["", "المصحف", at], ["tafsir", "التفسير", at + "?v=tafsir"], ...(has.irab ? [["irab", "الإعراب", at + "?v=irab"]] : []), ["words", "الكلمات", at + "?v=words"]], v = views.some((x) => x[0] === q.v) ? q.v : "";
  const last = Math.ceil(n / PER), p = Math.min(last, Math.max(1, +q.page || 1)), from = (p - 1) * PER + 1, to = Math.min(n, p * PER), here = V.slice(from - 1, to), L = await tafsirs(env), tf = L.find((t) => t.key === q.tf) ?? L[0], to_ = (o) => url(at, { v, tf: tf === L[0] ? "" : tf.key, ...o });
  const pages = v ? pager(n, PER, p, (x) => to_({ page: x > 1 ? x : "" })) : "", sect = (x, under) => `<section id="a${x.n}" data-u>${ayah(s, x)}${under}</section>`;
  const rd = {
    "": () => `<div class="mus">${V[0].basmala ? `<p class="bsm">${V[0].basmala}</p>` : ""}<p>${V.map((x) => `<span class="ay" id="a${x.n}" data-u>${cased(x)} ${mark(s, x.n)}</span>`).join(" ")}</p>${has.irab ? '<p class="key" hidden><span class="c-rf">رفع</span><span class="c-ns">نصب</span><span class="c-jr">جر</span><span class="c-jz">جزم</span></p>' : ""}</div>`,
    tafsir: async () => {
      const R = await tafsirRows(env, tf, s, V, from, to), seen = new Set(), out = [];
      for (const x of here) { if (seen.has(x.n)) continue; const r = R.filter((y) => y.from <= x.n && x.n <= y.to), end = r.length ? Math.max(x.n, ...r.map((y) => Math.min(y.to, to))) : x.n, g = here.filter((y) => y.n >= x.n && y.n <= end && !seen.has(y.n)); g.forEach((y) => seen.add(y.n)); const rows = R.filter((y) => g.some((z) => y.from <= z.n && z.n <= y.to)); out.push(`<section id="a${x.n}" data-u>${margin(g.map((y) => ayah(s, y)).join(""), rows.length ? rows.map((y) => body(y.text + (y.cut ? "…" : "")) + (y.cut ? more(`/quran/${s}/${y.from}?tf=${tf.key}#tafsir`, "كلامه كاملاً") : "")).join("") : '<p class="nt">لا كلام له على هذه الآية.</p>')}</section>`); }
      return `${pickTafsir(L, tf.key, (k) => url(at, { v: "tafsir", tf: k === L[0].key ? "" : k, page: p > 1 ? p : "" }))}<div class="qv">${out.join("")}${tfSource(tf, s)}</div>${pages}`;
    },
    words: async () => { const M = await means(env, s), nm = here.flatMap(names); return `<div class="qv">${here.map((x) => { const w = [...(M.get(x.n) ?? []), ...glosses(C, x)]; return sect(x, (w.length ? pairs(w) : "") + rootChips(x.roots)); }).join("")}${nm.length ? `<section class="nms"><h3>الأعلام</h3>${pairs([...new Map(nm)])}</section>` : ""}${M.by}</div>${pages}`; },
    irab: () => `<div class="qv qi">${CASE_KEY}${here.map((x) => sect(x, x.irab.length ? wordRow(x.irab) : '<p class="nt">إعرابها ينتظر متطوّعاً.</p>')).join("")}</div>${pages}`,
  }[v];
  const side = (k) => (C.suras[k - 1] ? [`/quran/${k}${v ? "?v=" + v : ""}`, "سورة " + C.suras[k - 1][0], k < s ? "السابقة" : "التالية"] : null), owners = await who, g = d.groups ?? [];
  return {
    view: "read", path: at, card: { t: title, b: "مكتوبة كاملة مع التفسير والإعراب" }, title: `${title} مكتوبة كاملة مع التفسير والإعراب`, robots: v && p > 1 ? "noindex,follow" : "", ttl: 3600, trail: readTrail("quran", [[title]]),
    desc: `${title} كاملة، ${count(n, ...AYAT)}، بنص مشروع تنزيل كما هو، ومع كل آية تفسيرها ومعاني كلماتها وإعرابها.`,
    ld: { "@context": "https://schema.org", "@type": "Chapter", name: title, position: s, inLanguage: "ar", url: HOST + at, isPartOf: { "@type": "Book", name: "القرآن الكريم", url: HOST + "/quran" }, isAccessibleForFree: true },
    body: reading({ type: "quran", crumbs: crumbs([...readCrumbs("quran"), [title]]), title, src: stands(1, "نص مشروع تنزيل كما هو"), act: useBtn(at + "?use=1"), tools: v || !has.irab ? "" : '<button type="button" class="chip" data-case aria-pressed="false">لوّن الإعراب</button>', views: seg(views, v), rd: await rd(), note: v ? "" : await marginOf(c, s, name, d, V[0], L),
      head: [["ترتيبها", num(s)], ["آياتها", num(n)]], next: beside(side(s - 1), side(s + 1), "السور"), credits: owners, left: leftBox(openOf(g), "هذه السورة"),
      cite, err: errBtn(at, title) }),
  };
}
const JOB = { irab: "الإعراب", gloss: "شرح الكلمات", lemma: "جذور الكلمات", names: "الأعلام" };
async function suraWorkers(env, s) {
  const by = (await maybe(env, `/api/history?sura=${s}&who=1`))?.by ?? {};
  return Object.keys(JOB).filter((k) => by[k]).map((k) => [JOB[k], by[k].map((x) => x.owner)]);
}

/* ---------- an ayah ---------- */
/** What the margin says of one ayah: its tafsir, the parsing of its words, their meanings, and the prints it was compared with. */
async function ayaNote(c, s, name, d, v, L, { M, by = "", gram, prints }) {
  const { env, C, q } = c, n = v.n, at = `/quran/${s}/${n}`, tf = L.find((t) => t.key === q.tf) ?? L[0], R = await tafsirRows(env, tf, s, d.V, n, n, true), long = R.some((r) => begin(r.text) !== r.text), words = [...M, ...glosses(C, v)];
  const irab = v.irab.length ? `<ul class="irl">${v.irab.map(([w, x]) => `<li class="c-${CASE(x)}"><b>${esc(w)}</b><span>${esc(x)}</span></li>`).join("")}</ul>` : "";
  return note({ t: `الآية ${num(n)}`, tabs: [
    ["t", "التفسير", pickTafsir(L, tf.key, (k) => url(at, { tf: k }), "t") + (R.length ? R.map((r) => (r.to > r.from ? `<p class="nt">كلامه هنا على الآيات من ${num(r.from)} إلى ${num(r.to)}.</p>` : "") + body(begin(r.text))).join("") : '<p class="nt">لا كلام له على هذه الآية.</p>') + (long ? more(`${at}${tf === L[0] ? "" : "?tf=" + tf.key}#tafsir`, "كلامه كاملاً") : "") + tfSource(tf, s)],
    ["i", "الإعراب", irab + (gram.length ? `<h4>في كتب الإعراب</h4>${gram.map((l) => bq(linkQ(C, l))).join("")}` : ""), "irab"],
    ["w", "الكلمات", (words.length ? pairs(words) + (M.length ? by : "") : "") + rootChips(v.roots) + (names(v).length ? `<h4>الأعلام</h4>${pairs(names(v))}` : ""), "gloss"],
    ["s", "المصاحف", sourcesOf(prints, ["مشروع تنزيل", "هو النص المعروض هنا، كما هو", true, "https://tanzil.net"])],
  ], foot: `<div class="hsh-f">${copyBtn(`﴿${v.t}﴾ [${name}: ${num(n)}]`, "انسخ الآية", "chip")}<a class="chip" href="${at}">صفحة الآية</a><a class="chip" href="${at}?use=1" data-sheet>طرق أخرى</a></div>` });
}
const marginOf = async (c, s, name, d, v, L) => { const [M, gram, prints] = await Promise.all([means(c.env, s), linksOf(c.env, "books", `quran/s${String(s).padStart(3, "0")}/v${String(v.n).padStart(3, "0")}`), printsFor(c.env, "quran", "", `quran/${s}/${v.n}`, { quran: true })]); return ayaNote(c, s, name, d, v, L, { M: M.get(v.n) ?? [], by: M.by, gram, prints }); };
export async function aya(c, s, n) {
  const { env, C, q } = c, name = C.suras[s - 1]?.[0], [d, gram] = name ? await Promise.all([load(env, s), linksOf(env, "books", `quran/s${String(s).padStart(3, "0")}/v${String(n).padStart(3, "0")}`)]) : [], v = d?.V[n - 1]; if (!v) return null;
  const title = `سورة ${name}، الآية ${num(n)}`, at = `/quran/${s}/${n}`, L = await tafsirs(env), MM = await means(env, s), M = MM.get(n) ?? [], g = (d.groups ?? []).filter((x) => x.first <= n && n <= x.last);
  const take = { path: at, rows: [`﴿${esc(v.t)}﴾`], by: `سورة ${name}، ${num(n)}`, text: `﴿${v.t}﴾ [${name}: ${num(n)}]`, data: { text: v.t, sura: s, ayah: n, source: "tanzil.net", url: HOST + at } };
  const words = [...M, ...glosses(C, v)], irab = wordRow(v.irab) + CASE_KEY, left = leftBox(openOf(g), "هذه الآية");
  if (c.frag && !q.use) return ayaNote(c, s, name, d, v, L, { M, by: MM.by, gram, prints: await printsFor(env, "quran", "", `quran/${s}/${n}`, { quran: true }) });
  if (q.use) return sheetOr(c, takeSheet(take), { path: at, title: "استخدم " + title, crumbs: [...readCrumbs("quran"), ["سورة " + name, "/quran/" + s], ["الآية " + num(n), at]] });
  const tf = L.find((t) => t.key === q.tf) ?? L[0], [R, prints, credits, NZ] = await Promise.all([tafsirRows(env, tf, s, d.V, n, n, true), printsFor(env, "quran", "", `quran/${s}/${n}`, { quran: true }), workers(env, Object.fromEntries(Object.keys(JOB).map((k) => [JOB[k], g.filter((x) => x[k]?.owners).map((x) => x[k].id)]))), nuzulHere(env, s, n)]), side = (k) => (d.V[k - 1] ? [`/quran/${s}/${k}${q.tf ? "?tf=" + tf.key : ""}`, `الآية ${num(k)}`, k < n ? "السابقة" : "التالية"] : null);
  const meaning = (v.tafsir ?? [])[0]?.text ?? "", short = v.t.length > 70 ? v.t.slice(0, 68).replace(/\s\S*$/, "") + "…" : v.t;
  return {
    view: "read", path: at, card: { t: "سورة " + name, b: `الآية ${num(n)}: التفسير والإعراب` }, title: `تفسير «${short}» ${name}: ${num(n)}`, ttl: 3600 * 6, trail: [["ضاد", "/"], ["القرآن الكريم", "/quran"], ["سورة " + name, "/quran/" + s], ["الآية " + num(n)]], desc: `﴿${short}﴾ سورة ${name}، الآية ${num(n)}. ${meaning}`,
    ld: { "@context": "https://schema.org", "@type": "Quotation", text: v.t, inLanguage: "ar", url: HOST + at, isPartOf: { "@type": "Chapter", name: "سورة " + name, url: `${HOST}/quran/${s}` } },
    body: reading({ type: "quran aya", crumbs: crumbs([...readCrumbs("quran"), ["سورة " + name, "/quran/" + s], ["الآية " + num(n)]]), title, sub: `<a class="lk" href="/quran/${s}#a${n}">اقرأها في سورتها</a>`, src: stands(1 + prints.agree, "نص مشروع تنزيل كما هو"), act: useBtn(at + "?use=1", "استخدم الآية"),
      rd: `<div class="mus one"><p>${held(v.t)}</p></div><div class="ibk">${NZ}<section class="bs" id="tafsir"><h2>التفسير<i>${count(L.length, ...TAF)}</i></h2>${pickTafsir(L, tf.key, (k) => url(at, { tf: k === L[0].key ? "" : k }))}${R.length ? R.map((r) => (r.to > r.from ? `<p class="nt">كلامه هنا على الآيات من ${num(r.from)} إلى ${num(r.to)}.</p>` : "") + body(r.text)).join("") : '<p class="nt">لا كلام له على هذه الآية.</p>'}${tfSource(tf, s)}</section>${words.length ? part("معاني الكلمات", pairs(words) + (M.length ? MM.by : "")) : ""}${v.irab.length ? part("الإعراب", irab + rootChips(v.roots)) : ""}${gram.length ? part("في كتب الإعراب", gram.map((l) => bq(linkQ(C, l))).join("")) : ""}${names(v).length ? part("الأعلام", pairs(names(v))) : ""}${printsPart(prints, "النص في مصادر أخرى")}</div>`,
      next: beside(side(n - 1), side(n + 1), "الآيات"), credits, left, cite: `${take.text}، نص مشروع تنزيل. ضاد، dhadproject.org`, err: errBtn(at, title) }),
  };
}
export { I, copyBtn };
