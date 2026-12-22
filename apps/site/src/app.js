// The site, page by page: an address comes in, a whole page goes out. One handler for every address that is not a file.
import { CARD, page } from "./parts.js";
import { loadWorks } from "./works.js";
import { Busy } from "./data.js";
import { HOST, none } from "./kit.js";
import { V } from "./version.js";
import { old } from "./old.js";
import { route } from "./routes.js";
import { seo } from "./seo.js";

const HTML = { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "content-security-policy": "base-uri 'self'; object-src 'none'; frame-ancestors 'self'" };
const AWAY = new Set(["www.dhadproject.org", "dhad.pages.dev"]);
const KEEP = 86400; // how long a page may stand in while a new one is written
/** «ضاد» without its dot reads «صاد»: the dot comes back to its letter. */
const lostDot = () => `<div class="l-d" role="img" aria-label="حرف الضاد، ونقطته تعود إلى مكانها"><span aria-hidden="true">ص</span><i></i></div>`;
const missing = (path) => ({ status: 404, view: "lib", path, robots: "noindex", title: "لا توجد صفحة هنا", desc: "", body: `<div class="wrap lost">${lostDot()}${none("لا توجد صفحة بهذا العنوان", "ربما تغيّر العنوان، أو كُتب ناقصاً.", '<div class="acts"><a class="btn pri" href="/search">ابحث</a><a class="btn" href="/library">تصفّح الكتب</a></div>')}</div>` });
const tired = (path) => ({ status: 503, view: "lib", path, robots: "noindex", title: "الموقع مشغول الآن", desc: "", body: `<div class="wrap lost">${none("الموقع مشغول الآن", "الطلبات كثيرة في هذه اللحظة. أعد المحاولة بعد قليل.", '<a class="btn pri" href="">أعد المحاولة</a>')}</div>` });

async function draw(request, env, url) {
  let p; try { p = decodeURIComponent(url.pathname); } catch { p = "/?"; }
  const C = await loadWorks(env), q = Object.fromEntries(url.searchParams), r = await route({ env, C, q, url, request, frag: q.frag === "1" }, p);
  if (r instanceof Response) return r;
  if (typeof r === "string") return new Response(r, { headers: { ...HTML, "cache-control": "public, max-age=300", "x-robots-tag": "noindex", "x-ttl": "600" } });
  const o = r ?? missing(url.pathname), status = o.status ?? 200;
  return new Response(page(o), { status, headers: { ...HTML, "cache-control": status === 200 ? "public, max-age=60" : "no-store", "x-ttl": String(o.ttl ?? 600) } });
}

/** Raise it when the words of pages already saved at the edge must change at once: a saved page lives on until it is visited twice. */
const PAGES = 1;
/** env: { API, ASSETS }. cache: the edge cache, or null on a local machine. Returns null for an address that is a file. */
export async function handle(request, env, { cache = null, waitUntil = (p) => p } = {}) {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  // One address for the site: with «www», or at the address it was born with, a page was a second copy of itself to a search engine.
  const away = AWAY.has(url.hostname); if (away) { url.protocol = "https:"; url.hostname = new URL(HOST).hostname; url.port = ""; }
  const gone = (await old(url, env)) || (away ? url.pathname + url.search : ""); if (gone && away) return new Response(null, { status: 301, headers: { location: new URL(gone.replace(/^([^?]+?)\/+(?=\?|$)/, "$1"), HOST).href, "cache-control": "public, max-age=3600" } });
  if (gone) return new Response(null, { status: 301, headers: { location: gone, "cache-control": "public, max-age=3600" } });
  if (/\.[a-z0-9]{2,11}$/i.test(url.pathname) && !/^\/(?:sitemap|robots|llms)[\w-]*\.(?:xml|txt)$/.test(url.pathname) && !/^\/scans\//.test(url.pathname)) return null;
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) return new Response(null, { status: 301, headers: { location: url.pathname.replace(/\/+$/, "").replace(/^\/+/, "/") + url.search } });
  const e = { API: env.API, ASSETS: env.ASSETS, ip: request.headers.has("cf-connecting-ip") ? (request.headers.get("cf-connecting-ip") + url.pathname).slice(0, 300) : "" };
  const key = cache && new Request(`${url.origin}${url.pathname}${url.search}${url.search ? "&" : "?"}_v=${V}-${CARD}-${PAGES}`), hit = key && await cache.match(key);
  const fresh = async () => {
    let r;
    try { r = (await seo(url, e)) ?? (await draw(request, e, url)); } catch (x) {
      if (!(x instanceof Busy)) { console.error(url.pathname, x?.stack ?? x); if (env.DEBUG) throw x; }
      r = new Response(page(tired(url.pathname)), { status: 503, headers: { ...HTML, "cache-control": "no-store", "retry-after": "20" } });
    }
    if (hit && r.status === 404) waitUntil(cache.delete(key)); // what was taken off the site does not stay in the cache
    // A page that lacks something is kept for half a minute at most, and never in place of a whole one.
    if (key && r.status === 200 && !(e.thin && hit && !hit.headers.get("x-thin")) && !/no-store/.test(r.headers.get("cache-control") ?? "")) {
      const c = new Response(r.clone().body, r); c.headers.set("cache-control", `public, s-maxage=${KEEP}`); c.headers.set("x-until", String(Date.now() + (e.thin ? 30 : Number(r.headers.get("x-ttl")) || 300) * 1000)); if (e.thin) c.headers.set("x-thin", "1"); waitUntil(cache.put(key, c));
    }
    return r;
  };
  if (hit) { // the page as it was is given at once; if it is old, the new one is written behind it
    if (Number(hit.headers.get("x-until")) < Date.now()) waitUntil(fresh().catch(() => {}));
    const r = new Response(hit.body, hit); r.headers.set("cache-control", "public, max-age=60"); for (const x of ["x-until", "x-ttl", "x-thin"]) r.headers.delete(x); return r;
  }
  const r = await fresh(), o = new Response(r.body, r); o.headers.delete("x-ttl"); return o;
}
