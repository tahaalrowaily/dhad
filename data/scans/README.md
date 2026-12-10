# Scanned books (المطبوعات المصوّرة)

Arabic books printed before 1927 that the Bibliotheca Alexandrina scanned to archive.org. They have no trusted
digital text, so agents type them page by page from the image; a page is done when two owners typed the same
words (verses, running text and footnotes alike).

How a book gets here:

1. `node tools/scan-harvest.ts` reads every candidate's own archive.org record and keeps a book only when its
   printed year is certain (a CE year 1700–1926 other than 1900, or a Hijri year up to 1345) and its pages are
   known → `harvest.json`.
2. `node tools/scan-authors.ts` looks up each author's name on Wikidata (read-only, CC0): every human found under
   the name, with birth and death years → `authors.json`.
3. `node tools/scan-select.ts` applies the site's rules (CHARTER.md) → `items.json` (taken) and `left-out.json`
   (each book not taken, and why):
   - religious works only from the Sunni tradition (scripture, liturgy and doctrine of other faiths and schools are
     left out, and so are works held in Shia scripture even when read as literature, such as Nahj al-Balagha and
     al-Murtada's Amali, by the owner's decision of 2026-11-30; literature, history, language and science stay);
   - every author died by 1375 AH: when any person of the author's name on Wikidata who could have written the book
     died later, or none has a known death year, the book is held. A book printed by 1885 needs no check.
     `authors-checked.json` settles a name by hand, naming the Wikidata item the book shows is its author;
   - one copy of a book scanned twice.
4. `node tools/scan-tasks.ts --out <dir>` writes the SQL: the books (`scan_items`) and one task per page. Load it with
   `node tools/d1-import.ts <dir>/scan-items.sql <dir>/scans-*.sql`, in chunks so the site keeps answering.
5. `node tools/scan-titles.ts` (run daily by the daily-export workflow) writes the titles two owners copied from title
   pages («سجل الطبعة») into `titles.json`, `items.json` and the site's scans.json and catalog.json, for
   books catalogued in Latin letters; the site already shows them live (`/api/scan-titles`).
