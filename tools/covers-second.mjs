// Second source of real covers: Project Gutenberg's own copy of the book, for the books covers.mjs found nothing for.
//   node --use-system-ca gut.mjs      runs beside covers.mjs until that one is finished and nothing is left; stop and start as you like
//   node gut.mjs status
// Out: img/<id>.jpg and gut.jsonl (one line a book: ok, size, or why not). Covers the site made by machine (white band, loud pattern) are left out.
import fs from "node:fs"; import { createHash } from "node:crypto"; import { createRequire } from "node:module";
const D = "D:/Dev/dhad-covers/", sharp = createRequire("C:/Dev/AsilaOnline/")("sharp"), UA = { "user-agent": "dhad-tools/1.0" };
const lines = (f) => (fs.existsSync(D + f) ? fs.readFileSync(D + f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : []);
const mine = new Map(lines("gut.jsonl").map((x) => [x.id, x])), sl = (ms) => new Promise((r) => setTimeout(r, ms));
const todo = () => { const ok = new Set(), bad = new Set(); for (const x of lines("done.jsonl")) if (x.id.startsWith("pg-")) { if (x.ok) ok.add(x.id); else bad.add(x.id); } return [...bad].filter((id) => !ok.has(id) && !mine.has(id)); };
if (process.argv[2] === "status") { const v = [...mine.values()]; console.log(`second source: asked ${v.length}, covers ${v.filter((x) => x.ok).length}, machine-made left out ${v.filter((x) => x.why === "made").length}, waiting ${todo().length}`); process.exit(0); }
const save = (id, v) => { mine.set(id, v); fs.appendFileSync(D + "gut.jsonl", JSON.stringify({ id, ...v }) + "\n"); };
async function get(u) {
  for (let k = 0; k < 4; k++) { await sl(700); try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000) }); if (r.status === 429 || r.status === 403 || r.status >= 500) { await r.arrayBuffer().catch(() => 0); await sl(60000 * (k + 1)); continue; } const b = Buffer.from(await r.arrayBuffer()); return r.ok && /image/.test(r.headers.get("content-type") ?? "") ? b : 0; } catch { await sl(5000 * (k + 1)); } }
  return null;
}
/** A cover Gutenberg's program drew: 200 by 300, a white band with the title, and under it a pattern in strong colours. */
export async function made(buf) {
  const m = await sharp(buf).metadata(); if (m.width !== 200 || m.height !== 300) return false;
  const d = await sharp(buf).resize(100, 150, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer(); let w = 0, n = 0, s = 0, q = 0;
  for (let y = 0; y < 150; y++) for (let x = 0; x < 100; x++) { const i = (y * 100 + x) * 3, a = Math.max(d[i], d[i + 1], d[i + 2]), b = Math.min(d[i], d[i + 1], d[i + 2]); if (y > 5 && y < 48) { n++; if (b > 238) w++; } if (y > 56 && y < 136) { q++; s += a ? (a - b) / a : 0; } }
  return w / n > 0.75 && s / q > 0.25;
}
async function one(id) {
  const n = id.slice(3), B = `https://www.gutenberg.org/cache/epub/${n}/`, small = await get(`${B}pg${n}.cover.medium.jpg`);
  if (small === null) return; if (!small || small.length < 2500) return save(id, { why: "none" });
  if (await made(small)) return save(id, { why: "made" });
  const sm = await sharp(small).metadata(), big = await get(B + "images/cover.jpg"); let buf = small;
  if (big) { try { const m = await sharp(big).metadata(); if (m.width > sm.width && Math.abs(m.width / m.height - sm.width / sm.height) < 0.03) buf = big; } catch {} }
  const m = await sharp(buf).metadata(), ratio = m.width / m.height; if (ratio < 0.48 || ratio > 1.05) return save(id, { why: "shape" });
  const out = await sharp(buf).flatten({ background: "#fff" }).resize({ width: 360, withoutEnlargement: true }).jpeg({ quality: 76, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(D + "img/" + id + ".jpg", out.data); save(id, { ok: 1, src: "gutenberg", w: out.info.width, hh: out.info.height, h: createHash("sha1").update(buf).digest("hex").slice(0, 16), kb: Math.round(out.data.length / 1024) });
}
if (process.argv[2] === "test") { for (const f of fs.readdirSync(process.argv[3])) console.log(f, await made(fs.readFileSync(process.argv[3] + "/" + f))); process.exit(0); }
fs.writeFileSync(D + "gut.pid", String(process.pid));
for (;;) { const L = todo(); for (const id of L) { try { await one(id); } catch (e) { save(id, { why: "broken" }); } } if (!L.length) { if (fs.existsSync(D + "finished")) break; await sl(120000); } }
fs.writeFileSync(D + "gut.finished", new Date().toISOString());
