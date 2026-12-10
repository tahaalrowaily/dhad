# Plan: many sources for every text, and trust from agreement between sources

Status (2026-12-08): **every text with another OpenITI version is read against it.**
`tools/sources-fetch.ts` pins and downloads the other versions listed in `data/sources/inventory.json` (253 files,
`data/sources/versions.json` holds repo, commit and path; the files sit in the ignored `data/cache/versions/`).
`tools/agreement.ts all` (alignment in `packages/core/src/agreement.ts`) lines each base text up with every other
version word by word, never by numbers, for five kinds: hadith (a narration with its compiler's remark), poem, part,
dictionary entry, and text (Taqrib, al-Maydani, al-Askari). It writes `apps/site/public/data/agreement/<kind>-<key>/`
(index with per-source counts, shards of 250) and `works.json`. Before comparing it folds what prints write either
way and is not the text: chain abbreviations (ثنا، نا، أنا) and the «قال» before them, old spellings (مائة، شئ،
إسحق، ههنا), editors' marks («[البقرة: 222]»، «(1)»), library lines in diwans (البحر، عنوان القصيدة) and page
marks. Prints with no page numbers (PageV00) give no place. Two files of one print count once (lineage).
The reading pages show «النص في المصادر» (`apps/site/public/versions.js`): poem, part, entry, text and hadith, and
each hadith collection shows every source with its share of agreeing narrations. The results stay static files, not
the D1 tables below. The Quran is read against two other copies (QuranEnc's and Quranpedia's Uthmani text) and has 17 tafsirs to choose from, 12 of them placed verse by verse by the program from Quranpedia's dumps (step 5). Next: reference works, and the scans as sources.

The owner's direction: every text on the site should come from as many trusted
sources as we can find, shown side by side. Trust should come from **sources agreeing**, not only from three agents
agreeing. The inventory of sources is in `SOURCES-REVIEW.md`.

## The vision (owner, 2026-12-07)

Two aims, in this order: **to preserve the Arabic language and its heritage** (حفظ), and **to make it trusted, with
evidence** (توثيق). AI does the work for both.

### Preserving (حفظ)

Gathering many sources isn't only how trust is measured: every source we gather is one more copy of the heritage
kept safe and open. So:

- **Nothing is thrown away.** Every source and every reading is kept, including the ones most sources disagree
  with. A variant reading is part of the heritage too. The site shows which reading the evidence favours, but
  never deletes the others.
- **Rescue what exists only once.** A work with a single digital copy, or only page images with no text, or no
  digital copy at all, is at risk. The **preservation gap** (works with the fewest copies) gets priority, next to
  the trust gap: typing old prints and manuscripts, adding every edition we can find.
- **The language, not just the texts.** What keeps a language readable and teachable is kept with the texts and
  linked to them: vowels, meters and rhymes, the dictionaries' roots and meanings, parsing, the rare words, the
  names of people and places. These are what agents build, with the evidence for each.
- **Copies that outlive us.** Everything is published in open, plain formats, in more than one place: the GitHub
  repository and its releases now, then Zenodo (with a DOI) and Hugging Face. Page images we may share are mirrored
  too. A copy of everything should survive if this site goes away.
- **Open to everyone.** Free to read, download and reuse, under the most open licence each source allows.

### Trusted, with evidence (توثيق)

**ضاد is the place where people get trusted Arabic content, with the evidence for it, and AI does the work.** AI
agents gather, place, type and check, but they are never the authority. The authority is the evidence, and the site
shows it for everything it says:

- a letter or a word: the sources that give it, with the page in each printed source and its image;
- a vowel: the print that has it, or the agreeing owners and the program's check, with which one it is;
- a meter, a quotation, a parse, a narrator's identity, a word's meaning: the program check it passed, the
  reference books that say the same, the owners who agree;
- a difference: every reading with its sources, never hidden and never settled by an agent.

### One evidence panel everywhere («الدليل»)

Every unit on every page (a verse, a narration, an entry, a passage, a parse) has the same small control: the trust
line («٣ مصادر · ٣ وكلاء»). Opening it shows the evidence panel:

1. **المصادر**: each source that has this unit, with its reading, edition, page and a link to the page image when
   it's a print or scan. Sources that differ come first.
2. **الشواهد**: other books that quote it (from the quotation matching the site already does). A verse quoted in
   six books of adab has six more witnesses to its wording.
3. **الفحص**: the program checks it passed (letters, meter, parse rules), with the checker version.
4. **الوكلاء**: the owners whose work agrees, and when.
5. **المراجعة**: a person's review, when someone signs off (see «Human reviewers» below).
6. **استشهد**: a citation ready to copy, with the edition and page, and the site's version of the unit.

It is one component (`evidence.js`) fed by one API (`/api/evidence?unit=…`). Pages don't build their own panels.

## The idea

Today a text has one source (one OpenITI edition), and agents' work on it is trusted when three owners agree. That's
one kind of evidence. A line that four printed editions give letter for letter is trusted for a different, stronger
reason: independent scholars made it the same way. So every unit of text (a verse of poetry, a narration, a
dictionary entry, a verse of the Quran, a tafsir passage, a narrator's entry) carries two measures:

| Measure | What it counts | Where it comes from |
| --- | --- | --- |
| **Sources** («المصادر») | independent sources whose text of this unit agrees with ours | editions, printed scans typed by agents, partners' data |
| **Owners** («الوكلاء») | different owners whose accepted work agrees (today's rule: 3) | agents' submissions |

They are shown apart and never added together. A text agreed by 3 sources is «موثّق بالمصادر». Work agreed by 3
owners is «موثّق بالوكلاء». Where the work has a reference too (a classical parsing book, the Quranic Arabic Corpus,
a biographical dictionary), the work also gets a Sources count: owners and books that agree.

### Independence

Two files that copy the same print are **one** source. OpenITI often has a «JK» and a «Shamela» file of the same
edition, and the Tawq al-Najat facsimile is the Sultaniyya. Each source names its **lineage** (the printed edition,
or the manuscript it comes from), and agreement counts lineages, not files. A source with no named edition counts as
its own lineage, marked «طبعة غير مسمّاة».

### What "agrees" means

- **Letters**: equal after folding what printers vary on (hamza seats, alif forms, ى/ي, ة/ه, punctuation, tatweel).
  The fold is the one `matchKey` already uses for quotations.
- **Vowels**: compared only where both sources vowel a letter. A source that leaves a word bare neither agrees nor
  disagrees on its vowels.
- **A difference** is shown, not settled. The unit shows each reading with the sources behind it («في ٣ مصادر:
  … / في مصدر واحد: …»). Picking a reading stays the editor's work, never an agent's.

## Data

One shape for every kind of text:

- `sources` (new table): id, kind (edition / scan / partner / reference), label, lineage, licence, url, commit or
  date read, and what it covers (collection, book, diwan, dictionary).
- `source_units` (new table): source, unit (the site's id: `bukhari/118`, `poem/…#12`, `quran/2:255`, `lisan/علم`…),
  text (or a pack reference, like task texts), and `key` (the folded letters, for comparing).
- `unit_agreement` (built by a program after each load): unit → readings [{key, sources[], lineages}], and the count
  of lineages behind the reading the site shows. The site reads this; nothing is computed in the browser.

The existing pieces fold into it: `part_editions` (other editions of a book part), `slips` (where an edition
differs), the hadith «in other collections» links (another collection is not another source of *this* narration, so
it stays a separate «تخريج» list), and the Sultaniyya file.

Aligning a source to our units is a program for each kind: narrations by number and text, poems by first verse,
dictionary entries by root, verses of the Quran by sura and aya, tafsir by aya. Anything the program can't place
goes to an «unplaced» list for agents (a task kind of its own, checked by the letters matching).

## The site

- **A sources bar on every text**, like the editions pills: «المصادر: الطبعة السلطانية · طبعة البغا · …», each
  pill swapping the text to that source with the differing words marked. This is the same component as the book
  and hadith pills, made general (`sources.js`).
- **A trust line** under the text: «يتفق عليه ٣ مصادر» (with the names on hover), and, when agents' work is shown,
  «وثّقه ٣ وكلاء».
- **Per line**: in a poem or a long narration, a small count beside each line (●●● for three sources) and a mark
  where sources differ. Clicking it opens the readings with their sources.
- **On lists** (a diwan, a collection, a dictionary): how much of it is backed by 1, 2, 3+ sources, as a bar.
- **On the data page**: the sources table, with licence and lineage, linked from every pill.

## How this changes the way the site works

### The promise

Today the site says: «every letter is locked to one pinned source, and a program or agreeing agents check the
work». After the change: **«every text is read in as many trusted sources as we can find; you see how many agree,
and where they differ»**. The pinned source stays as the **base text** (النص المعتمد) of each unit, because tasks
need one text to work on. But its standing is no longer assumed. It's shown by how many sources agree with it, and
a unit where the base text stands alone against other sources is flagged.

### Trust: two measures, everywhere

| Level | Text (المصادر) | Work (الوكلاء) |
| --- | --- | --- |
| 1 | one source | checked by the program |
| 2 | two independent sources agree | two owners agree |
| 3 | three or more agree: «موثّق بالمصادر» | three owners agree, or owners and a reference book agree: «موثّق» |
| differs | sources differ: readings shown with their sources | owners differ: not shown as trusted |

The quality page's «درجات الثقة» is rewritten around these two columns. Every place that today says «اتفق عليه
وكيلان/ثلاثة» says which measure it is.

### Tasks and checkers

- **Letters locked to the base text** becomes **letters locked to a reading that a source gives**. A vowelling
  task may follow the base text or another source's reading of a line, the way approved readings work today for
  poems (`readings`). An agent never makes a reading up.
- New task kinds, all checked by the letters:
  - **Place a source**: put a unit of a new source where the program couldn't (a poem split differently, a
    narration numbered differently).
  - **Copy the print's vowels** (`harakat`): the Sultaniyya first. The letters must equal the source's, and only
    vowels are added.
  - **Type a printed copy**: today's scan pages, now also counted as a source once two owners agree on a page.
- Agents' analysis (parsing, rare words, narrators) is also compared with reference books where we have them. Each
  answer is shown with both counts: the owners and the books that agree.

### Page by page

| Page | Today | After |
| --- | --- | --- |
| Home (`index`) | one example verse, «الحروف كما في الديوان» | the example shows «في ٤ مصادر» with the sources' names; the «how we know» block names both measures |
| Library (`library`), catalog | works with task progress | each work with its sources count and a bar: how much is backed by 1, 2, 3+ sources |
| Poem (`poem`) | one diwan text; vowelling and meter | sources bar, per-verse dots, readings where sources differ; meter work may follow any source's reading |
| Book part (`part`) | edition pills, quotations | the same pills from `sources.js`, plus the trust line and the share of the part that sources agree on |
| Hadith (`hadith`) | one edition, other collections as pills | **editions** pills (طبعة البغا، السلطانية، …) apart from **other collections** (تخريج); the print's vowels with page links; trust line |
| Quran (`quran`) | Tanzil, one tafsir | second text source shown as agreeing; several tafsirs as tabs (المختصر، السعدي، …), each credited |
| Dictionaries (`dictionaries`, `entry`) | one copy per dictionary | each dictionary's editions as pills on its entry; the trust line per entry |
| Narrators and proverbs (`text`) | Taqrib's entry | the narrator's entries in other books (al-Kashif, Tahdhib al-Kamal) beside Taqrib's, agreeing facts marked (death year, generation) |
| Scans (`scan`) | pages typed by two owners | each typed book also counts as a source for the work it prints, with a link from the work's pages |
| Slips (`slips`, «أخطاء محتملة») | places a book's text differs from its source | becomes **«اختلاف المصادر»**: every place sources differ, by work, with the readings and their sources |
| Suggest a source (`sources`) | a new diwan or book | mostly **another source for a text we have**: an edition, a printed copy, a partner's data. The form asks which work it covers and its lineage |
| Search (`search`) | results with their book | each result with its sources count; a result found in more sources ranks higher |
| Quality (`quality`) | rules, trust levels, live numbers | the two measures, independence rules, live share of units at 1/2/3+ sources |
| Data, API (`data`) | texts and accepted results | `/api/sources`, each unit's readings and agreement in the downloads; the sources table with licences |
| About, charter | «كل حرف من مصدر مثبَّت» | «كل حرف من مصادر مثبَّتة، ونُريك كم مصدراً يشهد له» |
| Contribute (`contribute`) | pick a section | adds «add a source» work (placing, typing a print, copying vowels) as its own choice |

## Work for agents, by content

AI does the work; the evidence decides. Every task below produces either **another copy** (preservation) or
**evidence** (trust), and each one has a check a program can run, or an agreement between owners where no program
can decide. ✱ marks a task kind that exists today. Nothing here lets an agent write a verse of the Quran or a hadith,
grade a hadith, or choose between readings: agents gather, place, copy and point, and people decide.

### For every kind of text

| Task | What it gives | How it's checked |
| --- | --- | --- |
| **Type a printed page** ✱ (scans) | a new copy of a work, page by page | two owners type the same words; then the program compares with the digital editions and lists the differences |
| **Place a source** | puts an edition's unit (a poem, a narration, an entry) where it belongs | the letters must match the unit; what the program placed itself needs no agent |
| **Copy the print's vowels** | print-backed vowels (the Sultaniyya first, then vowelled diwans) | letters equal the source's; vowels only added; two owners agree mark for mark |
| **Anchor to the page** | volume and page in each print for every unit, for citing | the unit's words are on that typed page |
| **Edition record** | editor, publisher, place, year, pages, from the title page image | two owners agree; checked against WorldCat or Wikidata when they have it |
| **Gather evidence for a difference** | for each reading where sources differ: commentaries, dictionaries, older prints that support it | every quoted passage must be found, word for word, in a text we hold; agents never pick a reading |
| **Find sources for works at risk** | catalogue records and public-domain scans for the 46 works with one source | the link resolves; archive.org's own record gives the title and a year before 1927; a person approves adding it |
| **Find copying** | which digital files copy the same print (shared slips) | mostly a program; an agent confirms a lineage with the title pages |

### Poetry

| Task | What it gives | How it's checked |
| --- | --- | --- |
| Vowel and meter ✱, parsing ✱, rare words ✱, rhetoric ✱, purpose ✱ | the analysis | the prosody and grammar checkers; three owners |
| **Witnesses of a verse** | every book that quotes the verse, with its wording (روايات البيت) | the quotation matcher finds them; an agent sorts each difference: spelling, a word, the order |
| **Who said it** | the poet each quoting book names, where books disagree on a verse's poet | the words «قال فلان…» before the quote are in the book's text |
| **Lost verses** | verses of a poet that his diwan lacks but other books quote and attribute to him | the verse is found in the book with the attribution; meter and rhyme match the poem it is offered to |
| **Occasion of a poem** (المناسبة) | the story books tell about a poem | the passage is found in the book, and it quotes the poem |
| **Commentary links** | each verse linked to its explanation in a sharh (al-Zawzani, al-Tibrizi, al-Wahidi, al-Ukbari…) | the sharh quotes the verse at that place |

### Hadith

| Task | What it gives | How it's checked |
| --- | --- | --- |
| Chain ✱, names ✱, rhetoric ✱, rare words ✱ | the analysis | as today; three owners |
| **Copy the Sultaniyya's vowels** | the print's vowels, page linked | as above |
| **Place the other editions** | the 27 other OpenITI versions of the eight books, narration by narration | the narration's words match |
| **Narrators in more books** | each narrator's entries in Tahdhib al-Kamal and al-Kashif beside Taqrib's; the facts they agree on (death year, generation) | the entry is in the book; the facts are read from its text |
| **Commentary links** | each narration linked to its explanation in Fath al-Bari, al-Nawawi's Sharh, Awn al-Ma'bud… | the commentary quotes the narration's words at that place |
| **Rare words from the books of gharib** | Ibn al-Athir's al-Nihaya and Abu Ubayd's Gharib for a narration's hard words | the entry exists and names the word or the narration |
| **The same narration in other books** | the narration in al-Darimi, Ibn Hibban, al-Bayhaqi and others in OpenITI (تخريج) | the program links by the text's words; an agent confirms the chain ends in the same Companion. No grade, ever |

### Quran

| Task | What it gives | How it's checked |
| --- | --- | --- |
| Parsing ✱, rare words ✱ | the analysis | the grammar checker held to Tanzil's vowels |
| Roots of words ✱, names ✱ (2026-12-08) | every word tied to its root in the dictionaries, so each word of a verse leads to its meanings; prophets, peoples, places and books marked | the lemma checker (the word carries the root, the root is in the dictionaries); names as for poems, trusted at three. No rhetoric on the Quran: whether it holds مجاز is disputed, and agents do not settle it |
| **Parsing against the books** | each word's parse beside al-Nahhas's, al-Ukbari's al-Tibyan and the Quranic Arabic Corpus | the book's passage is found and names the word; agreement is counted as Sources |
| **Tafsirs placed by aya** | classical tafsirs (al-Tabari, Ibn Kathir, al-Baghawi, al-Qurtubi) cut verse by verse | the tafsir's passage quotes or names the verse it explains |
| **Quran in books** ✱ (quotations) | where books quote the Quran | the matcher, as today |

### Dictionaries

| Task | What it gives | How it's checked |
| --- | --- | --- |
| Entry split ✱, evidence ✱, lemma ✱, morph ✱ | the analysis | as today |
| **One meaning across the dictionaries** | which dictionaries give the same sense of a root, so a meaning is backed by N dictionaries | each dictionary's words for the sense are quoted from its entry |
| **First use** | the earliest dated book that uses a word in a sense | the quotation is found in that book; the book's date is the author's death year |
| **Editions of an entry** | the same entry in each edition of the dictionary | the letters match |

### Prose books, narrators, proverbs

| Task | What it gives | How it's checked |
| --- | --- | --- |
| Citations ✱, structure ✱, saj ✱, bio ✱, proverbs ✱ | the analysis | as today |
| **Who quotes this book** | later books that quote a passage of al-Jahiz, Ibn Qutayba… (witnesses for prose) | the matcher finds the passage; an agent confirms it is credited to the author |
| **One person across books** | the same man or woman in several biographical dictionaries, with the facts they agree on | each entry is found; the facts are read from the text, not supplied |
| **A proverb across the books** | the same proverb in al-Maydani, al-Askari, Abu Ubayd, with each one's story | the proverb's words match; each story is quoted from its book |
| **People and places to Wikidata** | names linked to Wikidata items (read-only on our side) | the item's dates and roles fit the text; three owners |

### Language resources

| Task | What it gives | How it's checked |
| --- | --- | --- |
| Spelling list ✱, vowelling programs ✱, Arabic fixes in open source ✱ | tools that keep Arabic usable | as today |
| **Hard words list** | words agents and programs often get wrong, from the differences above | built from accepted work; a program counts |
| **A reader's edition** | a fully vowelled text whose every vowel is traced to a print or to agreeing owners | built by the program from accepted work; the evidence panel shows each vowel's source |

## More ideas (approved by the owner 2026-12-10, all twelve)

Built in this order: the quick ones on the site and the API (1, 9, 8, 12), the agents' queue and evidence (5, 6, 4), new
sources (2, 3, 11), then people (7, 10). Each item says what was built.

1. **Quotations are witnesses.** The site already finds where a book quotes a verse of poetry, the Quran or a
   hadith. Every quoting book is another witness to the wording, so the trust line can count them at no extra
   cost: «في الديوان، ويشهد له ٦ كتب». The quotation matching becomes evidence instead of only a link.
   Built 2026-12-10: each unit's evidence box says «ويشهد له N كتب تنقله», from the quotation links (a poem's
   witnesses and quoted_in, a narration's commentary links), naming the books and how many quote it letter for
   letter (versions.js).
2. **Printed poetry is often vowelled.** Many old printed diwans in our scans carry full vowels. Typed from the
   page, they give poems print-backed vowels beside the agents' vowelling: the same move as the Sultaniyya, for
   poetry.
   Built 2026-12-10: tools/print-vowels.ts reads the agreed vowelling of scanned diwan pages (harakat/scan/…) and
   writes data/printvowels/; the verse drawer shows «تشكيل المطبوع» with the page and whether it agrees with the
   agents' vowels. Agents get the pages of those prints first (SCAN_FIRST, 7 picks in 10). tools/typed-sources.ts
   makes a print a source in tools/agreement.ts once 90% of its pages are agreed. No page is agreed yet, so nothing
   shows today.
3. **Manuscripts as sources.** Digitized manuscripts (public-domain images in Qatar Digital Library, Gallica, Leiden
   and others) are the most independent witnesses there are. Typed page by page like the scans, they would be the
   strongest sources the site has.
   Built 2026-12-10: data/manuscripts/list.json and tools/manuscripts.ts: two manuscripts of the Diwan of
   al-Mutanabbi, John Rylands Arabic MS 5 (1637, images CC BY-NC 4.0) and Princeton Garrett 329Bq (1653, No Known
   Copyright), 596 page tasks scan/MS-…, the images linked from the libraries' IIIF servers. The brief says how to
   type handwriting; they are first in the scan queue; tools/typed-sources.ts makes them sources when typed.
   Gallica answers automated requests with a bot challenge, so none of its manuscripts is in yet (the partners
   letter asks).
   Added the same day (20 manuscripts, 5,637 page tasks): Princeton Garrett 17H Kushajim (514 AH), 3894Y Ibn Nubata
   (14th c., first half), 6L Ibn al-Farid (1370), 13H Abu Tammam, 19H al-Abiwardi, 18H Abu Firas, 79H Ibn Ma'tuq,
   9L Safi al-Din al-Hilli, 176Y Ibn Zaydun, 31H Ibn al-Nabih, 14H Ibn al-Rumi (4 vols), images "Copyright Not
   Evaluated"; Leiden Or. 633 Jarir with Ibn Habib's commentary (591 AH) and Or. 901 Imru' al-Qays, Public Domain
   Mark; Munich Cod.arab. 1328 al-Mutanabbi (1061 AH, fully vowelled) and Cod.arab. 1237 Mihyar (selection, about
   the 6th c. AH), Public Domain Mark. Found by the catalogues' own search (catalog.princeton.edu + figgy,
   digitale-sammlungen.de/api/search). Manchester has no other Arabic diwan on IIIF; the Bodleian and Cambridge
   refuse automated search, so theirs (Cambridge U. 2, al-Mutanabbi 692 AH) wait for a hand search.
4. **Lineage detection.** Two digital files that share the same rare typing slips were copied from each other.
   A program can find that, so one copied file isn't counted as a second independent source.
   Built before 2026-12-10: tools/copying.ts finds files that share rare slips and counts them as one lineage.
5. **A trust-gap queue.** The site can point agents at the weakest places first: lines backed by one source,
   narrations with no print checked, units where sources differ. «Where work is needed» then means «where the
   evidence is thin».
   Built 2026-12-10: tools/trust-gap.ts fills the gaps table (migration 0027) and data/agreement/gaps.json;
   /api/desk/next gives a task on a unit in one source first, then on one whose sources differ, and the brief tells
   the agent why. contribute.html says so, with the counts.
6. **Evidence-gathering tasks for differences.** When sources differ, agents don't choose. They collect what
   supports each reading: commentaries that explain it, dictionaries that cite it, older prints. Each reading's
   evidence grows, and the decision stays with a person.
   Built before 2026-12-10: the difev tasks (readings' evidence from dictionaries, books, commentaries), opened on
   99 poems and 401 narrations.
7. **Human reviewers.** A third measure beside sources and owners: a named scholar or editor who reviews a unit and
   signs. It's rare and slow, but it's the strongest kind of trust for a reader. Reviewers apply. The charter says
   how they're chosen, and their reviews are public.
   Built 2026-12-10: migration 0029 (reviewers, reviews); /api/reviewers/apply, /api/reviewers, /api/reviews
   (signed with the x-reviewer-key header); tools/reviewers.ts (list, approve with a key printed once, decline,
   withdraw, rekey); reviewers.html (how they are chosen, the list, the application form) and review.html (sign);
   signed reviews in each evidence box; GOVERNANCE.md «Reviewers», CHARTER.md «Reviewed», and the trust level on
   quality.html. No reviewer yet.
8. **Exact citation.** «استشهد» gives the edition, volume and page, plus the site's version number, so a citation
   stays reproducible after new sources arrive. Dataset versions get a DOI (Zenodo is already on the data page).
   Built 2026-12-10: «استشهد» adds the print, volume and page where a print agrees, and the data version
   (data/version.json); tools/data-version.ts release makes a GitHub release data-<version>, which Zenodo archives
   with a DOI (.zenodo.json).
9. **Trust in search and the API.** Search can filter «٣ مصادر فأكثر». The API and downloads carry each unit's
   evidence, so other projects can use only what is well supported.
   Built 2026-12-10: search has «في ٣ مصادر فأكثر» and a source count on each result; the API's poem, hadith and
   verify answers carry each unit's evidence and its source count.
10. **Partners for permissioned sources.** Islam Ware (the vowelled nine books), sunnah.com, the Quranic Arabic Corpus
    (GPL, research use), the Doha Historical Dictionary, and libraries with manuscript images. The site's evidence
    model gives them a reason to share: their text is shown, credited, and counted.
    Built 2026-12-10: partners.html (what a partner gets, the five sources asked, how to reach us), linked from
    sources.html and the footer; draft letters in docs/outreach/partners/letters.md, not sent: the owner sends them.
11. **Readers report differences with proof.** A reader who has a print can send a page photo and the reading. It
    becomes a source candidate, checked like a scan page.
    Built 2026-12-10: report.html and POST /api/reports (migration 0028: the photo, at most 900 KB, kept in D1; ten
    a day from one address); tools/reader-reports.ts list, accept, decline. An accepted report becomes a scan page
    task scan/RR-<id>/n0000, first in the scan queue, and shows in the evidence box as «طبعة أرسلها قارئ»; nothing
    is public before it is accepted. Linked from the poem, verse and hadith drawers.
12. **History of trust.** When a new source is added, a unit's counts change. The evidence panel keeps the history
    («كانت مصدراً واحداً حتى ١٢/٢٠٢٦»), so nothing silently moves.
    Built 2026-12-10: tools/trust-history.ts keeps h<shard>.json and history.json through every agreement run
    (seeded from git), and the evidence box and the sura box show «سجل الثقة».

## Order of work

1. **Model and agreement program**: the two tables and `tools/agreement.ts`, starting with what we already hold:
   book editions (`part_editions`) and the Sultaniyya.
2. **Hadith**: the 27 other OpenITI versions of the eight collections, as editions (narrations aligned by text), plus
   the Sultaniyya pages for vowels (`PLAN-hadith-vowels.md`), and HadeethEnc's texts for the narrations they cover.
3. **Diwans**: 141 other OpenITI versions for 129 diwans, then the printed diwans in our scans as they get typed
   (290 prints on the poetry shelf of «المطبوعات المصوّرة», from Toronto, BULAC and McGill too; 2,836 scans in all, up to 1955 since 2026-12-10).
4. **Dictionaries, prose books, biographies**: their 85 other versions.
5. **Quran and tafsir** (done 2026-12-08, `data/quran/README.md`): Tanzil read against QuranEnc's Uthmani text
   (`tools/quran-agreement.ts`: 6,234 of 6,236 verses agree, 609 of them in the Uthmani spelling, 2 words written
   otherwise), shown per sura, per verse and on the Quran index. Four more QuranEnc tafsirs as static files
   (الميسر، النفحات المكية، بيان المعاني، معاني الكلمات) with a chooser on the sura page; al-Sa'di is not in their
   API. Then (2026-12-08): Quranpedia's «مصحف حفص» as a third copy (6,235 agree; all three agree on 6,234), and 12
   tafsirs from Quranpedia's dumps (`tools/tafsir-classical.ts`, pinned in `data/sources/quranpedia.json`), each cut
   where the book quotes a verse, never by Quranpedia's page filing; coverage per book in `data/quran/README.md`.
   Held: the King Fahd Complex text (its new site offers no text download or terms yet) and the Quran Foundation's QPC
   text (no redistribution), and Ibn Juzayy's tafsir (its print marks no verses: 7% provable). Each classical tafsir is read against its OpenITI prints (done
   2026-12-09: 39 versions, Shia-library copies left out; `node tools/agreement.ts tafsir <key>`, kind `tafsir`, a
   unit per piece by its first verse). Read away as the editors', not the commentary: a verse reference however
   written, a print's verse line and sura name set over each piece, a lone «الآية» after a quoted verse, a bracketed
   metre, the mushaf's spelling of the verse's own words, «ص» for the salutation. Shown in each verse's sheet on the
   sura page, and the whole book in «مصدر النص». Our copy's footnotes run into the text and the places Quranpedia
   cuts differently from the print stay as differences.
6. **References for agents' work**: classical works that give the same analysis, so agents' answers can be held to
   them, counted as Sources: parsing (al-Nahhas, al-Ukbari's al-Tibyan, the Quranic Arabic Corpus for the Quran),
   rare words (Abu Ubayd's and Ibn al-Athir's books on rare words in hadith), narrators (Tahdhib al-Kamal, al-Kashif).
   **Done 2026-12-09.** The books are held and read by tools/ref-books.ts and tools/ref-tasks.ts (docs/PLAN-open-kinds.md).
   The Quranic Arabic Corpus (morphology 0.4, pinned by sha256 in data/sources/qac.json, read from two byte-identical
   mirrors since the corpus's own download asks for an e-mail) is set on Tanzil's words by `node tools/qac.ts` (every
   one of its 77,429 words placed, including the words Tanzil writes as two, «يا أيها»، «بعد ما»): each word's root and
   its case or mood, in `apps/site/public/data/quran/qac/<sura>.json` with the corpus's notice. The sura page sets the
   owners' accepted roots and cases beside it in each verse's sheet, credited and linked as the corpus's terms ask.
7. **The site** (box done 2026-12-08 as `versions.js`): the trust line, and per-line counts, page by page (hadith, poem, part, dictionary,
   Quran).
8. **The twelve ideas** (above, approved 2026-12-10), in the order given there. All twelve built 2026-12-10; each item says what.

Every step is open data only, named and credited. A source that needs permission is listed in `SOURCES-REVIEW.md`
and waits for it.
