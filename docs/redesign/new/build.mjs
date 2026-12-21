// Gathers the real texts and figures the prototype shows into data.js: node docs/redesign/new/build.mjs
// OLD holds answers of the live site recorded for the earlier prototypes (not in git).
import fs from "node:fs";
import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), OLD = process.argv[2] || "C:/Dev/dhad/docs/redesign", pub = path.join(here, "../../../apps/site/public/data");
const J = f => JSON.parse(fs.readFileSync(f, "utf8")), A = f => J(`${OLD}/directions/content/${f}`), B = f => J(`${OLD}/site/content/${f}`);
const { poem: PX, hadith: HX, proverbs, dict } = await import("file:///" + OLD + "/site/sample.mjs"), more = await import("file:///" + OLD + "/site/sample2.mjs");
const poem = A("poem.json"), h = A("h2.json"), q = B("quotes.json"), cat = J(path.join(pub, "catalog.json")).works;
const lines = poem.lines.slice(0, 10).map((l, i) => ({ a: i === 5 ? PX.verse6.sadr : l.sadr_v, b: l.ajuz_v, fa: i === 5 ? PX.verse6.feet : l.sadr_feet, fb: l.ajuz_feet, m: PX.lines[i]?.m, w: PX.lines[i]?.w, r: PX.lines[i]?.r, i: PX.lines[i]?.i, s: q["w" + i]?.t }));
// works by Hijri century and kind
const cen = Array.from({ length: 15 }, () => ({ n: 0, book: 0, scan: 0, diwan: 0 })); for (const w of cat) { if (!w.died) continue; const c = Math.min(14, Math.ceil(w.died / 100)); cen[c].n++; if (cen[c][w.kind] !== undefined) cen[c][w.kind]++; }
const diw = cat.filter(w => w.kind === "diwan").map(w => [w.title, w.author, w.died, w.size, w.lines || 0]);
const suras = {}; for (const n of [103, 112, 1]) suras[n] = B(`sura-${n}.json`).verses.map(v => { const ws = v.text.split(" ").filter(w => /[ء-يٱ]/.test(w)); const cut = n > 1 && v.n === 1 ? 4 : 0; return { n: v.n, w: ws.slice(cut), g: v.irab.slice(cut).map(x => x.slice(x.indexOf(":") + 1).trim()), c: (v.cases || []).slice(cut), t: v.tafsir[0].text }; });
const basmala = B("sura-112.json").verses[0].text.split(" ").slice(0, 4).join(" ");
const suraList = J(path.join(pub, "suras.json")).map(s => [s.name, s.ayahs ?? s.verses ?? s.n ?? 0]);
const genre = {}; for (const w of cat) genre[w.genre] = (genre[w.genre] || 0) + 1;
const about = cat.filter(w => w.kind === "book" && /المتنبي/.test(w.title)).map(w => [w.title.replace(" لابن الإفليلي - السفر الأول", ""), w.author, w.died]), tomes = cat.filter(w => w.kind === "hadith" || w.kind === "dictionary").map(w => [w.kind, w.title.replace(" (المجتبى)", ""), w.author, w.died, w.size]).sort((a, b) => a[3] - b[3]);
const D = { suraList, genre, about, tomes, poem: { lines, names: PX.names, facts: PX.facts, occ: q.occ, cites: more.poem.cites.map(([i, L]) => [i, L.map(([k, w]) => ({ ...q[k], w }))]) },
  hadith: { isnad: h.isnad, matn: h.matn, chain: h.chain, explained: h.explained, words: HX.words, style: HX.style, men: HX.men, trunk: more.hadith.trunk, arms: more.hadith.arms },
  suras, basmala, dict: { ...dict.sabr, forms: more.dict.sabr.forms, words: more.dict.sabr.words, first: more.dict.sabr.first.map(([y, k]) => [y, q[k]]), entries: B("lookup.json").entries.map(e => [e.dictionary, +e.id.slice(5, 9), e.text]) },
  proverbs: proverbs.map(p => p.slice(0, 4)), cen, diw, title: more.title, recent: B("recentok.json").recent.map(r => [r.task_id, r.owner, r.model]), ranks: B("ladder.json").ranks.map(r => [r.name, r.points, r.opens]) };
fs.writeFileSync(path.join(here, "data.js"), "/* Written by build.mjs from the site's own data. */\nconst D=" + JSON.stringify(D) + ";\n");
console.log(Object.entries(D).map(([k, v]) => k + " " + JSON.stringify(v).length).join("\n")); console.log(JSON.stringify(D.hadith.chain).slice(0, 1500)); console.log(JSON.stringify(D.hadith.explained).slice(0, 500)); console.log(JSON.stringify(D.dict.first)); console.log(D.suras[103]);
console.log(JSON.stringify(D.poem.cites).slice(0,900));
