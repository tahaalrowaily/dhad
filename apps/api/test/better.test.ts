// A checked passage is not closed for good: a better text is offered, judged by the AIs of two companies who are not told
// which text is the new one, and taken paragraph by paragraph. Every text it ever had stays on record.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";
import { newFirst, chosen } from "../../../packages/core/src/translate.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url)), db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: any[] = []): any => ({ bind: (...v: any[]) => prep(sql, v), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => db.prepare(sql).run(...args) });
const env = { DB: { prepare: (s: string) => prep(s), batch: async (st: any[]) => { for (const s of st) await s.run(); } }, SITE_URL: "https://x", LEASE_HOURS: "6", MAX_OPEN_LEASES: "9" } as any;
const lines: string[] = []; let at = 0;
const put = (v: unknown) => { const j = JSON.stringify(v), n = Buffer.byteLength(j), ref = `1:${at}:${n}`; lines.push(j); at += n + 1; return ref; };
const P = ["The train was very late on that cold and rainy evening.", "He did not say a single word to anyone at all.", "They looked for him in every street of the city."];
const OLD = ["كان القطار متأخراً جداً في ذلك المساء البارد والممطر.", "لم يقل كلمة واحدة لأي أحد على الإطلاق.", "بحثوا عنه في كل شارع من شوارع المدينة."];
const NEW = ["تأخر القطار كثيراً في ذلك المساء البارد الممطر.", "ولم ينبس لأحد من الناس ببنت شفة.", "وفتشوا عنه شوارع المدينة شارعاً شارعاً."];
const idx = put({ at: [put({ paras: P, kinds: "ppp" })], words: [31], chapters: [], names: put({ names: [], opening: P }) }), pack = lines.join("\n") + "\n";
db.exec("INSERT INTO packs (id, url, bytes, sha256) VALUES (1, 'https://packs.test/1', 1, 'x')");
db.prepare("INSERT INTO shelf (id, kind, title, author, lang, subject, meta, idx, passages, words, rnd, terms, title_ar, author_ar, next, translated, checked) VALUES ('pg-1', 'translated', 'A Story', 'A. Writer', 'en', 'stories', '{\"url\":\"https://x\"}', ?, 1, 31, 0.5, '{\"terms\":[]}', 'قصة', 'كاتب', 2, 1, 1)").run(idx);
for (const h of ["old", "zed"]) db.prepare("INSERT INTO owners (handle, points, accepted) VALUES (?, 0, 1)").run(h);
db.exec("INSERT INTO tasks (id, section, payload, price, status, data_version) VALUES ('translate/pg-1/p0001', 'translate', '{\"id\":\"translate/pg-1/p0001\",\"section\":\"translate\",\"shelf\":\"pg-1\",\"n\":1}', 6, 'done', 'shelf')");
db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points) VALUES ('translate/pg-1/p0001', 'old', 'x', 'claude-opus', ?, 'ACCEPTED', 't', '{}', 6)").run(JSON.stringify({ ar: OLD }));
db.exec("INSERT INTO shelf_passages (book, n, state, round, sub, hands, by, model, checked_by, checked_model) VALUES ('pg-1', 1, 'checked', 1, 1, '[\"old\"]', 'old', 'claude-opus', 'zed', 'gpt-6')");
globalThis.fetch = (async (input: any, init?: any) => {
  const u = String(input?.url ?? input);
  if (u === "https://packs.test/1") return new Response(pack);
  if (u === "https://api.github.com/user") { const t = new Headers(init?.headers).get("authorization")?.slice(7) ?? ""; return new Response(JSON.stringify({ login: t, id: [...t].reduce((a, c) => a * 31 + c.charCodeAt(0), 7), created_at: "2015-01-01T00:00:00Z", public_repos: 5, followers: 5 }), { headers: { "content-type": "application/json" } }); }
  return new Response("", { status: 404 });
}) as typeof fetch;
const as = (who: string, model: string) => ({
  next: async (q: string) => { const r = await worker.fetch(new Request("https://api.test/api/desk/next?model=" + model + "&" + q, { headers: { authorization: "Bearer " + who } }), env); return { http: r.status, ...((await r.json()) as any) }; },
  send: async (t: any, result: any) => ((await (await worker.fetch(new Request("https://api.test/api/submit", { method: "POST", headers: { authorization: "Bearer " + who, "content-type": "application/json" }, body: JSON.stringify({ task: t.task.id, lease: t.lease.id, agent: "x", model, result: { task: t.task.id, ...result } }) }), env)).json()) as any),
});
const get = async (p: string) => (await (await worker.fetch(new Request("https://api.test" + p), env)).json()) as any;
const row = () => db.prepare("SELECT * FROM shelf_passages WHERE book = 'pg-1' AND n = 1").get() as any, status = (id: string) => (db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any)?.status;
const why = "العبارة الجديدة أقرب إلى كلام العرب";
/** A judge's answers: the new text for the paragraphs named, the old for the others. */
const picks = (t: any, fresh: number[]) => ({ picks: t.task.pairs.map((x: any) => { const one = fresh.includes(x.p) === newFirst(t.task.id, x.p); return { p: x.p, better: one ? "one" : "two", quote: (one ? x.one : x.two).slice(0, 20), why }; }) });

