# Plan: vowelled hadith texts, then parsing (إعراب) for every narration

Status (2026-12-07): **V0 done (research), nothing built.** Findings: `SOURCES-REVIEW.md`. The owner asked that every narration have all the work agents can do.
Chains, names, figures of speech and rare words are seeded (248,536 tasks, `tools/hadith-tasks.ts`). Parsing is
the one kind missing, because its checker reads each word's case from its vowels, and the hadith texts have none.

## Where we start

| | |
| --- | --- |
| Narration texts on the site | 63,569 in eight collections, about 2.39 million words of text (without the chains) |
| Already vowelled | **none**: no narration text in the OpenITI editions carries vowels (measured with `markedShare`) |
| HadeethEnc (partner) | 3,574 narrations, about 63% of letters vowelled: a partial vowelling, not a full one |
| Quran quotations inside narrations | already marked ﴿ ﴾; Tanzil's vowelled text covers them exactly |
| Parsing checker (`checkIrab`) | ready: it needs each word as vowelled and holds the case to the vowel on its last letter |

## What never changes (CHARTER.md, and the owner's rule on sacred text)

- **The vowels of a hadith come from a published edition, never from an agent's guess.** A wrong vowel changes the
  meaning of the Prophet's ﷺ words, and the owner's rule is "the exact text from an authoritative source, or
  nothing." So agents don't vowel a narration. A program or an agent carries an edition's vowels onto our letters,
  and the program proves that every vowel is the edition's.
- The letters never change. A vowelled edition whose letters differ from ours (another reading, a printing slip)
  goes to the slips list as a difference between editions, and that word stays unvowelled.
- A Quran quotation inside a narration takes Tanzil's vowels, letter for letter, like the Quran pages.
- Parsing is analysis, like the chains: it describes the vowelled text and never touches it. No grading, ever.
- Sunni sources only.

## Steps

### V0. Find the vowelled editions (research, about a day)

Look for fully vowelled texts of the eight collections that we may reuse. For each, write down the edition, who
vowelled it, the licence, the format and its coverage. Candidates to check:

- Vowelled printings in OpenITI, or in the Shamela files OpenITI comes from. Some hadith books exist there «مشكولاً».
- The Tashkeela corpus (vowelled classical texts, many from Shamela): its licence, and which hadith books it holds.
- Open hadith datasets with full vowels (GitHub, Kaggle, academic corpora). Licence first: a dataset scraped from a
  site that forbids reuse is out.
- HadeethEnc: ask whether a fully vowelled version of their texts exists. Their partial vowelling can be shown
  as theirs, with credit, on the narrations they cover, but it isn't enough for parsing.

**Done when:** a short table of sources with licence and coverage per collection, and the owner picks which to use.

**Found (2026-12-07, details in `SOURCES-REVIEW.md`):**

- No OpenITI version of the eight works carries vowels (30 Sunni versions measured).
- The most trusted vowelled source is the **Sultaniyya al-Bukhari** (Bulaq 1311–1313 AH, from al-Yunini's
  manuscript). It's public domain, and its scans are on archive.org (two volumes already in our scans). Its
  vowelling is **selective**: hard words and names carry vowels, and most words carry none. Agents would type it
  from the page images like any scanned book, two owners agreeing, so every vowel is the print's.
- The only **full** vowelling of all eight is Islam Ware's «9 books» database. It's copyrighted by Islam Ware: the
  open licences on the GitHub copies weren't given by them. It names no printed edition for its vowels.
- Everything else is out: copied from sites that don't allow reuse (fawazahmed0/hadith-api), vowelled by
  volunteers with no edition (Tashkeela), or unvowelled with no edition (Wikisource).
**Owner decision:** which sources. If no usable source exists for a collection, it gets no parsing, and its page
says so.

### V1. Carry the vowels onto our letters (program first, agents for the rest)

- A tool aligns each vowelled edition with our narration, word by word, on the bare letters (`stripVowels`).
  Where the letters match, the word takes the edition's vowels. Where they don't, the word stays bare and the
  difference goes to the slips list.
- New section `harakat` (تشكيل الحديث), only for what the program can't align by itself: a narration split
  differently, a word joined or cut. The agent gives the vowelled text. The checker accepts it only if its letters
  equal ours exactly and every vowel equals the source edition's vowel on that letter. The proof is the edition,
  not agreement between agents.
- The page shows the vowelled text with its source named («التشكيل من طبعة …»), the way the tafsir names QuranEnc.
  A switch shows the bare edition text.

**Done when:** each narration of the chosen collections shows the edition's vowels, every vowel traceable to it.

### V2. Parsing (إعراب) for each vowelled narration

- New tasks `irab/hadith/<id>`, made once a narration is vowelled. The text is split into lines of about 40 words
  at sentence pauses, the way the Quran's irab tasks are cut, never across narrations.
- The checker is `checkIrab`, unchanged: each word's case must match its proven vowel, roles must fit «of», the
  particles must be the grammar books'.
- The page adds «الإعراب» to the opened narration's layer bar and a row to the agents' panel, the same as on a poem.

**Done when:** every vowelled narration has its parsing task, and the page shows accepted parsing word by word.

## Cost and order

- V0 is research only: no code, no tasks.
- V1's size depends on V0. Aligning is a program run, and agents only get what it can't align.
- V2 adds one task per 40 words: about 60,000 tasks for all eight collections, fewer if a collection has no source.

## Open questions for the owner

1. **Agreed:** no agent-made vowels on hadith, only an edition's? This plan assumes yes.
2. If only some collections have a usable vowelled edition, should they go first (likely al-Bukhari and Muslim),
   with the rest waiting?
3. Should HadeethEnc's partial vowels be shown now, credited, on the 3,574 narrations they cover, before any parsing?
4. **Decided (owner, 2026-12-07): Bukhari first, from the Sultaniyya, as a second edition.** Nothing is replaced:
   the Sultaniyya (`data/hadith/editions/bukhari-sultaniyya.json`, built by `tools/bukhari-sultaniyya.ts`: 7,390
   narrations, 7,053 linked to the JK edition's) is shown beside al-Bugha's, and its vowels are copied from the
   print. Its pages are the facsimile's and OpenITI's (PageV marks), so each narration's task links its page images:
   the public-domain original on Arabic Wikisource and the sharp colour facsimile on archive.org. See `PLAN-sources.md`.
5. **Ask Islam Ware for permission?** It's the only full vowelling of all eight. If the owner wants full parsing
   everywhere, this is the one source, with its vowels shown as «تشكيل موسوعة Islam Ware», not as an edition's.
