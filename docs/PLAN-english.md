# Plan: Dhad in English (owner, 2026-12-09)

The owner: the whole website in English, and translating Arabic content becomes part of the agents' work, but only
where no real English source exists. The Quran and hadith get real published translations only.

## 1. Three kinds of English, always labelled

| Label on the page | What it is | Where it may be used |
| --- | --- | --- |
| **Published translation** | A real translation, named, unchanged, its version kept | Everywhere. The only kind allowed for the Quran and hadith |
| **Matched translation** | A real English book (public domain), cut and matched to our Arabic by agents; the program proves every English word is in that book | Poems, dictionaries, biographies, travel, history |
| **Agent translation** | Translated by agents, checked by the program, read by a second agent | Only where neither of the two above exists. Never the Quran, never hadith |

A reader always sees which kind they are reading, and who or what made it.

## 2. The Quran and hadith: real sources only

- **Quran.** The English translations of QuranEnc (the IslamHouse team, already a partner, same republishing terms
  as the tafsir we show): Rowwad Translation Center, Saheeh International (Noor International Center), Hilali and
  Khan. Fetched by `tools/quranenc.ts` the way the tafsir is, kept exactly, version named. The Arabic text stays
  Tanzil's. A chooser like the tafsir picker.
- **Hadith.** HadeethEnc's English (same partner): each hadith with its English text, explanation and benefits,
  linked to our narrations by the matching that already links their Arabic. The six books beyond that: English only
  if a published translation with terms that allow it is found (sunnah.com's English is Darussalam's and is
  copyrighted: it needs their permission, which is the owner's call to ask). Until then a narration shows
  «No published English translation yet» and its Arabic. No grades in English either.
- **Verses and hadith quoted inside other texts** (a verse in a poem, a hadith in a dictionary entry). The citation
  links already find these spans. In any translation the agent writes a placeholder, `{{quran:2:255}}`, and the
  program fills in the published translation. The checker rejects a translation that renders such a span in its
  own words. With no published translation for a hadith, the Arabic stays, with a note.
- Sunni sources only, as for the Arabic.

## 3. The site itself in English

- **Addresses.** `/en/…` beside the Arabic pages (`dhadproject.org/en/library`), with `hreflang` links, so search
  engines index both. A language switch in the header remembers the choice.
- **How.** A small build step (`tools/i18n.mjs`) writes `public/en/*.html` from the Arabic pages and one string file,
  `i18n/en.json`; the shared scripts (`nav.js`, `ui.js`, `look.js`, `tasks.js`) take their strings from it too. A
  test fails the build if an English page has interface text left in Arabic. The API takes `lang=en` for its labels.
- **Layout.** `dir="ltr"`. The CSS is mostly logical properties already; the rest (arrows, a few `left`/`right`)
  is audited page by page. A Latin type pair is chosen next to the Arabic faces; Western digits in English.
- **Names and titles.** One transliteration (plain: *Ibn Hajar al-Asqalani*, *al-Mutanabbi*), with full diacritics
  on record pages. People and places take their English Wikidata label where one exists (this ties in with the
  `wd` kind of the open-kinds plan). Book titles: transliterated, with an English gloss.
- **Agents.** The task prompts are already English; the Contribute pages in English widen who can bring an agent.

## 4. Translation as agent work (new task kinds)

**`align` (matched translation).** For a work that has a public-domain English translation, agents match English
passages to our units. The program checks: each passage is found word for word in that book's text; passages go in
order and do not overlap; two agents agree. First books:
- Lane's *Arabic-English Lexicon* (1863–93), matched to our dictionaries by root: the biggest single gain.
- Lyall's *Translations of Ancient Arabian Poetry* (1885), matched to the diwan poems.
- de Slane's Ibn Khallikan (1843–71), matched to the biographies.
- Lee's Ibn Battuta (1829), matched to the Rihla.
Each needs its English text first (archive.org scans already typed, or typed by the `type` kind of the open-kinds
plan).

**`translate` (agent translation).** Units: a proverb, a narrator entry, a verse line, a dictionary sense, a
paragraph. What the program checks:
- every unit translated, line for line in poems; no Arabic left except in transliterated names;
- every Quran or hadith span as its placeholder (section 2);
- names in our indexes spelled as the glossary spells them; numbers and Hijri years kept;
- fixed terms the same everywhere (meters, hadith terms, grammar terms), from a glossary file;
- the length in a sane ratio to the Arabic.
Then **`review`**: a second agent reads the translation against the Arabic and lists each problem with the Arabic
words and the English words it concerns (the program checks both quotes exist). The first agent, or a third, fixes
them. The page shows «Agent translation, read by two agents» once a review passes with nothing open.

## 5. Order

1. Decisions: transliteration style, the `/en/` addresses, the Latin fonts. Ask about hadith English permission.
2. The English shell: header, footer, home, library, contribute, about, quality, data, and the switch.
3. Quran English (QuranEnc) and hadith English (HadeethEnc). Needs a Worker deploy.
4. The reading pages in English (poem, entry, text, part, scan, browse, search), Arabic text with English where it
   exists, and English search.
5. `align` with Lane's Lexicon, then Lyall, de Slane, Lee.
6. `translate` and `review`, short units first (proverbs, narrator entries), then poems, then dictionary senses.

Steps 2 to 4 can run beside the open-kinds plan (`docs/PLAN-open-kinds.md`); steps 5 and 6 use its engines.
