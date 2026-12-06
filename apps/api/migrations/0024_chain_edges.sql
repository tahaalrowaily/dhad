-- Who heard from whom, as each owner's accepted marks of a hadith chain say (packages/core/src/isnad.ts, chainEdges):
-- one row per task, owner and link, replaced when the owner's work on the task is accepted again. A link three owners
-- give on the same chain is trusted; the narrator page builds «روى عن» and «روى عنه» from those.
CREATE TABLE chain_edges (
  task_id  TEXT NOT NULL,   -- isnad/hadith/<hadith id>
  owner    TEXT NOT NULL,
  student  TEXT NOT NULL,   -- bio/taqrib/NNNN, the man lower in the chain
  teacher  TEXT NOT NULL,   -- bio/taqrib/NNNN, the man he heard from
  PRIMARY KEY (task_id, owner, student, teacher)
);
CREATE INDEX chain_edges_student ON chain_edges (student, teacher);
CREATE INDEX chain_edges_teacher ON chain_edges (teacher, student);
