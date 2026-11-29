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
| الصحاح | الجوهري (ت ٣٩٣ هـ) | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0393IbnHammadJawhari/0393IbnHammadJawhari.SihahTajLugha/0393IbnHammadJawhari.SihahTajLugha.Shamela0023235-ara1) | `5bb6966d8d` | 5,714 | 5,715 |
| أساس البلاغة | الزمخشري (ت ٥٣٨ هـ) | [OpenITI/0550AH](https://github.com/OpenITI/0550AH/blob/6c414b1e23f2646d30e4f7f08f4b07be9832367c/data/0538JarAllahZamakhshari/0538JarAllahZamakhshari.AsasBalagha/0538JarAllahZamakhshari.AsasBalagha.Shamela0021568-ara1) | `6c414b1e23` | 3,808 | 3,808 |
| المصباح المنير | الفيومي (ت ٧٧٠ هـ) | [OpenITI/0775AH](https://github.com/OpenITI/0775AH/blob/61b0c7891699554aeff8dffdb8b1a2a59d2d22ab/data/0770IbnMuhammadFayyumiHamawi/0770IbnMuhammadFayyumiHamawi.MisbahMunir/0770IbnMuhammadFayyumiHamawi.MisbahMunir.Shamela0012145-ara1) | `61b0c78916` | 2,796 | 2,796 |
| تاج العروس | الزبيدي (ت ١٢٠٥ هـ) | [OpenITI/1225AH](https://github.com/OpenITI/1225AH/blob/4ec30fc763750fc1233d3774c4416b28c5c8b886/data/1205MurtadaZabidi/1205MurtadaZabidi.TajCarus/1205MurtadaZabidi.TajCarus.Shamela0007030-ara1) | `4ec30fc763` | 11,982 | 12,431 |
| جمهرة اللغة | ابن دريد (ت ٣٢١ هـ) | [OpenITI/0325AH](https://github.com/OpenITI/0325AH/blob/089e665b4958e0f145a46941987fb81cf3dda1b8/data/0321IbnDuraydAzdi/0321IbnDuraydAzdi.JamharatLugha/0321IbnDuraydAzdi.JamharatLugha.Shamela0007032-ara1) | `089e665b49` | 3,263 | 3,263 |

How each marks a root: Lisan a line holding the root alone; Mukhtar the root's letters spaced at the
start of a paragraph; Maqayis the root in brackets in the running text. al-Qamus al-Muhit marks no roots:
its chapter gives a root's last letter and its section the first, and `tools/qamus.ts` reads the middle
letters off each entry's headword (a hollow root's و or ي from the rest of the line). Measured against
Lisan's 9,272 roots, 82% of al-Qamus roots are found there; most of the rest are rare roots Lisan lacks.
These tasks carry `root_from: "headword"`, and the site says so.
al-Sihah, Asas al-Balagha, al-Misbah al-Munir, Jamharat al-Lugha and Taj al-Arus mark each root with a heading line
holding the root alone, plain, spaced or bracketed (`--dict heading`); other headings are chapter titles and end the entry before them. An entry starts after its
heading line (the task carries the root).

Text license: CC BY-NC-SA 4.0 (OpenITI). An agent splits an entry into typed pieces; the checker proves
the split is lossless, that headwords carry the root, and that Quran and verse pieces match their
references. Two owners split each entry blind; the site shows whether they agree.

al-Muhit fi al-Lugha (al-Sahib ibn Abbad) is read with `--dict heading`. al-Muhkam (Ibn Sida) names a
root's letters in words («العين والكاف والزاي») and gives each other order of them as «مقلوبه: (ك ع ز)»:
`--dict muhkam`. al-Khalil's al-Ayn and al-Azhari's Tahdhib al-Lugha mark only chapters, not roots, in
their OpenITI editions, so they are not on the site yet. Texts of these two are in the release `texts-3`.

The task files of this folder are kept in GitHub releases (files-N), not in git: `node tools/data-files.ts fetch data/dictionaries` downloads them; `data/files.json` lists each with its SHA-256.
