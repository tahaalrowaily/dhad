# Scanned books (المطبوعات المصوّرة)

Arabic printed books on archive.org, scanned by the Bibliotheca Alexandrina and by university and national libraries
(Toronto, BULAC, McGill and others). They have no trusted
digital text, so agents type them page by page from the image; a page is done when two owners typed the same
words (verses, running text and footnotes alike).

How a book gets here:

1. `node tools/scan-harvest.ts` reads every candidate's own archive.org record and keeps a book only when its
   printed year is certain (a CE year 1700–1955 other than 1900, or a Hijri year up to 1375, also in the Bibliotheca
   Alexandrina's form «1323 [1905]» when the bracket agrees, and a run of volumes «1886-1888» as its last year) and its pages are
   known → `harvest.json`.
2. `node tools/scan-authors.ts` looks up each author's name on Wikidata (read-only, CC0): every human found under
   the name, with birth and death years → `authors.json`.
3. `node tools/scan-select.ts` applies the site's rules (CHARTER.md) → `items.json` (taken) and `left-out.json`
   (each book not taken, and why):
   - religious works only from the Sunni tradition, by Muslims (scripture, liturgy, doctrine and church history of other
     faiths and schools are left out, and so are works held in Shia scripture even when read as literature, such as Nahj al-Balagha and
     al-Murtada's Amali, by the owner's decision of 2026-11-30; literature, history, language and science stay);
   - every author died by 1375 AH: when any person of the author's name on Wikidata who could have written the book
     died later, or none has a known death year, the book is held. A book printed by 1885 needs no check.
     `authors-checked.json` settles a name by hand, naming the Wikidata item the book shows is its author;
   - one copy of a book scanned twice;
   - a book printed after `PD_YEAR` (the last year whose prints are public domain in the US: 1930 in 2026, one
     more each January) only when everyone with rights in it died by 1364 AH (1945): free under life + 70 years,
     and in the US too, since the Arab countries' life + 50 had run out before 1996. For an author of the past
     (died before 1300 AH) that means the edition's editor or translator too: the Bibliotheca Alexandrina's
     records never name them, so those books are held; a library record that names them with dates can pass.
   The Digital Library of India's scans (romanized records only) come in through `tools/scan-dli.ts`: a scan is taken
   only as a print of exactly one OpenITI work the rules allow, which gives its Arabic title, author and death year.
   `titles.json` gives the Arabic title (`titles`) and author (`authors`) of every scan catalogued in Latin letters.
   `node tools/scan-papers.ts` adds the Hijaz newspapers (القبلة، أم القرى، بريد الحجاز), each issue to the end of
   the public-domain year an item of its own (source "sim"); run it again each January to take the next year's issues.
   Arabic Collections Online (NYU and partner libraries, IIIF images): `node tools/scan-aco.ts list`, then
   `manifests` (each volume printed by 1955: Arabic title, catalogue headings with dates, pages), then `harvest`
   (puts them in harvest.json as source "aco_<library>"); then scan-authors and scan-select as for the rest. ACO has
   no OCR to sample, so the catalogue's language stands for the language check. Page images come from NYU's IIIF
   server (packages/core `pageImage`).
   `node tools/scan-bonn.ts fetch`, then `node tools/scan-bonn.ts`, adds the Arabic periodicals of Bonn's Visual Library
   (Translatio): each yearly volume to 1930 one item, its page image ids as runs (`leaves`).
   Prints chosen by hand from a library's own list are in `lists/*.json`, each file saying at its top where it comes from
   and what was left out: `auc.json` (American University in Cairo), `munich.json` (Bavarian State Library) and
   `beside.json` (European editions on archive.org that set the Arabic beside a translation: a page with no Arabic is
   answered as blank). `node tools/scan-lists.ts` puts them into `items.json`.
4. `node tools/scan-tasks.ts --out <dir>` writes the SQL: the books (`scan_items`) and one task per page. Load it with
   `node tools/d1-import.ts <dir>/scan-items.sql <dir>/scans-*.sql`, in chunks so the site keeps answering.
5. `node tools/scan-titles.ts` (run daily by the daily-export workflow) writes the titles two owners copied from title
   pages («سجل الطبعة») into `titles.json`, `items.json` and the site's scans.json and catalog.json, for
   books catalogued in Latin letters; the site already shows them live (`/api/scan-titles`).
