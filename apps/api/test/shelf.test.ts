// One translated book through the Worker: names, translation, comparison by another contributor, correction, checked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: unknown[] = []): any => ({
  bind: (...v: unknown[]) => prep(sql, v),
  first: async () => (db.prepare(sql).get(...(args as any[])) as any) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...(args as any[])) }),
  run: async () => db.prepare(sql).run(...(args as any[])),
});
const env = { DB: { prepare: (sql: string) => prep(sql), batch: async (st: any[]) => { db.exec("BEGIN"); try { for (const s of st) await s.run(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; } } }, SITE_URL: "https://x", LEASE_HOURS: "6", MAX_OPEN_LEASES: "5" } as any;

// The book's pack: two passages, their list, and the names.
const lines: string[] = [];
let at = 0;
const put = (v: unknown) => { const j = JSON.stringify(v), n = Buffer.byteLength(j), ref = `1:${at}:${n}`; lines.push(j); at += n + 1; return ref; };
const P = [
  ["CHAPTER I", "Mr. Holmes left London in 1887. He did not say a single word to anyone at all. The train was very late on that cold and rainy evening."],
  ["Nobody knew where Holmes had gone. They looked for him in every street of London. In 1890 he came back as if nothing had happened to him."],
];
const A = [
  ["الفصل الأول", "غادر هولمز لندن سنة ١٨٨٧. ولم يقل لأحد من الناس كلمة واحدة على الإطلاق. وتأخر القطار كثيراً في ذلك المساء البارد الماطر."],
  ["لم يعرف أحد إلى أين ذهب هولمز. وبحثوا عنه في كل شارع من شوارع لندن الكثيرة. وفي سنة ١٨٩٠ عاد كأن شيئاً لم يحدث له."],
];
const refs = P.map((paras, i) => put({ paras, kinds: i ? "p" : "hp" })), names = put({ names: [{ src: "Holmes", count: 2, example: P[0][1] }, { src: "London", count: 2, example: P[0][1] }], opening: P[0] });
const idx = put({ at: refs, words: [27, 27], chapters: [{ title: "CHAPTER I", from: 1 }], names });
const pack = lines.join("\n") + "\n";
db.exec("INSERT INTO packs (id, url, bytes, sha256) VALUES (1, 'https://packs.test/1', 1, 'x')");
const addBook = (id: string, rnd = 0.5) => db.prepare("INSERT INTO shelf (id, kind, title, author, lang, subject, meta, idx, passages, words, rnd) VALUES (?, 'translated', 'A Story', 'A. Writer', 'en', 'stories', '{\"url\":\"https://www.gutenberg.org/ebooks/1\"}', ?, 2, 54, ?)").run(id, idx, rnd);
addBook("pg-1");
for (const w of ["story", "writer"]) db.prepare("INSERT INTO shelf_words VALUES (?, ?)").run(w, "pg-1");
db.exec("UPDATE shelf SET find = 'story writer'");

const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const u = String(input);
  if (u === "https://packs.test/1") return new Response(pack);
  if (u === "https://api.github.com/user") { const t = new Headers(init?.headers).get("authorization")?.slice(7) ?? ""; return new Response(JSON.stringify({ login: t, id: t.charCodeAt(0) * 100 + t.length })); }
  return real(input, init);
}) as typeof fetch;

