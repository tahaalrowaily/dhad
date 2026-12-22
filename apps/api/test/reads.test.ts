// A page's question to the database looks up its rows; it never reads a whole big table (tasks holds five million rows,
// and one such question a page is enough to keep everyone waiting).
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url)), db = new DatabaseSync(":memory:"), scans: string[] = [];
for (const m of readdirSync(here("../migrations/")).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: unknown[] = []): any => {
  const plan = () => { for (const p of db.prepare("EXPLAIN QUERY PLAN " + sql).all(...(args as any[])) as any[]) if (/^SCAN (tasks|t|submissions|s|quotes|quran_tafsir)\b/.test(p.detail)) scans.push(sql.replace(/\s+/g, " ").slice(0, 160)); };
  return { bind: (...v: unknown[]) => prep(sql, v), first: async () => { plan(); return (db.prepare(sql).get(...(args as any[])) as any) ?? null; }, all: async () => { plan(); return { results: db.prepare(sql).all(...(args as any[])) }; }, run: async () => db.prepare(sql).run(...(args as any[])) };
};
const env = { DB: { prepare: (sql: string) => prep(sql), batch: async (st: any[]) => Promise.all(st.map((s) => s.all())) }, SITE_URL: "https://dhad.test", LEASE_HOURS: "6", MAX_OPEN_LEASES: "5" } as any;
const B = "0255Jahiz.Bukhala.Shamela0000001";

for (const path of [
  `/api/said?of=${B}&part=6`, `/api/compared?of=citation/${B}&part=6`, `/api/part/citation/${B}/part006`, `/api/books?book=${encodeURIComponent("citation/" + B)}`, `/api/links?task=${encodeURIComponent("record/" + B)}`,
  "/api/quran?sura=2", "/api/hadith?col=bukhari&from=1&to=20", "/api/hadith?id=bukhari/35", `/api/poem/meter/${B}/p0001`, `/api/poems?collection=${B}`, "/api/entry/dict/0711IbnManzur.Lisan/e00001", "/api/scans?item=AAlexandrina-133756", "/api/lookup?word=" + encodeURIComponent("كتب"),
]) test("looked up, not read through: " + path.slice(0, 60), async () => { scans.length = 0; await worker.fetch(new Request("https://dhad.test" + path), env, { waitUntil: () => {} } as any); assert.deepEqual(scans, []); });

test("a passing fault of the database asks the reader to try again; a write is never asked for twice", async () => {
  const down = { ...env, DB: { prepare: () => { throw new Error("D1_ERROR: Network connection lost."); } } } as any, ask = (method: string) => worker.fetch(new Request("https://dhad.test/api/checker-reports?id=28", { method, ...(method === "POST" ? { body: "{}", headers: { authorization: "Bearer x" } } : {}) }), down, { waitUntil: () => {} } as any);
  const r = await ask("GET"); assert.equal(r.status, 503); assert.equal(((await r.json()) as any).retry, true);
  assert.notEqual((await ask("POST")).status, 503);
});
