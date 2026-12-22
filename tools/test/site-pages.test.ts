// The whole site, drawn here with the API silent: every page that stands on the site's own lists still opens, whole and
// clean, and every address the site itself names leads to a page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
// @ts-ignore: plain JavaScript
import { handle } from "../../apps/site/src/app.js";
// @ts-ignore: plain JavaScript
import { DOORS } from "../../apps/site/src/doors.js";
// @ts-ignore: plain JavaScript
import { TOPICS } from "../../apps/site/src/topics.js";
// @ts-ignore: plain JavaScript
import { authorAt, authorHref, loadWorks } from "../../apps/site/src/works.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../apps/site/public");
const file = (p: string) => { const f = path.join(root, p); return existsSync(f) && statSync(f).isFile() ? f : null; };
const env = { API: { fetch: async () => new Response("{}", { status: 404 }) }, ASSETS: { fetch: async (u: any) => { const f = file(decodeURIComponent(new URL(u.url ?? u).pathname)); return f ? new Response(readFileSync(f)) : new Response("", { status: 404 }); } } };
const ask = async (p: string) => { const r = (await handle(new Request("https://dhadproject.org" + p), env))!; return { s: r?.status, at: r?.headers.get("location"), h: r ? await r.text() : "" }; };
/** Pages that are nothing without the API's own list: with it silent they say the site is busy, never that they do not exist. */
const LISTS = ["/log", "/translations"];
const FIXED = ["/", "/about", "/trust", "/log", "/sources", "/library", "/search", "/quran", "/hadith", "/poetry", "/books", "/language", "/authors", "/meters", "/dictionaries", "/scans", "/narrators", "/proverbs", "/translations", "/give", "/agents", "/use", "/use/vowels", "/people", ...Object.keys(TOPICS).map((k) => "/topics/" + k)];

test("the site has one address: with www, or at its first address, a page sends to the same page here in one step", async () => {
  const go = async (u: string) => { const r = (await handle(new Request(u), env))!; return [r.status, r.headers.get("location")]; };
  assert.deepEqual(await go("https://www.dhadproject.org/quran/2?v=irab"), [301, "https://dhadproject.org/quran/2?v=irab"]);
  assert.deepEqual(await go("https://www.dhadproject.org/hadith.html?h=bukhari/7054"), [301, "https://dhadproject.org/hadith/bukhari/7054"]);
  assert.deepEqual(await go("https://dhad.pages.dev/books/"), [301, "https://dhadproject.org/books"]);
  assert.deepEqual(await go("https://www.dhadproject.org/"), [301, "https://dhadproject.org/"]);
  assert.equal((await go("https://b9c90d5b.dhad.pages.dev/about"))[0], 200); // a copy made to be looked at stays where it is
});

