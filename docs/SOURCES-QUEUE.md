# Sources queue: every source to check, one by one

The owner's request (2026-12-11): find as many sources as possible first, then go through them one at a time.
Each source is checked for: **terms** (public domain or reuse allowed), **images or text an agent can open**
(the tasks hand the agent a link), **metadata** (Arabic title, author with death year, print year: the site's
rules in CHARTER.md and docs/SOURCES-REVIEW.md), and **size** (how many items would pass the rules). The decision
and the numbers go in docs/SOURCES-REVIEW.md; this file keeps the order and the status.

Status: **done** (taken), **doing**, **next** (the order to work in), **to check**, **held** (checked, waiting on
something), **no** (checked, not usable: the reason given).

**Working order** (largest likely yield first): 5 ACO (done) → 13 Menadoc (held) → 6 and 51 the Bibliotheca
Alexandrina's own repository (held) → 7 Harvard (held) → 8 Translatio (done) → 9 East View newspapers → 47 AUC → 49 EAP119 → 12 Munich →
10 DLME (for leads) → 11 QNL → 16 and 54 Library of Congress → 52 Morocco → 36 Hindawi → the rest in table order.

## A. Scanned prints (typed page by page)

| # | Source | What it holds | Status | Notes |
| --- | --- | --- | --- | --- |
| 1 | Bibliotheca Alexandrina scans on archive.org | ~1,600 prints before 1927 | done | since 2026-11; 2026-12-12: dates «AH [CE]» now read, +1,752 books |
| 2 | Toronto, McGill, Columbia, Princeton, BULAC, Wellcome and other library scans on archive.org | ~1,000 prints | done | 2026-12-10 |
| 3 | Digital Library of India on archive.org | 167 prints of OpenITI works | done | the rest held: unreliable records |
| 4 | Hijaz newspapers (sim_microfilm on archive.org) | 1,193 issues | done | 2026-12-11; next year's issues each January |
| 5 | **Arabic Collections Online** (NYU, AUB, AUC, Princeton, Columbia, Cornell, UAE Archives), aco.dlib.nyu.edu | 17,698 volumes; 10,826 printed by 1955 | **done** 2026-12-11 | public domain (NYU's statement); IIIF images; tools/scan-aco.ts: 1,949 volumes, 694,735 pages taken; 37 religious works held out by hand (SOURCES-REVIEW.md) |
| 6 | Bibliotheca Alexandrina's own Digital Assets Repository (dar.bibalex.org) and its Bulaq Press archive | same catalogue as #1; 8,968 dated Arabic prints up to 1955 | held | 2026-12-12: its dates showed #1's date bug (fixed, +1,752 books from archive.org); 5,282 dated prints match no archive.org title: images need DAR's viewer token |
| 7 | Harvard Islamic Heritage Project (curiosity.lib.harvard.edu/islamic-heritage-project) | 275 printed books, 280 manuscripts | held | 2026-12-12: every Harvard host refuses automated clients (AWS bot challenge on Curiosity; 403 from LibraryCloud, IIIF and NRS); not on archive.org |
| 8 | Translatio, ULB Bonn (digitale-sammlungen.ulb.uni-bonn.de) | 77 journals, 413 volumes (Persian, Ottoman, Arabic) | done | 2026-12-12: 21 Arabic journals by 1930, 55 volumes, 40,542 pages (tools/scan-bonn.ts); open OAI-PMH, METS and image cache |
| 9 | Middle Eastern and North African Newspapers, open access (East View / CRL, gpa.eastview.com/crl/mena) | 500,000+ pages, mostly Arabic, late 1800s to mid 1900s (al-Iqbal, al-Balagh…) | held | open access, but check East View's reuse terms and whether page images can be linked; 2026-12-20: its robots.txt shuts out every program; ask East View and CRL |
| 10 | Digital Library of the Middle East (DLME, dlme.clir.org) | aggregator of many libraries' MENA items, IIIF | no | may lead to collections not on this list; 2026-12-20: for leads only, its robots.txt refuses AI tools by name |
| 11 | Qatar National Library digital repository (repository.qnl.qa) | early Arabic printed materials, manuscripts | held | separate from the Qatar Digital Library (#30); 2026-12-20: the host does not answer |
| 12 | Munich, Bavarian State Library (MDZ, digitale-sammlungen.de) | Arabic prints, many Bulaq and Istanbul | done | IIIF; search is JavaScript only: use the API or the browser. Mostly bilingual orientalist editions?; 2026-12-20: open API and IIIF, no bot check; 1,016 prints and magazine volumes, 335,842 pages, chosen by hand from its 2,454 Arabic prints |
| 13 | Halle, Menadoc (now the MENAdoc community in Share_it, opendata.uni-halle.de; menalib.de) | 12,463 items; 1,691 in Arabic, 1,276 printed by 1930 (1,260 public domain) | held | 2026-12-11: records open over OAI-PMH, but every page image, PDF and METS file sits behind a bot check (Anubis), so neither a reader's browser nor an agent can open a page. Held until Halle lets the images through (ask them) |
| 14 | Leiden University Digital Collections | Arabic prints (Brill editions) and manuscripts | to check | Leiden editions are often Latin + Arabic: language rule |
| 15 | Berlin State Library (digital.staatsbibliothek-berlin.de) | Arabic prints scattered, no Arabic set in its OAI | to check | low yield expected |
| 16 | Library of Congress (loc.gov) and the World Digital Library | some Arabic prints, Ottoman prints from Bulaq | held | US public domain; IIIF; 2026-12-20: loc.gov answers programs with a bot check (403); its scans on archive.org are taken with #2 |
| 17 | Princeton Digital Library (dpul.princeton.edu): Early Arabic Books | pre-1800 Arabic printing, 13 digitized | to check | small |
| 18 | Algiers, Jazairiates (University of Algiers) | 19th-century and older Algerian books | to check | site and terms unknown |
| 19 | Iraqi National Library and Archives | Iraqi newspapers 1875–1920s (al-Iraq, al-Arab) | to check | terms unknown |
| 20 | National Library of Israel, Jrayed | 100 Arabic papers of Palestine 1908–1948 | to check | text-searchable; terms per title |
| 21 | Osmania University / Dairat al-Maarif (Hyderabad) prints | the Hyderabad editions of classical works (1900s–1950s) | to check | often on archive.org or DLI; editors named |
| 22 | Royal Danish Library, Austrian National Library, Spain's Biblioteca Digital Hispánica, Madrid AECID Islamic Library | small Arabic print holdings | to check | low yield expected |
| 23 | Wikimedia Commons (Arabic-language book scans, PDF and DjVu) | scans behind Arabic Wikisource | to check | per-file licences; overlaps archive.org |
| 24 | Google Books (full view) | public-domain Arabic prints | held | Google asks non-commercial use of its scans; same copies sit in HathiTrust |
| 25 | HathiTrust (full view) | many Arabic prints | no | image server refuses automated clients (403) |
| 26 | Gallica (BnF), with Bibliothèques d'Orient | Arabic prints | no | Cloudflare refuses automated clients (403); recheck now and then |
| 27 | archive.org users' uploads (booksbylanguage_arabic, fav-*) | many | no | no proof of the print or its date |
| 28 | AlSharekh Archive (Arshif al-Shariq) | 228 literary journals | no | not downloadable; rights held |
| 29 | Early Arabic Printed Books from the British Library (Gale) | 15th–19th-century prints | no | subscription |
| 30 | Qatar Digital Library | India Office records, maps, manuscripts | no | few Arabic prints (2026-12-10); 2026-12-20: refuses programs (403) |
| 31 | al-Ahram digital archive | 1875–2020 | no | subscription |
| 32 | Waqfeya, Noor Book and similar upload sites | scans of modern editions | no | uploaded without rights; editions in copyright |

### Found in the library guides (Penn, UW, MELCom), 2026-12-11

| # | Source | What it holds | Status | Notes |
| --- | --- | --- | --- | --- |
| 47 | American University in Cairo Digital Library (digitalcollections.aucegypt.edu) | al-Musawwar 1925–1930 and other Egyptian collections | done | CONTENTdm, which has an open API; also look for rare Arabic books there; 2026-12-20: 385 issues of المصور، المشير، العروسة and 17 prints (tools/scan-lists.ts); seven more magazines ask to be written to first (al-Kashkul, al-Lataif, al-Nahda al-Nisaiyya, al-Jamia, al-Fatah…) |
| 48 | AUB Digital Collections (libraries.aub.edu.lb/digital-collections) | al-Adab (1953 on) and Nahda-era material | to check | only to 1955; overlaps ACO's AUB volumes |
| 49 | British Library Endangered Archives, EAP119 al-Aqsa Mosque Library periodicals (eap.bl.uk) | 13 newspapers and 11 magazines, 1874–1955 (Filastin, al-Difa'…) | held | EAP terms are usually non-commercial: check; 2026-12-20: eap.bl.uk answers programs with a bot check; ask the British Library |
| 50 | Columbia, al-Quds newspaper 1908–1914 (palestine.mei.columbia.edu) | 392 issues | to check | small |
| 51 | Bibliotheca Alexandrina, Memory of Modern Egypt (modernegypt.bibalex.org) | books, documents, press of modern Egypt | held | inside DAR as «MME - Eminent Figures» (~240) and «MME - Press Archive» (~2,000 press cuttings); with #6 |
| 52 | Morocco's national library, BNRM digital library (bnrm.ma) | Moroccan lithographed books | held | lithographs were Morocco's main print until the 20th century; 2026-12-20: the digital library (bnm.bnrm.ma) does not answer from here |
| 53 | Michigan, Islamic Lithographs digital collection | lithographed books by language and place | to check | access terms unknown |
| 54 | Library of Congress, Eltaher Collection | 2,000+ items, mostly Arabic, 1912–1974 | held | mixed: papers and prints; as #16 |
| 55 | Kuwait national library, Memory of Kuwait (memoryofkuwait.nlk.gov.kw) | digitized materials | to check | unverified for Arabic prints |
| 56 | Al-Furqan digital library portal (digitallibrary.al-furqan.com) | catalogue of prints and manuscripts | to check | unclear whether full images are open |
| 57 | al-Hakawati digital library (al-hakawati.net) | Arab and Islamic culture texts | to check | terms unknown |
| 58 | HathiTrust records of Nahda serials (al-Hilal 1892–1923, al-Manar, al-Muqtataf, al-Muhit, Lughat al-'Arab, al-Diya', Anis al-Jalis) | the periodicals themselves | held | Hathi's images refuse automated clients; find the same runs on archive.org, Translatio or elsewhere |
| 59 | NCSU Khayrallah Center, Lebanese diaspora press | Arabic newspapers and journals of the diaspora | to check | some titles restricted |
| 60 | Hill Museum & Manuscript Library, Vivarium (HMML) | mostly manuscripts, some printed Arabic editions | to check | many are Christian works: religion rule |
| 61 | Bonn, Goussen collection | 226 Arabic Christian texts | no | the religion rule (religious works by Sunni Muslims only) |
| 62 | Bodleian (Oxford), Austrian National Library | early Arabic-script books | to check | through their catalogues; low yield expected |
| 63 | University of Algiers virtual library (biblio.univ-alger.dz) | 19th-century books, mostly French, a few Arabic | to check | with #18 |

## B. Typed texts (checked against prints, never replacing them)

| # | Source | What it holds | Status | Notes |
| --- | --- | --- | --- | --- |
| 33 | OpenITI (KITAB corpus) | ~4,300 works shown | done | the main typed source |
| 34 | Arabic Wikisource | hadith collections, some books | done | more books to check; 2026-12-20: 72 diwans, 195 books and magazine issues (tools/wikisource-ar.ts); 3,419 works the site already has, 87 creed, 273 obscene, 1,754 short ones left |
| 35 | Tashkeela | vocalized classical texts | done (vowels) | GPLv2 |
| 36 | Hindawi books (also as the Språkbanken Arabic E-Book Corpus, CC BY 4.0) | 1,745 modern books | done | only authors who died by 1375 AH; check Hindawi's own licence per book; 2026-12-20: 957 books (tools/hindawi.ts), CC BY 4.0 by the corpus and by each book; about 552 by authors who died after 1955 wait for the owner |
| 37 | al-Waraq (alwaraq.net) | classical books typed | to check | terms unknown; overlaps Shamela |
| 38 | Shamela (shamela.ws) | ~8,000 books | to check | OpenITI already draws on it; check what OpenITI left out |
| 39 | ClArTTS corpus | 97 fully vowelled classical books | to check | CC BY 4.0; vowels as a witness |
| 40 | Arabic poetry datasets (Kaggle, Tarab corpus) | millions of verses, mostly from aldiwan.net | to check | the source sites' rights are unclear: likely no |
| 41 | Project Gutenberg | a few Arabic texts | done | small; 2026-12-20: Arabic ones already here; its other languages are the translated shelf, 46,838 books |
| 64 | Adab.com, al-Waraq, Multaqa Ahl al-Hadith | typed poetry and books, PDF scans | to check | terms not stated: likely no |
| 42 | KSU Classical Arabic Corpus (KSUCCA) | classical texts | to check | licence unknown |

## C. Manuscripts (typed like prints, for works the site holds)

| # | Source | Status | Notes |
| --- | --- | --- | --- |
| 43 | Manchester, John Rylands (IIIF) | done | data/manuscripts/list.json |
| 44 | Princeton (Garrett, Yahuda), Penn (OPenn), Michigan, Harvard IHP manuscripts | to check | IIIF; open terms |
| 45 | Leiden, Berlin, Munich, Gotha, Leipzig (Refaiya), Vatican, Bodleian, Cambridge, Chester Beatty, Wellcome, BULAC | to check | IIIF in most; terms differ |
| 46 | British Library via the Qatar Digital Library | to check | open licence |

## Leads to follow while working

- Library guides listing more collections: Penn (guides.library.upenn.edu, Middle Eastern Studies), AUB's Al-Nahda
  guide (aub.edu.lb.libguides.com/Al-Nahda/DigitizedCollections), Hazine's list of online archives (hazine.info),
  UW's vernacular sources guide, Tulane's MENA guides, MELCOM's early printed material page.
- The Jara'id chronology (projectjaraid.github.io) lists 3,300 Arabic periodicals 1800–1929 and where each is
  digitized: a map to periodical scans in any library.
