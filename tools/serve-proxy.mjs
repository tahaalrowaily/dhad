// Serves apps/site/public on a local port and passes /api/* (and any file not here) to the live site, so a page
// can be checked with real data before it is deployed. node tools/serve-proxy.mjs [port]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../apps/site/public");
const port = Number(process.argv[2]) || 8791;
const LIVE = "https://dhadproject.org";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(root, p);
  if (!p.startsWith("/api/") && file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
    return;
  }
  try {
    // A busy database answers 503 for a moment: ask again a few times before passing it on.
    let r;
    // A form's POST goes on as it came (the reader-report form, idea 11), its body read once.
    const post = req.method === "POST" ? await new Promise((ok) => { const b = []; req.on("data", (c) => b.push(c)); req.on("end", () => ok(Buffer.concat(b))); }) : null;
    for (let i = 0; i < 6; i++) {
      r = await fetch(LIVE + url.pathname + url.search, post ? { method: "POST", body: post, headers: { "user-agent": "dhad-tools", "content-type": req.headers["content-type"] || "application/json", ...(req.headers["x-reviewer-key"] ? { "x-reviewer-key": req.headers["x-reviewer-key"] } : {}) } } : { headers: { "user-agent": "dhad-tools", ...(req.headers["x-reviewer-key"] ? { "x-reviewer-key": req.headers["x-reviewer-key"] } : {}) } });
      if (r.status !== 503) break;
      await new Promise((ok) => setTimeout(ok, 2500));
    }
    const body = Buffer.from(await r.arrayBuffer());
    res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch (e) {
    console.error("proxy", url.pathname, e && (e.cause || e.message));
    res.writeHead(502, { "content-type": "text/plain" });
    res.end("proxy error");
  }
}).listen(port, () => console.log("dhad site with live API on http://localhost:" + port));