test("every page of the site opens, with one heading, its own name, and no gap in its words", async () => {
  const names = new Map<string, string>();
  for (const p of LISTS) assert.equal((await ask(p)).s, 503, p);
  for (const p of FIXED.filter((x) => !LISTS.includes(x))) {
    const { s, h } = await ask(p), text = h.replace(/<(script|style|code|pre)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ");
    assert.equal(s, 200, p); assert.equal(h.match(/<h1[ >]/g)?.length, 1, p + ": one h1"); assert.match(h, /<html lang="ar" dir="rtl"/);
    const gap = /.{0,40}(undefined|NaN|\[object|\{\w+\}).{0,40}/.exec(text); assert.equal(gap?.[0] ?? "", "", p); assert.ok(!text.includes("·"), p + ": «·» reads as a zero");
    const t = /<title>([^<]+)/.exec(h)![1]; assert.ok(!names.has(t), `${p} and ${names.get(t)} have one name: ${t}`); names.set(t, p);
    assert.match(h, /<meta name="description" content="[^"]{20,}/, p + ": a description");
  }
});
test("every address in the header, the doors and the foot leads to a page", async () => {
  const { h } = await ask("/"), L = new Set([...h.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]).filter((x) => !file(x) && !/^\/(api|mcp|a|data)\b/.test(x))); for (const d of DOORS) for (const [, a] of d.B) L.add(a);
  const needText = /^\/(quran|hadith|poetry|books|narrators|proverbs|dictionaries|translations|scans|word|people)\/./; // their words come from the API
  for (const a of L) if (!needText.test(a) && !LISTS.includes(a.split("?")[0])) { const r = await ask(a.replace(/&amp;/g, "&")); assert.ok(r.s === 200 || (r.s === 301 && r.at), `${a}: ${r.s}`); }
});
test("an author has one page, found by the name as it is written in an address, and old addresses lead to it", async () => {
  const C = await loadWorks(env), w = C.W.find((x: any) => x.who?.startsWith("المتنبي")); assert.equal(authorAt(C, decodeURIComponent(authorHref(w.who).split("/")[2])), w.who);
  assert.equal((await ask(authorHref(w.who))).s, 200); assert.equal((await ask("/authors/" + encodeURIComponent("لا-أحد"))).s, 404);
  const r = await ask("/library?a=" + encodeURIComponent(w.who)); assert.equal(r.s, 301); assert.equal(r.at, authorHref(w.who));
  const seen = new Map<string, string>(); for (const x of C.W) if (x.who) { const a = authorHref(x.who); assert.ok(!seen.has(a) || seen.get(a) === x.who, a); seen.set(a, x.who); }
});
test("the map of the site and the page for assistants name the doors, the branches and the authors", async () => {
  const pages = (await ask("/sitemap-pages.xml")).h, au = (await ask("/sitemap-authors.xml")).h, llms = (await ask("/llms.txt")).h, all = (await ask("/sitemap.xml")).h;
  for (const p of FIXED.filter((x) => x !== "/search")) assert.ok(pages.includes(`https://dhadproject.org${p}</loc>`), p); assert.ok((au.match(/<loc>/g) ?? []).length > 2000); assert.ok(all.includes("sitemap-authors.xml"));
  for (const d of DOORS) for (const [t, a] of d.B) if (a.startsWith("/topics/")) assert.ok(llms.includes(t) && llms.includes(a), t); assert.doesNotMatch(llms, /undefined/);
});
test("an address that leads nowhere says so", async () => { for (const p of ["/nothing", "/topics/none", "/quran/115", "/poetry/none"]) { const r = await ask(p); assert.equal(r.s, 404, p); assert.match(r.h, /لا توجد صفحة/); } });

test("a book that was on the site twice leads to the copy that stayed", async () => {
  const { old } = await import("../../apps/site/src/old.js"), to = (p: string) => old(new URL("https://x" + p), {});
  assert.equal(await to("/translations/pg-3193"), "/translations/pg-3199"); assert.equal(await to("/translations/pg-3198/4"), "/translations/pg-3199"); assert.equal(await to("/scans/bsb00118385/12"), "/scans/MS-BSB-CodArab1328");
  assert.equal(await to("/translations/pg-3199"), ""); assert.equal(await to("/scans/bsb10249668"), "");
});

test("a page kept in the cache is dropped once the page is gone", async () => {
  const kept = new Map<string, Response>(), cache = { match: async (r: Request) => kept.get(r.url)?.clone(), put: async (r: Request, x: Response) => void kept.set(r.url, x), delete: async (r: Request) => kept.delete(r.url) }, waits: Promise<unknown>[] = [];
  const open = async (p: string) => { const r = (await handle(new Request("https://dhadproject.org" + p), env, { cache, waitUntil: (x: Promise<unknown>) => void waits.push(x) }))!; await Promise.all(waits); return r.status; };
  assert.equal(await open("/about"), 200); const [about] = [...kept.keys()]; assert.ok(about);
  const gone = about.replace("/about", "/books/taken-off"); kept.set(gone, new Response("old", { headers: { "x-until": "1" } }));
  assert.equal(await open("/books/taken-off"), 200); assert.ok(!kept.has(gone)); assert.equal(await open("/books/taken-off"), 404); assert.ok(kept.has(about));
});

test("a book left out by hand is on no list of the site", () => {
  const read = (p: string) => JSON.parse(readFileSync(new URL("../../" + p, import.meta.url), "utf8")), D = "apps/site/public/data/";
  const out = new Set(Object.entries(read("data/citation/titles-ar.json").books).filter(([, b]: any) => b.out).map(([k]) => k)), held = new Set(Object.keys(read("data/scans/held-out.json").books));
  assert.ok(out.size > 5 && held.size > 50);
  const left = (id: string) => held.has(id) || out.has(id.split("/").pop()!.split(".").slice(0, 2).join("."));
  for (const [name, ids] of [["catalog", read(D + "catalog.json").works.map((w: any) => w.id)], ["works", read(D + "site/works.json").rows.map((w: any) => w[0])], ["scans", Object.keys(read(D + "scans.json"))], ["cites", Object.keys(read(D + "cites.json"))]] as const) {
    assert.ok(ids.length > 1000, name); assert.deepEqual(ids.filter(left), [], name);
  }
});
