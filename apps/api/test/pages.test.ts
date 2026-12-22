// The pages of a printed book through the Worker: open without rows, a row when one is taken, and the same counts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";
import { scanTask } from "../../../packages/core/src/index.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).filter((f) => /^\d/.test(f)).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: any[] = []): any => ({
  bind: (...v: any[]) => prep(sql, v), first: async () => db.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => db.prepare(sql).run(...args),
});
const env = { DB: { prepare: (s: string) => prep(s), batch: async (st: any[]) => { for (const s of st) await s.run(); } }, SITE_URL: "https://x", LEASE_HOURS: "6", MAX_OPEN_LEASES: "9" } as any;
const BOOK = { id: "AAlexandrina-1", title: "كتاب", author: "مؤلف", year: "1900", pages: 3 }, OLD = { id: "AAlexandrina-2", title: "آخر", author: "", year: "1890", pages: 3 };
const addBook = (b: typeof BOOK, rnd: number) => db.prepare("INSERT INTO scan_items (id, title, author, year, pages, task, rnd) VALUES (?, ?, ?, ?, ?, ?, ?)").run(b.id, b.title, b.author, b.year, b.pages, JSON.stringify({ ...b, author: b.author || undefined }), rnd);
const addRow = (b: typeof BOOK, n: number, status = "open") => { const { price, ...t } = scanTask(b, n); db.prepare("INSERT INTO tasks (id, section, payload, price, status, data_version) VALUES (?, 'scan', ?, ?, ?, 'x')").run(t.id, JSON.stringify(t), price, status); };
addBook(BOOK, 0.4);

const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  if (String(input) === "https://api.github.com/user") { const t = new Headers(init?.headers).get("authorization")?.slice(7) ?? ""; return new Response(JSON.stringify({ login: t, id: t.charCodeAt(0) * 100 + t.length, created_at: "2015-01-01T00:00:00Z" })); }
  return real(input, init);
}) as typeof fetch;
const as = (who: string) => async (path: string, body?: unknown) => {
  const r = await worker.fetch(new Request("https://api.test" + path, { method: body ? "POST" : "GET", headers: { authorization: "Bearer " + who, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} } as any);
  return { status: r.status, ...((await r.json()) as any) };
};
const anna = as("anna"), rows = () => (db.prepare("SELECT COUNT(*) AS n FROM tasks").get() as any).n as number;
let clock = 0; const now = Date.now.bind(Date); Date.now = () => now() + clock; // the totals are kept a minute: each look is a minute later
const openPages = async () => { clock += 61e3; db.exec("DELETE FROM snapshots"); return (await anna("/api/stats")).tasks.find((t: any) => t.section === "scan" && t.status === "open")?.n ?? 0; };

test("a book's pages are open and readable with no rows", async () => {
  assert.equal(await openPages(), 3);
  const p = await anna("/api/scan/" + encodeURIComponent("scan/AAlexandrina-1/n0002"));
  assert.equal(p.status, "open"); assert.equal(p.pages.length, 3); assert.equal(p.task.image, scanTask(BOOK, 2).image);
  assert.equal((await anna("/api/scan/" + encodeURIComponent("scan/AAlexandrina-1/n0003"))).error !== undefined, true);
  assert.equal((await anna("/api/tasks/scan/AAlexandrina-1/n0001")).task.page, 1);
  assert.equal(rows(), 0);
});

test("a page taken by name gets its row, and the counts stay the same", async () => {
  const t = await anna("/api/desk/next?section=scan&task=scan/AAlexandrina-1/n0001");
  assert.equal(t.task.id, "scan/AAlexandrina-1/n0001"); assert.equal(t.price, 10);
  const { price: _p, ...same } = scanTask(BOOK, 1);
  assert.deepEqual(JSON.parse((db.prepare("SELECT payload FROM tasks").get() as any).payload), JSON.parse(JSON.stringify(same)));
  assert.equal(rows(), 1); assert.equal(await openPages(), 2);
  const list = await anna("/api/scans?item=AAlexandrina-1");
  assert.deepEqual(list.pages.map((p: any) => p.status), ["open", "leased", "open"]);
});

test("the rest are given out until none is left", async () => {
  const a = await anna("/api/desk/next?section=scan"), b = await anna("/api/desk/next?section=scan&prefix=scan/AAlexandrina-1/");
  assert.deepEqual([a.task.page, b.task.page].sort(), [0, 2]);
  assert.equal((await anna("/api/desk/next?section=scan")).status, 404);
  assert.equal(rows(), 3); assert.equal(await openPages(), 0);
});

test("a book whose pages still have rows counts each page once; dropping the untouched rows changes no count", async () => {
  addBook(OLD as any, 0.6); for (const n of [0, 1, 2]) addRow(OLD as any, n);
  db.prepare("INSERT INTO notes (task_id, owner, text) VALUES ('scan/AAlexandrina-2/n0001', 'anna', 'a note')").run();
  assert.equal(await openPages(), 3);
  const drop = `DELETE FROM tasks WHERE id >= 'scan/${OLD.id}/' AND id < 'scan/${OLD.id}0' AND section = 'scan' AND status = 'open' AND EXISTS (SELECT 1 FROM scan_items i WHERE i.id = '${OLD.id}' AND i.task IS NOT NULL) AND `;
  // The statement the tool writes, with the tables it guards.
  const made = /const TOUCH = (\[[^\]]+\])/.exec(readFileSync(here("../../../tools/scan-tasks.ts"), "utf8"))!;
  db.exec(drop + (JSON.parse(made[1]) as string[]).map((t) => `NOT EXISTS (SELECT 1 FROM ${t} x WHERE x.task_id = tasks.id)`).join(" AND "));
  assert.deepEqual(db.prepare("SELECT id FROM tasks WHERE id LIKE 'scan/AAlexandrina-2/%'").all().map((r: any) => r.id), ["scan/AAlexandrina-2/n0001"]);
  assert.equal(await openPages(), 3);
});

test("a book taken off the site: no page, no count, no place in the list; one line brings it back", async () => {
  const third = { id: "AAlexandrina-3", title: "ثالث", author: "", year: "1880", pages: 4 }, before = await openPages(), list = async () => { clock += 61e3; return JSON.stringify(await anna("/api/scans")); };
  addBook(third, 0.7); assert.equal(await openPages(), before + 4); assert.ok((await list()).includes("ثالث"));
  db.exec("UPDATE scan_items SET id = 'held:' || id, rnd = NULL WHERE id = 'AAlexandrina-3'");
  assert.equal(await openPages(), before); assert.ok(!(await list()).includes("ثالث"));
  for (const id of ["AAlexandrina-3", "held:AAlexandrina-3"]) { assert.equal((await anna("/api/scans?item=" + encodeURIComponent(id))).status, 404); assert.equal((await anna("/api/tasks/scan/" + encodeURIComponent(id) + "/n0001")).status, 404); }
  const { randomPage } = await import("../src/pages.ts");
  for (let i = 0; i < 20; i++) assert.ok(!/AAlexandrina-3/.test((await randomPage(env))?.id ?? ""));
  assert.equal(await randomPage(env, "scan/AAlexandrina-3/"), null);
  db.exec("UPDATE scan_items SET id = substr(id, 6), rnd = 0.7 WHERE id = 'held:AAlexandrina-3'");
  assert.equal(await openPages(), before + 4);
});
