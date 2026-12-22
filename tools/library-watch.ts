// Weekly: what the libraries we take from have put online since we last looked, sifted by the site's own rules, so that
// a new book waits on a list and is not found by chance. Three libraries say what is new and let a program ask:
//   archive.org        Arabic prints and manuscripts of the libraries in scan-harvest.ts
//   Project Gutenberg  its weekly catalogue (books to translate)
//   Arabic Wikisource  new works (a page with no «/» in its name)
// (OpenITI has its own watch, openiti-watch.ts. The Directory of Open Access Books does not let programs ask.)
// It keeps what it found in data/results/library-watch.json until the book is on the site, and writes LIBRARY-WATCH.md
// for people to read. Adding a book stays a maintainer's step: it writes to the site's database.
//   node tools/library-watch.ts [--since 2026-12-01] [--dir data/results]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { LIBRARIES, LAST_PRINT_CE, arabicPart, libraryOf } from "./scan-harvest.ts";
import { OTHER_SCHOOL_AUTHOR, SHIA_SCRIPTURE, manuscript, otherReligion } from "./scan-select.ts";
import { csv, gutenbergRule } from "./shelf-list.ts";

const UA = { "user-agent": "dhad-tools/1.0" };
export interface New { lib: string; id: string; title: string; author: string; year: string; url: string; added: string; note?: string }
const many = (x: unknown): string[] => (Array.isArray(x) ? x.map(String) : x == null ? [] : [String(x)]);

/** A scan of archive.org as a book for the list, or why it is not one for us. */
export function fromArchive(r: any, known: Set<string>): New | string {
  const id = String(r.identifier ?? ""), collections = many(r.collection), creators = many(r.creator), subjects = many(r.subject), title = many(r.title).join(" "), year = /\d{4}/.exec(many(r.date)[0] ?? "")?.[0] ?? "";
  if (!id || known.has(id)) return "on the site or looked at before";
  const b = { id, title: arabicPart(title) || title, catalog_title: title, subjects, creators, collections, source: libraryOf(id, collections), author: creators.map(arabicPart).find(Boolean) ?? "" };
  if (otherReligion(b) || OTHER_SCHOOL_AUTHOR.test(creators.join(" ")) || SHIA_SCRIPTURE.test(b.title)) return "a religious work the site does not take";
  if (!year) return "no date";
  if (Number(year) > LAST_PRINT_CE) return "printed after " + LAST_PRINT_CE;
  return { lib: "archive.org", id, title: b.title.trim(), author: (b.author || creators[0] || "").trim(), year, url: "https://archive.org/details/" + id, added: String(r.addeddate ?? "").slice(0, 10), ...(manuscript(b) ? { note: "manuscript" } : {}) };
}

async function get(u: string): Promise<Response> {
  for (let i = 0; ; i++) {
    const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(120_000) }).catch((e) => e as Error);
    if (r instanceof Response && r.ok) return r;
    if (i === 3) throw new Error(`${r instanceof Response ? r.status : r.message}: ${u.slice(0, 120)}`);
    await new Promise((ok) => setTimeout(ok, 5000 * (i + 1)));
  }
}

async function archive(since: string, known: Set<string>) {
  const q = `mediatype:texts AND language:(ara OR Arabic) AND collection:(${LIBRARIES.join(" OR ")}) AND addeddate:[${since} TO ${new Date().toISOString().slice(0, 10)}]`;
  const out: New[] = [], left: Record<string, number> = {}; let cursor = "";
  do {
    const d = (await (await get(`https://archive.org/services/search/v1/scrape?${new URLSearchParams({ q, count: "1000", fields: "identifier,title,creator,date,collection,subject,addeddate", ...(cursor ? { cursor } : {}) })}`)).json()) as any;
    for (const r of d.items ?? []) { const b = fromArchive(r, known); if (typeof b === "string") left[b] = (left[b] ?? 0) + 1; else out.push(b); }
    cursor = d.cursor ?? "";
  } while (cursor);
  return { out, left };
}
async function gutenberg(since: string) {
  const rows = csv(gunzipSync(Buffer.from(await (await get("https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz")).arrayBuffer())).toString("utf8")), head = rows.shift()!, out: New[] = [], left: Record<string, number> = {};
  for (const r of rows) {
    const o = Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])) as Record<string, string>;
    if (o.Issued < since) continue;
    const v = gutenbergRule(o); if ("no" in v) { left[v.no] = (left[v.no] ?? 0) + 1; continue; }
    out.push({ lib: "Project Gutenberg", id: "pg-" + o["Text#"], title: o.Title.replace(/\s+/g, " "), author: o.Authors.replace(/\s+/g, " "), year: "", url: "https://www.gutenberg.org/ebooks/" + o["Text#"], added: o.Issued, note: [o.Language, v.shelf, v.check].filter(Boolean).join(", ") });
  }
  return { out, left };
}
async function wikisource(since: string) {
  const out: New[] = [], left: Record<string, number> = {}; let more: Record<string, string> = {};
  for (let i = 0; i < 40; i++) {
    const d = (await (await get(`https://ar.wikisource.org/w/api.php?${new URLSearchParams({ action: "query", list: "logevents", letype: "create", lenamespace: "0", lelimit: "500", leprop: "title|timestamp", leend: since + "T00:00:00Z", format: "json", ...more })}`)).json()) as any;
    for (const e of d.query?.logevents ?? []) { if (String(e.title).includes("/")) { left["a chapter of a work"] = (left["a chapter of a work"] ?? 0) + 1; continue; } out.push({ lib: "ويكي مصدر", id: "ws-" + e.title, title: e.title, author: "", year: "", url: "https://ar.wikisource.org/wiki/" + encodeURIComponent(String(e.title).replace(/ /g, "_")), added: String(e.timestamp).slice(0, 10) }); }
    if (!d.continue) break; more = d.continue;
  }
  return { out, left };
}

