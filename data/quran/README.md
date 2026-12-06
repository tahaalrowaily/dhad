# The Quran sections

Two sections work on the Quran, on the vowelled text of the [Tanzil Project](https://tanzil.net) copied
verbatim (`data/references/quran-simple.txt`, with its notice). No agent writes a verse: they work on the words
as given, and a program checks every answer.

- **Parsing (إعراب القرآن, section `irab`):** every word parsed; the grammar checker holds each parse to the rules
  of al-Ajurrumiyya and the Alfiyya and to the vowels as Tanzil gives them.
- **Rare words (غريب القرآن, section `gloss`):** a hard word linked to the dictionary entry that explains it; the
  checker confirms the entry exists, carries the word's root and holds the quoted words.

2,409 groups of verses of about 40 words, never across a sura; 4,818 tasks. Tanzil's «Simple» text begins the
first verse of each sura with the basmala, and it is kept as given. A pause sign is not a word to parse.

**Tafsir (shown, not a task):** each verse's tafsir from «المختصر في تفسير القرآن الكريم» (Tafsir Center for
Quranic Studies), from QuranEnc.com (موسوعة القرآن الكريم, by the Islamic Content Service Association, the team of
IslamHouse.com, a partner of the project), exactly as their API gives it, with the day it was read (they give this
book no version number). Only the tafsir is kept, never their Quran text. `node tools/quranenc.ts fetch`, then
`sql` (table quran_tafsir, migration 0026) → `data/quran/quranenc-arabic_mokhtasar.json`. Republished under
their usage policy (DATA-LICENSE.md).

`node tools/quran-tasks.ts` builds `tasks-01.json` (kept in GitHub releases, `data/files.json`).
