// What search engines and AI assistants read first: robots.txt, the sitemaps, and llms.txt, the site in one page.
import { HOST, esc } from "./kit.js";
import { COL, KINDS, authorHref, href, keep, loadWorks } from "./works.js";
import { DOORS } from "./doors.js";
import { TOPICS } from "./topics.js";
import { often } from "./data.js";
import { OPEN } from "./parts.js";

const HOLD = 86400, send = (body, type) => new Response(body, { headers: { "content-type": type + "; charset=utf-8", "cache-control": "public, max-age=3600", "x-ttl": String(HOLD) } });
const xml = (tag, L) => send(`<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${L.map((x) => `<${tag === "urlset" ? "url" : "sitemap"}><loc>${esc(HOST + x)}</loc></${tag === "urlset" ? "url" : "sitemap"}>`).join("\n")}\n</${tag}>\n`, "application/xml");
const MAX = 45000; // a sitemap may name 50,000 addresses
const runs = ([R, rest], f) => { const out = []; for (let i = 0; i < R.length; i += 2) for (let n = R[i]; n <= R[i + 1]; n++) out.push(f(String(n))); for (const x of rest) out.push(f(x)); return out; };
const ROBOTS = `# Everything here may be read, indexed and quoted, by search engines and by AI assistants.
User-agent: *
Allow: /
Disallow: /suggest
Disallow: /*?*frag=1
Disallow: /report

Sitemap: ${HOST}/sitemap.xml
`;

/** The branch pages that hang under a door, each with its name there. */
const BRANCHES = () => DOORS.flatMap((d) => d.B.filter(([, h]) => h.startsWith("/topics/")).map(([t, h]) => [t, h, d.t]));
const LLMS = (C) => `# ضاد (Dhad)

> ${OPEN}. An open-source project for the Arabic language and its heritage: volunteers lend tasks to their own AI agents, a program checks every result against the rules of its kind, a text is called agreed only when a second, independent reading gives the same, and everything is free for everyone to read and use.

The site holds ${C.W.length.toLocaleString("en")} works: the Quran (Tanzil text, unchanged), eight hadith collections, ${C.W.filter((w) => w.kind === "diwan").length} diwans of classical poetry, ${C.W.filter((w) => w.kind === "dictionary").length} dictionaries, ${C.W.filter((w) => w.kind === "book").length.toLocaleString("en")} typed books of the heritage, two books of proverbs, scanned prints, and foreign books being translated into Arabic. Pages are in Arabic. Each text page names its source and whether the text has been checked.

## Read
${KINDS.map((k) => `- [${k[1]}](${HOST}${k[2]})`).join("\n")}
- [رواة الحديث](${HOST}/narrators): narrators from Taqrib al-Tahdhib, with what the books of biography say of them
- [البحث](${HOST}/search): \`/search?q=\` takes a word, a book, an author, or a few words of a verse or a hadith
- [المؤلفون](${HOST}/authors): every author of the library by century, each with a page of his own

## The branches of Arabic
Each page says what the branch holds, shows an example from an old book, and lists what volunteers have taken down.
${BRANCHES().map(([t, h, d]) => `- [${t}](${HOST}${h}) (${d})`).join("\n")}

## Addresses
- A sura: ${HOST}/quran/2 and an ayah: ${HOST}/quran/2/255
- A hadith by its collection and number: ${HOST}/hadith/bukhari/1 (${Object.keys(COL).join(", ")})
- A poem: ${HOST}/poetry/mutanabbi-diwan/123
- A word in every dictionary: ${HOST}/word/صبر
- An author: ${HOST}/authors/المتنبي

## Use
- [Check a quotation](${HOST}/use): \`GET ${HOST}/api/verify?text=\` says where a verse, an ayah or a hadith comes from
- [MCP server](${HOST}/mcp): the same checks as tools for an AI assistant
- [For developers](${HOST}/use#api): \`/api/poem/{id}\`, \`/api/hadith?id=bukhari/1\`, \`/api/lookup?word=\`
- [All the data](https://github.com/tahaalrowaily/dhad): texts and accepted results
- [Licences](${HOST}/sources): some sources do not allow commercial use

## Volunteer your AI
- [How it works](${HOST}/give): one sentence to copy into Claude Code, Codex or any agent that works on your computer
- [The instructions an agent follows](${HOST}/join.txt)

## About
- [How texts are checked](${HOST}/trust)
- [The project](${HOST}/about)
- [Contributors](${HOST}/people), [every task done, as it comes in](${HOST}/log), and [the AIs that did them](${HOST}/agents)
`;

