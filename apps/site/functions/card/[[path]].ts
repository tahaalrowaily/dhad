// Link-preview pictures: /card/site.png for the site, /card/page.png?at=<address> for a page of it (its title and its
// book's cover, read from the page itself, so a picture only ever says what the page says), /card/poem.png?id=<poem id>
// for a poem (its opening verse). Drawn once by resvg, then kept in the edge cache. Pages link a picture with a version
// (&v=) that changes when the drawing changes or the poem is vowelled, so a new picture is drawn then.
import { initWasm, Resvg } from "@resvg/resvg-wasm";
// @ts-ignore: wrangler bundles .wasm files as compiled modules.
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
import { cardOf, pageSvg, poemFacts, poemSvg, siteSvg } from "../../lib/card";
import { drawer, shotOf } from "../../lib/draw";
// @ts-ignore: plain JavaScript
import { handle } from "../../src/app.js";
// @ts-ignore: plain JavaScript
import { once } from "../../src/works.js";

interface Env { API: { fetch(r: Request): Promise<Response> }; ASSETS: { fetch(r: Request | URL): Promise<Response> } }
const FONTS = ["Alexandria-Bold", "Alexandria-Medium", "NotoNaskhArabic", "ReemKufi-dad"];
const engine = once(async (env: Env, origin: string) => {
  const [fonts] = await Promise.all([Promise.all(FONTS.map(async (f) => {
    const r = await env.ASSETS.fetch(new URL(`/fonts/${f}.ttf`, origin)); if (!r.ok) throw new Error("no font " + f);
    return new Uint8Array(await r.arrayBuffer());
  })), initWasm(wasm).catch((e: Error) => { if (!/Already initialized/i.test(e.message)) throw e; })]);
  return drawer(Resvg, fonts);
});

export const onRequest = async ({ request, env, waitUntil }: { request: Request; env: Env; waitUntil(p: Promise<unknown>): void }) => {
  const url = new URL(request.url), kind = /^\/card\/(site|page|poem)\.png$/.exec(url.pathname)?.[1];
  if (!kind) return new Response("Not found", { status: 404 });
  const cache = (caches as any).default as Cache, key = new Request(`${url.origin}${url.pathname}?${url.searchParams}&d=2`);
  const hit = await cache.match(key);
  if (hit) return hit;

  const { measure, png } = await engine(env, url.origin);
  let svg: string | null = null;
  try {
    const id = url.searchParams.get("id"), at = url.searchParams.get("at");
    if (kind === "poem" && id) {
      const r = await env.API.fetch(new Request(new URL("/api/poem/" + encodeURIComponent(id), url)));
      const f = r.ok ? poemFacts(await r.json()) : null;
      if (f) svg = poemSvg(measure, f);
    }
    if (kind === "page" && at?.startsWith("/") && !at.startsWith("//")) {
      const r: Response | null = await handle(new Request(new URL(at, url.origin)), env, { cache, waitUntil });
      const c = r?.status === 200 ? cardOf(await r.text()) : null;
      if (c) {
        let shot = null;
        if (c.pic?.startsWith("/pics/")) shot = shotOf(await env.ASSETS.fetch(new URL(c.pic, url.origin)).catch(() => null).then(async (a) => (a?.ok && a.headers.get("content-type")?.startsWith("image/") ? a : env.API.fetch(new Request(new URL("/api/cover/" + c.pic!.split("/")[2], url.origin)))).then(async (x) => (x.ok ? new Uint8Array(await x.arrayBuffer()) : null))));
        else if (c.pic) shot = shotOf(await env.ASSETS.fetch(new URL(c.pic, url.origin)).then(async (x) => (x.ok ? new Uint8Array(await x.arrayBuffer()) : null)));
        svg = pageSvg(measure, c, shot);
      }
    }
  } catch (e) { console.error("card", url.search, e); }
  // The site's own card stands in for a page that did not answer, for a minute only.
  const whole = !!svg || kind === "site", res = new Response(png(svg ?? siteSvg(measure)), { headers: { "content-type": "image/png", "cache-control": `public, max-age=${whole ? 604800 : 60}` } });
  if (whole) waitUntil(cache.put(key, res.clone()));
  return res;
};
