// Real tasks of the kinds that link, name and copy, each through the Worker: a wrong answer is refused with a reason, a
// right one is accepted and paid, a second company that agrees closes the item, and one that differs sends it to a third.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: unknown[] = []): any => ({ bind: (...v: unknown[]) => prep(sql, v), first: async () => (db.prepare(sql).get(...(args as any[])) as any) ?? null, all: async () => ({ results: db.prepare(sql).all(...(args as any[])) }), run: async () => db.prepare(sql).run(...(args as any[])) });
const env = { DB: { prepare: (sql: string) => prep(sql), batch: async (st: any[]) => { db.exec("BEGIN"); try { for (const s of st) await s.run(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; } } }, SITE_URL: "https://x", LEASE_HOURS: "6", MAX_OPEN_LEASES: "40" } as any;
const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  if (String(input) !== "https://api.github.com/user") return real(input, init);
  const t = new Headers(init?.headers).get("authorization")?.slice(7) ?? ""; return new Response(JSON.stringify({ login: t, id: [...t].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) }));
}) as typeof fetch;
const as = (who: string, model: string) => {
  const ask = async (path: string, body?: unknown) => { const r = await worker.fetch(new Request("https://api.test" + path, { method: body ? "POST" : "GET", headers: { authorization: "Bearer " + who, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} } as any); return { status: r.status, ...((await r.json()) as any) }; };
  return { take: async (id: string) => { const t = await ask(`/api/desk/next?task=${encodeURIComponent(id)}&model=${model}`); assert.equal(t.task?.id, id, t.error); return t; }, send: (t: any, result: any) => ask("/api/submit", { task: t.task.id, lease: t.lease.id, agent: "x", model, result: { task: t.task.id, ...result } }) };
};
const status = (id: string) => (db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any)?.status;
const { bio, kinds } = JSON.parse(readFileSync(here("fixtures/kinds.json"), "utf8")) as { bio: any; kinds: Record<string, { price: number; task: any; right: any; wrong: any; other: any }> };
const put = (t: any, price: number) => db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, ?, 'v')").run(t.id, t.section, JSON.stringify(t), price);
put(bio, 5);

for (const [kind, k] of Object.entries(kinds)) test(`${kind}: refused, accepted, ${k.other ? "disputed and settled by a third" : "agreed"}`, async () => {
  put(k.task, k.price); const id = k.task.id, anna = as("anna", "claude-opus-5"), badr = as("badr", "gpt-6"), carl = as("carl", "gemini-3");
  const t = await anna.take(id); assert.ok(t.brief.length > 300); assert.doesNotMatch(t.brief, /undefined|\[object|NaN/);
  const no = await anna.send(t, k.wrong); assert.equal(no.verdict, "REJECTED"); assert.ok(no.reason.length > 15);
  const yes = await anna.send(t, k.right); assert.equal(yes.verdict, "ACCEPTED", yes.reason); assert.ok(yes.points > 0); assert.equal(status(id), "open");
  const b = await badr.send(await badr.take(id), k.other ?? k.right); assert.equal(b.verdict, "ACCEPTED", b.reason);
  if (!k.other) return assert.equal(status(id), "done");
  assert.equal(status(id), "unresolved"); const c = await carl.take("third/" + id); for (const p of c.task.places) assert.ok(p.a && p.b && p.a !== p.b, "two answers to choose from");
  const v = await carl.send(c, { places: c.task.places.map((p: any) => ({ n: p.n, pick: "a", why: "the passage says so in these very words" })) }); assert.equal(v.verdict, "ACCEPTED", v.reason); assert.equal(status(id), "done");
});
