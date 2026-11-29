# Task texts

The long fields of every task (poem lines, entry and book texts, word lists, baseline quotes, source
notes) are not kept in the site's database. They are published once as files of GitHub releases
(`texts-1`, `texts-2`, …), so the repository stays small however much is added: GitHub limits neither
the total size of release files nor their downloads (each file stays under a few MB).

- `packs.json`: every pack file, its download address, size and SHA-256.
- Each pack is JSON Lines: one value per line. A task in the database points into it with
  `_body: { field: "pack:start:length" }` (byte offsets); `packages/core/src/texts.ts` reads it back.
- Equal values are stored once: a poem that six sections work on is one line in one pack.

Adding content: `node tools/pack-texts.ts --tasks <tasks.json> --release texts-N --out <dir>`, then
`gh release create texts-N <dir>/texts-*.jsonl`, then run `<dir>/packs.sql` and the `.sql` files on D1,
and append the new rows of `<dir>/packs.json` here.
