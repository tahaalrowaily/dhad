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

**More tafsirs (2026-12-08):** four more Arabic books from QuranEnc's API, named as their pages name them:
«التفسير الميسر» (`arabic_moyassar`), «النفحات المكية» by محمد بن صالح الشاوي (`arabic_nafahat`), «بيان معاني القرآن
الكريم باللغة العربية» (`arabic_yaseer`) and «معاني الكلمات» (`arabic_seraj`, words of the verse only, 2,588 verses
without any). QuranEnc gives none of these a version number; the day each was read is kept. Al-Sa'di is on their
site but not in their API, so it is not here. `node tools/quranenc.ts fetch <key>` → `quranenc-<key>.json`, then
`node tools/quranenc.ts site all` → `apps/site/public/data/tafsir/<key>/<sura>.json` and `index.json` (static files,
no database or Worker change). The sura page lets the reader choose the tafsir; the choice is kept in the browser.

**A second copy of the text (for comparison only):** every QuranEnc row carries the verse in the Uthmani script
(`arabic_text`). It is kept in `quranenc-quran.json` and never shown. `node tools/quran-agreement.ts` reads it
against Tanzil's «Simple» verse by verse after folding what is spelling (vowels and marks, the wasla, the dagger
alef, alef written as waw or yaa, the small waw, yaa and seen, the hamza's seat, spaces) and writes
`apps/site/public/data/agreement/quran-all/`: 6,234 of 6,236 verses agree (609 of them in the Uthmani spelling of the
same words); in 2 a word is written otherwise (52:37 with a small seen over the saad, 72:16 «وأن لو» written joined),
listed in `agreement-differs.txt`. Tanzil's basmala at the head of a sura's first verse is noted and not counted.
Only Tanzil's words are ever written out.
