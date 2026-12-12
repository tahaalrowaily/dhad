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
| OpenITI books (4,678, 2026-12-10) | every book of OpenITI release 2025.1.9 the rules allow (data/citation/README.md) | as OpenITI's versions: most name their printed edition | — | keep; read each by its sections |
| Hadith letters (8) | OpenITI «JK» versions, all 8 name an edition | good | for 3 collections, the edition scholars cite most (below) | owner picks swaps |
| Hadith vowels | none | — | see «Hadith vowels» | owner decides |
| Diwans (183) | OpenITI, mostly «JK» | **weak: only 34 of 183 name an edition** | 14 have another version naming one; the scans hold 109 printed diwans/poetry books | check against print (below) |
| Biographies, proverbs | OpenITI (Taqrib: Awwama; Maydani: Abd al-Hamid; Askari: Dar al-Fikr) | good | none needed | keep |
| Scanned books | 2,836 prints up to 1955 on archive.org (those after 1930 under the stricter rights rule): the Bibliotheca Alexandrina, Toronto, BULAC, McGill and other libraries' scans, typed by two owners | high (the page image is the proof) | — | keep |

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

## Scanned prints: which collections (2026-12-10)

The scanned prints («المطبوعات المصوّرة») were one collection, the Bibliotheca Alexandrina's scans on archive.org.
The owner asked for many more, in every genre. Each source below was checked for two things: may its page images be
used (public domain, or terms that allow reuse), and can an agent open them (the transcription tasks hand the agent
an image URL). `tools/scan-harvest.ts` reads the taken ones; `tools/scan-select.ts` applies the same rules to all:
printed by 1930 (the US public-domain year, one more each January), or up to 1955 when everyone with rights in
the print died by 1364 AH (below), every author died by 1375 AH, Sunni-only religious works, one copy of each printing (across
libraries too: same title, year and pages), Arabic text (`tools/scan-lang.ts` samples each book's OCR).

| Source | Terms | Images open to agents | Decision |
| --- | --- | --- | --- |
| Bibliotheca Alexandrina scans on archive.org | public domain (printed before 1927) | yes (archive.org page images) | taken (since 2026-11) |
| University of Toronto (Robarts) scans on archive.org | public domain; library catalogue (MARC) with the author's dates | yes | **taken** |
| McGill, Columbia, Princeton, Ohio State, Duke, BYU, Illinois, UCLA, Library of Congress, Getty, California Digital Library and other American library scans on archive.org (`americana`) | public domain; MARC records | yes | **taken** (printed books only: manuscripts and calligraphy left out) |
| BULAC (Paris) on archive.org | «Domaine public» (Public Domain Mark) | yes | **taken** (`BULAC.RES.*` prints; `MS.*` manuscripts left out) |
| Wellcome Library, other European libraries on archive.org | public domain | yes | **taken** (mostly bilingual: most fall to the language rules) |
| Beth Mardutho (Syriac Institute) on archive.org | public domain | yes | taken under the same rules (its Christian books fall to the religion rule) |
| Digital Library of India (`digitallibraryindia`, `JaiGyan`) on archive.org | public domain in India for these dates | yes | **held**: ~4,000 «Arabic» items, but the dates and languages are unreliable (Persian and Urdu books catalogued as Arabic, transliterated titles only). Needs a title-page check per book first |
| Newspapers (`periodicals`, `sim_microfilm`: Umm al-Qura, al-Qibla) | public domain by date | yes | not taken: many writers per issue, the author rule cannot be met |
| Users' uploads (`booksbylanguage_arabic` outside the Bibliotheca Alexandrina, `fav-*`) | unknown | yes | not taken: no proof of the print or its date |
| Gallica (BnF) | free for non-commercial reuse with credit | **no**: Cloudflare refuses automated clients (403) | not taken |
| HathiTrust (full view) | public domain in the US; Google-digitized ones ask for non-commercial use | **no**: the image server refuses automated clients (403) | not taken |
| Qatar Digital Library | open licence | yes (IIIF) | not taken now: mostly manuscripts and English records, few Arabic prints |

Authors: the library records give each author's dates in the heading («Muṣṭafá Kāmil, 1874-1908»), which settles
the 1375 AH rule without a name search. For names with no dates, Wikidata now counts only people who bear the name
(not a longer name that begins with it), and the Library of Congress name authorities (id.loc.gov, searched with
the Arabic heading the Bibliotheca Alexandrina also writes) add each namesake with dates.

Also by hand (`data/scans/added.json`): **Taj al-Arus**, first edition (al-Matba'a al-Khayriyya, Cairo 1306 AH), the
University of Toronto Library's copy as uploaded whole to archive.org (`ZUB1888ARAR`, CC0; its card is on the first
image), ten volumes read from each volume's own page images; not the Wellcome reprint (Beirut, in copyright).
**Lisan al-Arab** (Bulaq 1300-1307 AH) is Toronto's ten bound volumes, one scan each.

The run of 2026-12-10 (`tools/scan-select.ts`):

| | books | pages |
| --- | --- | --- |
| Before | 1,595 | 564,307 |
| Harvested in all | 5,776 | 2,088,392 |
| Taken now | **2,540** | **944,225** |
| After the eight below were taken out | **2,532** | **941,143** |
| New | 945 | 379,918 |

New books by library: Toronto 611 (Taj al-Arus included), BULAC 88, other American libraries (`americana`) 56,
McGill 45, Wellcome 35, Ohio State 34, Columbia 22, Princeton Theological Seminary scans (`prscr`) 14,
European libraries 8, the Bibliotheca Alexandrina 7 (won back: authors found under the stricter name rule), rbcgen 6,
Beth Mardutho 5, BYU 5, Illinois 3, Getty 3, Duke 2, Princeton 1.

Left out (3,250), the main reasons: author's death year not found 881; catalogued as Arabic and another language 717;
no author named (a press or a body) 382; manuscripts 340; second copies 386 (321 same library, 22 another library's
scan of the same printing, 43 checked by eye); a namesake on Wikidata died after 1375 AH 142, or has no death
year 17; religious works outside the Sunni tradition 118 (church histories, liturgy, prayer books and scripture
found by subject, Latin title, Arabic title or author: the library scans often carry no subject); name too common 105;
OCR in Latin letters 31; Persian or Ottoman Turkish by the catalogue title 12, by the OCR 4; European-language books
(few Arabic words in the OCR) 10; Shia scripture 13; no OCR to check 7.

Shelves (`tools/scan-genre.ts`, all 2,532): history 429, poetry 270, language 262, adab 207, fiqh 195, creed 157,
hadith 149, science 107, dictionary 97, quran 95, periodicals 79, philosophy 53, law 16, other 416. Library books whose
catalogue gives only a romanized title (790 of the new ones) are shelved by the title's consonants («Dwn» is diwan);
the «سجل الطبعة» tasks give them their Arabic titles from the title page: once two owners copy the same title, the
API sets scan_items.printed_title (migration 0030) and the site shows it everywhere (/api/scan-titles);
`tools/scan-titles.ts` writes them into titles.json for the repository's own lists.

Eight older Bibliotheca Alexandrina items broke the rules and were taken out on 2026-12-10 (held-out.json; their
3,090 open tasks deleted, none had any work): AAlexandrina-160724 and -160736 (Saadia Gaon, Jewish theology),
-143292 (al-Fayd al-Kashani, Shia doctrine), -224077 (Ibn al-'Assal, Coptic canon law), -106057 (the Pentateuch),
-141270 (al-Kashshi's Shia book of narrators), -142168 (al-Duwayhi, Maronite church history) and -142167 (Paul of
Aleppo, the travels of Patriarch Macarius).

## Later prints, 1927 to 1955 (2026-12-10)

US copyright ends 95 years after publication, so the year moves each January (`PD_YEAR` in tools/scan-harvest.ts:
1930 in 2026). A print after that year is still free when its rights had run out in its own country before 1996,
the date the US restored foreign copyrights: the Arab countries' laws then gave life + 50 years, so a book whose
author died by 1364 AH (1945) is free in the US and under life + 70 everywhere else. `lateRule` in
tools/scan-select.ts applies it to everyone with rights in the print:

- the author died by 1364 AH, with a certain year;
- an author of the past (died before 1300 AH) means the edition's editor holds rights too: the Bibliotheca
  Alexandrina's records never name him, so those are held (241); a library record naming him with dates can pass;
- a translation (a foreign author, or «تعريب» in the title) is held: the translator is not named (12);
- printed more than 40 years after a modern author's death is held: the year may be a namesake's (8);
- al-Kashmiri's Fayd al-Bari (1938) by hand: his student al-Mirathi, who wrote it up, died 1385 AH.

The run: 3,055 new candidates (547 printed 1927-1930, 2,508 printed 1931-1955); **304 taken, 103,602 pages**
(211 printed up to 1930, 76,199 pages; 93 printed 1931-1955, 27,403 pages). Left out after 1930 besides: death year
not certain 225, the author died after 1364 AH 128. Now **2,836 prints, 1,044,745 pages**.

Shelves, split from the catch-all (`tools/scan-genre.ts`, all 2,836): history 328, poetry 290, language 272, adab
238, fiqh 215, hadith 192, creed 169, biography 141, quran 101, dictionary 90, travel 88, periodicals 86, society 68,
encyclopedias and essays 61, philosophy 60, medicine 54, math and astronomy 39, science 27, law 21, other 296.

## The Digital Library of India, Arabic titles, and the religion check (2026-12-11)

**Digital Library of India** (archive.org, `in.ernet.dli.2015.*`): its records give a romanized title and author
only, often misspelt, so `tools/scan-dli.ts` takes a scan only when it is a print of exactly one OpenITI work the
site's rules allow: title and author compared as consonant skeletons (titles such as «الشيخ» and common names left
out, a short name needing the whole title, an English title meaning a translation or a book about the work). The work
gives the Arabic title, the author's death year, the shelf and the religion rule. 203 matched; **167 taken, 62,986
pages** (the rest second copies of prints already here, or later editions whose editor is not named).

**Arabic titles:** every scan catalogued in Latin letters (742) got its Arabic title and author, from the
romanization or, where that was unclear, from the title page itself (Toronto's scans often run back to front, so
the title page is near the end); `data/scans/titles.json` holds both (`titles`, `authors`). Typed books whose
OpenITI record has Latin letters only take theirs from `data/citation/titles-ar.json`. The site now shows no title
or author in Latin letters.

**Religion:** religious works only by Sunni Muslims; secular works by anyone stay. Read while finding the titles,
and by the owner's decision of 2026-12-10 ("don't include non Muslim books for religion"), these left: Christian
scripture, theology, hymns and church history (the New Testament, the Samaritan Genesis, Theodore Abu Qurra,
Germanos Farhat's hymns, Ibn al-Rahib, Jonathan Edwards, Merle d'Aubigné's Reformation, a Protestant Inquisition
history, a bishop's pastoral letter), Shia fiqh, legal theory and theology (al-Muhaqqiq al-Hilli, Mafatih and
Dawabit al-Usul, Mulla Sadra's Asfar, al-Balaghi, Kashif al-Ghita, al-Karajaki, al-Shahid al-Thani, Rawdat al-Jannat),
Tolstoy's selection of the Prophet's sayings (sayings without chains, chosen by a non-Muslim), and Flügel's Quran
prints (an orientalist's edition with its own verse numbers; the site's Quran is the authoritative mushaf). Not
Arabic or not a print: Ottoman Turkish (Hamlet, Misr fi sana 1288), Persian, Urdu-text prints from Bhopal and
Agra, four manuscripts. 72 scans in all this week (`held-out.json` says why for each); 44 typed books.

Now **2,931 prints, 1,084,876 pages**: history 405, poetry 292, language 282, adab 266, fiqh 229, hadith 191, creed
165, biography 145, quran 126, dictionary 100, travel 93, periodicals 87, society 71, philosophy 62, encyclopedias
62, medicine 52, math and astronomy 38, science 23, law 22, other 220.

## The Hijaz newspapers (2026-12-11)

The 1700–1930 Arabic texts on archive.org outside the libraries already taken (about 5,100) were counted by
collection. Most are personal uploads or not Arabic; the Digital Library of India groups in that count
(digitallibraryindia, JaiGyan) are the same in.ernet.dli items already checked. New and worth taking: the
microfilmed serials ("Serials in Microfilm", sim_microfilm) of three Hijaz papers, every issue its own archive.org
item of about four pages, clear enough to read (القبلة's front pages are scanned on their side):

- «القبلة», Mecca, 1916–1924 (the Sharif's government paper): all 823 issues, 3,306 pages.
- «أم القرى», Mecca, from 1924 (the government paper): issues 1–314, to the end of 1930, 1,283 pages. Its reel
  «1928-1931» runs into 1931, so issues 182–314 are taken from the same issues scanned one by one with their dates;
  the reel «1924-1926» holds two scans of every issue (an id and the same id with «_0»), one kept.
- «بريد الحجاز», Jeddah, 1924–1925: 56 issues, 236 pages.

`tools/scan-papers.ts` writes them into items.json (source "sim", shelf "periodical"); the scan list shows one
entry per paper and span of years with the issues under it, the library one work per paper. Also checked: Lippert's
1903 Ibn al-Qifti, تاريخ الحكماء (universallibrary, two copies), is already here from Toronto's scan; the University
of Seville's Arabic items (bibliotecauniversitariadesevilla) are manuscripts but for Silvestre de Sacy's 1816
Calila et Dimna, catalogued as Arabic and French, which the language rule leaves out.

## Arabic Collections Online (2026-12-11)

Arabic Collections Online (aco.dlib.nyu.edu) is NYU's library of Arabic prints, scanned by NYU, the American
University of Beirut, the American University in Cairo, Princeton, Columbia, Cornell and the UAE National Archives,
and put in the public domain by NYU. It holds 17,698 volumes; 10,826 were printed by 1955. `tools/scan-aco.ts`
reads the browse list (subjects included) and each volume's IIIF manifest, which gives the Arabic title, the
author heading with its dates, the press, the year (Hijri and Gregorian) and the page count. The volumes then go
through the same rules as the archive.org prints (tools/scan-select.ts), with these differences:

- No OCR to sample: the catalogue's language (Arabic alone) and the Arabic title stand for it, with the Persian
  and Ottoman Turkish title test. A volume with no Arabic title in the catalogue («N/A»: mostly European dialect
  grammars and studies) is left out unless titles.json names it; eleven volumes of Arabic texts catalogued that way (al-Kindi's
  epistles, al-Maqrizi's Khitat of 1911, Asas al-Balagha, Manahil al-Irfan, «قطوف», the Hashimiyyat) were named
  by hand.
- Authors with dates in their heading need no lookup; the rest (a single creator, printed after 1885) were looked
  up on Wikidata and the Library of Congress like the others.
- A print after 1930 of an author of the past is taken only when a modern editor is named and died by 1364 AH:
  other authors of the past named beside the author (ACO's records of Majma' al-Zawa'id name Ibn Hajar and
  al-'Iraqi) no longer count as the editor. Two such prints whose editors are known but not catalogued (A. R. Nykl's
  Kitab al-Zahra, al-Athari's history of Iraq) are held out by hand.
- Titles lose ACO's volume marks («v.2», «ج. 3», «juz2», «jild1», «nisf 2», «v.2 pt.1»), which go to the volume
  field, so the volumes of one work group in the scan list; the presses lose «publisher not identified» and «s.n.»
  and the dates run on into them; author headings lose «or» years and Latin forenames.

The religion check read every religious volume taken (Quran, hadith, fiqh, creed, and the rest by title and
author): 37 were held out in data/scans/held-out.json, each with its reason (beside the 334 the religion rules already left out): 22 Christian (theology, church
history, hymns, catechism, sermons, mission-press devotion, Thomas Aquinas, Bossuet), 12 Shia (al-Nuri's
Mustadrak, al-Najashi's Rijal, al-Irbili, al-Tabrisi, Hasan al-Sadr, usul works), one Mu'tazili (al-Khayyat's
al-Intisar), one Jewish law book in Hebrew letters, and a masonic lodge's doctrine. Secular works by Christian
authors (Jurji Zaydan, the Bustanis, Lebanese and Egyptian history and literature) stay.

Taken: 1,949 volumes (about 1,410 works), 694,735 pages: AUB 558, Columbia 659, Princeton 340, AUC 155, NYU 155,
Cornell 42, the UAE Archives 40; 1,718 printed by 1930 and 231 after. Left out 8,877, mostly for an author whose
death year could not be found (4,127), a namesake or an author who died after 1375 AH (2,044), no author named (643),
a later print of an author of the past with no editor named (484), or a second copy of a print already taken (483).
Page images come from NYU's IIIF server (`sites.dlib.nyu.edu/viewer/api/image/books/{id}/{page}`), and the viewer
link opens the page on aco.dlib.nyu.edu; the scan page names the library that scanned the volume.

## Menadoc, Halle (2026-12-11): held

The old portal (menadoc.bibliothek.uni-halle.de) now forwards to menalib.de, which answers 504. The collection has
moved into Halle's repository Share_it as the community «MENAdoc» (opendata.uni-halle.de, set
`com_1981185920_32158`, most of it in the collection «Drucke», `col_1981185920_32159`). Its OAI-PMH endpoint
(`/oai/request`) is open: 12,463 records, of which 1,691 are in Arabic, 1,276 printed by 1930 and 79 in 1931–55;
1,260 of the early ones carry the public domain mark. Most are European editions of classical texts (for example
Bevan's «Kitab al-Naqa'id» of Jarir and al-Farazdaq, 1908); only 37 give the title in Arabic script, so titles would
need the same Arabic look-up as the Digital Library of India.

Not taken for now: every file (page images at `/bitstream/1981185920/{item}/{n}/{page}.jpg`, the PDF, the METS
file) and the item pages sit behind a bot check (Anubis), which answers with an HTML challenge instead of the file.
A reader's browser cannot show such an image inline, and an agent cannot open the page it is asked to type. Dhad
does not get around bot checks. Held until Halle lets the files through (a request to the library to exempt the
bitstreams, as it already exempts OAI-PMH); then the harvest is a short OAI run, with `xoai` records listing each
page's image.

## The Bibliotheca Alexandrina's own repository, and the dates it showed (2026-12-12)

DAR (dar.bibalex.org, source #6) holds the library's scans of its own books. Its records come from the same catalogue
as the 67,116 «AAlexandrina» scans on archive.org that the site already takes, and the archive.org copies serve
their page images openly; DAR's images need a token from its viewer (`viewer2.bibalex.org`, free, no login). Of the
Million Book Project collection's 37,580 books, 35,337 are Arabic and 8,968 carry a certain printed year up to 1955;
matched by title, 1,815 were already taken and 1,871 were on archive.org but not taken.

Those 1,871 showed the real gap: `printedCe` read a date with two years as uncertain, and the Bibliotheca
Alexandrina catalogues a Hijri print as «1323 [1905]», the CE year in brackets («1320 [1902 او 1903]», or a run of
volumes «1313-1315 [1895-1898]»). Now a bracket that agrees with the Hijri year (within a year) is read as certain,
and a run of volumes as its last year. The harvest gained 3,941 Bibliotheca Alexandrina scans (3,467 printed by
1930); after the language sample (443 read Persian, Ottoman Turkish or Urdu) and the same rules, **1,752 books,
589,669 pages** were taken, all with archive.org's images. 40 religious works outside the Sunni tradition were held
out by hand (`held-out.json`): Shia, Ibadi and Zaydi works the subject rules missed (al-Tusi, al-Amili's Miftah
al-Karama, al-Shammakhi, al-Thamini, al-Siyaghi, al-Balaghi…), Cheikho on Christianity among the pre-Islamic Arabs,
and two whose tradition cannot be told. Literature by Shia authors stays, as before (al-Kashkul, Safi al-Din
al-Hilli, Haydar al-Hilli's diwan).

DAR itself is not taken. 5,282 of its dated Arabic prints matched no archive.org title; many may be the same scans
under another title form. Taking them would mean DAR's token images (the scan page fetching a token first), so they
wait. Memory of Modern Egypt (#51) is inside DAR as the collections «MME - Eminent Figures» (~240) and «MME - Press
Archive» (~2,000, press cuttings); not taken for now.

## Harvard's Islamic Heritage Project (2026-12-12): held

About 275 printed books and 280 manuscripts. Every Harvard host refuses an automated client: Curiosity
(curiosity.lib.harvard.edu) answers with an AWS bot challenge, and LibraryCloud (api.lib.harvard.edu), the IIIF
manifests (iiif.lib.harvard.edu) and the NRS links answer 403. The scans are not on archive.org. Held, as Menadoc,
rather than getting round the check.

## Translatio, Bonn: the Arabic periodicals (2026-12-12)

The University and State Library of Bonn's Visual Library (digitale-sammlungen.ulb.uni-bonn.de) serves an open
OAI-PMH interface; its set «ulbbnioa» (the Institute of Oriental and Asian Studies' «Translatio» collection) holds
77 journals and newspapers with 413 yearly volumes, Persian, Ottoman Turkish and Arabic, each volume with a METS
record listing its pages and issues. Page images come from the library's image cache by each page's image id
(`/download/webcache/1200/<id>`, open, also IIIF); every journal is marked Public Domain or «No Known Copyright».

Twenty-one Arabic journals came out by 1930. Their volumes whose issues all fall by the end of 1930 are taken,
**55 volumes, 40,542 pages**: الجامعة (Farah Antun, 1899–1910), الزهور، الفكاهة، كل شيء، كل شيء والعالم، الدنيا
المصورة، البلاغ الأسبوعي، المجلة السورية، المفتاح، الراوي، الأهالي، العالم، المتحف، البيان (Cairo); الطبيب، النبراس،
الأحرار المصورة (Beirut); الحرية (Baghdad); الفجر (Tunis). Of المقتطف and الضياء, which the site already has from
the Bibliotheca Alexandrina and ACO, only the volumes not there are taken (المقتطف 24 and 25, 1900; الضياء 2,
1899–1900); Bonn's other المقتطف volumes up to 1930 (75) are the same as those already here, or catalogued by year
there and so probably the same. Left out as religious periodicals outside the Sunni tradition: التهذيب (Cairo
1902–1903, the paper of the Karaite Jews) and العرفان (Sidon, from 1909, "with special attention to Shia affairs").

`tools/scan-bonn.ts` fetches the set and the METS records (cached) and writes the volumes into items.json (source
"bonn", shelf "periodical"), each with its page image ids as runs (`leaves`); the catalogue gives the titles only
in transliteration, so the Arabic titles are listed in the tool. The scan page names the library and links the
volume's own page there.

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