const as = (who: string) => async (path: string, body?: unknown) => {
  const r = await worker.fetch(new Request("https://api.test" + path, { method: body ? "POST" : "GET", headers: { authorization: "Bearer " + who, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} } as any);
  return { status: r.status, ...((await r.json()) as any) };
};
const anna = as("anna"), badr = as("badr"), carl = as("carl");
const send = (who: typeof anna, t: any, result: any) => who("/api/submit", { task: t.task.id, lease: t.lease.id, agent: "x", model: "m-1", result: { task: t.task.id, ...result } });
const book = () => db.prepare("SELECT * FROM shelf WHERE id = 'pg-1'").get() as any;
const noPlant = async <T>(f: () => Promise<T>) => { const r = Math.random; Math.random = () => 0.9; try { return await f(); } finally { Math.random = r; } };
const plant = async <T>(f: () => Promise<T>) => { const r = Math.random; Math.random = () => 0; try { return await f(); } finally { Math.random = r; } };

test("a book nobody has taken counts its passages as open, with no rows", async () => {
  const s = await anna("/api/stats");
  assert.deepEqual(s.tasks.filter((t: any) => t.section === "translate" || t.section === "terms"), [{ section: "translate", status: "open", n: 2 }, { section: "terms", status: "open", n: 1 }]);
  assert.equal((db.prepare("SELECT COUNT(*) AS n FROM tasks").get() as any).n, 0);
});

test("the names come first; while one agent fixes them another gets no passage", async () => {
  const t = await anna("/api/desk/next?section=translate");
  assert.equal(t.task.id, "terms/pg-1"); assert.equal(t.task.names.length, 2); assert.match(t.brief, /Fix one Arabic form/);
  assert.equal((await badr("/api/desk/next?section=translate")).status, 404);
  const v = await send(anna, t, { title_ar: "قصة", author_ar: "أ. كاتب", chapters: ["الفصل الأول"], terms: [{ src: "Holmes", ar: "هولمز" }, { src: "London", ar: "لندن" }] });
  assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(book().title_ar, "قصة");
});

test("each agent gets the next passage, with its names and what stands before it", async () => {
  const a = await anna("/api/desk/next?section=translate"), b = await badr("/api/desk/next?section=translate");
  assert.equal(a.task.id, "translate/pg-1/p0001"); assert.equal(b.task.id, "translate/pg-1/p0002");
  assert.deepEqual(a.task.terms.map((t: any) => t.ar).sort(), ["لندن", "هولمز"]); assert.match(b.task.before, /train was very late/);
  assert.equal((await send(anna, a, { ar: ["الفصل الأول"] })).verdict, "REJECTED");
  assert.equal((await send(anna, a, { ar: A[0] })).verdict, "ACCEPTED");
  assert.equal((await badr("/api/release", { task: b.task.id, lease: b.lease.id, note: "the machine is closing down now" })).status, 200);
  assert.equal(book().translated, 1); assert.equal(book().next, 3);
});

test("the translator never compares its own passage; a missed planted mistake earns nothing and does not count", async () => {
  const a = await anna("/api/desk/next?section=compare");
  assert.equal(a.status, 404);
  assert.equal((await anna("/api/desk/next?section=compare&task=compare/pg-1/p0001-1")).status, 409);
  const b = await plant(() => badr("/api/desk/next?section=translate"));
  assert.equal(b.task.id, "compare/pg-1/p0001-1");
  assert.notEqual(b.task.ar[1], A[0][1], "a sentence was taken out");
  assert.ok(!JSON.stringify(b).includes("plant"));
  const v = await send(badr, b, { reads: "natural", read: [1, 2], errors: [] });
  assert.equal(v.verdict, "ACCEPTED"); assert.equal(v.points, 0); assert.equal(v.spot_check.caught, 0); assert.equal(book().checked, 0);
});

test("errors open a correction, the correction a second comparison, and a clean one checks the passage", async () => {
  const c = await plant(() => carl("/api/desk/next?section=compare"));
  const v = await send(carl, c, { reads: "natural", read: [1, 2], errors: [
    { p: 2, kind: "missing", src: "He did not say a single word to anyone at all.", note: "this sentence was left out" },
    { p: 2, kind: "meaning", src: "cold and rainy", ar: "البارد", note: "a better word is possible here" }] });
  assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(v.spot_check.caught, 1); assert.ok(v.points > 0);
  const m = await anna("/api/desk/next?section=mend");
  assert.equal(m.task.id, "mend/pg-1/p0001-1");
  assert.deepEqual(m.task.errors.map((e: any) => e.kind), ["meaning"], "the planted mistake is not passed on");
  assert.deepEqual(m.task.ar, A[0]);
  assert.equal((await send(anna, m, { ar: { 2: A[0][1].replace("البارد الماطر", "الماطر شديد البرد") } })).verdict, "ACCEPTED");
  const d = await noPlant(() => carl("/api/desk/next?section=compare"));
  assert.equal(d.task.id, "compare/pg-1/p0001-2"); assert.match(d.task.ar[1], /شديد البرد/);
  assert.equal((await send(carl, d, { reads: "natural", read: [1, 2], errors: [] })).verdict, "ACCEPTED");
  assert.equal(book().checked, 1);
  assert.equal((await carl("/api/desk/next?section=translate&task=translate/pg-1/p0001")).status, 409);
});

test("a passage handed back is given out before a new one, and the page shows both texts", async () => {
  const t = await noPlant(() => carl("/api/desk/next?section=translate"));
  assert.equal(t.task.id, "translate/pg-1/p0002"); assert.match(t.task.before, /شديد البرد/);
  assert.equal((await send(carl, t, { ar: [A[1][0] + " {{quran:1:1}}"] })).verdict, "ACCEPTED");
  db.exec("INSERT INTO quotes (id, kind, display, text_key, source) VALUES ('quran/1:1', 'quran', 'بِسْمِ ٱللَّهِ', 'بسم الله', 'x')");
  const p = await anna("/api/shelf/pg-1");
  assert.deepEqual(p.chapters.map((c: any) => [c.title_ar, c.translated, c.checked]), [["الفصل الأول", 2, 1]]);
  assert.deepEqual(p.data.map((x: any) => x.state), ["checked", "draft"]); assert.equal(p.data[0].checked_by, "carl");
  assert.deepEqual(p.sacred, { "quran:1:1": "بِسْمِ ٱللَّهِ" });
  const l = await anna("/api/shelf");
  assert.equal(l.total, 1); assert.equal(l.books[0].title_ar, "قصة"); assert.equal(l.shelves[0].checked, 1);
  assert.equal((await anna("/api/shelf?q=writer")).total, 1); assert.equal((await anna("/api/shelf?q=100%25")).total, 0);
  for (const [q, n] of [["writ stor", 1], ["القصة", 1], ["قصه كاتب", 1], ["قصة هولمز", 0], ["the", 0]] as const) assert.equal((await anna("/api/shelf?q=" + encodeURIComponent(q))).total, n, q);
});

test("a book begun comes before a new one; a goal before the rest", async () => {
  addBook("pg-2", 0.1); addBook("pg-3", 0.9); db.exec("UPDATE shelf SET goal = 1 WHERE id = 'pg-3'");
  assert.equal((await noPlant(() => carl("/api/desk/next?section=terms"))).task.id, "terms/pg-3");
  assert.equal((await noPlant(() => carl("/api/desk/next?section=terms&prefix=terms/pg-2"))).task.id, "terms/pg-2");
});

test("work taken back sends the passage to the start", async () => {
  const sub = db.prepare("SELECT id FROM submissions WHERE task_id = 'translate/pg-1/p0002' AND verdict = 'ACCEPTED'").get() as any;
  const { shelfRevoke } = await import("../src/shelf.ts");
  await env.DB.batch(shelfRevoke(env, "translate/pg-1/p0002"));
  assert.ok(sub.id); assert.equal(book().translated, 1);
  const t = await noPlant(() => badr("/api/desk/next?section=translate&prefix=translate/pg-1"));
  assert.equal(t.task.id, "translate/pg-1/p0002");
  assert.equal((await send(badr, t, { ar: A[1] })).verdict, "ACCEPTED");
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = 'compare/pg-1/p0002-1'").get() as any).status, "open");
});

test("a book begun again opens its passages again, to the same hand too", async () => {
  // What the maintainer runs when a translator withdraws a whole book: the old answers leave the tasks they were for.
  db.exec("UPDATE submissions SET verdict = 'REJECTED', task_id = task_id || '~1' WHERE task_id = 'terms/pg-1' OR task_id LIKE '%/pg-1/%'");
  db.exec("DELETE FROM shelf_passages WHERE book = 'pg-1'");
  db.exec("UPDATE tasks SET status = 'unresolved' WHERE id LIKE '%/pg-1/%'"); db.exec("UPDATE tasks SET status = 'open' WHERE id = 'terms/pg-1'");
  db.exec("UPDATE shelf SET next = 1, translated = 0, checked = 0, terms = NULL WHERE id = 'pg-1'");
  const at = "/api/desk/next?section=translate&prefix=translate/pg-1";
  const n = await anna(at); assert.equal(n.task.id, "terms/pg-1"); assert.match(n.brief, /ولد القلوب/);
  assert.equal((await send(anna, n, { title_ar: "قصة", author_ar: "أ. كاتب", chapters: ["الفصل الأول"], terms: [{ src: "Holmes", ar: "هولمز" }, { src: "London", ar: "لندن" }] })).verdict, "ACCEPTED");
  const t = await anna(at); assert.equal(t.task.id, "translate/pg-1/p0001"); assert.match(t.brief, /Translate the MEANING/);
  assert.equal((await send(anna, t, { ar: A[0] })).verdict, "ACCEPTED"); assert.equal(book().translated, 1);
  const c = await noPlant(() => badr("/api/desk/next?section=compare&prefix=compare/pg-1")); assert.equal(c.task.id, "compare/pg-1/p0001-1");
  const v = await send(badr, c, { reads: "translated", read: [1, 2], errors: [{ p: 2, kind: "literal", src: "He did not say a single word", ar: "ولم يقل لأحد", note: "put over word by word", fix: "ولم ينبس ببنت شفة" }] });
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  const m = await anna("/api/desk/next?section=mend&prefix=mend/pg-1"); assert.equal(m.task.rewrite, true); assert.match(m.brief, /write it again from its meaning/);
});

test("a book taken off the site: not read, listed, found, counted or given out, by name either", async () => {
  addBook("pg-9"); db.prepare("INSERT INTO shelf_words VALUES ('twice', 'pg-9')").run(); db.exec("UPDATE shelf SET find = 'twice' WHERE id = 'pg-9'");
  const { shelfList, shelfCounts, shelfNext } = await import("../src/shelf.ts"), ids = async (q: string) => (await shelfList(env, new URL("https://x/?q=" + q)) as any).books.map((b: any) => b.id), n = async () => (await shelfCounts(env)).find((c) => c.section === "terms")?.n ?? 0;
  assert.deepEqual(await ids("twice"), ["pg-9"]); assert.equal((await anna("/api/shelf/pg-9")).id, "pg-9"); const open = await n();
  db.exec("UPDATE shelf SET kind = 'held' WHERE id = 'pg-9'");
  assert.deepEqual(await ids("twice"), []); assert.ok(!(await ids("")).includes("pg-9")); assert.equal(await n(), open - 1);
  assert.equal((await anna("/api/shelf/pg-9")).status, 404);
  assert.equal(await shelfNext(env, "terms", "terms/pg-9", "zed", [], ""), null); assert.equal(await shelfNext(env, "translate", "translate/pg-9/", "zed", [], ""), null);
});
