import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { backfill, type Sub } from "../settle-backfill.ts";

const names = (task_id: string, owner: string, model: string, marks: any[]): Sub => ({ task_id, owner, model, result: { marks }, output: { marks } });
const m = (start: number, end: number, label: string) => ({ start, end, label });

test("past work: agreed items close, disputes go to a third reader, the rest waits; missed checks do not count", () => {
  const subs = [
    names("names/x/1", "a", "claude-opus", [m(0, 4, "person")]), names("names/x/1", "b", "gpt-6", [m(0, 4, "person")]),
    names("names/x/2", "a", "claude-opus", [m(0, 4, "person")]), names("names/x/2", "b", "gpt-6", [m(0, 4, "place")]),
    names("names/x/3", "a", "claude-opus", [m(0, 4, "person")]),
    names("names/x/4", "a", "claude-opus", [m(0, 4, "person")]), names("names/x/4", "b", "gpt-6", [m(0, 4, "person")]),
    names("citation/x/5", "a", "claude-opus", []),
  ];
  const r = backfill(subs, [{ task_id: "names/x/4", owner: "b" }]);
  assert.deepEqual(r.n, { items: 4, closed: 1, thirds: 1, places: 1, waiting: 2 });
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE tasks (id TEXT PRIMARY KEY, section TEXT, payload TEXT, price INTEGER, data_version TEXT, status TEXT CHECK (status IN ('open','leased','done','unresolved')) DEFAULT 'open', rnd REAL)");
  for (const id of ["names/x/1", "names/x/2", "names/x/3", "names/x/4", "citation/x/5"]) db.prepare("INSERT INTO tasks (id, section, payload, price, rnd) VALUES (?, ?, '{}', 3, 0.5)").run(id, id.split("/")[0]);
  const state = () => (db.prepare("SELECT id, status, rnd < 0 AS w FROM tasks ORDER BY id").all() as any[]).map((x) => `${x.id} ${x.status}${x.w ? " waits" : ""}`);
  for (let i = 0; i < 2; i++) { // safe to run twice
    db.exec(r.sql.join("\n"));
    assert.deepEqual(state(), ["citation/x/5 open", "names/x/1 done", "names/x/2 unresolved", "names/x/3 open waits", "names/x/4 open waits", "third/names/x/2 open"]);
  }
  // An item closed under the old rule stays closed, and its places in dispute still go to a third reader.
  db.exec("UPDATE tasks SET status = 'done' WHERE id = 'names/x/2'; DELETE FROM tasks WHERE id = 'third/names/x/2'");
  db.exec(r.sql.join("\n"));
  assert.deepEqual(state().filter((s) => s.includes("names/x/2")), ["names/x/2 done", "third/names/x/2 open"]);
});
