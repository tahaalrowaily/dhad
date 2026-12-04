-- Word lookup finds dictionary entries by the root folded the way lookup() folds a word (hamza forms as ء,
-- آ as ءا, ى as ي, ة as ه, no spaces). Kept by SQLite from the root itself, so new dictionaries need nothing.
-- The stored roots are plain letters only (checked 2026-12-04), so this matches the code's fold exactly.
ALTER TABLE dict_index ADD COLUMN root_key TEXT GENERATED ALWAYS AS (
  replace(replace(replace(replace(replace(replace(replace(replace(root, ' ', ''), 'آ', 'ءا'), 'أ', 'ء'), 'إ', 'ء'), 'ؤ', 'ء'), 'ئ', 'ء'), 'ى', 'ي'), 'ة', 'ه')
) VIRTUAL;
CREATE INDEX dict_index_key ON dict_index (root_key);
