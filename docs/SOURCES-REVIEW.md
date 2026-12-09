# Sources review: where each text comes from, and where a more trusted one exists

Status (2026-12-07): **research only, nothing changed.** The owner asked for more trusted sources for all the
content, and for vowelled hadith texts (step V0 of `PLAN-hadith-vowels.md`). Every claim below was measured or
read at the source on this date. The OpenITI edition notes are from its metadata
(`kitab-metadata-automation/output/OpenITI_Github_clone_metadata_light.csv`).

What "trusted" means here: a **named printed edition** (an editor and a publisher), a text whose **licence lets us
republish it**, and ideally **page images** that a line can be checked against. A text with no named edition, or
one copied from a site that doesn't allow reuse, is the weakest.

## Decided: add, never replace (owner, 2026-12-07)

Every source below is to be **added beside** what the site has, never swapped in. The more sources a text has,
the better it is preserved and the more it can be trusted («the more the better»). Wherever this review says
«swap», read «add as another source». The plan for how the site shows them is `PLAN-sources.md`.

## Every work, and what we could add (inventory)

`docs/SOURCES-INVENTORY.md` lists all 240 works the site reads (`tools/sources-inventory.mjs`, then
`tools/sources-render.mjs`):

- **194 of 240 works have at least one more source**: 253 other OpenITI versions, 208 copies among our scans
  that match by title, and 227 archive.org copies dated up to 1927. The scan and archive.org matches are found
  by title words and are **candidates**: each is checked before it's added.
- **46 works have no other source found**, nearly all small diwans (عمرو بن مالك، السليك، سويد بن أبي كاهل،
  أبو دهبل، عمارة بن عقيل، أبو الأسود الدؤلي، ابن أبي حصينة…). They are the preservation gap: the first
  place to look for prints and manuscripts.

## Beyond OpenITI

| Kind | Source | Licence | Use |
| --- | --- | --- | --- |
| Quran | Tanzil (in use) | CC BY 3.0, verbatim | base text |
| Quran | QuranEnc's Uthmani text (in use, 2026-12-08) | partner's terms | compared with Tanzil, never shown |
| Quran | Quranpedia «مصحف حفص», Madina print (in use, 2026-12-08; dumps of 2026-12-01) | free use; a republished dataset credits Quranpedia.net and its version | compared with Tanzil, never shown |
| Quran | King Fahd Complex digital text (dm.qurancomplex.gov.sa) | **waiting**: on 2026-12-08 the address leads to the new qurancomplex.gov.sa, a trial launch ("some services soon") that offers only the fonts: no text download and no terms to read | ask the Complex, or read again when the developer services are back |
| Quran | Quran Foundation (QPC text via api.quran.foundation) | **held**: its developer terms forbid redistributing the content or raw data, and every call needs a client id and token | not usable for open data |
| Quran parsing | Quranic Arabic Corpus, morphology 0.4 (in use, 2026-12-09) | GPL with its terms: verbatim copies only, source named and linked to corpus.quran.com, notice kept | each word's root and case beside the owners' accepted roots and parsing on the sura page; the file itself is never changed or committed |
| Tafsir | QuranEnc: «المختصر», «الميسر», «النفحات المكية», «بيان المعاني», «معاني الكلمات» (in use); al-Sa'di is not in its API (now from Quranpedia) | partner's terms | in use |
| Tafsir | 12 books from Quranpedia's dumps (in use, 2026-12-09): al-Tabari, Ibn Kathir, al-Baghawi, al-Qurtubi, Ibn Atiyya, al-Zamakhshari, al-Nasafi, al-Jalalayn, Abu al-Su'ud, al-Shawkani, al-Sa'di, al-Shinqiti | free use; credit Quranpedia.net and the dump version | placed verse by verse where the book quotes the verse (tools/tafsir-classical.ts); coverage in data/quran/README.md |
| Tafsir | Ibn Juzayy's «التسهيل» (Quranpedia) | same | **held**: quotes verses inline without marks or numbers, 7% provable |
| Tafsir | the same works in OpenITI | CC BY-NC-SA | a second print of each to read against Quranpedia's |
| Hadith | Sultaniyya (built), 27 OpenITI versions, HadeethEnc (in use) | public domain / CC BY-NC-SA / partner | add |
| Hadith | Islam Ware nine books, sunnah.com | permission needed | ask |
| Dictionaries | 17 other OpenITI versions; Lisan and Taj prints on archive.org | CC BY-NC-SA / public domain | add |
| Dictionaries | Lane's Lexicon (SOAS digital copy) | CC BY-NC-ND | link only: no derivatives |
| Poetry | 141 other OpenITI versions; printed diwans in our scans | CC BY-NC-SA / public domain | add |
| Poetry | Ashaar dataset (Hugging Face) | research only, scraped from sites | out |
| Narrators | Taqrib (in use), its 2 other versions; Tahdhib al-Kamal, al-Kashif in OpenITI | CC BY-NC-SA | add as references |

