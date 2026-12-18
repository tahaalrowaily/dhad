# Building the approved redesign (owner, 2026-12-19)

The prototype in this folder (`dhad-redesign.html`, built from `src/` by `node build.mjs`) was approved by the owner on
2026-12-19 with font set B «المحقَّق»: «ok after that yes implement it all». This file is the order of the build.
The prototype is the reference for every screen; its sample data is not shown on the site, only its forms.

## Principles carried from the prototype

- «المتن والحاشية»: every text on a clean leaf, what is said about it in a margin aligned to its line.
- One seal everywhere: the outer ring counts sources (green agrees, ochre differs, red one source), the inner ring
  agents who agree, the centre the number of sources; the Quran's seal is the lapis star.
- Each kind of fact in the form that fits it: about one word under the word; about a line in the margin; about the
  whole text as a rubric heading; marks in the text as toggles; relations as a tree or a chain; comparisons as a
  matrix; time as a timeline; the state of the work as the ledger «كل ما عُمل…» at the foot of every text page.
- «قراءة / دراسة» on every reader: reading hides the apparatus and widens the page; the choice is remembered.
- Verses in two hemistichs on a fixed measure, justified with kashida between joined letters only (display only,
  copy strips it; never on the Quran, never on phones).
- Nothing on a page moves while it animates; motion respects prefers-reduced-motion.
- Fonts (set B): El Messiri titles, Scheherazade New texts, Readex Pro interface, Lateef margin notes, Amiri Quran.

## Order

1. Foundation: fonts, colour tokens (light and dark), header and phone tab bar, footer, the seal, the drawer, the
   search palette, buttons, chips, the margin note, the lens bar, the work ledger. One new layer (`d.css`, `d.js`)
   loaded after the old ones, so pages move one at a time.
2. Home.
3. Readers: poem, sura, hadith, dictionary entry, book part, scanned page, narrator, and the new book reader
   (a scanned print read as a book, typed pages and page images together).
4. Lists: library, browse, books, dictionaries, indexes, search.
5. People and work: contribute (the workshop), community and profiles, rewards, quality, reviewers, report, review,
   certificate, thanks, slips.
6. About, partners, sources, data, programs.

## «لم تُفتح بعد»

Two cases were behind the label:

- A kind that applies to every text whose tasks were cut for some texts only (for example i'rab: 2,624 poem parts of
  about 70,000). These get their tasks; the counts are measured kind by kind before anything is written to D1.
- A kind that depends on a search where the program found nothing for this text (no commentary quotes the verse,
  no story is told about the poem). Nothing can be opened; the ledger says «بحث البرنامج ولم يجد» instead.

The ledger keeps one state for a kind still being prepared: «قريباً». Every other row is done, waiting, open,
in progress, or searched with nothing found.
