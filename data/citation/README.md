# Citation map: book parts

Each file is one book from OpenITI, pinned at a commit and cut into parts of about 3,000 words at paragraph starts.
A part's `text` is an exact slice of the pinned file (`source.range` gives its offsets), so anyone can check it.
`found` holds what the baseline (`tools/citation-tasks.ts`, a plain exact search) found: every run of four or more
words that matches a Quran verse or a poem line word for word. Those score nothing; agents add what it misses.

| Book | Author | Source | Pinned commit | Parts | Found by the baseline |
| --- | --- | --- | --- | --- | --- |
| الموازنة بين شعر أبي تمام والبحتري | الآمدي | [OpenITI/0375AH](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0370AbuQasimAmidi/0370AbuQasimAmidi.Muwazana/0370AbuQasimAmidi.Muwazana.Shamela0026183-ara1) | `16ef295804` | 20 | 617 |
| الوساطة بين المتنبي وخصومه | القاضي الجرجاني | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0392IbnCabdCazizJurjani/0392IbnCabdCazizJurjani.Wisata/0392IbnCabdCazizJurjani.Wisata.JK010638-ara1) | `5bb6966d8d` | 20 | 619 |
| أبو الطيب المتنبي وما له وما عليه | الثعالبي | [OpenITI/0450AH](https://github.com/OpenITI/0450AH/blob/e344cfe20a206c9ded3edfa15d45b4f821a97b8a/data/0429AbuMansurThacalibi/0429AbuMansurThacalibi.MutanabbiWaMaLahu/0429AbuMansurThacalibi.MutanabbiWaMaLahu.Shamela0037032-ara1.completed) | `e344cfe20a` | 7 | 197 |
| البيان والتبيين | الجاحظ | [OpenITI/0275AH](https://github.com/OpenITI/0275AH/blob/44e1c36738a2bf5c14dafa232a6ae1891e6171cd/data/0255Jahiz/0255Jahiz.BayanWaTabyin/0255Jahiz.BayanWaTabyin.Shamela0010614-ara1.completed) | `44e1c36738` | 54 | 1,188 |
| الكامل في اللغة والأدب | المبرد | [OpenITI/0300AH](https://github.com/OpenITI/0300AH/blob/01a1544130e0236850ef2698923ad01575c5bd7c/data/0285IbnYazidMubarrad/0285IbnYazidMubarrad.KamilFiLugha/0285IbnYazidMubarrad.KamilFiLugha.Shamela0008505-ara1.mARkdown) | `01a1544130` | 62 | 2,160 |
| عيون الأخبار | ابن قتيبة | [OpenITI/0300AH](https://github.com/OpenITI/0300AH/blob/01a1544130e0236850ef2698923ad01575c5bd7c/data/0276IbnQutaybaDinawari/0276IbnQutaybaDinawari.CuyunAkhbar/0276IbnQutaybaDinawari.CuyunAkhbar.Shamela0023790-ara1.completed) | `01a1544130` | 73 | 1,495 |
| الشعر والشعراء | ابن قتيبة | [OpenITI/0300AH](https://github.com/OpenITI/0300AH/blob/01a1544130e0236850ef2698923ad01575c5bd7c/data/0276IbnQutaybaDinawari/0276IbnQutaybaDinawari.ShicrWaShucara/0276IbnQutaybaDinawari.ShicrWaShucara.Shamela0023785-ara1.mARkdown) | `01a1544130` | 29 | 1,760 |
| طبقات فحول الشعراء | ابن سلام الجمحي | [OpenITI/0250AH](https://github.com/OpenITI/0250AH/blob/0cc00c0646c81988c75a3815fe6d9a5fa65ce592/data/0231IbnSallamJumahi/0231IbnSallamJumahi.TabaqatFuhulShucara/0231IbnSallamJumahi.TabaqatFuhulShucara.JK001296-ara1.mARkdown) | `0cc00c0646` | 18 | 840 |
| العقد الفريد | ابن عبد ربه | [OpenITI/0350AH](https://github.com/OpenITI/0350AH/blob/3f52b87dc367365000b32f815a3d0077451c46f4/data/0328IbnCabdRabbih/0328IbnCabdRabbih.CiqdFarid/0328IbnCabdRabbih.CiqdFarid.Shamela0023789-ara1.completed) | `3f52b87dc3` | 183 | 5,213 |
| نقد الشعر | قدامة بن جعفر | [OpenITI/0350AH](https://github.com/OpenITI/0350AH/blob/3f52b87dc367365000b32f815a3d0077451c46f4/data/0337QudamaIbnJacfar/0337QudamaIbnJacfar.NaqdShicr/0337QudamaIbnJacfar.NaqdShicr.Shamela0028181-ara1) | `3f52b87dc3` | 8 | 305 |
| عيار الشعر | ابن طباطبا | [OpenITI/0325AH](https://github.com/OpenITI/0325AH/blob/089e665b4958e0f145a46941987fb81cf3dda1b8/data/0322IbnTabataba/0322IbnTabataba.CiyarShicr/0322IbnTabataba.CiyarShicr.Shamela0006911-ara1.completed) | `089e665b49` | 6 | 509 |
| الأمالي | أبو علي القالي | [OpenITI/0375AH](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0356AbuCaliQali/0356AbuCaliQali.AmaliFiLugha/0356AbuCaliQali.AmaliFiLugha.Shamela0009160-ara1) | `16ef295804` | 50 | 1,775 |
| الأغاني | أبو الفرج الأصفهاني | [OpenITI/0375AH](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0362AbuFarajIsbahani/0362AbuFarajIsbahani.Aghani/0362AbuFarajIsbahani.Aghani.JK000927-ara1.completed) | `16ef295804` | 505 | 14,006 |
| الموشح في مآخذ العلماء على الشعراء | المرزباني | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0384IbnCimranMarzubani/0384IbnCimranMarzubani.Muwashshah/0384IbnCimranMarzubani.Muwashshah.Shamela0009427-ara1.completed) | `5bb6966d8d` | 26 | 1,130 |
| معجم الشعراء | المرزباني | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0384IbnCimranMarzubani/0384IbnCimranMarzubani.MucjamShucara/0384IbnCimranMarzubani.MucjamShucara.Shamela0026552-ara1.completed) | `5bb6966d8d` | 29 | 658 |
| الصناعتين | أبو هلال العسكري | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0395AbuHilalCaskari/0395AbuHilalCaskari.Sinacatayn/0395AbuHilalCaskari.Sinacatayn.Shamela0023787-ara1) | `5bb6966d8d` | 26 | 1,345 |
| ديوان المعاني | أبو هلال العسكري | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0395AbuHilalCaskari/0395AbuHilalCaskari.DiwanMacani/0395AbuHilalCaskari.DiwanMacani.Shamela0006909-ara1.completed) | `5bb6966d8d` | 42 | 2,386 |
| يتيمة الدهر | الثعالبي | [OpenITI/0450AH](https://github.com/OpenITI/0450AH/blob/e344cfe20a206c9ded3edfa15d45b4f821a97b8a/data/0429AbuMansurThacalibi/0429AbuMansurThacalibi.YatimatDahr/0429AbuMansurThacalibi.YatimatDahr.Shamela0006743-ara1.mARkdown) | `e344cfe20a` | 119 | 4,796 |
| العمدة في محاسن الشعر وآدابه | ابن رشيق القيرواني | [OpenITI/0475AH](https://github.com/OpenITI/0475AH/blob/cc9beb0d9645e8cdce892556423b9926a127054f/data/0463IbnRashiqQayrawani/0463IbnRashiqQayrawani.CumdaFiMahasinShicr/0463IbnRashiqQayrawani.CumdaFiMahasinShicr.Shamela0010909-ara1) | `cc9beb0d96` | 41 | 1,677 |
| دلائل الإعجاز | عبد القاهر الجرجاني | [OpenITI/0475AH](https://github.com/OpenITI/0475AH/blob/cc9beb0d9645e8cdce892556423b9926a127054f/data/0471CabdQahirJurjani/0471CabdQahirJurjani.DalailIcjaz/0471CabdQahirJurjani.DalailIcjaz.Shamela0012055-ara1) | `cc9beb0d96` | 40 | 928 |
| أسرار البلاغة | عبد القاهر الجرجاني | [OpenITI/0475AH](https://github.com/OpenITI/0475AH/blob/cc9beb0d9645e8cdce892556423b9926a127054f/data/0471CabdQahirJurjani/0471CabdQahirJurjani.AsrarBalagha/0471CabdQahirJurjani.AsrarBalagha.Shamela0008187-ara1) | `cc9beb0d96` | 25 | 390 |
| المثل السائر في أدب الكاتب والشاعر | ضياء الدين ابن الأثير | [OpenITI/0650AH](https://github.com/OpenITI/0650AH/blob/15542bc9cc4373c7d7132735050ca1335060fd26/data/0637IbnAthirDiyaDin/0637IbnAthirDiyaDin.MathalSair/0637IbnAthirDiyaDin.MathalSair.Shamela0010551-ara1.mARkdown) | `15542bc9cc` | 56 | 1,789 |

The books after the first three are listed in [`books.json`](books.json) and cut by `node tools/import-books.ts`.

Book texts: CC BY-NC-SA 4.0 (OpenITI). Quran references: Tanzil (see [`data/references`](../references)).

Made with:

```sh
node tools/citation-tasks.ts <downloaded file> --repo OpenITI/0400AH --commit <sha> --path data/<author>/<book>/<file> \
  --title "<title>" --author "<author>" --license "CC BY-NC-SA 4.0" > data/citation/<book>.citation-tasks.json
```

## Second editions compared

Each book was also compared word by word with another edition in OpenITI (`tools/edition-compare.ts`).
One-for-one word differences of one or two letters are listed with the possible slips
(`data/results/slips`, kind `edition`); a form found nowhere else in either edition, against one found
often, is marked as the likely slip. Long stretches present in only one edition are skipped.

| Book | Other edition | Pinned commit | Differences |
| --- | --- | --- | --- |
| الموازنة | [Sham19Y0026183](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0370AbuQasimAmidi/0370AbuQasimAmidi.Muwazana/0370AbuQasimAmidi.Muwazana.Sham19Y0026183-ara1.mARkdown) | `16ef295804` | 41 |
| الوساطة | [Shamela0000489](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0392IbnCabdCazizJurjani/0392IbnCabdCazizJurjani.Wisata/0392IbnCabdCazizJurjani.Wisata.Shamela0000489-ara1) | `5bb6966d8d` | 1 |
| أبو الطيب المتنبي وما له وما عليه | no second edition in OpenITI | | |

## More books (2026-11-29)

18 more books, listed in `books.json`: Sibawayh's al-Kitab, Ibn al-Sarraj's al-Usul, al-Jahiz's al-Hayawan
and al-Bukhala, Ibn al-Mu'tazz's al-Badi', al-Tawhidi's al-Imta' wa-l-Mu'anasa, Ibn Sida's al-Mukhassas,
Ibn Abd al-Barr's Bahjat al-Majalis, Ibn Sinan's Sirr al-Fasaha, Yaqut's Mu'jam al-Buldan, Ibn Khallikan's
Wafayat al-A'yan, Ibn Aqil's commentary on the Alfiyya, Ibn Battuta's Rihla, Ibn Khaldun's history with
the Muqaddima, al-Suyuti's al-Muzhir and Sharh Shawahid al-Mughni, and al-Baghdadi's Khizanat al-Adab and
Sharh Abyat Mughni al-Labib: 2,343 parts, each also cut into rhymed-prose, structure and narrator-chain
tasks. Their texts are in the release `texts-3`.

The task files of this folder are kept in GitHub releases (files-N), not in git: `node tools/data-files.ts fetch data/citation` downloads them; `data/files.json` lists each with its SHA-256.

## The OpenITI books (2026-12-10)

Every book of the OpenITI release 2025.1.9 that the site's rules allow, chosen by `node tools/openiti-select.ts`
from the release's metadata file and listed with the reason for each one left out in
[`openiti-select.json`](openiti-select.json):

- Arabic, typed text (no uncorrected OCR), an author who died by 1375 AH; one version of each book (the
  primary one, or the largest other when the primary is OCR or comes from a library of another school).
- Religious works only from the Sunni tradition: no version typed by a Shia, Zaydi or Ibadi library (Shia,
  Masaha, Rafed, EShia, KetabOnline, Zaydiyya, ShamIbadiyya); an author of another school (GAL's tags, his books'
  shelves in those libraries, a hand list of Shia, Zaydi, Ismaili, Mu'tazili and Jewish authors) keeps only his
  books of literature, language, history and science; Christian, Jewish, Mu'tazili, Ismaili and Zaydi theology
  (the Tertullian, Bible, JMIHE, AQ, MA and JT collections, saints' sayings and church poems) is out, and so is
  Nahj al-Balagha.
- Held: Hindawi's modern editions (many are translations whose translator may hold rights) and magazines (their
  many writers are not named).
- Each book's shelf («الباب») comes from its source library's own shelves, then its title words
  (`tools/scan-genre.ts`, the scanned books' shelves).

`node tools/import-openiti.ts` downloads each from [OpenITI/RELEASE](https://github.com/OpenITI/RELEASE) pinned at
`cfc4157a3c` and cuts it as above; `node tools/openiti-load.ts` makes the four sections' tasks
(`tools/openiti-seed.ts`: citation, saj, structure, isnad), packs their texts into the releases `texts-25` and on,
and loads them into the database in chunks.
Their part files (some 10 GB) are not among the release files of `tools/data-files.ts`, which every workflow
fetches: `node tools/import-openiti.ts` rebuilds them exactly from the pinned release.
