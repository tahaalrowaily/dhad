// The whole site in the approved design «السطر», as one self-contained page: node docs/redesign/site/build.mjs → out/dhad-site.html
// content/ (not in git) holds recorded answers of the live API of 2026-12-19, covers and two printed pages; the shared
// content (catalogue, fonts, one poem, one hadith) is read from ../directions/content.
import fs from "node:fs";
import path from "node:path";
import * as sample from "./sample.mjs";
import * as more from "./sample2.mjs";
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), old = path.join(here, "../directions/content"), pub = path.join(here, "../../../apps/site/public");
const rd = f => fs.readFileSync(f, "utf8"), O = f => JSON.parse(rd(path.join(old, f))), J = f => JSON.parse(rd(path.join(here, "content", f)));
const MIME = { jpg: "image/jpeg", png: "image/png", svg: "image/svg+xml", webp: "image/webp" };
const uri = (f, type) => `data:${type || MIME[f.split(".").pop()]};base64,` + fs.readFileSync(f).toString("base64");
const AR = s => String(s).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

/* ---------- what the reading pages hold ---------- */
const poem = O("poem.json"), h = O("h2.json"), prose = O("prose.json"), cat = O("cat.json"), words = O("words.json"), d = O("d.json");
const from = prose.text.indexOf("### | أهل خراسان"); let page = 35;
const paras = prose.text.slice(from).split(/\n(?=#)/).slice(1, 17).filter(p => !p.startsWith("### ||")).map(p => p.replace(/^#+\s*\|?/, "").replace(/\n~~/g, " ").replace(/«\d+»/g, "").replace(/\bms\d+\b/g, "").replace(/\s+/g, " ").replace(/ ([،؛.؟:])/g, "$1").trim())
  .map(p => p.split(/(PageV\d+P\d+)/).filter(x => x.trim()).map(x => { const m = x.match(/^PageV\d+P(\d+)$/); return m ? +m[1] + 1 : x.trim(); }));
// short suras that open in full. The basmala before the first ayah is set on its own line, as a mushaf sets it; no letter is changed.
const suras = {}, names = JSON.parse(rd(path.join(pub, "data/suras.json")));
for (const n of [1, 103, 106, 108, 110, 112, 113, 114]) suras[n] = J(`sura-${n}.json`).verses.map(v => {
  // a pause mark that stands alone is not a word: the recorded answers counted it as one, so each parsing is set beside its word again
  const ws = v.text.split(" ").filter(w => /[ء-يٱ]/.test(w)), irab = v.irab.map((x, i) => ws[i] + x.slice(x.indexOf(":"))), cut = n > 1 && v.n === 1; return { n: v.n, t: cut ? v.text.split(" ").slice(4).join(" ") : v.text, i: cut ? irab.slice(4) : irab, s: v.tafsir[0].text };
});
const basmala = J("sura-112.json").verses[0].text.split(" ").slice(0, 4).join(" ");
const alice = J("alice1.json"), shelf = J("shelf.json");
const coverOfShelf = id => { const f = path.join(here, "content/cov", id + ".jpg"); return fs.existsSync(f) ? uri(f) : ""; };

/* ---------- what the rest of the site says: recorded answers, made small ---------- */
const COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "الموطأ", ahmad: "مسند أحمد" };
const DIW = JSON.parse(rd(path.join(pub, "data/diwans.json"))), SCT = JSON.parse(rd(path.join(pub, "data/scans.json")));
const find = (m, b) => { for (const k in m) if (b.startsWith(k)) return m[k]; return ""; };
const taskName = id => { // the same names the live site gives its tasks (apps/site/public/tasks.js)
  const [k, b = "", i = "", n4 = ""] = id.split("/"), W = { irab: "إعراب", gloss: "شرح غريب", lemma: "جذور", names: "أعلام", meter: "تشكيل", purpose: "غرض", rhetoric: "بلاغة", isnad: "رواة", proverb: "شرح المثل", bio: "ترجمة الراوي", scan: "كتابة صفحة", spell: "كلمات المدقق الإملائي", dict: "تقسيم مادة", evidence: "شواهد مادة", morph: "صرف مادة", verse: "أبيات", citation: "اقتباسات" }[k] || k;
  const q = i.match(/^s0*(\d+)a0*(\d+)/); if (b === "quran" && q) return `${W} سورة ${names[q[1] - 1].name}، الآية ${AR(q[2])}`;
  if (b === "hadith") return `${W} ${COL[i] || ""}، ${AR(n4.split("-")[0])}`;
  const p = i.match(/^p0*(\d+)/); if (p) return `${W} قصيدة ${AR(p[1])} من ديوان ${find(DIW, b)}`;
  if (k === "scan") return `${W} ${AR(+(i.match(/\d+/) || [0])[0])} من ${SCT[b] || "كتاب مصوَّر"}`;
  if (k === "proverb" || k === "bio") return `${W} ${AR(parseInt(i))}`; return W;
};
const board = J("leaderboard.json").owners, people = board.map(o => { const x = J(`owner-${o.handle}.json`); return { h: o.handle, n: x.accepted, pts: x.points, rank: x.rank.name, ri: x.rank.i, step: x.rank.step, next: x.rank.next && { name: x.rank.next.name, gates: x.rank.next.gates.map(g => [g.label, g.ok]) }, days: x.stats.days, since: x.created_at.slice(0, 10), kinds: x.sections.map(s => [s.section, s.n]).sort((a, b) => b[1] - a[1]), recent: [...new Set((x.recent || []).map(r => taskName(r.task_id)))].slice(0, 6), badges: (x.mastery || []).filter(m => m.tier && m.tier !== "none").map(m => [m.title, m.tier, m.section]), av: uri(path.join(here, "content/av", o.handle + ".img"), o.handle === "root-secyrity" ? "image/jpeg" : "image/png") }; });
const stats = J("stats.json"), open = {}; for (const t of stats.tasks) if (t.status === "open" && t.section !== "quran") open[t.section] = t.n;
const q = J("quality.json"), sum = v => q.bySection.filter(x => x.verdict === v).reduce((a, x) => a + x.n, 0);
const had = J("hadbu.json"), kutub = new Map(); for (const c of had.chapters) { const b = c.book || "بدء الوحي"; kutub.set(b, (kutub.get(b) || 0) + c.count); }
const ix = JSON.parse(rd(path.join(pub, "data/indexes.json"))), src = JSON.parse(rd(path.join(pub, "data/scan-sources.json"))), libs = {}; for (const k in src) libs[src[k]] = (libs[src[k]] || 0) + 1;
const full = JSON.parse(rd(path.join(pub, "data/catalog.json"))).works, scans = full.filter(w => w.kind === "scan").length; libs["مكتبة الإسكندرية"] = scans - Object.keys(src).length;
const subj = {}, lang = {}; for (const s of shelf.shelves) { subj[s.subject] = (subj[s.subject] || 0) + s.books; lang[s.lang] = (lang[s.lang] || 0) + s.books; }
const cites = JSON.parse(rd(path.join(pub, "data/cites.json"))), BK = JSON.parse(rd(path.join(pub, "data/books.json")));
const L = (dir, f) => uri(path.join(pub, dir, f));
const SITE = {
  open, openAll: Object.values(open).reduce((a, n) => a + n, 0), day: stats.accepted_day, week: stats.contributors_week, quotes: stats.quotes,
  people, recent: J("recentok.json").recent.map(r => [r.owner, taskName(r.task_id), r.created_at.slice(11, 16)]),
  goals: J("targets.json").targets.map(t => [t.title, t.sub, t.worked, t.total, t.section]),
  thanks: J("thanks.json").kinds.map(k => [k.section, k.names.map(n => n.handle)]),
  ranks: J("ladder.json").ranks.map(r => [r.name, r.points, r.days || 0, r.opens]),
  ok: sum("ACCEPTED"), no: sum("REJECTED"), verses: 469305,
  diffs: J("slips.json").slips.filter(s => !s.ref.startsWith("edition") || ["dots"].includes(s.class)).map(s => [s.ref.split("/")[0], s.ref, s.class, s.before.trim().replace(/^.*\d+ - /, "").split(" ").slice(-7).join(" "), s.book_words, s.after.trim().split(" ").slice(0, 5).join(" "), s.ref_words]).filter((s, i, a) => a.findIndex(x => x[4] === s[4] && x[6] === s[6]) === i),
  dicts: J("dictionaries.json").dictionaries.map(x => [x.title, x.author, parseInt(x.id), x.tasks]),
  sabr: J("lookup.json").entries.map(e => [e.dictionary, e.text.replace(/%/g, "").replace(/\? ?[<>]?|[<>] ?\?/g, "").replace(/\s\|\s/g, " ").replace(/^\( ?صبر ?\) ?|^صبر ?: ?|^: |^ص ب ر /, "").replace(/ ([،؛.:])/g, "$1").replace(/\s+/g, " ").split(/ ?و?(?:قال الله|قال تعالى|قوله تعالى)| وفي حديث| وفي الحديث/)[0].trim()]).filter(e => !e[1].startsWith("جله")),
  hadith: full.filter(w => w.kind === "hadith").map(w => [w.title, w.author, w.died, w.size]), kutub: [...kutub].map(x => [x[0], x[1]]),
  tabaqat: ix.tabaqat, suras: names.map(s => [s.name, s.verses]), proverbs: J("texts.json").items.map(x => x.title.replace(/^- /, "").replace(/^(وقولهم|أقولهم) /, "")).filter(t => !/ضرط/.test(t)),
  shelf: shelf.books.map(b => [b.title_ar, b.author_ar, b.title, b.lang, b.subject, b.passages, coverOfShelf(b.id)]), shelfAll: Object.values(subj).reduce((a, n) => a + n, 0), subj: Object.entries(subj).sort((a, b) => b[1] - a[1]), lang: Object.entries(lang).sort((a, b) => b[1] - a[1]),
  libs: Object.entries(libs).sort((a, b) => b[1] - a[1]), scans,
  cites: Object.entries(cites).map(([k, v]) => [find(BK, k.split("/")[1]).split(" = ")[0].split(" (")[0].replace(/ ل(?:ل|أبو |أحمد |حمد |علاء |ابن ).*$/, ""), v[0], v[1]]).filter(x => x[0]).sort((a, b) => b[1] + b[2] - a[1] - a[2]).slice(0, 12),
  logo: { p: [["جمعية خدمة المحتوى الإسلامي باللغات", "https://islamiccontent.org", L("partners", "islamiccontent.png"), L("partners", "islamiccontent-dark.png")], ["دار الإسلام", "https://islamhouse.com", L("partners", "islamhouse.svg")], ["موسوعة الأحاديث النبوية", "https://hadeethenc.com", L("partners", "hadeethenc.webp")], ["موسوعة القرآن الكريم", "https://quranenc.com", L("partners", "quranenc.svg"), L("partners", "quranenc-dark.svg")]],
    s: [["مشروع تنزيل", "tanzil.svg", "1/1", 46], ["OpenITI", "openiti.png", "296/319", 44], ["أرشيف الإنترنت", "ia.svg", "600/583", 48], ["مكتبة الإسكندرية", "ba.svg", "836/361", 48], ["المجموعات العربية على الإنترنت، جامعة نيويورك", "nyu.png", "330/112", 32], ["مكتبة اللغات والحضارات بباريس", "bulac.svg", "300/79", 28], ["مكتبة جامعة بون", "ulb.png", "480/136", 32], ["ويكي بيانات", "wikidata.svg", "1052/744", 46]].map(x => [x[0], L("sources", x[1]), x[2], x[3]]) },
};
/* the finished layers: what sample.mjs holds, and beside it what the repository's own sources say */
const data = path.join(here, "../../../data"), PT = JSON.parse(rd(path.join(data, "heritage/proverb-tasks.json"))), PL = Array.isArray(PT) ? PT : PT.tasks || Object.values(PT)[0];
const told = x => { const t = typeof x === "string" ? PL.find(p => p.id.includes("/maydani/") && p.text.startsWith(x)) : 0, s = t ? t.text : x.map(n => PL.find(p => p.id === "proverb/maydani/" + String(n).padStart(4, "0")).text.replace(/^الباب .* واو (?=وافق)/, "")).join(" "); return s.replace(/(يضرب لما جاوز الحد) قال المؤرج.*$/, "$1").replace(/ فرق بين معد تحاب$/, "").replace(/ وقع القوم في سلى جمل$/, ""); };
const seraj = J("seraj.json"); seraj[106] = JSON.parse(rd(path.join(pub, "data/tafsir/arabic_seraj/106.json"))).verses.map(v => v.text.replace(/\r/g, ""));
const v6 = poem.lines[5]; Object.assign(v6, { sadr_v: sample.poem.verse6.sadr, sadr_feet: sample.poem.verse6.feet, readings: [{ note: "في الديوان المطبوع هنا شطر من بيت آخر: «فلم يبق إلا صارم أو ضبارم». وأثبتنا ما في شرحي الواحدي وابن الإفليلي." }] });
poem.lines.forEach((l, i) => { const n = (l.sadr_v + " " + l.ajuz_v).split(" ").length; if (n !== sample.poem.lines[i].i.length) throw new Error(`verse ${i + 1}: ${n} words, ${sample.poem.lines[i].i.length} parsings`); });
/* the second half of the finished layers: each quotation was cut from its book by quotes.mjs; here it is tied to the text it speaks of, and checked again */
const quotes = J("quotes.json"), bareW = s => String(s).replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\u0621-\u064a ]/g, " ").replace(/\s+/g, " ").trim(), must = (ok, say) => { if (!ok) throw new Error(say); };
const keys = o => typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(keys) : o && typeof o === "object" ? Object.values(o).flatMap(keys) : [];
for (const k of [keys(more.poem.cites.map(c => c[1].map(x => x[0]))), keys(more.poem.lost.map(x => x[3])), keys(more.quran.grammar), keys(Object.values(more.quran.cites).map(L => L.map(x => x[1]))), more.hadith.sharh, more.hadith.gharib, keys(more.hadith.quotes), more.prose.differ.quotes, more.prose.quoted, keys(Object.values(more.dict).map(x => x.first.map(f => f[1])))].flat()) must(quotes[k]?.t, "no quotation " + k);
more.poem.cites.forEach(([i, L]) => L.forEach((c, j) => { const [k, w] = c, have = new Set(bareW(quotes[k].t).split(" ")), miss = bareW(poem.lines[i].sadr_v + " " + poem.lines[i].ajuz_v).split(" ").filter(x => !have.has(x)); must(miss.length !== 1 || w, `verse ${i + 1} in ${quotes[k].b}: ${miss}`); L[j] = [k, w || "", miss.length ? 0 : 1]; }));
const dictRaw = {}; for (const e of d.entries) dictRaw["hbb" + e.dictionary] = bareW(e.text); for (const e of J("lookup.json").entries) dictRaw["sabr" + e.dictionary] = bareW(e.text);
for (const w in more.dict) { must(more.dict[w].words.length === sample.dict[w].senses.length, "senses of " + w); more.dict[w].words.flat().forEach(([b, t]) => must((dictRaw[w + b] || "").includes(bareW(t)), `«${t}» is not in ${b}`)); }
const proseNotes = [...sample.prose.notes, ...more.prose.notes]; must(proseNotes.length === paras.length, `${paras.length} paragraphs, ${proseNotes.length} notes`);
// the maqama: its prose as it stands, and its verses given their vowels, letter for letter the same words
const mp = []; { let r = quotes.maqama.replace(/^.*?\) # /, ""); [["ويلي على كفين", "يد الترنيق"], ["يا من عناني", "ورائي أجره"], ["فقض العمر", "شرتي فيها"]].forEach(([s, e], i) => { const x = r.indexOf(s), y = r.indexOf(e, x) + e.length, raw = bareW(r.slice(x, y)).replace(/ /g, ""); must(x > 0 && y > x, "maqama " + s); more.maqama.verses[i][1].flat().filter(Boolean).forEach(h => must(raw.includes(bareW(h).replace(/ /g, "")), "maqama verse: " + h)); mp.push(r.slice(0, x).replace(/[#\s]+$/, "").trim()); r = r.slice(y).replace(/^[#\s]+/, ""); }); }
more.maqama.saj.flatMap(x => x[1]).forEach(c => must(mp[0].includes(c), "clause: " + c));
const TF = [["arabic_moyassar", "التفسير الميسر"], ["saadi", "تفسير السعدي"], ["jalalayn", "تفسير الجلالين"]], tafsir = {}; for (const n in suras) tafsir[n] = TF.map(([k]) => JSON.parse(rd(path.join(pub, "data/tafsir", k, n + ".json"))).verses.map(v => [v.aya, v.to || v.aya, [v.head, v.text].filter(Boolean).join(" ").replace(/\s+/g, " "), v.n ? 1 : 0]).filter(v => v[2]));
const roots = { ...sample.roots, ...Object.fromEntries(more.quran.roots.split(" ").map(x => x.split(":"))) };
const done = { ...more, quotes, tafsir, poem: { ...sample.poem, ...more.poem }, hadith: { ...sample.hadith, ...more.hadith, men: sample.hadith.men }, quranMore: more.quran, maqama: { ...more.maqama, prose: mp }, dictMore: more.dict, roots, seraj, prose: { ...sample.prose, ...more.prose, notes: proseNotes }, dict: sample.dict, alice: sample.alice, proverbs: sample.proverbs.map(p => [...p.slice(0, 4), told(p[4])]) };
const DATA = {
  done,
  site: SITE, suras, basmala, cat, words,
  poem: { lines: poem.lines.map(l => [l.sadr_v, l.ajuz_v, l.sadr_feet, l.ajuz_feet, l.readings || 0]) },
  hadith: { isnad: h.chain.text, at: h.chain.men.map(m => [m.start, m.end, +m.links[0].who.split("/").pop()]), matn: h.matn, men: h.chain.men.map(m => [m.text, m.links?.[0]?.name || "", m.links?.[0]?.death || 0, m.links?.[0]?.tabaqa || 0]), links: h.links.map(l => [l.id, l.book, l.matn]), ex: { t: h.explained[0].explanation.split("\n\n"), hints: h.explained[0].hints, by: "موسوعة الأحاديث النبوية" } },
  dict: d.entries.map(e => [e.dictionary, e.text.replace(/^\(? ?حبب? ?[:)]+ ?/, "").replace(/\? ?[<>]?|[<>] ?\?/g, "").replace(/\s\|\s/g, " ").replace(/ ([،؛.:])/g, "$1").split(/ (?:و?قال رسول الله|وفي الحديث|و?قال الله|وقوله|قال تعالى)/)[0]]),
  prose: { head: "أهل خراسان", paras }, tr: { paras: alice.data[0].paras.slice(0, 12), chapters: alice.chapters.map(c => c.title) },
  pics: { title: uri(path.join(here, "content/title.jpg")), scan: uri(path.join(here, "content/p548.jpg")), scan2: uri(path.join(here, "content/p484.jpg")), covers: [
    ["ديوان النابغة الذبياني", "النابغة الذبياني", uri(path.join(old, "c-nabigha.jpg")), "scan"], ["كتاب سيبويه", "سيبويه", uri(path.join(old, "c-sibawayh.jpg")), "scan"], ["ديوان عمرو بن كلثوم وديوان الحارث", "", uri(path.join(old, "c-amr.jpg")), "scan"],
    ...shelf.books.filter(b => coverOfShelf(b.id)).map(b => [b.title_ar, b.author_ar, coverOfShelf(b.id), "tr"])] },
};
cat.K.push("tr"); const HALL = { science: 8, math: 8, medicine: 8, technology: 8, philosophy: 7, law: 7, society: 7, economics: 7, history: 6, biography: 6, travel: 6, poetry: 3 };
for (const b of shelf.books) { const y = +(String(b.author).match(/[–-](\d{4})\)/) || [])[1]; cat.rows.push([b.title_ar, b.author_ar, y ? Math.round((y - 622) * 1.0307) : 0, cat.K.length - 1, HALL[b.subject] ?? 4, b.passages, 0]); }
for (const r of cat.rows) if (/^ديوان أبي الطيب المتنبي$/.test(r[0]) && r[6] === 1861) r[0] = "ديوان أبي الطيب المتنبي";

