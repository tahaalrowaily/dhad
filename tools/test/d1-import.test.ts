import { test } from "node:test";
import assert from "node:assert/strict";
import { statements, chunks } from "../d1-import.ts";

test("SQL is cut into statements at lines ending in a semicolon, comments and blank lines dropped", () => {
  const sql = "-- a note\r\nINSERT OR IGNORE INTO t VALUES ('a;b', '{\"x\":1}');\r\n\r\nCREATE TABLE u (\n  id TEXT\n);\nINSERT INTO t VALUES (1);";
  assert.deepEqual(statements(sql), ["INSERT OR IGNORE INTO t VALUES ('a;b', '{\"x\":1}');", "CREATE TABLE u (\n  id TEXT\n);", "INSERT INTO t VALUES (1);"]);
  assert.deepEqual(chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});
