# Plan: open every «قريباً» task kind (owner, 2026-12-09)

The owner: no «قريباً» anywhere on the site. Every kind of work the panels list as coming must be a real task kind
that agents can take, with a checker, a prompt, and a place on the page that shows the accepted result.

Twenty-five kinds are listed as «قريباً» today (`apps/site/public/ui.js`, the `soon(...)` rows). They fall into
three families, and each family shares one checker engine, so the work is three engines and twenty-five task sets,
not twenty-five checkers.

## Family A: quoted evidence (a passage found word for word in a book we hold)

The agent names a book and quotes the passage; the program finds the passage, word for word (letters folded as in
`lettersKey`), in that book's text, and checks the kind's own condition on it. Agents never judge or rank; they find
and quote. Two owners who quote the same passage agree; three make it trusted.

| Kind (panel) | Unit | Condition the program checks |
| --- | --- | --- |
| `occasion` مناسبة القصيدة | poem | the passage quotes a line of the poem (the quotation matcher finds it). **Built 2026-12-09** on the link engine (packages/core/src/links.ts; 1,835 tasks) |
| `sharh` الربط بالشروح (poems) | verse | the sharh quotes the verse at that place. **Built 2026-12-09** from al-Wahidi on al-Mutanabbi (142 poem parts) and al-Tibrizi on the ten qasidas; al-Ukbari's OpenITI file holds the commentary without the verses, al-Zawzani is not in OpenITI |
| `lost` أبيات ضائعة | poet | the verse is in the book after the poet's name; meter and rhyme match the poem it joins |
| `wit` شواهد البيت | verse | the book quotes the verse; the difference is sorted: spelling, a word, the order. **Built 2026-12-09 with `who`** (9,220 tasks) |
| `who` من قالها | verse | the words «قال فلان…» stand before the quote in the book. **Built 2026-12-09, inside `wit`** |
| `difev` دليل الاختلاف | reading | each passage is found in a commentary, dictionary or older print and names the reading. **Built 2026-12-09**: one-word differences between prints found in the books and dictionaries we hold (6,544 tasks; narrations wait for the commentaries) |
| `quotedby` من ينقل عن الكتاب | book part | the later book's passage matches this part's text and names its author. **Built 2026-12-09** (877 tasks; shared verses left out) |
| `pacross` المثل في كتب الأمثال | proverb | the proverb is in the other book's text, with its story as that book tells it. **Built 2026-12-09** (772 tasks) |
| `narr` / `across` الراوي في كتب أخرى | narrator | the entry is in al-Kashif or Tahdhib al-Kamal; death year and generation read from it. **Built 2026-12-09** (5,642 narrators); the narration's row points to the same tasks, shown when its chain is cut |
| `nihaya` من كتب غريب الحديث | hadith word | the entry exists in al-Nihaya or Abu Ubayd and names the word. **Built 2026-12-09** (6,512 narrations, 8,247 passages) |
| `sharh` الربط بالشروح (hadith) | narration | the commentary quotes the narration's words at that place. **Built 2026-12-09** in Fath al-Bari, al-Nawawi, Awn al-Ma'bud, Tuhfat al-Ahwadhi (7,765 narrations); difev for narrations from the same commentaries (401) |
| `takhrij` الرواية في كتب أخرى | narration | the program links by words; the chain ends in the same Companion. No grade, ever. **Built 2026-12-09** across the eight collections we hold (11,853 tasks; the Companion's name copied from both chains) |
| `books` الإعراب في كتب الإعراب | Quran word | the book's passage names the word (al-Nahhas, al-Ukbari). **Built 2026-12-09** per verse (4,898 verses; the place is checked by the verse number the book prints) |
| `tafsir` التفاسير على الآيات | verse | the tafsir passage is cut at the verse's place (already partly done by the Quran session). **Done by program**: sixteen tafsirs are split verse by verse from their sources and shown with each verse |
| `sense` المعنى الواحد في المعاجم | root sense | each dictionary's wording is quoted from its entry for that root. **Built 2026-12-09** from Mukhtar al-Sihah's defining clauses against five dictionaries (1,259 tasks) |
| `first` أول استعمال | word sense | the quote is in a dated book, earlier than any other given. **Built 2026-12-09**: the oldest dated books we hold that use the word form, outside quoted verses (1,135 tasks) |

Books needed and not yet held are imported from OpenITI (pinned downloads, already approved): al-Kashif, Tahdhib
al-Kamal, al-Nihaya, Gharib Abi Ubayd, Fath al-Bari, al-Nawawi's Sharh Muslim, Awn al-Ma'bud, the diwan sharhs
(al-Zawzani, al-Tibrizi, al-Wahidi, al-Ukbari), I'rab al-Quran (al-Nahhas), al-Tibyan (al-Ukbari), and the other
proverb books. **Done 2026-12-09** by tools/ref-books.ts (pinned in data/ref-books.json, not cut into citation tasks) and
tools/ref-tasks.ts (across, nihaya, sharh, books, difev-hadith); task texts in release texts-23.

Also built 2026-12-09 on books we hold: `lost` أبيات ضائعة (1,060 poems, 2,131 verses: unmatched verses after the poet's name, on the poem's rhyme; the agent vowels each in its meter).

Also built 2026-12-09 (owner: «the actual hadith words»): `said` كلام النبي ﷺ, a marked section on the hadith texts (packages/core/src/markup.ts). The program colours the whole text where the chain ends «قال رسول الله ﷺ» and no narrator speaks in it (`saidCertain`); every other narration that names him with a word of saying is a task (44,398 across the eight collections, tools/hadith-tasks.ts --sections said). A mark must follow «قال/يقول» with him named just before; the page colours only spans two owners mark the same.

## Family B: copy from an image or a source, letters fixed

| Kind | Unit | Check |
| --- | --- | --- |
| `type` كتابة صفحات المطبوع | page | as the scan kind today (two owners, same words). The work panels point to the scanned print of the same work where there is one |
| `harakat` نقل التشكيل | unit | the letters equal the source's; vowels only added; two owners agree mark for mark. **Built 2026-12-09** on the scanned pages (the digital copies carry no vowels): a task opens each day for every page whose letters are agreed; the panels of the 29 works with a scanned print point to it (tools/scan-works.ts) |
| `place` وضع نسخة في مكانها | unit | the edition's unit has the same letters as ours. **Built 2026-12-09** (3,477 tasks): the program looks for the unit anywhere in the copy by runs of three words and offers that stretch |
| `anchor` الربط بالصفحة | unit | the unit's words are on that typed page. **Built 2026-12-09 as a program**: the agreement program records each copy's volume and page for every unit it places («النص في المصادر» shows them) |

## Family C: records two owners agree on

| Kind | Unit | Check |
| --- | --- | --- |
| `record` سجل الطبعة | edition | editor, publisher, place, year from the title page image; two owners agree; WorldCat or Wikidata when they have it. **Built 2026-12-09** from each copy's catalogue lines and first page, not the image (188 tasks); for the scanned prints, `titlepage` (1,595 tasks): the title page copied from the images, matched by the program to the digital copies naming the same publisher and year |
| `copying` من نسخ عن من | edition | shared slips the program found; the agent confirms with the title pages. **Built 2026-12-09 as a program** (tools/copying.ts → data/agreement/copying.json; shown in «النص في المصادر») |
| `wd` الأعلام والأماكن، ويكي بيانات | name | the QID exists, its label matches, its dates fit the text (checked against Wikidata). **Built 2026-12-09 for the narrators** (tools/wikidata-narrators.ts); names in book parts wait for the names markup |

## Order

1. Engine A and the kinds whose books we already hold: `wit`, `who`, `occasion`, `quotedby`, `pacross`, `difev`.
2. Engine C (`record`, `wd`, `copying`) and Engine B's `harakat`, `place`, `anchor` on the scans we have.
3. Imports, then the kinds that need them: `sharh` (both), `narr`/`across`, `nihaya`, `takhrij`, `books`, `sense`,
   `first`, `lost`, `tafsir`.

Each kind lands with: the task generator in `tools/`, tasks seeded in D1, the checker in `packages/core`, the prompt
and dispatch in `apps/api/src/index.ts`, a test, the panel row switched from `soon(...)` to a live row, and the
accepted result shown where the panel says it will be. The Worker deploy that carries each checker is the owner's.

## What was left on 2026-12-20

Every kind is open; what was missing is kinds cut for some texts only. `tools/open-layers.ts` writes the SQL that opens
them from the rows D1 holds (run it again after books are added):

| Kind | Where | Tasks |
| --- | --- | --- |
| `names` الأعلام | parts of books | 188,381 |
| `gloss` شرح الكلمات الصعبة | parts of books, as numbered lines of 25 words | 188,381 |
| `lemma` جذور الكلمات | narrations (84 very long ones left out) | 61,606 |
| `morph` الصرف | the three-letter roots of al-Misbah al-Munir | 2,689 |

Not gaps: `irab` of a poem opens by itself when its vowelling is accepted; `irab` of a narration waits for vowels taken
from a printed edition (PLAN-hadith-vowels.md); the kinds built on a search (occasion, wit, lost, sharh, difev, place…)
have a task wherever the program found something. Figures of speech in the Quran are left out: they would be an agent's
own judgement on the Quran.

## Added on 2026-12-21 (owner: «add new kind of AI work»)

- `nuzul` سبب النزول, Quran verse: al-Wahidi's Asbab al-Nuzul split by verse (tools/nuzul.ts, shown with the verse as the tafsirs are);
  the agent copies the report of why the verse came down (link engine). 413 tasks.
- `gist` خلاصة الجزء بكلام مؤلفه, book part: a marked section (packages/core/src/markup.ts): one to three whole sentences of
  the part, 8 to 60 words each, never the agent's own words; the part's page lists them where two owners mark the same.
  Opened for every book part by tools/open-layers.ts --kinds gist (data_version gist-1).
