-- Dictionary evidence (شواهد المعاجم): which dictionary entries quote which diwan lines, found by the plain
-- search ('baseline') or linked by an owner's accepted work.
CREATE TABLE IF NOT EXISTS evidence_links (
  poem_quote TEXT NOT NULL,   -- poem/<diwan>/<poem>#<line>
  task_id TEXT NOT NULL,      -- evidence/<dictionary>/<entry>
  entry TEXT NOT NULL,        -- dict/<dictionary>/<entry>
  root TEXT NOT NULL DEFAULT '',
  by TEXT NOT NULL,           -- 'baseline' or the owner
  PRIMARY KEY (poem_quote, task_id)
);
CREATE INDEX IF NOT EXISTS evidence_links_entry ON evidence_links (entry);
