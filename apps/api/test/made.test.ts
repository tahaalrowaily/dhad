// Tasks kept in files, through the Worker: open without rows, a row when one is taken, checked, agreed, disputed, settled.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";
import { cutText } from "../../../packages/core/src/cut.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: unknown[] = []): any => ({
  bind: (...v: unknown[]) => prep(sql, v),
  first: async () => (db.prepare(sql).get(...(args as any[])) as any) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...(args as any[])) }),
  run: async () => db.prepare(sql).run(...(args as any[])),
});

// The pack: one part of a book as its file has it, and the two kinds' items that point into it.
const lines: string[] = [];
let at = 0;
const put = (v: unknown) => { const j = JSON.stringify(v), n = Buffer.byteLength(j), ref = `1:${at}:${n}`; lines.push(j); at += n + 1; return ref; };
const W = "0400Muallif.Kitab.Test", raw = "# وتقول: امتلأت بطنه، والعامة تقول PageV01P003 امتليت. وتقول: هو الجورب،\n~~ولا تقل الشراب.\n### | باب آخر\n# والقلت في لغة تميم نقرة في الجبل، وفي لغة أهل الحجاز البئر.";
const cutAt = (from: number, to: number, ws: string[]) => { const t = cutText(raw, from, to); return ws.flatMap((w) => { const s = t.indexOf(w); assert.ok(s >= 0, w); return [s, s + w.length]; }); };
const part = put(raw), mid = raw.indexOf("### |"), book = { title: "كتاب في اللغة", author: "مؤلف" };
const lahn = put({ book, units: [[part, 0, mid, cutAt(0, mid, ["والعامة تقول", "ولا تقل"]), 1, "1/3"]] });
const dialect = put({ book, units: [[part, mid, raw.length, cutAt(mid, raw.length, ["لغة تميم", "لغة أهل الحجاز"]), 1, "1/4", "باب آخر"]] });
const many = put({ book, parts: [put(Array.from({ length: 100 }, () => [part, 0, mid, cutAt(0, mid, ["ولا تقل"]), 1, null])), put([[part, 0, mid, cutAt(0, mid, ["والعامة تقول"]), 1, null]])] });
// A kind of forms: its items carry their own payload.
const amiya = put({ book: { title: "العامية المصرية" }, units: [{ word: "إيه", sound: "/ʔeː/", dialect: "العامية المصرية", meaning: ["what"], price: 4 }] });
const hand = put({ book: { title: "كتاب في الطب", library: "مجموعة ويلكم في لندن", shelfmark: "MS Arabic 1" }, units: [{ photo: 3, folio: "right", image: "https://img.test/3.jpg", price: 4 }, { photo: 3, folio: "left", image: "https://img.test/3b.jpg", price: 4 }] });
const modern = put({ book: { title: "الحوسبة", title_en: "computing" }, units: [1, 2].map((n) => ({ term: "load balancing " + n, about: "distributing work over several computers", page_url: "https://www.wikidata.org/wiki/Q" + n, price: 8 })) });
// Where two copies differ: the text's own word, and what another print has there.
const vcut = cutAt(0, mid, ["الجورب", "الشراب"]), variant = put({ book, prints: ["طبعة القاهرة"], units: [[part, 0, mid, vcut, 1, "1/3", null, [[["الحورب", [0]]], [["السراب", [0]]]]]] });
const MADE_INDEX = { works: put({ [W]: ["lahn", "dialect"], "0500Akhar.Kitab.Test": ["lahn"] }), kinds: { variant: { n: 1, ref: put([[W, 1, variant]]) }, lahn: { n: 102, ref: put([[W, 1, lahn], ["0500Akhar.Kitab.Test", 101, many]]) }, dialect: { n: 1, ref: put([[W, 1, dialect]]) }, amiya: { n: 1, ref: put([["wiktionary-misr", 1, amiya]]) }, hand: { n: 2, ref: put([["wellcome-b1", 2, hand]]) }, modern: { n: 2, ref: put([["wikidata-computing", 2, modern]]) } } };
const pack = lines.join("\n") + "\n";
db.exec("INSERT INTO packs (id, url, bytes, sha256) VALUES (1, 'https://packs.test/made', 1, 'x')");
const env = { MADE_INDEX, DB: { prepare: (sql: string) => prep(sql), batch: async (st: any[]) => { db.exec("BEGIN"); try { for (const s of st) await s.run(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; } } }, SITE_URL: "https://x", LEASE_HOURS: "6", MAX_OPEN_LEASES: "5" } as any;

const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const u = String(input);
  if (u === "https://packs.test/made") return new Response(pack);
  if (u === "https://uni.example.edu/ar/networks") return new Response("<html><body><p>تستعمل الشبكات مُوازنة الأحمال لتوزيع الطلبات على الخوادم، ويسمى هذا أيضاً تقاسم العبء بين الأجهزة.</p></body></html>", { headers: { "content-type": "text/html; charset=utf-8" } });
  if (u === "https://api.github.com/user") { const t = new Headers(init?.headers).get("authorization")?.slice(7) ?? ""; return new Response(JSON.stringify({ login: t, id: t.charCodeAt(0) * 100 + t.length })); }
  return real(input, init);
}) as typeof fetch;
const as = (who: string) => async (path: string, body?: unknown) => {
  const r = await worker.fetch(new Request("https://api.test" + path, { method: body ? "POST" : "GET", headers: { authorization: "Bearer " + who, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} } as any);
  return { status: r.status, ...((await r.json()) as any) };
};
const anna = as("anna"), badr = as("badr"), carl = as("carl");
const send = (who: typeof anna, t: any, model: string, result: any) => who("/api/submit", { task: t.task.id, lease: t.lease.id, agent: "x", model, result: { task: t.task.id, ...result } });
const status = (id: string) => (db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any)?.status;
const rows = () => (db.prepare("SELECT COUNT(*) AS n FROM tasks").get() as any).n;
const L = `lahn/${W}/00001`, D = `dialect/${W}/00001`;
const right = [{ n: 1, right: "امتلأت", wrong: "امتليت" }, { n: 2, right: "الجورب", wrong: "الشراب" }];

test("items kept in files are open, counted and readable, with no rows", async () => {
  const s = await anna("/api/stats");
  assert.deepEqual(s.tasks.filter((t: any) => /lahn|dialect/.test(t.section)), [{ section: "lahn", status: "open", n: 102 }, { section: "dialect", status: "open", n: 1 }]);
  const t = await anna("/api/tasks/" + encodeURIComponent(L));
  assert.equal(t.task.text, "وتقول: امتلأت بطنه، والعامة تقول امتليت. وتقول: هو الجورب، ولا تقل الشراب."); assert.deepEqual(t.task.places.map((p: any) => p.words), ["والعامة تقول", "ولا تقل"]);
  assert.equal(t.task.book.page, "1/3"); assert.equal((await anna(`/api/tasks/${encodeURIComponent(`lahn/${W}/00002`)}`)).status, 404);
  const w = await anna(`/api/work?k=lahn/${W}/*`); assert.equal(w.work[`lahn/${W}/*`].open, 1); assert.equal(w.work[`lahn/${W}/*`].next, L);
  assert.deepEqual((await anna("/api/made")).kinds.map((k: any) => [k.kind, k.n]), [["variant", 1], ["lahn", 102], ["dialect", 1], ["amiya", 1], ["hand", 2], ["modern", 2]]); assert.equal((await anna("/api/made?kind=lahn")).works.length, 2);
  assert.equal(rows(), 0);
});

test("one is taken: it gets a row; a wrong copy is refused, a right one accepted; a check needs no row", async () => {
  const dry = await anna("/api/check", { task: L, result: { task: L, records: right } }); assert.equal(dry.verdict, "ACCEPTED", dry.reason); assert.equal(rows(), 0);
  const t = await anna(`/api/desk/next?task=${encodeURIComponent(L)}&model=claude-opus`);
  assert.equal(t.task.id, L, t.error); assert.equal(status(L), "leased"); assert.match(t.brief, /لحن العامة/); assert.match(t.brief, /HOW TO DO THIS WELL/); assert.equal(t.price, 4);
  const no = await send(anna, t, "claude-opus", { records: [{ n: 1, right: "امتلأ", wrong: "امتليت" }, right[1]] }); assert.equal(no.verdict, "REJECTED"); assert.match(no.reason, /not word for word/);
  const ok = await send(anna, t, "claude-opus", { records: right }); assert.equal(ok.verdict, "ACCEPTED", ok.reason); assert.equal(ok.points > 0, true);
  assert.equal(status(L), "open");
  assert.equal((await anna(`/api/desk/next?task=${encodeURIComponent(L)}`)).status, 409);
});

test("two of two companies who agree close it", async () => {
  const t = await badr("/api/desk/next?section=lahn&model=gpt-6");
  assert.equal(t.task.id, L, "what waits for a second reader comes first");
  const v = await send(badr, t, "gpt-6", { records: right }); assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(status(L), "done");
});

test("where they differ, a third is asked about that place alone", async () => {
  const a = await anna("/api/desk/next?section=dialect&model=claude-opus"); assert.equal(a.task.id, D, a.error); assert.equal(a.task.head, "باب آخر");
  const one = { n: 1, people: "تميم", word: "القلت", says: "نقرة في الجبل" };
  const v1 = await send(anna, a, "claude-opus", { records: [one, { n: 2, people: "أهل الحجاز", word: "القلت", says: "البئر" }] }); assert.equal(v1.verdict, "ACCEPTED", v1.reason);
  const b = await badr("/api/desk/next?section=dialect&model=gpt-6"); assert.equal(b.task.id, D, b.error);
  const v2 = await send(badr, b, "gpt-6", { records: [one, { n: 2, no: true }] }); assert.equal(v2.verdict, "ACCEPTED", v2.reason);
  assert.equal(status(D), "unresolved"); assert.equal(status("third/" + D), "open");
  const c = await carl("/api/desk/next?section=third&model=gemini-3"); assert.equal(c.task.of, D, c.error); assert.equal(c.task.places.length, 1);
  assert.match(c.task.places[0].text, /⟦لغة أهل الحجاز⟧/);
  const pick = /people=/.test(c.task.places[0].a) ? "a" : "b";
  const v = await carl("/api/submit", { task: c.task.id, lease: c.lease.id, agent: "x", model: "gemini-3", result: { task: c.task.id, places: [{ n: 1, pick, why: "the book says what the people of the Hijaz mean" }] } });
  assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(status(D), "done");
});

test("the rest is still open: at random, of one work, and to its end", async () => {
  const last = await badr(`/api/desk/next?section=lahn&prefix=${encodeURIComponent("lahn/0500Akhar.Kitab.Test/00101")}&model=gpt-6`); assert.equal(last.task?.id, "lahn/0500Akhar.Kitab.Test/00101", last.error);
  const t = await carl("/api/desk/next?section=lahn&model=gemini-3"); assert.match(t.task.id, /^lahn\/0500Akhar\.Kitab\.Test\/\d{5}$/, t.error);
  const left = async () => (await carl("/api/work?k=" + encodeURIComponent("lahn/0500Akhar.Kitab.Test/*"))).work["lahn/0500Akhar.Kitab.Test/*"];
  const w0 = await left(); assert.equal(w0.total, 101); assert.equal(w0.held, 2); assert.equal(w0.open, 99);
  const w = await badr(`/api/desk/next?work=${encodeURIComponent("0500Akhar.Kitab.Test/")}&model=gpt-6`); assert.match(w.task?.id ?? "", /^lahn\/0500Akhar/, w.error);
  const gone = await badr(`/api/desk/next?work=${encodeURIComponent(W + "/")}&model=gpt-6`); assert.equal(gone.finished, true);
});

test("a form: refused, accepted, agreed field by field, and a third for the field in dispute", async () => {
  const H = "hand/wellcome-b1/00001", ask = async (who: typeof anna, model: string) => { const t = await who(`/api/desk/next?task=${encodeURIComponent(H)}&model=${model}`); assert.equal(t.task?.id, H, t.error); return t; };
  const page = { script: "نسخ", lines: 21, vowels: "some", first: "المظلم ثم نخرج عن البيت", last: "فان انفتح الانف", margin: "yes", colour: "yes" };
  const a = await ask(anna, "claude-opus"); assert.equal(a.task.image, "https://img.test/3.jpg"); assert.match(a.brief, /MS Arabic 1/); assert.match(a.brief, /"script"/); assert.equal(a.price, 4);
  const no = await send(anna, a, "claude-opus", { ...page, vowels: "many" }); assert.equal(no.verdict, "REJECTED"); assert.match(no.reason, /"vowels" is one of/);
  assert.equal((await send(anna, a, "claude-opus", page)).verdict, "ACCEPTED"); assert.equal(status(H), "open");
  const b = await ask(badr, "gpt-6"); assert.equal((await send(badr, b, "gpt-6", { ...page, lines: 20 })).verdict, "ACCEPTED"); assert.equal(status(H), "unresolved");
  const c = await carl("/api/desk/next?section=third&model=gemini-3"); assert.equal(c.task.of, H, c.error); assert.deepEqual(c.task.places.map((p: any) => [p.at, p.a, p.b]), [["lines", "20", "21"]]); assert.equal(c.task.original.image, "https://img.test/3.jpg");
  const v = await carl("/api/submit", { task: c.task.id, lease: c.lease.id, agent: "x", model: "gemini-3", result: { task: c.task.id, places: [{ n: 1, pick: "b", why: "counted twice on the image: twenty-one" }] } });
  assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(status(H), "done");
  const e = await anna(`/api/desk/next?section=hand&model=claude-opus`); assert.equal(e.task.id, "hand/wellcome-b1/00002", e.error);
  const v2 = await send(anna, e, "claude-opus", { blank: true }); assert.equal(v2.verdict, "ACCEPTED", v2.reason); assert.equal(v2.points <= 1, true);
});

test("a form that asks the dictionaries: a root they do not have is refused", async () => {
  db.exec("INSERT INTO dict_index (task_id, base, root, letter) SELECT id, 'd', 'شيء', 'ش' FROM tasks LIMIT 1");
  const t = await anna("/api/desk/next?section=amiya&model=claude-opus"); assert.equal(t.task?.id, "amiya/wiktionary-misr/00001", t.error); assert.match(t.brief, /Word: إيه/);
  const bad = await send(anna, t, "claude-opus", { from: "عربي", root: "قلفط", fusha: ["ما"], why: "من أي شيء هو وسقط آخرها" }); assert.equal(bad.verdict, "REJECTED"); assert.match(bad.reason, /not a root/);
  const ok = await send(anna, t, "claude-opus", { from: "عربي", root: "شيء", fusha: ["ما", "ماذا"], why: "من أي شيء هو وسقط آخرها" }); assert.equal(ok.verdict, "ACCEPTED", ok.reason);
  assert.equal(status("amiya/wiktionary-misr/00001"), "open", "three companies read a word's origin");
});

test("the word two copies differ in: asked blind, checked, agreed, and a third asked where two differ", async () => {
  const V = `variant/${W}/00001`, get = async (who: typeof anna, model: string) => { const t = await who(`/api/desk/next?task=${encodeURIComponent(V)}&model=${model}`); assert.equal(t.task?.id, V, t.error); return t; };
  const a = await get(anna, "claude-opus"); assert.match(a.task.text, /هو ⟦1⟧، ولا تقل ⟦2⟧/); assert.ok(!/القاهرة|readings|"at"/.test(JSON.stringify(a.task))); assert.match(a.brief, /HOW TO DO THIS WELL/); assert.equal(a.price, 4);
  const say = (t: any, w1: string, w2: string) => ({ picks: [w1, w2].map((w, i) => ({ n: i + 1, pick: ["a", "b"].find((k) => t.task.places[i][k] === w) ?? w, why: "هو المعروف عند أهل اللغة" })) });
  const open = await carl("/api/tasks/" + encodeURIComponent(V)); assert.ok(!/القاهرة|readings/.test(JSON.stringify(open.task)), "the open task does not say which copy has which word");
  const dry = await anna("/api/check", { task: V, result: { task: V, ...say(a, "الجورب", "الشراب") } }); assert.equal(dry.verdict, "ACCEPTED", dry.reason);
  const no = await send(anna, a, "claude-opus", { picks: say(a, "الجورب", "الشراب").picks.slice(1) }); assert.equal(no.verdict, "REJECTED"); assert.match(no.reason, /every place once/);
  const one = await send(anna, a, "claude-opus", say(a, "الجورب", "الشراب")); assert.equal(one.verdict, "ACCEPTED", one.reason); assert.equal(status(V), "open");
  const b = await get(badr, "gpt-6"); const two = await send(badr, b, "gpt-6", say(b, "الجورب", "السراب")); assert.equal(two.verdict, "ACCEPTED", two.reason); assert.equal(status(V), "unresolved");
  const c = await carl("/api/desk/next?section=third&model=gemini-3"); assert.equal(c.task.of, V, c.error); assert.equal(c.task.places.length, 1); assert.deepEqual([c.task.places[0].a, c.task.places[0].b].sort(), ["«السراب»", "«الشراب»"]); assert.ok(!/القاهرة|readings/.test(JSON.stringify(c.task)));
  const pick = c.task.places[0].a === "«الشراب»" ? "a" : "b", v = await carl("/api/submit", { task: c.task.id, lease: c.lease.id, agent: "x", model: "gemini-3", result: { task: c.task.id, places: [{ n: 1, pick, why: "the passage names what is worn, not a mirage" }] } });
  assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(status(V), "done");
  const s = (await anna(`/api/said?of=${encodeURIComponent(W)}&part=1`)).items.find((x: any) => x.kind === "variant"); assert.deepEqual(s.places.map((p: any) => [p.f.right, p.f.other, p.state, p.word]), [["الجورب", ["الحورب"], "agreed", "الجورب"], ["الشراب", ["السراب"], "settled", "الشراب"]]); assert.equal(s.places[0].from, 0); assert.ok(s.places[0].f.why);
});

test("a file that cannot be read takes only its own items out", async () => {
  const gone = { ...env, MADE_INDEX: { works: "7:0:9", kinds: { lahn: { n: 3, ref: "7:0:9" } } } }, ask = async (p: string) => worker.fetch(new Request("https://api.test" + p, { headers: { authorization: "Bearer anna" } }), gone, { waitUntil() {} } as any);
  assert.equal((await ask("/api/tasks/" + encodeURIComponent("lahn/9999Ghayr.Kitab.Test/00001"))).status, 404);
  assert.ok((await ask("/api/desk/next?model=claude-opus")).status < 500); assert.equal((await ask("/api/stats")).status, 200);
});

test("a modern term: a page without the words is refused; one shared name agrees, two names go to a third", async () => {
  const take = async (who: typeof anna, model: string, id: string) => { const t = await who(`/api/desk/next?task=${encodeURIComponent(id)}&model=${model}`); assert.equal(t.task?.id, id, t.error); return t; };
  const M = "modern/wikidata-computing/00001", N = "modern/wikidata-computing/00002", url = "https://uni.example.edu/ar/networks";
  const one = { arabic: ["موازنة الأحمال", "توزيع الحمل"], url, quote: "تستعمل الشبكات موازنة الأحمال لتوزيع الطلبات" }, two = { arabic: ["تقاسم العبء"], url, quote: "ويسمى هذا أيضا تقاسم العبء بين الأجهزة" };
  const a = await take(anna, "claude-opus", M); assert.match(a.brief, /Term: load balancing 1/); assert.equal(a.price, 8);
  const no = await send(anna, a, "claude-opus", { ...one, quote: "كلمات ليست في الصفحة عن موازنة الأحمال" }); assert.equal(no.verdict, "REJECTED"); assert.match(no.reason, /not on that page/);
  const ok = await send(anna, a, "claude-opus", one); assert.equal(ok.verdict, "ACCEPTED", ok.reason); assert.equal(ok.points, 8);
  const b = await take(badr, "gpt-6", M); assert.equal((await send(badr, b, "gpt-6", { ...one, arabic: ["موازنة الأحمال"] })).verdict, "ACCEPTED"); assert.equal(status(M), "done");
  for (const [who, model, said] of [[anna, "claude-opus", one], [badr, "gpt-6", two]] as const) { const t = await take(who, model, N), v = await send(who, t, model, said); assert.equal(v.verdict, "ACCEPTED", v.reason); }
  assert.equal(status(N), "unresolved");
});

test("a book taken off the site: its items are not counted, listed or given out, and the others stay", async () => {
  const held = { ...env, MADE_HELD: { "0500Akhar.Kitab.Test": { lahn: 101 } } }, ask = async (p: string) => worker.fetch(new Request("https://api.test" + p, { headers: { authorization: "Bearer zed" } }), held, { waitUntil() {} } as any);
  const { madeTasks } = await import("../src/made.ts"), all = madeTasks(env), now = madeTasks(held);
  assert.equal((await all.list("lahn") as any).works.length, 2); assert.deepEqual((await now.list("lahn") as any).works, [{ work: W, n: 1 }]);
  assert.equal((await now.list(null) as any).kinds.find((k: any) => k.kind === "lahn").n, 1);
  assert.equal(now.counted([] as any[]).find((c: any) => c.section === "lahn").n, 1);
  assert.equal(await now.random("lahn", "lahn/0500Akhar.Kitab.Test/"), null); assert.equal(await now.ofWork("0500Akhar.Kitab.Test/", ["lahn"]), null);
  assert.equal((await now.left("lahn/0500Akhar.Kitab.Test/")).n, 0);
  assert.equal(await now.row("lahn/0500Akhar.Kitab.Test/00100"), null); assert.ok(await all.row("lahn/0500Akhar.Kitab.Test/00100") !== undefined);
  assert.equal((await ask("/api/tasks/" + encodeURIComponent("lahn/0500Akhar.Kitab.Test/00100"))).status, 404);
});