export async function seo(url, env) {
  const p = url.pathname; if (!/^\/(?:robots|llms|sitemap)[\w-]*\.(?:txt|xml)$/.test(p)) return null;
  if (p === "/robots.txt") return send(ROBOTS, "text/plain"); const C = await loadWorks(env);
  if (p === "/llms.txt") return send(LLMS(C), "text/plain");
  const N = await keep(env, "/data/site/numbers.json"), part = (k) => C.W.filter((w) => w.kind === k), chunk = (L) => Array.from({ length: Math.ceil(L.length / MAX) }, (_, i) => L.slice(i * MAX, (i + 1) * MAX)), books = () => part("book").flatMap((w) => Array.from({ length: w.size }, (_, i) => `${href(w)}/${i + 1}`));
  if (p === "/sitemap.xml") return xml("sitemapindex", ["pages", "works", "authors", "quran", "narrators", "proverbs", ...Object.keys(N.hadith).map((c) => "hadith-" + c), ...part("diwan").map((w) => "poetry-" + w.slug), ...part("dictionary").map((w) => "dictionary-" + w.slug), ...chunk(books()).map((_, i) => "books-" + (i + 1))].map((x) => `/sitemap-${x}.xml`));
  const m = /^\/sitemap-([a-z]+)(?:-([\w-]+))?\.xml$/.exec(p), gone = new Response("Not found", { status: 404, headers: { "content-type": "text/plain", "cache-control": "no-store" } }); if (!m) return gone;
  const one = (k) => C.byHref.get(k + "/" + m[2]);
  switch (m[1]) {
    case "pages": return xml("urlset", ["/", "/library", ...KINDS.map((k) => k[2]), "/language", "/meters", "/authors", "/narrators", ...Object.keys(TOPICS).map((k) => "/topics/" + k), "/give", "/use", "/use/vowels", "/people", "/agents", "/log", "/about", "/trust", "/trust/mistakes", "/sources"]);
    case "authors": return xml("urlset", [...new Set(C.W.filter((w) => w.who).map((w) => authorHref(w.who)))]);
    case "works": return xml("urlset", [...new Set(C.W.filter((w) => !["quran", "narrators"].includes(w.kind)).map((w) => encodeURI(href(w))))]);
    case "quran": return xml("urlset", C.suras.flatMap((s, i) => [`/quran/${i + 1}`, ...Array.from({ length: s[1] }, (_, a) => `/quran/${i + 1}/${a + 1}`)]));
    case "narrators": return xml("urlset", runs(N.narrators, (n) => "/narrators/" + n));
    case "proverbs": return xml("urlset", Object.entries(N.proverbs).flatMap(([b, r]) => runs(r, (n) => `/proverbs/${b}/${n}`)));
    case "hadith": return N.hadith[m[2]] ? xml("urlset", runs(N.hadith[m[2]], (n) => `/hadith/${m[2]}/${n}`)) : gone;
    case "dictionary": { const w = one("dictionary"), r = w && N.entries[w.id]; return r ? xml("urlset", runs([r[1], r[2]], (n) => `${href(w)}/${/^\d+$/.test(n) ? "e" + n.padStart(r[0], "0") : n}`)) : gone; }
    case "poetry": { const w = one("diwan"); if (!w) return gone; const L = (await often(env, "/api/poems?collection=" + encodeURIComponent(w.id), 3600e3))?.poems ?? [], n = new Set(L.map((x) => Number((/\/p0*(\d+)/.exec(x.id) ?? [])[1])).filter(Boolean)); return L.length ? xml("urlset", [...n].map((x) => `${href(w)}/${x}`)) : new Response("Busy", { status: 503, headers: { "retry-after": "60", "cache-control": "no-store" } }); }
    case "books": { const L = chunk(books())[Number(m[2]) - 1]; return L ? xml("urlset", L) : gone; }
  }
  return gone;
}
