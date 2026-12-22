// Finding a second source, end to end: the task comes from a file, gets a row when it is taken, the program opens what
// the agent brings, and the text's list of sources grows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";
import { taskFiles } from "../../../packages/core/src/taskfile.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url)), db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).filter((f) => /^\d/.test(f)).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: any[] = []): any => ({ bind: (...v: any[]) => prep(sql, v), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => db.prepare(sql).run(...args) });
const env = { DB: { prepare: (s: string) => prep(s), batch: async (st: any[]) => { for (const s of st) await s.run(); } }, SITE_URL: "https://x", LEASE_HOURS: "6", MAX_OPEN_LEASES: "9" } as any;

const L = ["قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل", "فتوضح فالمقراة لم يعف رسمها لما نسجتها من جنوب وشمأل", "ترى بعر الآرام في عرصاتها وقيعانها كأنه حب فلفل"];
const tasks = Array.from({ length: 40 }, (_, i) => ({ id: `source/D${i % 2}/p${String(i).padStart(4, "0")}`, section: "source", of: `meter/D${i % 2}/p${String(i).padStart(4, "0")}`, what: "poem", title: "ديوان امرئ القيس", author: "امرؤ القيس", ours: { name: "نسخة", url: "https://github.com/OpenITI/x/blob/1/data/a" }, lines: L, price: 12 }));
const { files, directory } = taskFiles(tasks, 900001);
for (const f of files) db.prepare("INSERT INTO packs (id, url, bytes, sha256) VALUES (?, ?, ?, '')").run(f.pack, "https://files.test/" + f.pack, f.bytes.length);
db.prepare("INSERT INTO snapshots (key, value, at) VALUES ('task-files', ?, 1)").run(JSON.stringify(directory));

const seen: string[] = [];
globalThis.fetch = (async (input: any, init?: any) => {
  const u = String(input?.url ?? input); seen.push(u);
  if (u === "https://api.github.com/user") { const t = new Headers(init?.headers).get("authorization")?.slice(7) ?? ""; return new Response(JSON.stringify({ login: t, id: t.charCodeAt(0) * 100 + t.length, created_at: "2015-01-01T00:00:00Z", public_repos: 5, followers: 5 }), { headers: { "content-type": "application/json" } }); }
  const f = files.find((x) => u === "https://files.test/" + x.pack); if (f) return new Response(f.bytes as any);
  if (u === "https://poems.org/1") return new Response(`<html><body>${L.join("<br>").replace("فلفل", "قرنفل")}<p>طبعة دار صادر، بيروت 1958</p></body></html>`, { headers: { "content-type": "text/html; charset=utf-8" } });
  if (u === "https://poems.org/moved") return new Response(null, { status: 302, headers: { location: "https://127.0.0.1/secret" } });
  if (u === "https://poems.org/pdf") return new Response("x", { headers: { "content-type": "application/pdf" } });
  if (u === "https://archive.org/metadata/diwan1") return new Response(JSON.stringify({ metadata: { title: "ديوان امرئ القيس", creator: "امرؤ القيس", date: "1877", mediatype: "texts", imagecount: "210" } }), { headers: { "content-type": "application/json" } });
  return new Response("", { status: 404 });
}) as typeof fetch;
const as = (who: string) => async (path: string, body?: unknown) => { const r = await worker.fetch(new Request("https://api.test" + path, { method: body ? "POST" : "GET", headers: { authorization: "Bearer " + who, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env); return { http: r.status, ...((await r.json()) as any) }; };
const anna = as("anna"), basil = as("basil"), rows = () => (db.prepare("SELECT COUNT(*) AS n FROM tasks").get() as any).n as number;
let clock = 0; const now = Date.now.bind(Date); Date.now = () => now() + clock;
const openCount = async () => { clock += 61e3; db.exec("DELETE FROM snapshots WHERE key != 'task-files'"); return (await anna("/api/stats")).tasks.find((t: any) => t.section === "source" && t.status === "open")?.n ?? 0; };
let taken: any;

test("the tasks are open, countable and readable with no rows", async () => {
  assert.equal(await openCount(), 40); assert.equal(rows(), 0);
  assert.equal((await anna("/api/tasks/" + encodeURIComponent("source/D1/p0007"))).task.of, "meter/D1/p0007");
  assert.equal((await anna("/api/tasks/" + encodeURIComponent("source/D1/p0099"))).http, 404);
});

test("one is taken: it gets a row, and the counts stay whole", async () => {
  taken = await anna("/api/desk/next?section=source&prefix=source%2FD1%2F&model=claude-opus");
  assert.match(taken.task.id, /^source\/D1\//, JSON.stringify(taken).slice(0, 200)); assert.equal(taken.price, 12); assert.match(taken.brief, /rests on one source/); assert.match(taken.brief, /HOW TO DO THIS WELL/);
  assert.equal(rows(), 1); assert.equal(await openCount(), 39);
});

test("the program opens what the agent brings, and says why it refuses", async () => {
  const check = async (found: any[]) => (await anna("/api/check", { task: taken.task.id, result: { task: taken.task.id, found, looked: [{ where: "poems.org", for: "قفا نبك" }] } })).reason as string;
  assert.match(await check([{ url: "https://poems.org/none", kind: "text" }]), /answer 404/);
  assert.match(await check([{ url: "https://poems.org/moved", kind: "text" }]), /leads elsewhere/); assert.ok(!seen.some((u) => u.includes("127.0.0.1")));
  assert.match(await check([{ url: "https://poems.org/pdf", kind: "text" }]), /it is a file/);
});

test("two searches close the text; its sources are listed with who found them, and a new print goes to the maintainers", async () => {
  const id = taken.task.id, text = { url: "https://poems.org/1", kind: "text", edition: { press: "دار صادر", year: 1958 }, says: "طبعة دار صادر، بيروت 1958" }, scan = { url: "https://archive.org/details/diwan1", kind: "scan", page: 9 };
  const looked = [{ where: "archive.org", for: "ديوان امرئ القيس" }];
  const a = await anna("/api/submit", { task: id, lease: taken.lease.id, agent: "t", model: "claude-opus", result: { task: id, found: [text], looked } });
  assert.equal(a.verdict, "ACCEPTED", a.reason); assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any).status, "open");
  // The text waits for a second AI of another company, and is offered to it first.
  const n = await basil("/api/desk/next?section=source&model=gpt-6"); assert.equal(n.task.id, id); assert.equal(n.waiting, 1); assert.doesNotMatch(JSON.stringify(n.task), /poems\.org/);
  const b = await basil("/api/submit", { task: id, lease: n.lease.id, agent: "t", model: "gpt-6", result: { task: id, found: [text, scan], looked } });
  assert.equal(b.verdict, "ACCEPTED", b.reason); assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any).status, "done"); assert.equal(b.places.open, 0);
  const f = await anna("/api/found?of=" + encodeURIComponent(taken.task.of));
  assert.deepEqual(f.sources.map((s: any) => [s.worth, s.by]), [["scan", ["basil"]], ["print", ["anna", "basil"]]]);
  assert.deepEqual(f.sources[1].lines, [{ n: 3, ours: "فلفل", theirs: "قرنفل" }]); assert.equal(f.searches, 2);
  const p = db.prepare("SELECT key, kind, owner, status, note FROM proposals").all() as any[]; assert.deepEqual(p.map((x) => [x.key, x.kind, x.owner, x.status]), [["archive:diwan1", "diwan", "basil", "waiting"]]);
  assert.equal(await openCount(), 39);
});
