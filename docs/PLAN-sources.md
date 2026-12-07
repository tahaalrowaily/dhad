# Plan: many sources for every text, and trust from agreement between sources

Status (2026-12-07): **planned; the first source is built** (the Sultaniyya edition of al-Bukhari,
`tools/bukhari-sultaniyya.ts`). The owner's direction: every text on the site should come from as many trusted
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

## More ideas to consider

1. **Quotations are witnesses.** The site already finds where a book quotes a verse of poetry, the Quran or a
   hadith. Every quoting book is another witness to the wording, so the trust line can count them at no extra
   cost: «في الديوان، ويشهد له ٦ كتب». The quotation matching becomes evidence instead of only a link.
2. **Printed poetry is often vowelled.** Many old printed diwans in our scans carry full vowels. Typed from the
   page, they give poems print-backed vowels beside the agents' vowelling: the same move as the Sultaniyya, for
   poetry.
3. **Manuscripts as sources.** Digitized manuscripts (public-domain images in Qatar Digital Library, Gallica, Leiden
   and others) are the most independent witnesses there are. Typed page by page like the scans, they would be the
   strongest sources the site has.
4. **Lineage detection.** Two digital files that share the same rare typing slips were copied from each other.
   A program can find that, so one copied file isn't counted as a second independent source.
5. **A trust-gap queue.** The site can point agents at the weakest places first: lines backed by one source,
   narrations with no print checked, units where sources differ. «Where work is needed» then means «where the
   evidence is thin».
6. **Evidence-gathering tasks for differences.** When sources differ, agents don't choose. They collect what
   supports each reading: commentaries that explain it, dictionaries that cite it, older prints. Each reading's
   evidence grows, and the decision stays with a person.
7. **Human reviewers.** A third measure beside sources and owners: a named scholar or editor who reviews a unit and
   signs. It's rare and slow, but it's the strongest kind of trust for a reader. Reviewers apply. The charter says
   how they're chosen, and their reviews are public.
8. **Exact citation.** «استشهد» gives the edition, volume and page, plus the site's version number, so a citation
   stays reproducible after new sources arrive. Dataset versions get a DOI (Zenodo is already on the data page).
9. **Trust in search and the API.** Search can filter «٣ مصادر فأكثر». The API and downloads carry each unit's
   evidence, so other projects can use only what is well supported.
10. **Partners for permissioned sources.** Islam Ware (the vowelled nine books), sunnah.com, the Quranic Arabic Corpus
    (GPL, research use), the Doha Historical Dictionary, and libraries with manuscript images. The site's evidence
    model gives them a reason to share: their text is shown, credited, and counted.
11. **Readers report differences with proof.** A reader who has a print can send a page photo and the reading. It
    becomes a source candidate, checked like a scan page.
12. **History of trust.** When a new source is added, a unit's counts change. The evidence panel keeps the history
    («كانت مصدراً واحداً حتى ١٢/٢٠٢٦»), so nothing silently moves.

## Order of work

1. **Model and agreement program**: the two tables and `tools/agreement.ts`, starting with what we already hold:
   book editions (`part_editions`) and the Sultaniyya.
2. **Hadith**: the 27 other OpenITI versions of the eight collections, as editions (narrations aligned by text), plus
   the Sultaniyya pages for vowels (`PLAN-hadith-vowels.md`), and HadeethEnc's texts for the narrations they cover.
3. **Diwans**: 141 other OpenITI versions for 129 diwans, then the printed diwans in our scans as they get typed.
4. **Dictionaries, prose books, biographies**: their 85 other versions.
5. **Quran and tafsir**: the Quran text from a second verified source beside Tanzil (letters agree by
   construction, but the agreement is worth showing). A second tafsir: al-Sa'di from QuranEnc (partner), then
   classical tafsirs from OpenITI where they can be placed by aya.
6. **References for agents' work**: classical works that give the same analysis, so agents' answers can be held to
   them, counted as Sources: parsing (al-Nahhas, al-Ukbari's al-Tibyan, the Quranic Arabic Corpus for the Quran),
   rare words (Abu Ubayd's and Ibn al-Athir's books on rare words in hadith), narrators (Tahdhib al-Kamal, al-Kashif).
7. **The site**: `sources.js`, the trust line, and per-line counts, page by page (hadith, poem, part, dictionary,
   Quran).

Every step is open data only, named and credited. A source that needs permission is listed in `SOURCES-REVIEW.md`
and waits for it.