## Summary

| Content | Today | Trust today | Better source found | Next step |
| --- | --- | --- | --- | --- |
| Quran | Tanzil «Simple», copied verbatim | high (the standard open text, checked against the Madina mushaf) | none needed | keep |
| Tafsir | QuranEnc, «المختصر» (partner) | high (named work, partner's licence) | none needed | keep |
| Hadith explanations | HadeethEnc (partner) | high | none needed | keep |
| Dictionaries (9) | OpenITI, all 9 name an edition | good | Lisan, Qamus, Taj are already the standard printings | keep |
| Prose books (37) | OpenITI, 36 of 37 name an edition | good | for a few, a better critical edition in OpenITI (below) | owner picks swaps |
| Hadith letters (8) | OpenITI «JK» versions, all 8 name an edition | good | for 3 collections, the edition scholars cite most (below) | owner picks swaps |
| Hadith vowels | none | — | see «Hadith vowels» | owner decides |
| Diwans (183) | OpenITI, mostly «JK» | **weak: only 34 of 183 name an edition** | 14 have another version naming one; the scans hold 109 printed diwans/poetry books | check against print (below) |
| Biographies, proverbs | OpenITI (Taqrib: Awwama; Maydani: Abd al-Hamid; Askari: Dar al-Fikr) | good | none needed | keep |
| Scanned books | Bibliotheca Alexandrina scans on archive.org, typed by two owners | high (the page image is the proof) | — | keep |

OpenITI's texts are CC BY-NC-SA 4.0 (named in each task's `source.license`).

## Hadith: the letters

Every collection's text already names its printed edition. For three of them, OpenITI also holds the edition
that is cited most often today. Swapping would mean re-splitting the narrations and moving the narrations' work.

