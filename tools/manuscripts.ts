// Manuscripts as sources (PLAN-sources idea 3): the manuscripts in data/manuscripts/list.json are typed page by page
// like the scanned prints («كتابة الصفحة», section scan, item MS-…; two owners who type a page the same way settle it).
// The page images stay on the library's IIIF server: the task links them, the site never copies them.
//
//   node tools/manuscripts.ts      reads each IIIF manifest (cached in data/cache/manuscripts/), then writes
//                                  data/cache/manuscripts.sql (the books and their page tasks) and
//                                  apps/site/public/data/manuscripts.json (what the site says of each manuscript)
//   cd apps/api && env -u CLOUDFLARE_API_TOKEN npx wrangler d1 execute dhad --remote --file ../../data/cache/manuscripts.sql
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const CACHE = "data/cache/manuscripts";

export type Manuscript = { id: string; work: string; title: string; poet?: string; author?: string; library: string; shelfmark: string; copied: string; manifest: string; page: string; license: string };

/** The page images of a IIIF manifest (Presentation 2 or 3), in order: each canvas's image service, or its image. */
export function pagesOf(m: any): { image: string; label: string }[] {
  const at = (s: any) => String(s?.["@id"] ?? s?.id ?? "").replace(/\/$/, "");
  const label = (c: any) => typeof c.label === "string" ? c.label : JSON.stringify(c.label ?? "").replace(/[{}\[\]"]|none:|@value:|ar:|en:/g, "");
  const canvases: any[] = m.sequences?.[0]?.canvases ?? m.items ?? [];
  return canvases.map((c) => {
    const img = c.images?.[0]?.resource ?? c.items?.[0]?.items?.[0]?.body;
    const svc = [img?.service].flat()[0];
    return { image: svc ? `${at(svc)}/full/1200,/0/default.jpg` : at(img), label: label(c) };
  }).filter((p) => p.image);
}

/** One page task, the shape of a scanned print's (packages/core scanTask), with the manuscript named in book. */
export function manuscriptTask(ms: Manuscript, n: number, image: string) {
  return {
    id: `scan/${ms.id}/n${String(n).padStart(4, "0")}`, section: "scan" as const, price: 10, item: ms.id, page: n, image, viewer: ms.page,
    book: { title: ms.title, ...(ms.poet ? { poet: ms.poet } : { author: ms.author }), manuscript: { library: ms.library, shelfmark: ms.shelfmark, copied: ms.copied, license: ms.license } },
  };
}

if (process.argv[1]?.endsWith("manuscripts.ts")) {
  const list = JSON.parse(readFileSync("data/manuscripts/list.json", "utf8")).items as Manuscript[];
  mkdirSync(CACHE, { recursive: true });
  const q = (v: unknown) => (v == null || v === "" ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
  const sql: string[] = [], site: Record<string, any> = {};
  for (const ms of list) {
    const f = `${CACHE}/${ms.id}.json`;
    if (!existsSync(f)) {
      const r = await fetch(ms.manifest, { headers: UA });
      if (!r.ok) { console.error(ms.id, "manifest", r.status); continue; }
      writeFileSync(f, await r.text());
    }
    const pages = pagesOf(JSON.parse(readFileSync(f, "utf8")));
    sql.push(`INSERT OR REPLACE INTO scan_items (id, title, author, year, press, pages, died) VALUES (${q(ms.id)}, ${q(ms.title)}, ${q(ms.poet ?? ms.author)}, ${q(ms.copied)}, ${q(ms.library + "، " + ms.shelfmark)}, ${pages.length}, NULL);`);
    pages.forEach((p, n) => { const { price, ...t } = manuscriptTask(ms, n, p.image); sql.push(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (${q(t.id)}, 'scan', ${q(JSON.stringify(t))}, ${price}, 'manuscript IIIF');`); });
    site[ms.id] = { work: ms.work, title: ms.title, library: ms.library, shelfmark: ms.shelfmark, copied: ms.copied, page: ms.page, license: ms.license, pages: pages.length };
    console.log(ms.id, pages.length, "pages");
  }
  writeFileSync("data/cache/manuscripts.sql", sql.join("\n") + "\n");
  writeFileSync("apps/site/public/data/manuscripts.json", JSON.stringify(site, null, 1) + "\n");
}
