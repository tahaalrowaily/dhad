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

**A third copy:** Quranpedia.net's «مصحف حفص» (the Madina print's text, Uthmani script), from its data dump
`mushafs-1.json.gz` (dumps of 2026-12-01, the file's license block 2026-12-06; sha256 in
`data/sources/quranpedia.json`), kept in `data/cache/quranpedia/` and never shown. `tools/quran-agreement.ts` reads
it against Tanzil the same way: 6,235 of 6,236 verses agree (609 in Uthmani spelling); 72:16 «وأن لو» is written
apart there too. All three copies agree on 6,234 verses. Its lineage is its own (Quranpedia's digitisation of the
Madina print), not a copy of Tanzil's file.

**Held:** the King Fahd Complex's digital text (dm.qurancomplex.gov.sa now leads to the trial launch of
qurancomplex.gov.sa, which offers only the fonts, with no text download or terms to read) and the Quran Foundation's
QPC text (its terms forbid redistributing the data). See docs/SOURCES-REVIEW.md.

**Classical tafsirs:** `node tools/tafsir-classical.ts` reads 13 books (12 published, Ibn Juzayy held) from Quranpedia's dumps (pinned in
`data/sources/quranpedia.json`, read from `data/cache/quranpedia/`) and writes `apps/site/public/data/tafsir/<key>/`.
Quranpedia files each book by printed page under the verses it treats; the program does not take that as proof. It
reads the book in order and cuts it only where the book quotes a verse (marked quotes first: ﴿…﴾, {…}, (…) after
«قوله تعالى»; the verse's words matched against Tanzil after folding), so each piece starts at its verse's quote
and runs to the next quoted verse. A verse the book does not quote gets nothing. The text is the book's own; only
tags are read (lines, verse rows).

Proof, strongest first: a heading quote (﴿…﴾ or Quranpedia's verse mark opening its line, or after «قوله تعالى»);
another marked quote that opens with the verse's first word (a book quoting a few words at a time, like al-Jalalayn,
is followed quote by quote); the whole verse in running text followed by its own number «(١٠)»; six opening words at
the start of a line. A quote followed by a citation («[المجادلة: ١٤]») is never proof, a verse of one or two words
(«الم») only when quoted alone, and a sura's first verse may be quoted after the basmala. Verses quoted together share
one piece (`aya`–`to`). Where a dump holds a second, page-less copy beside the paged print (al-Shawkani, Ibn
Kathir, al-Qurtubi), only the print is read. Coverage (verses placed of 6,236; proved by heading / quote / number /
words), dumps of 2026-12-01, run 2026-12-09:

| key | work | editor; publisher | placed | proof |
| --- | --- | --- | --- | --- |
| tabari | جامع البيان عن تأويل آي القرآن (الطبري) | أحمد شاكر; مؤسسة الرسالة | 5,999 (96.2%) | 3993 / 2003 / 1 / 2 |
| ibnkathir | تفسير القرآن العظيم (ابن كثير) | سامي سلامة; دار طيبة للنشر والتوزيع | 5,981 (95.9%) | 4046 / 1928 / 7 / 0 |
| baghawi | معالم التنزيل (البغوي) | محمد عبد الله النمر; دار طيبة للنشر والتوزيع | 6,128 (98.3%) | 3884 / 2243 / 1 / 0 |
| qurtubi | الجامع لأحكام القرآن (القرطبي) | أحمد البردوني; دار الكتب المصرية - القاهرة | 4,797 (76.9%) | 0 / 2760 / 2030 / 7 |
| ibnatiyya | المحرر الوجيز في تفسير الكتاب العزيز (ابن عطية) | عبد السلام عبد الشافي محمد; دار الكتب العلمية - بيروت | 6,213 (99.6%) | 0 / 0 / 6203 / 10 |
| zamakhshari | الكشاف عن حقائق غوامض التنزيل (الزمخشري) | —; دار الكتاب العربي - بيروت | 6,139 (98.4%) | 0 / 82 / 6050 / 7 |
| nasafi | مدارك التنزيل وحقائق التأويل (النسفي) | —; دار الكلم الطيب، بيروت | 6,225 (99.8%) | 5825 / 366 / 34 / 0 |
| jalalayn | تفسير الجلالين (جلال الدين المحلي وجلال الدين السيوطي) | —; دار الحديث - القاهرة | 6,146 (98.6%) | 35 / 6110 / 0 / 1 |
| abussuud | إرشاد العقل السليم إلى مزايا الكتاب الكريم (أبو السعود) | —; دار إحياء التراث العربي - بيروت | 5,351 (85.8%) | 281 / 5046 / 0 / 24 |
| shawkani | فتح القدير (الشوكاني) | —; دار ابن كثير، دار الكلم الطيب - دمشق، بيروت | 6,195 (99.3%) | 0 / 0 / 6193 / 2 |
| saadi | تيسير الكريم الرحمن في تفسير كلام المنان (عبد الرحمن بن ناصر السعدي) | عبد الرحمن بن معلا اللويحق; مؤسسة الرسالة | 5,802 (93.0%) | 2421 / 3381 / 0 / 0 |
| shinqiti | أضواء البيان في إيضاح القرآن بالقرآن (محمد الأمين الشنقيطي) | —; — | 2,834 (45.4%) | 1990 / 842 / 0 / 2 |

**Held:** Ibn Juzayy's «التسهيل» (its print quotes the verses inline, without marks or numbers: 452 verses, 7%, can be
proved). Al-Shinqiti's «أضواء البيان» treats only some verses by design. al-Sa'di and al-Shinqiti are listed with the
contemporary tafsirs on the page. Long pieces sit in part files (`<sura>-<n>.json`, about 1 MB) that the page loads
only when a reader opens the piece; the sura file has the first words.
