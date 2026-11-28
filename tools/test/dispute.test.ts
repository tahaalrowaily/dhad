import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

test("a maintainer's uphold takes back exactly the points given, once", () => {
  const db = new DatabaseSync(":memory:");
  const dir = here("../../apps/api/migrations/");
  for (const f of readdirSync(dir).sort()) db.exec(readFileSync(dir + f, "utf8"));
  db.exec(`INSERT INTO owners (handle, points, accepted) VALUES ('a', 30, 3);
    INSERT INTO tasks (id, section, payload, price, data_version, status) VALUES ('t', 'meter', '{}', 10, 'x', 'done');
    INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, points) VALUES ('t', 'a', 'x', 'x', '{}', 'ACCEPTED', 'c', 12);
    INSERT INTO disputes (task_id, submission_id, owner, note) VALUES ('t', 1, 'b', 'a note long enough to count');`);
  const sql = execFileSync(process.execPath, [here("../dispute.ts"), "1", "uphold", "the second edition and the meter both say so"], { encoding: "utf8" });
  db.exec(sql);
  db.exec(sql); // running it twice changes nothing more
  assert.deepEqual({ ...(db.prepare("SELECT points, accepted FROM owners WHERE handle = 'a'").get() as any) }, { points: 18, accepted: 2 });
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = 't'").get() as any).status, "open");
  assert.equal((db.prepare("SELECT verdict FROM submissions WHERE id = 1").get() as any).verdict, "REJECTED");
  assert.equal((db.prepare("SELECT status FROM disputes WHERE id = 1").get() as any).status, "upheld");
});
