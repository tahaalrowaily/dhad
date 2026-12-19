// Every work the site reads, and the other sources of it we could add: its other OpenITI versions (Shia-library
// copies left out), the printed copies among our scans, and printed copies on archive.org dated up to 1927.
// Writes data/sources/inventory.json; tools/sources-render.mjs turns it into docs/SOURCES-INVENTORY.md.
//   node tools/sources-inventory.mjs <OpenITI_Github_clone_metadata_light.csv> .
import fs from "node:fs";
import { clean } from "./sources-clean.mjs";
const [csv, root] = process.argv.slice(2);
const rows = fs.readFileSync(csv, "utf8").split("\n").slice(1).map(l => l.split("\t")).filter(r => r.length > 12);
const byBook = new Map(), byVer = new Map();
for (const r of rows) { const o = { v: r[0], ed: (r[10] || "").trim(), tok: +r[13], title: r[8], author: r[5], book: r[7], url: r[15] }; byVer.set(r[0].replace(/-ara\d.*$/, ""), o); if (!byBook.has(r[7])) byBook.set(r[7], []); byBook.get(r[7]).push(o); }
const used = new Map();
const add = (id, kind) => used.set(id.replace(/-ara\d.*$/, "").replace(/\.(completed|mARkdown|inProgress)$/, ""), kind);
for (const f of fs.readdirSync(root + "/data/openiti")) if (f.endsWith(".json")) add(f.replace(/\.meter-tasks\.json$/, ""), "diwan");
for (const b of JSON.parse(fs.readFileSync(root + "/data/citation/books.json"))) add(b.path.split("/").pop(), b.hadith ? "hadith" : "book");
for (const m of fs.readFileSync(root + "/data/dictionaries/README.md", "utf8").matchAll(/\/([^/]+-ara\d)\)/g)) add(m[1], "dict");
for (const f of fs.readdirSync(root + "/data/heritage")) { const t = JSON.parse(fs.readFileSync(root + "/data/heritage/" + f)); const a = Array.isArray(t) ? t : (t.tasks || Object.values(t)); const p = a[0]?.source?.path; if (p) add(p.split("/").pop(), "heritage"); }
const sj = JSON.parse(fs.readFileSync(root + "/data/scans/items.json")); const scans = Array.isArray(sj) ? sj : (sj.items || Object.values(sj));
const fold = s => (s || "").replace(/[\u064B-\u0652ـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\u0621-\u064A ]/g, " ").replace(/\s+/g, " ").trim();
const STOP = new Set(["كتاب", "ديوان", "شرح", "في", "من", "الجزء", "الاول", "الثاني", "على", "و", "عن", "ابن", "بن", "ابي", "هذا"]);
const keyWords = t => fold(t).split(" ").filter(w => w.length > 2 && !STOP.has(w));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ia(title, author) {
  const kw = keyWords(title).slice(0, 3); if (!kw.length) return [];
  const q = `(${kw.map(w => `title:(${w})`).join(" AND ")}) AND mediatype:texts AND language:(Arabic OR ara)`;
  const url = "https://archive.org/advancedsearch.php?" + new URLSearchParams({ q, "fl[]": "identifier", rows: "60", output: "json" }) + "&fl[]=title&fl[]=date&fl[]=year&fl[]=creator";
  for (let t = 0; t < 3; t++) { try { const j = await (await fetch(url, { headers: { "User-Agent": "dhad-tools" } })).json(); return j.response.docs; } catch { await sleep(3000); } }
  return [];
}
const out = [];
let i = 0;
for (const [id, kind] of used) {
  const me = byVer.get(id) || [...byVer.values()].find(v => v.v.startsWith(id));
  const book = id.split(".").slice(0, 2).join(".");
  const title = me?.title || id, author = me?.author || "";
  const others = (byBook.get(book) || []).filter(v => !v.v.startsWith(id) && !/\.Shia/.test(v.v) && v.tok > 500).map(v => ({ v: v.v, ed: v.ed.slice(0, 120), tok: v.tok }));
  const kw = keyWords(title).slice(0, 3);
  const inScans = kw.length ? scans.filter(s => { const t = fold(s.title); return kw.every(w => t.includes(w)); }).map(s => ({ id: s.id, title: s.title, year: s.year })) : [];
  const docs = await ia(title, author); await sleep(700);
  const yr = d => { const y = String(d.year || d.date || "").match(/\d{4}/); return y ? +y[0] : null; };
  const pd = docs.filter(d => { const y = yr(d); return y && (y <= 1927 || (y >= 1250 && y <= 1345)); }).map(d => ({ id: d.identifier, title: String(d.title).slice(0, 80), year: yr(d) }));
  out.push({ id, kind, title, author, openiti: others, scans: inScans, archive: { hits: docs.length, printedByDate: pd } });
  if (++i % 20 === 0) console.error(i, "done");
}
clean(out); // other books that share a word of the title
fs.writeFileSync(root + "/data/sources/inventory.json", JSON.stringify(out, null, 1));
const s = {};
for (const w of out) { const x = s[w.kind] ??= { works: 0, openiti: 0, scans: 0, archivePD: 0, anyExtra: 0, extraSources: 0 }; x.works++; if (w.openiti.length) x.openiti++; if (w.scans.length) x.scans++; if (w.archive.printedByDate.length) x.archivePD++; const n = w.openiti.length + w.scans.length + w.archive.printedByDate.length; if (n) x.anyExtra++; x.extraSources += n; }
console.log(s);
