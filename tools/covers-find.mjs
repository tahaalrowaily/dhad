// Real covers for the books of the site that have none: the title page of an old printed copy (before 1931) at the
// Internet Archive, whose title AND author match the book; for a scanned Arabic book, the title page of its own scan.
//   node --use-system-ca covers.mjs          runs until done; stop and start again as you like, it goes on from where it was
//   node covers.mjs status                   how far it is
// books.json: [{id,title,author,pop}] ; scans.json: [{id,ia}]   out: img/<id>.jpg, done.jsonl (one line a book)
import fs from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
const D = "D:/Dev/dhad-covers/", sharp = createRequire("C:/Dev/AsilaOnline/")("sharp"), UA = { "user-agent": "dhad-tools/1.0" };
const read = (f) => JSON.parse(fs.readFileSync(D + f, "utf8")), lines = (f) => (fs.existsSync(D + f) ? fs.readFileSync(D + f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : []);
const books = read("books.json"), scans = read("scans.json"), found = new Map(lines("found.jsonl").map((x) => [x.id, x.c])), done = new Map(lines("done.jsonl").map((x) => [x.id, x]));
if (process.argv[2] === "status") {
  const ok = (L) => L.filter((b) => done.get(b.id)?.ok).length, n = (L) => L.filter((b) => done.has(b.id)).length, t = fs.existsSync(D + "start") ? +fs.readFileSync(D + "start", "utf8") : Date.now();
  console.log(`searched ${found.size} of ${books.length} | books tried ${n(books)}, covers ${ok(books)} | scans tried ${n(scans)} of ${scans.length}, covers ${ok(scans)} | running ${((Date.now() - t) / 3600e3).toFixed(1)} h`); process.exit(0);
}
fs.mkdirSync(D + "img", { recursive: true }); if (!fs.existsSync(D + "start")) fs.writeFileSync(D + "start", String(Date.now()));
const sl = (ms) => new Promise((r) => setTimeout(r, ms)); let rest = 0;
async function get(u, ms = 45000) {
  for (let k = 0; k < 4; k++) {
    while (Date.now() < rest) await sl(1000);
    try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) }); if (r.status === 429 || r.status === 503) { rest = Date.now() + 60000 * (k + 1); await r.arrayBuffer().catch(() => 0); continue; } return r; } catch { await sl(2000 * (k + 1)); }
  }
  return null;
}
const norm = (s) => String(s ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^(?:the|a|an|le|la|les|l|un|une|der|die|das|ein|eine|el|los|las|il|lo|i|gli|o|os|as|de|het|een) /, "");
const main = (t) => String(t).split(/[:;(\[]|,? or,? (?=[A-Z])|, Vol|\. /)[0].trim(), sur = (a) => norm(String(a).replace(/\(.*/, "").replace(/,? (?:Jr|Sr|Esq|M\.?D)\.?$/i, "")).split(" ").filter((w) => w.length > 2).pop() ?? "";
const anon = (b) => !b.author || /anonym|various|unknown/i.test(b.author);
function fits(b, d) {
  const t = norm(main(b.title)), full = norm(b.title), T = [].concat(d.title ?? []).flatMap((x) => [norm(main(x)), norm(x)]), c = norm([].concat(d.creator ?? []).join(" "));
  if (t.length < 3 || (anon(b) ? t.split(" ").length < 3 : !c.split(" ").includes(sur(b.author)))) return 0;
  if (T.includes(full) || T.includes(t)) return 2;
  return t.split(" ").length >= 3 && T.some((x) => x.startsWith(t + " ") || (x.split(" ").length >= 4 && full.startsWith(x + " "))) ? 1 : 0;
}
const esc = (s) => s.replace(/["\\]/g, " ").replace(/\s+/g, " ").trim();
const ask = (b) => `(title:("${esc(main(b.title))}")${anon(b) ? "" : ` AND creator:(${sur(b.author)})`})`;
async function search(L) {
  const rows = 50 * L.length, q = `(${L.map(ask).join(" OR ")}) AND mediatype:texts AND NOT collection:(opensource OR community) AND date:[1500-01-01 TO 1930-12-31]`;
  const r = await get("https://archive.org/advancedsearch.php?q=" + encodeURIComponent(q) + ["identifier", "title", "creator", "date"].map((f) => "&fl[]=" + f).join("") + `&rows=${rows}&output=json`); let j = null; try { j = await r.json(); } catch {}
  if (!j?.response) { if (L.length > 1) for (const b of L) await search([b]); else save("found.jsonl", found, L[0].id, []); return; }
  const left = [];
  for (const b of L) {
    const c = j.response.docs.map((d) => [fits(b, d) * 10 - (/goog$/.test(d.identifier) ? 3 : 0) - (/^(?:bwb|dli|in\.)/.test(d.identifier) ? 4 : 0) + (/(?:rich|oft|iala|goog|ala|uoft|mass)$/.test(d.identifier) ? 1 : 0), d.identifier, fits(b, d)]).filter((x) => x[2] && !/gut$/.test(x[1])).sort((x, y) => y[0] - x[0]).slice(0, 4).map((x) => x[1]);
    if (!c.length && j.response.numFound > rows && L.length > 1) left.push(b); else save("found.jsonl", found, b.id, c);
  }
  for (const b of left) await search([b]);
}
function save(f, M, id, v) { M.set(id, v); fs.appendFileSync(D + f, JSON.stringify(f === "found.jsonl" ? { id, c: v } : { id, ...v }) + "\n"); }
const seen = new Map(lines("done.jsonl").filter((x) => x.h).map((x) => [x.h, x.id]));
/** What the picture is like: how much ink is on it, how even, how coloured. */
async function look(buf) {
  const { data, info } = await sharp(buf).resize(120).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true }), n = info.width * info.height, g = new Float32Array(n); let sat = 0;
  for (let i = 0; i < n; i++) { const r = data[i * 3], a = data[i * 3 + 1], b = data[i * 3 + 2]; g[i] = 0.3 * r + 0.59 * a + 0.11 * b; sat += (Math.max(r, a, b) - Math.min(r, a, b)) / 255; }
  const s = [...g].sort((a, b) => a - b), med = s[n >> 1]; let ink = 0; for (const v of g) if (v < med - 40) ink++;
  // Lines that run the width of the page (a page of running text has many, a title page few), and how far down the print goes.
  const p = await sharp(buf).resize(260).greyscale().raw().toBuffer({ resolveWithObject: true }), w = p.info.width, hh = p.info.height, x0 = Math.round(w * 0.07), x1 = w - x0; let wide = 0, rows = 0, top = -1, low = 0;
  for (let y = Math.round(hh * 0.05); y < hh * 0.95; y++) { let f = -1, l = 0, c = 0; for (let x = x0; x < x1; x++) if (p.data[y * w + x] < med - 38) { if (f < 0) f = x; l = x; c++; } rows++; if (c > 1) { if (top < 0) top = y; low = y; } if (f >= 0 && (l - f) / w > 0.55 && c / w > 0.13) wide++; }
  return { wide: +(wide / rows).toFixed(3), tall: +((low - Math.max(top, 0)) / hh).toFixed(2), med: Math.round(med), ink: +(ink / n).toFixed(3), sat: +(sat / n).toFixed(3) };
}
/** One picture: fetched, judged, and why it will not do. */
async function page(u, id) {
  const r = await get(u); if (!r) return { why: "no answer" };
  const buf = Buffer.from(await r.arrayBuffer().catch(() => new ArrayBuffer(0))); if (!r.ok || !/image/.test(r.headers.get("content-type") ?? "") || buf.length < 3000) return { why: r.ok ? "empty" : r.status };
  const h = createHash("sha1").update(buf).digest("hex").slice(0, 16); if (seen.has(h) && seen.get(h) !== id) return { why: "same picture" };
  try {
    const m = await sharp(buf).metadata(), k = await look(buf), ratio = m.width / m.height, o = { buf, h, m, k };
    if (ratio < 0.48 || ratio > 1.05) return { why: "shape" };
    if (k.med < 95 || k.ink < 0.005 || k.ink > 0.42 || k.tall < 0.4) return { why: "blank" }; // a bare binding, an empty leaf, a shelf number
    return k.wide > 0.265 ? { ...o, why: "a page of text" } : o;
  } catch { return { why: "broken" }; }
}
async function keep(id, ia, o) {
  const cut = Math.round(o.m.width * 0.012), out = await sharp(o.buf).extract({ left: cut, top: cut, width: o.m.width - 2 * cut, height: o.m.height - 2 * cut }).resize({ width: 360 }).jpeg({ quality: 74, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(D + "img/" + id + ".jpg", out.data); seen.set(o.h, id); save("done.jsonl", done, id, { ok: 1, ia, w: out.info.width, hh: out.info.height, h: o.h, kb: Math.round(out.data.length / 1024), ...o.k });
}
const at = (ia, p) => `https://archive.org/download/${encodeURIComponent(ia)}/page/${p}_w500.jpg`;
async function take(id, c, scan = false) {
  const why = [];
  if (scan) { // its own title page; where the scan does not say which that is, the first leaves are looked at; failing that, its first printed page
    let first = null; const t = await page(at(c[0], "title"), id); if (t.buf && !t.why) return keep(id, c[0], t);
    for (let n = 0; n < 8; n++) { const o = await page(at(c[0], "n" + n), id); if (o.buf && !o.why && o.k.ink >= 0.015) return keep(id, c[0], o); if (o.buf && !first) first = o; why.push(o.why ?? "faint"); if (o.why === 404 && n > 1) break; }
    if (first) return keep(id, c[0], first);
  } else for (const ia of c) { const o = await page(at(ia, "title"), id); if (o.buf && !o.why) return keep(id, ia, o); why.push(o.why); }
  save("done.jsonl", done, id, { ok: 0, why });
}
// Two lines of searching keep ahead of eight that fetch; the Archive is asked by ten at most.
const Q = books.filter((b) => !found.has(b.id)), B = books.filter((b) => !done.has(b.id)), S = scans.filter((b) => !done.has(b.id) && !b.id.startsWith("scan-AAlexandrina")); let closed = 0;
const searcher = async () => { while (Q.length) await search(Q.splice(0, 6)); closed++; };
const fetcher = async (n) => {
  while (B.length || S.length) {
    const i = B.findIndex((b) => found.has(b.id));
    if (S.length && (n < 2 || i < 0)) { const s = S.shift(); await take(s.id, [s.ia], true); continue; }
    if (i < 0) { if (closed === 2 && !S.length) return; await sl(1000); continue; }
    const b = B.splice(i, 1)[0], c = found.get(b.id); if (c.length) await take(b.id, c); else save("done.jsonl", done, b.id, { ok: 0, why: ["not found"] });
  }
};
await Promise.all([searcher(), searcher(), ...[0, 1, 2, 3, 4, 5, 6, 7].map(fetcher)]); fs.writeFileSync(D + "finished", new Date().toISOString()); console.log("finished");
