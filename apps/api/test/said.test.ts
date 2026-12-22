// What volunteers took down, as the topic pages and the books show it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url)), db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: unknown[] = []): any => ({ bind: (...v: unknown[]) => prep(sql, v), first: async () => (db.prepare(sql).get(...(args as any[])) as any) ?? null, all: async () => ({ results: db.prepare(sql).all(...(args as any[])) }), run: async () => db.prepare(sql).run(...(args as any[])) });
const env = { MADE_INDEX: { works: null, kinds: { dialect: { n: 5, ref: "1:0:1" }, lahn: { n: 5, ref: "1:0:1" }, amiya: { n: 2, ref: "1:0:1" } } }, DB: { prepare: (sql: string) => prep(sql), batch: async () => [] }, SITE_URL: "https://x" } as any;
const get = async (p: string) => { const r = await worker.fetch(new Request("https://api.test" + p), env, { waitUntil() {} } as any); return { status: r.status, ...((await r.json()) as any) }; };
const task = (id: string, payload: any) => db.prepare("INSERT INTO tasks (id, section, payload, price, data_version, status) VALUES (?, ?, ?, 3, 'made', 'open')").run(id, id.split("/")[0], JSON.stringify({ id, section: id.split("/")[0], ...payload }));
const sub = (id: string, owner: string, model: string, output: any, verdict = "ACCEPTED") => db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, points, output) VALUES (?, ?, 'x', ?, '{}', ?, 'x', 3, ?)").run(id, owner, model, verdict, JSON.stringify(output));
const c = (start: number, text: string) => ({ start, end: start + text.length, text }), rec = (...L: any[]) => ({ unit: "u", records: L });
const A = "dialect/0180Sibawayhi.Kitab.T/00001", B = "dialect/0170Khalil.Cayn.T/00002", L = "lahn/0180Sibawayhi.Kitab.T/00001", M = "amiya/masri/00001";
task(A, { book: { title: "الكتاب", part: 3, page: "1/44" }, _cut: { ref: "1:0:1", from: 0, to: 9 }, places: [[0, 4], [50, 54]] });
task(B, { book: { title: "العين", part: 1 }, _cut: { ref: "1:0:1", from: 0, to: 9 }, places: [[0, 4]] });
task(L, { book: { title: "الكتاب", part: 3 }, _cut: { ref: "1:0:1", from: 0, to: 9 }, places: [[0, 4]] });
task(M, { book: { title: "العامية المصرية" }, word: "إيه", meaning: ["what"] });
const tamim = { at: [0, 4], f: { people: c(0, "تميم"), word: c(9, "القلت"), says: c(20, "نقرة في الجبل") } };
sub(A, "anna", "claude-opus", rec(tamim, { at: [50, 54], no: true }));
sub(A, "badr", "gpt-5", rec(tamim, { at: [50, 54], no: true }));
sub(B, "carl", "gemini-3", rec({ at: [0, 4], f: { people: c(0, "هذيل"), word: c(9, "السدفة"), says: c(20, "الظلمة") } }));
sub(L, "anna", "claude-opus", rec({ at: [0, 4], no: true }));
sub(M, "carl", "gemini-3", { unit: "masri/00001", f: { from: "عربي", root: "شيء", fusha: ["أي شيء"], why: "من أي شيء" } });

test("a kind's items come book after book, the oldest first, with what was copied and how sure each is", async () => {
  const r = await get("/api/made?kind=dialect&said=1");
  assert.deepEqual(r.items.map((i: any) => i.title), ["العين", "الكتاب"]);
  const [k, s] = r.items;
  assert.deepEqual(k.places, [{ f: { people: "هذيل", word: "السدفة", says: "الظلمة" }, state: "one", ais: 1 }]);
  assert.equal(s.places.length, 1); // a place that holds nothing is not shown
  assert.deepEqual([s.places[0].state, s.places[0].ais, s.part, s.page, s.work, s.owners], ["agreed", 2, 3, "1/44", "0180Sibawayhi.Kitab.T", ["anna", "badr"]]);
  assert.equal(r.next, null);
});
test("a list goes on from where it stopped", async () => {
  const one = await get("/api/made?kind=dialect&said=1&n=1"), two = await get("/api/made?kind=dialect&said=1&n=1&after=" + encodeURIComponent(one.next));
  assert.equal(one.items[0].id, B); assert.equal(one.next, B); assert.equal(two.items[0].id, A); assert.equal(two.next, null);
});
test("a form shows the thing it is about, and a kind nobody has worked is empty", async () => {
  const r = await get("/api/made?kind=amiya&said=1");
  assert.equal(r.items[0].about.word, "إيه"); assert.deepEqual(r.items[0].places[0].f.fusha, ["أي شيء"]); assert.equal(r.items[0].places[0].fields.from, "one");
  assert.deepEqual((await get("/api/made?kind=lahn&said=1")).items, []); // its one item holds nothing
  assert.equal((await get("/api/made?kind=nothing&said=1")).status, 404);
});
test("one part of a book, of every kind", async () => {
  const r = await get("/api/said?of=0180Sibawayhi.Kitab.T&part=3");
  assert.deepEqual(r.items.map((i: any) => i.id), [A]);
  assert.deepEqual((await get("/api/said?of=0180Sibawayhi.Kitab.T&part=4")).items, []);
  assert.equal((await get("/api/said?of=x&part=a")).status, 400);
});
