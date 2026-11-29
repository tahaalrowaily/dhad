# Dictionary evidence (شواهد المعاجم)

One task for every dictionary entry (or part of a long entry) that quotes poetry: it says أنشد, الشاعر,
الراجز or كقول, or holds a line of one of the site's diwans. Made by `tools/evidence-tasks.ts` from
`data/dictionaries`.

Each file keeps only `{ id, entry, found }`: the text is the dictionary task's (`entry`), joined back by
`expandEvidence()`; `node tools/evidence-tasks.ts --emit <dictionary>` prints the full tasks.

`found` is the plain exact search: Quran verses, and diwan lines whose match covers at least 60% of the
line and 5 words (shorter matches were mostly lexicographers' prose that a poem happens to share).

| Dictionary | Tasks | With a diwan line found |
| --- | --- | --- |
| لسان العرب | 4,779 | 9 |
| مقاييس اللغة | 480 | 2 |
| مختار الصحاح | 131 | 0 |
| القاموس المحيط | 200 | 0 |

An agent lists every verse with the poet as the entry names him, the verse fully vowelled and its meter
(`packages/core/src/evidence.ts`, checker evidence-0.1.0). Text license: CC BY-NC-SA 4.0 (OpenITI).

The task files of this folder are kept in GitHub releases (files-N), not in git: `node tools/data-files.ts fetch data/evidence` downloads them; `data/files.json` lists each with its SHA-256.
