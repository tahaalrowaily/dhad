# Plan: translated books, and many more Arabic books

Approved by the owner on 2026-12-19 (section 5). Section 6 says what is built.

## 1. Every book open, no cap (owner, 2026-12-19)

The owner: «I don't care how many tasks are available, the more the better». So nothing waits for a turn: every book
that passes the rules is added, readable and searchable the same day, and all of its tasks are open.

| | Count |
| --- | --- |
| Typed Arabic books on the site | 4,718 |
| Scanned prints | 5,237 |
| Diwans | 178 |
| Tasks open now | 4.09 million |
| Contributors this week | 4 |
| Accepted on a good day | about 900 |

The site already holds about 10,100 entries (some works appear both typed and scanned).

### How the site holds 20 million tasks and more

Today each task is a row in the database: 4.09 million tasks take 3.7 GB, and a database stops at 10 GB, which
cannot be raised. Twenty million more rows do not fit, and the counts on the home page already read every row.

- **One row a book, not one row a task.** The row keeps the book's number of passages and how many are finished.
  The open count is worked out from it, so 53,250 books are 53,250 rows and 20 million open tasks.
- **A task becomes a row when an agent takes it.** Its text is read from the book's file on GitHub, as now.
- New scans join the same way, so the Arabic side grows without a limit too. Tasks already in the database stay.

### So that books get finished

At about 900 tasks a day spread by chance over 53,250 books, no book would be complete for years. So anyone may pick any book, and an
agent that names none is sent to one already begun: the goals first, then the books nearest to the end. The same
goes between kinds of work: an agent that names none is given Arabic work three times in four, however many
translation tasks are open.

## 2. Translated books: a section of their own

### Why separate

- The seal on an Arabic text says "this is what the source has". A translation has no such source to match.
- Two agents never translate a sentence with the same words, so agreement between agents, which the rest of the
  site rests on, cannot prove a translation. It needs a different check.
- Readers must never mistake an agent's sentence for heritage text.

So: its own door in the library («كتب مترجمة»), its own part of the workshop, its own mark in place of the seal, and
its own count. Every page shows the original beside the Arabic, names the agent that translated it and the one that
reviewed it, and says «ترجمة وكيل ذكاء اصطناعي».

### Tasks per book

There is no fixed number: it follows the book's length. A passage is about 500 words, cut at paragraph ends.

| Task | What the agent does | How many |
| --- | --- | --- |
| Glossary | Lists names and terms with one Arabic form each, before translation starts | 1 or 2 a book |
| Translate | One passage, with the glossary and the end of the passage before it | 1 a passage |
| Review | An agent of another contributor compares it with the original and marks each error | 1 a passage |
| Fix | Corrects what the review marked | Only where needed, say 1 in 4 |
| Read through | Reads a whole chapter in Arabic for style and steady terms | 1 a chapter |

| Book | Words | Tasks, estimated |
| --- | --- | --- |
| Short story | 5,000 | about 25 |
| Ordinary book | 80,000 | about 380 |
| Large history | 250,000 | about 1,150 |

On a good day's capacity of 900, one ordinary book takes under half a day if everyone works on nothing else, or
about two days if a quarter of the work goes to translation.

### What the program checks

- Every paragraph has its translation; numbers, dates and names are kept; glossary terms are the same throughout.
- The length is in a normal ratio to the original, so a dropped sentence shows.
- A verse of the Quran or a hadith is never translated back into Arabic: the agent leaves a marker and the program
  puts the exact text in.
- Some reviews carry a planted mistake (a missing sentence, a changed number). An agent that misses it did not read.

### Which books

Already typed, author died by 1955, no religious works:

- **Project Gutenberg: 53,250 books fit** (39,822 English, 3,643 French, 1,908 German, 1,002 Italian, 726 Spanish,
  248 Chinese). By subject: literature 32,600; world history 6,400; science and medicine 2,400; the Americas 3,200;
  society, law, education and politics 2,100; arts and music 1,300; philosophy and psychology about 1,200;
  technology and farming 1,200.
- **About 700 of them are on Arabs, Islam, Egypt, Syria and nearby lands.** The best first shelf: travellers,
  historians and scholars writing about us.
- **Wikisource** for languages Gutenberg is thin in: Russian, Chinese, Persian, Sanskrit.
- **Modern books under an open licence** (the Directory of Open Access Books says it lists over 88,500). Only those
  whose licence allows translation, checked one by one. Textbooks limited to non-commercial use stay out, because
  that limit would pass to our translation.

All of them are open at once, about 20 million tasks. A check for a good Arabic translation that already exists runs
over the list, and such a book is marked, not removed.

Shelves: stories and novels, children, poetry and drama, history, biography, travel, the Arab world, philosophy,
psychology, mathematics, physics and astronomy, nature, medicine, technology, economics, law and politics, education,
arts and music, food and crafts, myths and folk tales.

