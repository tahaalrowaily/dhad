# The hadith collections, narration by narration

The eight Sunni collections in the library (al-Bukhari, Muslim, Abu Dawud, al-Tirmidhi, al-Nasa'i, Ibn Majah,
Malik's Muwatta' and Ahmad's Musnad), in the OpenITI editions listed in `data/citation/books.json` (flag `hadith`),
split into single narrations. The text is each edition's own; nothing is retyped or written by an agent. Only the
markup is taken out (page and manuscript marks, end numbers), and a Quran quotation keeps its place as
`@QB@ … @QE@`, shown on the site as ﴿ … ﴾.

- `<collection>.json`: every narration with its number as the edition gives it (`n`, and `k` when the number
  repeats), its place in the book (`pos`), its book and chapter (`book`, `chapter`, `ch`), its chain (`isnad`), its
  text (`matn`) and, for al-Tirmidhi, Abu Dawud and al-Nasa'i, the collector's own comment after it (`comment`,
  where al-Tirmidhi's grade is, in his words). 63,569 narrations.
- `links.json`: the same or a close text in the other collections (تخريج), by the words of the text alone:
  «the same» when 85% or more of the shorter text's weighted word pairs are found in the other, «close» from 60%.
  52,646 links. No grade is given and none is inferred: a link says only that the words match.

- `hadeethenc.json`: the Arabic hadiths of HadeethEnc.com (موسوعة الأحاديث النبوية, by the Islamic Content Service
  Association, the team of IslamHouse.com, a partner of the project), every field exactly as their API gives it,
  each with the narrations of these collections it explains (`hadiths`: the collections its reference names, by
  the words of the Prophet's saying, «…», 60% or more found; a collection's repeats of the same text too).
  The site shows the explanation, the meanings of words and the benefits on those narrations' pages, with the
  source named and linked; never the grade. Republished under their usage policy (DATA-LICENSE.md).
  `node tools/hadeethenc.ts fetch`, then `match`, then `sql` (table hadith_explanations). `hadeethenc-raw.json` is
  the fetch's cache.

Build: `node tools/hadith-split.ts`, then `node tools/hadith-links.ts`; load into the database with
`node tools/hadith-seed.ts --release texts-N --out <dir>`. The JSON files are kept in GitHub releases
(`data/files.json`); `node tools/data-files.ts fetch` brings them back.
