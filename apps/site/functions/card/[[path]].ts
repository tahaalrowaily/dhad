// Link-preview pictures: /card/site.png for every page, /card/poem.png?id=<poem id> for a poem (its opening
// verse, poet and metre). Drawn once by resvg, then kept in the edge cache; the poem page links the picture
// with a version (&v=) that changes when the poem is vowelled, so a new picture is drawn then.
import { initWasm, Resvg } from "@resvg/resvg-wasm";
// @ts-ignore: wrangler bundles .wasm files as compiled modules.
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
import { poemSvg, siteSvg, poemFacts } from "../../lib/card";

interface Env { API: { fetch(r: Request): Promise<Response> }; ASSETS: { fetch(r: Request | URL): Promise<Response> } }
let ready: Promise<void> | null = null;
let fonts: Uint8Array[] | null = null;

export const onRequest = async ({ request, env, waitUntil }: { request: Request; env: Env; waitUntil(p: Promise<unknown>): void }) => {
  const url = new URL(request.url);
  if (url.pathname !== "/card/site.png" && url.pathname !== "/card/poem.png") return new Response("Not found", { status: 404 });
  const cache = (caches as any).default as Cache;
  const hit = await cache.match(request);
  if (hit) return hit;

  let svg = siteSvg();
  const id = url.searchParams.get("id");
  if (url.pathname === "/card/poem.png" && id) {
    try {
      const r = await env.API.fetch(new Request(new URL("/api/poem/" + encodeURIComponent(id), url)));
      const f = r.ok ? poemFacts(await r.json()) : null;
      if (f) svg = poemSvg(f.card);
    } catch { /* the site's card */ }
  }
  ready ??= initWasm(wasm);
  await ready;
  fonts ??= await Promise.all(["/fonts/NotoNaskhArabic.ttf", "/fonts/ReadexPro.ttf"].map(async (p) => new Uint8Array(await (await env.ASSETS.fetch(new URL(p, url))).arrayBuffer())));
  const png = new Resvg(svg, { font: { fontBuffers: fonts, defaultFontFamily: "Noto Naskh Arabic", loadSystemFonts: false } }).render().asPng();
  const res = new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=604800" } });
  waitUntil(cache.put(request, res.clone()));
  return res;
};
