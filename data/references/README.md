# Reference texts

Texts that quotations in books are matched against. They are copied exactly; nothing here is retyped.

| File | Source | License |
| --- | --- | --- |
| `quran-simple.txt` | [Tanzil Project](https://tanzil.net), Quran text "Simple" (vowelled), version 1.1, downloaded 2026-11-30, without pause signs | Creative Commons Attribution 3.0, with Tanzil's terms: verbatim copies only, no changes, credit Tanzil and link to tanzil.net. The copyright block at the end of the file is kept intact. Used by the Quran parsing and rare-words tasks (`data/quran`). |
| `quran-simple-clean.txt` | [Tanzil Project](https://tanzil.net), Quran text "Simple Clean", version 1.1, downloaded 2026-11-28 | Creative Commons Attribution 3.0, with Tanzil's terms: verbatim copies only, no changes, credit Tanzil and link to tanzil.net. The copyright block at the end of the file is kept intact. |

The poetry references are the lines of the diwans in [`data/openiti`](../openiti) (their quote ids,
for example `poem/0354Mutanabbi.Diwan.JK007610/p0031#2`).

Reference ids: `quran/<sura>:<aya>` and `poem/<collection>/<poem>#<line>`.
To load the Quran rows into the site's database: `node tools/quran-refs.ts > quran-refs.json`,
then `node apps/api/scripts/seed.ts quran-refs.json`.