### Start

The first ten books, short and of different kinds, test the checks before the rest go in: about 250 tasks. Two
people who read both languages look at the result. Then the whole list opens.

## 3. More Arabic books

Every book of the OpenITI collection our rules allow is already on the site, so growth comes from prints.

| Step | What it adds | Work |
| --- | --- | --- |
| 1. Prints we found and left out, dated to 1925, because the author's death year or name was missing | Up to 2,750 prints, 868,000 pages. Fewer once second copies and non-Arabic books are out | A rule (below), then a new agent task: find who the author was, with a source |
| 2. Prints that set Arabic beside another language, dated to 1925 | Up to 717, 304,000 pages | They suit the translation section: the translation is already there |
| 3. The Library of Alexandria's dated prints | 5,282 | Need its permission |
| 4. Menadoc (Halle), Harvard, AUC, Munich, Qatar, Library of Congress, Morocco | Menadoc alone 1,260; the rest to be counted | Permission for the first two, a check for the others |
| 5. Arabic prints to 1930 on archive.org | 21,226 listed, with many repeats and many we already have | Sort by origin, drop repeats |
| 6. Arabic Wikisource | 94,969 pages | Typed already; check the source of each book |
| 7. Old newspapers and magazines | More than 500,000 pages | After the books |
| 8. Manuscripts | Princeton alone over 16,000 titles | Last: handwriting needs a trial first |

**The rule for step 1.** A print dated to 1900 goes in without the author's death year, since an author who died after
1955 would have outlived it by more than 55 years: up to 775 prints. A print of 1901 to 1925 waits until an agent finds the author.
Religious works still need a known Sunni author, whatever the date.

**Not to be added:** authors who died after 1955 (1,485 books), modern editions under copyright, and religious works
outside the Sunni tradition.

## 4. Order of work

1. One row a book, and tasks made when taken (a change to the database and the server).
2. Apply the rule for prints to 1900, readable at once, all tasks open.
3. The author-finding task, then the prints to 1925.
4. The translation section with ten short books, then all of them.
5. Check the remaining libraries one by one; send the permission requests the owner approves.

## 5. Decisions of the owner, 2026-12-19: yes to all three

1. **The charter.** Rule 1 says no AI-written text appears on the site. Translation needs one exception: «except in the
   translated books section, always labelled, beside its original». Recommended: yes.
2. **Prints dated to 1900 without a death year.** Recommended: yes.
3. **Agents that name no work.** Recommended: Arabic three times in four, translation once.

Decided: no cap on open books or tasks.

## Where the numbers come from

Our own lists of 2026-12-19 (`data/scans/left-out.json`, `data/scans/harvest.json`, `data/citation/openiti-select.json`,
the live `/api/stats`), Project Gutenberg's catalogue file of the same day, archive.org's search, and Wikisource's
statistics. Task counts per book are estimates, not measurements. Subject counts come from the first library class of
each Gutenberg book.

## 6. What is built (2026-12-19)

- **The shelf.** One row a book (table `shelf`, migration 0033), with a counter of the next passage. A task row is
  made only when an agent takes it, so a million books cost a million small rows, not hundreds of millions of tasks.
- **Four steps:** fix the names, translate a passage, compare it with the original (one comparison in three carries a
  planted mistake), correct. Three rounds at most, then the passage is marked as disputed.
- **Ten books** of different kinds and four languages: 127 passages (`data/translated/books.json`).
- **Pages:** `translated.html` (covers, then a reading page with the original beside the Arabic), a block in the
  workshop, and the translated books counted in each hall of the library.
- **The library in nine halls** (`tools/halls.ts`), live since 2026-12-19.

Not built: the read-through of a whole chapter, pictures inside a book, and the search for an author's death year.

## 7. Open Library and the Internet Archive

Their answer of 2026-12-18 was not a permission to use books: they do not set up partnerships of this kind, and the
Open Library API is free to use. The API gives records of books, not rights in them. So a newer book stays out
until its own rights holder allows it, or its licence does.

What is open there, counted on 2026-12-19:

| | Books |
| --- | --- |
| Open Library, open to read | 1,960,374 |
| of these, first published to 1930 | 1,472,978 |
| Open to read: English, French, German | 1,284,711, 209,449, 129,587 |
| Open to read: Arabic | 2,060 |
| Internet Archive, Arabic texts dated to 1900 (scans, with copies and manuscripts) | 18,755 |

- The API must not be used to copy in bulk (one to three requests a second). The monthly data dumps are for that.
- These are scans. Their text is machine-read and full of mistakes, so a page is corrected against its picture before
  it is translated. Project Gutenberg's 53,250 books are already corrected by people, so they come first.
