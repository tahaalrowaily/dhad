// A shared poem link shows the poem: its title, opening verse and a picture of it. Link previews (WhatsApp, X,
// Telegram) read the page without running its script, so these are written into the page here.
import { poemFacts } from "../lib/card";

interface Env { API: { fetch(r: Request): Promise<Response> } }
const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const onRequest = async ({ request, env, next }: { request: Request; env: Env; next(): Promise<Response> }) => {
  const res = await next();
  const url = new URL(request.url), id = url.searchParams.get("id");
  if (!id || !(res.headers.get("content-type") ?? "").includes("text/html")) return res;
  let f: ReturnType<typeof poemFacts> = null;
  try {
    const r = await env.API.fetch(new Request(new URL("/api/poem/" + encodeURIComponent(id), url)));
    if (r.ok) f = poemFacts(await r.json());
  } catch { /* the page still works: its script loads the poem */ }
  if (!f) return res;
  const page = `${url.origin}/poem?id=${encodeURIComponent(id)}`;
  const img = `${url.origin}/card/poem.png?id=${encodeURIComponent(id)}&v=${encodeURIComponent(f.version)}`;
  const tags = [
    `<meta property="og:site_name" content="ضاد">`, `<meta property="og:type" content="article">`, `<meta property="og:locale" content="ar_AR">`,
    `<meta property="og:url" content="${esc(page)}">`, `<link rel="canonical" href="${esc(page)}">`,
    `<meta property="og:title" content="${esc(f.title)}">`, `<meta property="og:description" content="${esc(f.description)}">`,
    `<meta property="og:image" content="${esc(img)}">`, `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(f.title)}">`, `<meta name="twitter:card" content="summary_large_image">`,
  ].join("\n");
  return new HTMLRewriter()
    .on("title", { element(e) { e.setInnerContent(`${f!.title} | ضاد`); } })
    .on('meta[name="description"]', { element(e) { e.setAttribute("content", f!.description); } })
    // The site-wide defaults give way to the poem's own.
    .on('meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"]', { element(e) { e.remove(); } })
    .on("head", { element(e) { e.append(tags, { html: true }); } })
    .transform(res);
};
