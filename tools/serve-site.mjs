// The whole site on a local port, with the live API behind it (reading only). node --use-system-ca tools/serve-site.mjs [port] [cache folder]
// Run `node tools/site-build.ts` first. The code is read once: start it again after a change in apps/site/src.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { handle } from "../apps/site/src/app.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../apps/site/public"), port = Number(process.argv[2]) || 8795, LIVE = "https://dhadproject.org";
const keepIn = process.argv[3]; if (keepIn) fs.mkdirSync(keepIn, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const file = (p) => { const f = path.join(root, p); return f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null; };
/* one question at a time to the live database, and each answer kept */
let turn = Promise.resolve();
const live = (p) => { const next = turn.then(async () => {
  const key = keepIn && path.join(keepIn, crypto.createHash("sha1").update(p).digest("hex") + ".json");
  const k = key && fs.existsSync(key) && JSON.parse(fs.readFileSync(key, "utf8")); if (k && k.s !== 429) { return new Response(k.b, { status: k.s, headers: { "content-type": k.t } }); }
  for (let i = 0; ; i++) { const r = await fetch(LIVE + p, { headers: { "user-agent": "dhad-tools" } }).catch(() => null); if (r && ((r.status !== 503 && r.status !== 429) || i > 6)) { const b = Buffer.from(await r.arrayBuffer()), t = r.headers.get("content-type") ?? ""; if (key && (r.status < 400 || r.status === 404) && /json/.test(t)) fs.writeFileSync(key, JSON.stringify({ p, s: r.status, t, b: b.toString("utf8") })); return new Response(b, { status: r.status, headers: { "content-type": t } }); } if (i > 6) return new Response("", { status: 503 }); await new Promise((ok) => setTimeout(ok, r?.status === 429 ? 12000 : 1500)); }
}); turn = next.catch(() => {}); return next; };
// OVER=<file.mjs>: answers for addresses the live API does not have yet, to see a page before its API is out. answer(path) gives an object, or nothing.
const over = process.env.OVER ? (await import("file:///" + process.env.OVER)).answer : null;
const env = { DEBUG: true, API: { fetch: async (r) => { const u = new URL(r.url), p = u.pathname + u.search, own = over && (await over(p)); if (own) return Response.json(own); return live(p); } }, ASSETS: { fetch: async (u) => { const f = file(decodeURIComponent(new URL(u.url ?? u).pathname)); return f ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); } } };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:" + port), p = decodeURIComponent(url.pathname);
  if (p === "/__stop") { res.end(); process.exit(0); }
  try {
    if (/^\/(api|card|pics|t|mcp)(\/|$)/.test(p)) { if (req.method !== "GET") { res.writeHead(405); return res.end("reading only"); } const r = await live(url.pathname + url.search); res.writeHead(r.status, { "content-type": r.headers.get("content-type") ?? "" }); return res.end(Buffer.from(await r.arrayBuffer())); }
    const f = file(p); if (f) { res.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream", "cache-control": "no-store" }); return fs.createReadStream(f).pipe(res); }
    const r = await handle(new Request(url, { method: req.method, headers: { accept: "text/html" } }), env);
    if (!r) { res.writeHead(404); return res.end("no file"); }
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(p, e?.stack ?? e); res.writeHead(500, { "content-type": "text/plain; charset=utf-8" }); res.end(String(e?.stack ?? e)); }
}).listen(port, () => console.log("ضاد on http://localhost:" + port));