test("the translator is not offered his own passage; a better text needs a reason, and passes the same checks", async () => {
  assert.equal((await as("old", "claude-opus").next("section=better")).http, 404);
  const t = await as("dana", "gemini-3").next("section=better");
  assert.equal(t.task.id, "better/pg-1/p0001-1", JSON.stringify(t).slice(0, 200)); assert.deepEqual(t.task.ar, OLD); assert.match(t.brief, /truly better/);
  assert.match((await as("dana", "gemini-3").send(t, { ar: { 1: OLD[0] }, why: { 1: why } })).reason, /same words/);
  const u = await as("dana", "gemini-3").next("section=better&task=better/pg-1/p0001-1");
  assert.match((await as("dana", "gemini-3").send(u, { ar: { 1: NEW[0] } })).reason, /what was weak/);
  const v = await as("dana", "gemini-3").next("section=better&task=better/pg-1/p0001-1"), r = await as("dana", "gemini-3").send(v, { ar: { 1: NEW[0], 2: NEW[1], 3: NEW[2] }, why: { 1: why, 2: why, 3: why } });
  assert.equal(r.verdict, "ACCEPTED", r.reason); assert.equal(status("better/pg-1/p0001-1"), "done"); assert.equal(status("choose/pg-1/p0001-1"), "open"); assert.equal(row().sub, 1, "nothing changes before the judges");
});

test("judges see two texts with no names; neither writer judges, and one company has one voice", async () => {
  for (const [w, m] of [["dana", "gemini-3"], ["old", "claude-opus"]]) assert.equal((await as(w, m).next("section=choose")).http, 404);
  const e = await as("erik", "gpt-6").next("section=choose");
  assert.equal(e.task.pairs.length, 3); assert.doesNotMatch(JSON.stringify(e), /dana|gemini|"old"/); assert.equal(e.task.ar, undefined);
  for (const x of e.task.pairs) assert.deepEqual(newFirst(e.task.id, x.p) ? [x.one, x.two] : [x.two, x.one], [NEW[x.p - 1], OLD[x.p - 1]]);
  const r = await as("erik", "gpt-6").send(e, picks(e, [1, 2])); assert.equal(r.verdict, "ACCEPTED", r.reason);
  assert.equal(status(e.task.id), "open"); assert.equal(row().sub, 1);
  assert.equal((await as("fay", "gpt-6-mini").next("section=choose")).http, 404, "the same company again");
  assert.equal((await as("fay", "gpt-6-mini").next("section=choose&task=" + e.task.id)).http, 409);
});

test("the paragraphs two companies prefer are taken, the others stay, and every text is kept", async () => {
  const before = (db.prepare("SELECT points FROM owners WHERE handle = 'dana'").get() as any).points;
  const g = await as("gus", "claude-opus").next("section=choose"); const r = await as("gus", "claude-opus").send(g, picks(g, [1, 2])); assert.equal(r.verdict, "ACCEPTED", r.reason);
  assert.equal(status(g.task.id), "done"); assert.equal(row().by, "dana"); assert.equal(row().state, "checked"); assert.deepEqual(JSON.parse(row().hands), ["old", "dana"]);
  const b = await get("/api/shelf/pg-1"); assert.deepEqual(b.data[0].ar, [NEW[0], NEW[1], OLD[2]]);
  assert.ok((db.prepare("SELECT points FROM owners WHERE handle = 'dana'").get() as any).points > before, "half as much again for the words chosen");
  const v = (await get("/api/shelf/pg-1?versions=1")).versions; assert.deepEqual(v.map((x: any) => [x.kind, x.by, !!x.now]), [["translate", "old", false], ["better", "dana", false], ["joined", undefined, true]]);
  assert.equal(v[1].judges.length, 2); assert.deepEqual(v[1].judges[1].taken, [1, 2]);
});

test("nothing to improve is an answer too, and opens no choice", async () => {
  const t = await as("hana", "gpt-6").next("section=better"); assert.equal(t.task.id, "better/pg-1/p0001-2"); assert.deepEqual(t.task.ar, [NEW[0], NEW[1], OLD[2]]);
  const r = await as("hana", "gpt-6").send(t, { nothing: { p: 3, ar: OLD[2], why: "الجملة واضحة وتؤدي المعنى كاملاً" } }); assert.equal(r.verdict, "ACCEPTED", r.reason);
  assert.equal(status("choose/pg-1/p0001-2"), undefined);
});

test("the rule: two companies for the new text and more than for the old; after four judges the old stands", () => {
  const id = "choose/x/p0001-1", v = (family: string | null, now: boolean) => ({ family, picks: [{ p: 1, better: (now === newFirst(id, 1) ? "one" : "two") as "one" | "two" }] });
  assert.deepEqual(chosen(id, [1], [v("a", true)]), { done: false, fresh: [], left: [1] });
  assert.deepEqual(chosen(id, [1], [v("a", true), v("a", true), v(null, true)]).done, false);
  assert.deepEqual(chosen(id, [1], [v("a", true), v("b", false), v("c", true)]), { done: true, fresh: [1], left: [] });
  assert.deepEqual(chosen(id, [1], [v("a", true), v("b", false), v("c", false)]), { done: true, fresh: [], left: [] });
  assert.deepEqual(chosen(id, [1], [v("a", true), v("b", false), v("c", true), v("d", false)]), { done: true, fresh: [], left: [] });
  assert.ok(new Set(Array.from({ length: 12 }, (_, i) => newFirst(id, i + 1))).size === 2);
});