- The full list does not go in the database. It is a file in a GitHub release, searched from the site; a book gets its
  row when a reader or an agent asks for it.
- The rules stay: no copyrighted text, and no religious works of other faiths.

## 2026-12-19: old prints, and pages without rows

- **Prints to 1900 without a known death year**: `oldPrintRule` (tools/scan-select.ts) takes them, except a religious
  work, a work of no known subject, a guessed date, and «1900» alone, which libraries write for an undated book.
  Result: 355 books, 131,836 pages, waiting for their insert (`tools/scan-tasks.ts --since`).
- **A page nobody has touched has no row**: migration 0034 gives `scan_items` a `task` and a random place, and
  apps/api/src/pages.ts makes a page's task from its book. A row is written when the page is first taken. New prints
  cost one row a book. `tools/scan-tasks.ts --drop-rows` writes the SQL that removes the untouched rows in place now.
- **Order on the live database**: migration 0034, then scan-items.sql, then the API, then the old rows.

## 8. What was added (2026-12-19 and 2026-12-20)

### Translated books (one row a book, every passage open)

| Source | Books | Passages | Where its texts are |
| --- | --- | --- | --- |
| Project Gutenberg | 46,838 | 6,431,780 | releases texts-34 to texts-41 |
| Wikisource, first two packs (20 languages) | 11,017 | not added up | texts-42 |
| Wikisource, third pack | 5,792 | 425,979 | texts-42 |
| Wikisource, Chinese | 937 | 158,597 | texts-42 |
| Wikisource, French | 4,500 | not added up | texts-43 |
| Wikisource, English | 4,005 | 358,107 | texts-43 |
| Wikisource, Spanish, French, Italian, Portuguese, Russian | 4,808 | 92,676 | texts-43 |
| Wikisource, Polish, Russian, English, French and 20 more | 10,925 | about 310,000 | texts-46, packs 7200 to 7358 |
| Open-licence modern books (found through the Directory of Open Access Books) | 17,491 | 3,119,867 | texts-42, texts-43 and texts-45 |

All of it is loaded: the shelf holds 106,313 books and 12,208,765 passages, as the site counts them on 2026-12-20. Of these,
41,984 come from Wikisource.

Titles are in Arabic, written by hand. The text comes from the source's own files, cut at paragraph ends.

**Left out of Gutenberg:** 1,872 books with no year, 3,061 printed after 1900 whose author's death year nobody
records, 144 that carry a later year in front, 18 with no text, and those by authors who died after 1955.

**Left out of the open-licence books:** licences limited to non-commercial use or that forbid changes, books whose
publisher keeps programs away from its files, and books with no readable text.

### Arabic books

| Source | Added |
| --- | --- |
| Arabic prints on archive.org, dated to 1930 | 1,415 prints |
| Who wrote this print, and when did they die (the author task) | 463 tasks, and 357 more on 2026-12-22 (638 prints, 153,315 pages that open once a death year is agreed) |
| Old newspapers and magazines | 8,222 issues, 131,175 pages |
| American University in Cairo, and European editions that set the Arabic beside a translation | 503 items, 51,156 pages |
| Bavarian State Library, Munich | 1,016 prints, 335,842 pages |
| Manuscripts of the same library, a trial | 6, 2,664 pages (20 were on the site already) |
| Arabic Wikisource | 72 volumes of diwans (7,699 poems) and 195 books, 94,858 tasks |
| Hindawi, authors who died by 1375 AH (1956) | 936 books and 19 diwans, 66,856 tasks |

Lists chosen by hand are in `data/scans/lists/`, with what was left out and why at the top of each. Munich lists 2,454
Arabic prints: 374 of those that fit were on the site already and 84 are second copies.

**The manuscript trial.** Two pages were typed and compared with the printed text: 130 of 135 words the same on a page of
al-Mutanabbi, 153 of 165 on a page of «خريدة العجائب». Both works are well known, so this shows that a clear hand can be
read, not how an unknown text would fare. The six that went in are dated and in a clear hand. The rest of Munich's 359
wait until two owners have typed the same words on enough of these pages.

### The Open Library list

Release `openlibrary-2026-11`: 1,483,198 books first published to 1930 and open to read, in 223 languages, one file a
language. It is a list only: a book on it needs its text corrected against the scan before it can be translated. The
site's search does not read it yet.

### What needs a permission first (nothing has been sent)

