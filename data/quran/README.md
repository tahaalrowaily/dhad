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

`node tools/quran-tasks.ts` builds `tasks-01.json` (kept in GitHub releases, `data/files.json`).
