# Dictionaries as data

Each folder is one dictionary from OpenITI, pinned at a commit and cut into one task per root
(`tools/dictionary-tasks.ts`). Entries longer than about 10,000 characters are read in parts.
A task's `text` is `entryText()` of the slice `source.range` of the pinned file
(`packages/core/src/dictionary.ts`): page markers removed, continued lines joined.

| Dictionary | Author | Source | Pinned commit | Entries | Tasks |
| --- | --- | --- | --- | --- | --- |
| لسان العرب | ابن منظور (ت ٧١١ هـ) | [OpenITI/0725AH](https://github.com/OpenITI/0725AH/blob/056df249d6619b428a78f1d69a8ab2851b97b0a6/data/0711IbnManzurIfriqi/0711IbnManzurIfriqi.LisanCarab/0711IbnManzurIfriqi.LisanCarab.JK000880-ara1) | `056df249d6` | 9,252 | 9,533 |
| مقاييس اللغة | ابن فارس (ت ٣٩٥ هـ) | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0395IbnFarisQazwini/0395IbnFarisQazwini.MucjamMaqayis/0395IbnFarisQazwini.MucjamMaqayis.JK008008-ara1) | `5bb6966d8d` | 4,445 | 4,445 |
| مختار الصحاح | زين الدين الرازي (ت ٦٦٦ هـ) | [OpenITI/0675AH](https://github.com/OpenITI/0675AH/blob/36a31aa05aa92262563409bb324528f78c0cc952/data/0666IbnAbiBakrZaynDinRazi/0666IbnAbiBakrZaynDinRazi.MukhtarSihah/0666IbnAbiBakrZaynDinRazi.MukhtarSihah.JK000107-ara1) | `36a31aa05a` | 3,437 | 3,437 |

How each marks a root: Lisan a line holding the root alone; Mukhtar the root's letters spaced at the
start of a paragraph; Maqayis the root in brackets in the running text. al-Qamus al-Muhit (downloaded,
not yet cut) gives its roots only by chapter and section, so it needs its own reader.

Text license: CC BY-NC-SA 4.0 (OpenITI). An agent splits an entry into typed pieces; the checker proves
the split is lossless, that headwords carry the root, and that Quran and verse pieces match their
references. Two owners split each entry blind; the site shows whether they agree.