const R = f => rd(path.join(here, f));
const css = ["base.css", "site.css", "loop.css", "look.css", "pages.css", "done.css", "books.css"].map(R).join("\n"), js = ["app.js", "types.js", "site.js", "loop.js", "kinds.js", "people.js", "about.js", "done.js", "books.js", "pages.js", "home.js", "start.js"].map(R).join("\n");
new Function(js); // a slip of the pen stops the build here, not in the browser
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>ضاد</title><style>${rd(path.join(old, "fonts.css"))}</style><style>${css}</style></head><body><div id="proto"></div><div id="app"></div><script>window.DATA=${JSON.stringify(DATA).replace(/</g, "\\u003c")}</script><script>${js}</script></body></html>`;
fs.mkdirSync(path.join(here, "out"), { recursive: true }); fs.writeFileSync(path.join(here, "out/dhad-site.html"), html);
console.log("KB", Math.round(html.length / 1024), "| open", SITE.openAll, "| accepted", SITE.ok, SITE.no, "| libs", SITE.libs.length, "| shelf", SITE.shelfAll, SITE.lang.slice(0, 8).join(" "), "|", SITE.recent.slice(0, 3).join(" / "), "|", people.map(p => p.h + ":" + p.recent.slice(0, 3).join("؛ ") + " badges " + JSON.stringify(p.badges)).join("\n"), "| diffs", SITE.diffs.length, JSON.stringify(SITE.diffs.slice(0, 8)), "\n", SITE.cites.join(" / "), "\n", SITE.goals.join(" / "));
