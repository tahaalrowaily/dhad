# Data licenses

The code in this repository is under the MIT license (LICENSE). The data is not: each dataset carries the
license of the sources it is made from, recorded with it.

- **Poetry, books, dictionaries, hadith collections** (OpenITI): CC BY-NC-SA 4.0, as the OpenITI corpus states;
  each file is pinned to its OpenITI release and commit (see each folder's sources.json and README).
- **Quran text** (Tanzil Project, «Simple» 1.1): CC BY 3.0 with Tanzil's terms: verbatim copies only, credit
  Tanzil and link to tanzil.net. The project never changes it.
- **Scanned books** (Bibliotheca Alexandrina, on archive.org): printed before 1927; the page images stay on
  archive.org. These books are in the public domain, so the typed text is released under CC0.
- **Hadith explanations** (HadeethEnc.com, موسوعة الأحاديث النبوية, by the Islamic Content Service Association,
  the team of IslamHouse.com; a partner of the project): republished verbatim with the source and its metadata
  named, under their usage policy (github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub).
  data/hadith/hadeethenc.json keeps every field as their API gives it; the site shows no grade.
- **Quran tafsir** (المختصر في تفسير القرآن الكريم, by Tafsir Center for Quranic Studies, from QuranEnc.com,
  موسوعة القرآن الكريم, by the same association; a partner of the project): republished verbatim, verse by verse,
  with the book, the publisher and the source named, under the same policy. QuranEnc gives no version number for
  this book, so the day it was read from their API is kept and shown. data/quran/quranenc-arabic_mokhtasar.json
  keeps the tafsir as their API gives it; their Quran text is not kept (the verses shown stay Tanzil's).
- **Wikidata** facts used as a second source: CC0.
- **What the project's checkers and agents add** (vowelling, meters, links, labels, splits): released under the
  license of the text it annotates (the most open one its source allows), or CC0 where that text is in the
  public domain.

When you use the data, cite the project (CITATION.cff) and the sources listed with each dataset.
