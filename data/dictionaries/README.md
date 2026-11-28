# Dictionaries as data

Each folder is one dictionary from OpenITI, pinned at a commit and cut into one task per root
(`tools/dictionary-tasks.ts`). Entries longer than 10,000 characters are read in even parts, cut at a line break or the end of a sentence (the break itself is dropped).
A task's `text` is `entryText()` of the slice `source.range` of the pinned file
(`packages/core/src/dictionary.ts`): page markers removed, continued lines joined.

| Dictionary | Author | Source | Pinned commit | Entries | Tasks |
| --- | --- | --- | --- | --- | --- |
| لسان العرب | ابن منظور (ت ٧١١ هـ) | [OpenITI/0725AH](https://github.com/OpenITI/0725AH/blob/056df249d6619b428a78f1d69a8ab2851b97b0a6/data/0711IbnManzurIfriqi/0711IbnManzurIfriqi.LisanCarab/0711IbnManzurIfriqi.LisanCarab.JK000880-ara1) | `056df249d6` | 9,252 | 9,572 |
| مقاييس اللغة | ابن فارس (ت ٣٩٥ هـ) | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0395IbnFarisQazwini/0395IbnFarisQazwini.MucjamMaqayis/0395IbnFarisQazwini.MucjamMaqayis.JK008008-ara1) | `5bb6966d8d` | 4,445 | 4,445 |
| القاموس المحيط | الفيروزآبادي (ت ٨١٧ هـ) | [OpenITI/0825AH](https://github.com/OpenITI/0825AH/blob/2630748a4754b509908048087e569ccc8dd251ce/data/0817MajdDinFiruzabadi/0817MajdDinFiruzabadi.QamusMuhit/0817MajdDinFiruzabadi.QamusMuhit.JK001437-ara1) | `2630748a47` | 9,368 | 9,370 |
| مختار الصحاح | زين الدين الرازي (ت ٦٦٦ هـ) | [OpenITI/0675AH](https://github.com/OpenITI/0675AH/blob/36a31aa05aa92262563409bb324528f78c0cc952/data/0666IbnAbiBakrZaynDinRazi/0666IbnAbiBakrZaynDinRazi.MukhtarSihah/0666IbnAbiBakrZaynDinRazi.MukhtarSihah.JK000107-ara1) | `36a31aa05a` | 3,437 | 3,437 |

How each marks a root: Lisan a line holding the root alone; Mukhtar the root's letters spaced at the
start of a paragraph; Maqayis the root in brackets in the running text. al-Qamus al-Muhit marks no roots:
its chapter gives a root's last letter and its section the first, and `tools/qamus.ts` reads the middle
letters off each entry's headword (a hollow root's و or ي from the rest of the line). Measured against
Lisan's 9,272 roots, 82% of al-Qamus roots are found there; most of the rest are rare roots Lisan lacks.
These tasks carry `root_from: "headword"`, and the site says so.

Text license: CC BY-NC-SA 4.0 (OpenITI). An agent splits an entry into typed pieces; the checker proves
the split is lossless, that headwords carry the root, and that Quran and verse pieces match their
references. Two owners split each entry blind; the site shows whether they agree.