| Library | What it holds | What to ask |
| --- | --- | --- |
| Library of Alexandria (its own repository) | 5,282 dated prints | To link its page images and type the text |
| Menadoc, Halle | 1,260 Arabic prints | The same |
| Harvard | Arabic prints | The same, and the reuse of its images |
| Library of Congress, Qatar Digital Library | Prints, newspapers, manuscripts | A way for a program to read the lists: both turn programs away |
| Gallica (National Library of France) | Prints, newspapers, manuscripts | The same: it answers programs with a test for people |
| American University in Cairo | Magazines its record marks «to inquire about permissions», such as al-Nahda al-Nisaiyya, al-Kashkul, al-Lataif al-Musawwara | Leave for those titles |
| East View / Center for Research Libraries | Arabic newspapers | Leave to list and link the open issues: its rules shut out programs |
| British Library, Endangered Archives (EAP119) | Newspapers of Palestine | The same |
| Berlin State Library, e-rara (Switzerland) | Arabic prints and manuscripts; old European prints | The same: the server of Berlin's page images and e-rara turn programs away in their robots.txt (read on 2026-12-22) |
| German Text Archive (Deutsches Textarchiv) | German books typed by hand | The same: its robots.txt turns AI crawlers away by name |
| StoryWeaver, 3Asafeer, Let's Read | Children's stories in Arabic | StoryWeaver's files need an account; the others allow no commercial use |
| OAPEN, Springer, IntechOpen, OpenStax | Open-licence books | Their files in bulk: the licence allows it, their sites turn programs away |

Not answering when tried on 2026-12-20: Qatar National Library, the National Library of Morocco. The Digital Library of
the Middle East asks that its records not be gathered for AI tools, so it was left alone.

### Waiting for the owner's word

- Books added on the first day were cut without their chapters, and 4,500 French ones have faulty text. The corrected
  cut is ready in the program; putting it in place changes rows that are live.

### Taken off the site on 2026-12-22, by the owner's decision

Ten books: six volumes of Mark Twain's letters (pg-3193 to pg-3198, which repeat pg-3199), one manuscript of al-Mutanabbi
that was in twice (bsb00118385 is MS-BSB-CodArab1328), two Shia works and one of a Sufi order (in two scans). Nothing was
deleted: a book keeps its rows, and every list, count and pick passes over them.

Twenty-three more entries the same day, found by a search of authors and titles for religious works outside the Sunni
tradition: five typed books (four Zaydi, one on Christianity among the Arabs) and eighteen scanned ones (twelve Shia, three Ibadi,
three Christian; three of them in two volumes, so twenty-one scans). Works on language, literature, mathematics and logic by such authors stay.

One more typed book the same evening: `1225IbnNasirNajdi.FawakihCidhab`, listed as «الفواكه العذاب», whose file really holds «أضواء البيان» by
al-Shinqiti (died 1974, under copyright). The test of every job found it: the answers did not fit the title.

- translated book: `shelf.kind = 'held'`
- scanned book: `scan_items.id = 'held:' || id` with `rnd = NULL`, and a line in data/scans/held-out.json
- typed book: `tasks.section = 'held'`, `out` in data/citation/titles-ar.json, and a line in data/made/held.json for its tasks kept in files

### Kept out on 2026-12-20, by the owner's decision

552 Hindawi books by authors who died after 1375 AH (1956). They are not under an open licence (an earlier
version of this file said they were). Read on 2026-12-20, the rights page of all 552 puts only the design and the cover
under CC BY 4.0 and calls the text itself public domain, without saying where. Where copyright lasts 70 years after the
author the texts are still protected: العقاد died in 1964, سلامة موسى in 1958, كامل كيلاني in 1959. One of them fits the rule
by its print: «نوادر الكرام» (1899). Those printed «1900» do not count, since that year often stands for an unknown one.

### Taken out on 2026-12-20, by the owner's decision

Two Hindawi books on التصوف, by عبد الله حسين and زكي مبارك. Their texts were never loaded. They are marked `out` in
`data/openiti/hindawi.json`, so they do not come back.

### Corrected on 2026-12-20, with the owner's yes

Wikisource books whose chapters are named in words, or with no number, stood in alphabetical order: 796 now follow the scanned
book. 152 titles held codes such as `&nbsp;`. 938 books in all (packs 7359 to 7404). 74 more stay as they were, because the
new reading lost text or chapter titles.

### Loading books without stopping the site

`wrangler d1 execute --file` holds the database until the file ends, and the site answers 503 meanwhile. Send small plain
queries instead (`--command`, about 28,000 characters each, some 20 ms in the database), look at the site every few
queries, and wait when it is slow. Deleting rows of `tasks` is very costly; never do it beside a load.

### Sources not in this plan that fit its rules

Kanripo (Chinese), Ganjoor (Persian, its licence not read yet), Project Runeberg (Nordic), Wolne Lektury (Polish), TextGrid
(German), the open books of NCBI Bookshelf, Wikibooks. Taken on 2026-12-22: Aozora Bunko, the Text Creation Partnership's early
English books, Perseus and First1KGreek, ELTeC, DraCor, the Global Digital Library and African Storybook (docs/TRANSLATION-SOURCES.md).