| Collection | Ours (OpenITI JK) | Other OpenITI versions with a named edition | Suggestion |
| --- | --- | --- | --- |
| al-Bukhari | Mustafa al-Bugha, Dar Ibn Kathir 1987 | **Shamela0001681: Muhammad Zuhayr al-Nasir, Dar Tawq al-Najat, a copy of the Sultaniyya (Bulaq 1311 AH, from al-Yunini's manuscript)** | swap: it's the reference edition, and its print is in our scans (see vowels) |
| Muslim | Muhammad Fuad Abd al-Baqi | ShamAY0033938: a copy of the Istanbul (Amira) printing; Shamela0001727 | keep (Abd al-Baqi's numbering is the one everyone cites) |
| Abu Dawud | Muhyi al-Din Abd al-Hamid, Dar al-Fikr | Shamela0117359: Shu'ayb al-Arna'ut, al-Risala al-Alamiyya | optional |
| al-Tirmidhi | Ahmad Shakir and others | — | keep |
| al-Nasa'i | Abd al-Fattah Abu Ghudda | same edition again | keep |
| Ibn Majah | Fuad Abd al-Baqi, Dar al-Fikr | Shamela0098138: al-Arna'ut and others, al-Risala | optional |
| Malik | Fuad Abd al-Baqi | Shamela0028107: al-A'zami (8 vols); Shamela0008140: Bashshar Awwad | keep |
| Ahmad | **Mu'assasat Qurtuba, no editor named** | **Shamela0013157 / 0025794: Shu'ayb al-Arna'ut and others, Mu'assasat al-Risala** | swap: al-Risala's is the critical edition; ours names none |

## Hadith vowels (V0)

Measured: no narration text in any OpenITI version carries vowels. That covers all 30 Sunni versions of the eight
works, every one measured at 0.00 vowels per letter, the editions above included.

| Source | Covers | Vowelling | Licence and origin | Verdict |
| --- | --- | --- | --- | --- |
| **Sultaniyya al-Bukhari** (Bulaq, al-Matba'a al-Kubra al-Amiriyya, 1311–1313 AH), from al-Yunini's manuscript | al-Bukhari | **selective, not full** (seen on page 35 of AAlexandrina-143018): hard words and narrators' names carry vowels; most words carry none. The margins give the Yunini variant readings, with their sigla | public domain (printed 1893–96). Our scans hold 2 of its volumes (AAlexandrina-143018, -157009). The full set is on archive.org (`BukhariSultaniyaColor`) and Wikimedia Commons | **most trusted**: every vowel is the edition's. But it can't prove a case ending on every word |
| **Islam Ware «9 books»** CSVs (`ceefour/hadith-islamware`, re-shared as `mhashim6/Open-Hadith-Data`) | all 8 (and al-Darimi) | **full** (every word) | «Copyright (C) 2006-2014 Islam Ware». The Unlicense and ODbL labels were added by the people who re-shared it, not the owner. No printed edition is named for the vowels | full coverage, but **needs Islam Ware's permission**, and the vowels are a publisher's, not a named edition's |
| `fawazahmed0/hadith-api` | 7 (no Ahmad) | full | Unlicense, but its references list sunnah.com, al-maktaba.org and other sites as sources | **out**: copied from sites that don't allow reuse |
| sunnah.com, Thesaurus Islamicus | 9 | full | copyrighted, API under their terms | only with permission |
| Tashkeela corpus | 97 Shamela books (which hadith books isn't stated) | full, by volunteers | GPLv2 | **out** for sacred text: no named edition for the vowels |
| Arabic Wikisource | partial pages of 5 collections | none, except the Muwatta' (≈83%, source not named) | CC BY-SA | **out**: no edition, no page check |
| HadeethEnc (partner) | 3,574 narrations | partial (≈63% of letters) | partner's licence | show as theirs, with credit |

What this means for parsing (V2): the most trusted vowels (the Sultaniyya's) are the scholar's selective ones. They
prove the case of some words, not all, so `checkIrab` can't hold every word to a printed vowel. Full vowels exist
only in a publisher's database that we'd need permission to use. The owner's choices are listed in
`PLAN-hadith-vowels.md` (open questions 4 and 5).

## Diwans: the weakest area

183 diwans are read from OpenITI. **Only 34 of the versions name a printed edition** (most of the «JK» ones carry
no edition note at all), and 14 have another OpenITI version that names one. Two ways to make them trustworthy
without retyping a word:

1. **Swap to a named version where one exists** (the 14): same text family, with an editor to cite.
2. **Check against print**: the scans already hold 109 printed diwans and poetry books from before 1927, among them
   al-Nabigha (1911), Antara (1893), al-Muhalhil (1894), Alqama, Amr ibn Kulthum with al-Harith ibn Hilliza
   (1922), Hassan ibn Thabit (1913), Labid (1880), Ibn al-Rumi (1917), al-Mutanabbi (1860, 1861), Abu Nuwas (1861)
   and Abu Firas (1873). Once agents have typed a diwan's pages, a program compares it with the OpenITI lines, verse
   by verse. Lines that match get a cited source, and lines that don't go to the slips list as differences
   between editions, the same way the editions pills work now.

## Prose books

36 of 37 name an edition. A few have a better critical edition in OpenITI, with the same work and a more trusted
editor:

- al-Jahiz, **al-Hayawan**: ours is Dar al-Kutub al-Ilmiyya; JK007068 is **Abd al-Salam Harun's** edition, the standard one.
- al-Jahiz, **al-Bukhala'**: ours is Dar wa-Maktabat al-Hilal; JK007061 is **al-Awamiri and al-Jarim's** edition.
- Ibn Abd Rabbih, **al-Iqd al-Farid**: no better edition in OpenITI.
- al-Baghdadi, **Khizanat al-Adab**: ours is already Harun's (keep).
- Ibn Abd al-Barr, **Bahjat al-Majalis**: no edition named; no other version.

## Sources

- OpenITI metadata: github.com/OpenITI/kitab-metadata-automation (output/OpenITI_Github_clone_metadata_light.csv)
- Sultaniyya scan: archive.org/details/AAlexandrina-143018 (vol. with page 35), archive.org/details/BukhariSultaniyaColor
- Islam Ware CSVs: github.com/ceefour/hadith-islamware; github.com/mhashim6/Open-Hadith-Data (LICENSE: ODbL/DbCL)
- hadith-api: github.com/fawazahmed0/hadith-api (References.md)
- Tashkeela: sourceforge.net/projects/tashkeela (GPLv2); Zerrouki and Balla, Data in Brief 2017
- Arabic Wikisource: ar.wikisource.org (pages «صحيح البخاري/…», «موطأ الإمام مالك/…»)