/** The list kept from week to week: what was found before and is still not on the site, then what is new, no book twice. */
export function keep(before: New[], found: New[], onSite: (b: New) => boolean): New[] {
  const seen = new Set<string>();
  return [...before, ...found].filter((b) => !onSite(b) && !seen.has(b.id) && !!seen.add(b.id));
}

/** Which of these books to translate the site holds by now (they are in its database, not in a file here). */
async function held(ids: string[]): Promise<Set<string>> {
  const on = new Set<string>(), left = [...ids];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let id; (id = left.pop()); ) { const x = await fetch(`${process.env.SITE_URL ?? "https://dhadproject.org"}/api/shelf/${encodeURIComponent(id)}`, { headers: UA, signal: AbortSignal.timeout(20_000) }).catch(() => null); if (x?.ok) on.add(id); } }));
  return on;
}
/** A library's catalogue can run weeks behind its shelves, so each look goes back three weeks before the last; nothing is listed twice. */
export const lookFrom = (at: string, now = Date.now()) => new Date((at ? Date.parse(at) - 21 * 864e5 : now - 30 * 864e5)).toISOString().slice(0, 10);

const cell = (s: string) => s.replace(/[|\n]/g, " ").trim() || "?";
export function report(list: New[], fresh: Set<string>, left: Record<string, Record<string, number>>, failed: string[], day: string): string {
  const libs = [...new Set(list.map((b) => b.lib))];
  return [`# New in the libraries`, "", `Looked on ${day}. ${fresh.size} new since the last look; ${list.length} on the list, waiting to be added (tools/library-watch.ts).`, "",
    ...failed.map((f) => `- Not reached this time: ${f}`), ...(failed.length ? [""] : []),
    ...libs.flatMap((l) => { const L = list.filter((b) => b.lib === l).sort((a, b) => b.added.localeCompare(a.added)); return [`## ${l} (${L.length})`, "", "| Added | Title | Author | Printed | Note |", "|---|---|---|---|---|", ...L.slice(0, 200).map((b) => `| ${b.added}${fresh.has(b.id) ? " **new**" : ""} | [${cell(b.title)}](${b.url}) | ${cell(b.author)} | ${b.year} | ${b.note ?? ""} |`), ...(L.length > 200 ? ["", `And ${L.length - 200} more in library-watch.json.`] : []), ""]; }),
    "## Left out this week", "", ...Object.entries(left).flatMap(([l, n]) => Object.entries(n).map(([why, k]) => `- ${l}: ${k} ${why}`)), ""].join("\n");
}

if (import.meta.main) {
  const arg = (k: string, d: string) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d), dir = arg("--dir", "data/results"), file = dir + "/library-watch.json", day = new Date().toISOString().slice(0, 10);
  const state = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { at: "", list: [] }, since = arg("--since", lookFrom(state.at));
  const read = (f: string) => JSON.parse(readFileSync(f, "utf8")), items = read("data/scans/items.json").items, ids = (o: any): string[] => (Array.isArray(o) ? o.map((x) => (typeof x === "string" ? x : x.ia ?? x.id)) : Object.keys(o ?? {}));
  // On the site: for good. Looked at and left out: not asked about again.
  const site = new Set<string>([...ids(items), ...ids(items).map((i) => i.replace(/~\d+$/, "")), ...ids(read("data/manuscripts/list.json").items)]), known = new Set([...site, ...ids(read("data/scans/held-out.json").items), ...ids(read("data/scans/left-out.json").items)]);
  const failed: string[] = [], left: Record<string, Record<string, number>> = {}, found: New[] = [];
  for (const [name, ask] of [["archive.org", () => archive(since, known)], ["Project Gutenberg", () => gutenberg(since)], ["ويكي مصدر", () => wikisource(since)]] as [string, () => Promise<{ out: New[]; left: Record<string, number> }>][]) {
    try { const r = await ask(); found.push(...r.out); left[name] = r.left; console.log(name, r.out.length, "new", JSON.stringify(r.left)); } catch (e) { failed.push(`${name} (${(e as Error).message})`); console.log(name, "not reached:", (e as Error).message); }
  }
  const was = new Set<string>(state.list.map((b: New) => b.id)), on = await held([...new Set([...state.list, ...found].filter((b: New) => b.id.startsWith("pg-")).map((b: New) => b.id))]), list = keep(state.list, found, (b) => site.has(b.id) || on.has(b.id)), fresh = new Set(list.filter((b) => !was.has(b.id)).map((b) => b.id));
  // A library that did not answer is asked again from the same day next week.
  writeFileSync(file, JSON.stringify({ at: failed.length ? state.at : day, list }, null, 1) + "\n"); writeFileSync(dir + "/LIBRARY-WATCH.md", report(list, fresh, left, failed, day));
  console.log(`${fresh.size} new, ${list.length} on the list`);
  if (failed.length === 3) process.exit(1);
}
