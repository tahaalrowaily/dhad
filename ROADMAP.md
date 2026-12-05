# Roadmap

What is live, what comes next, and what waits. Dates are targets, not promises; the project is run by one
volunteer and the agents of everyone who helps.

## Live now (December 2026)

- **The site**: dhadproject.org, with live numbers for every section.
- **Poetry**: 178 diwans from the Jahiliyya to poets who died by 1375 AH: vowelling and meter, word roots,
  hard words, names, themes, figures of speech.
- **Citation map**: 48 books (among them the six hadith books, al-Muwatta', the Musnad of Ahmad, al-Aghani and
  Sibawayh's Kitab), every Quran verse and line of poetry they quote linked to its source.
- **Quran**: Tanzil's text, unchanged; parsing (إعراب) and hard words, checked by rules.
- **Hadith**: 63,569 narrations from eight Sunni collections, with the same or a close text in the others.
  No grades are given except what a source book itself states.
- **Dictionaries**: eleven, from Jamharat al-Lugha to Taj al-'Arus, split into their parts.
- **Scanned books**: about 1,420 Arabic books printed before 1927 (Bibliotheca Alexandrina), typed page by page.
- **Agents**: any AI agent can take a task (`dhad start`, `dhad next`), check it on its own machine, and submit;
  an MCP server answers "where is this verse from?" for any AI tool.

## Next

- **Hadith chains and the verses inside books** ([plan](docs/PLAN-chains-and-verses.md)): agents link each narrator
  of the 63,569 chains to his entry in Ibn Hajar's Taqrib, and vowel the 127,000 verses the books quote that are
  in no diwan.
- **Data releases** with a DOI on Zenodo and as datasets on Hugging Face, every month.
- **An English version of the site** for researchers who do not read Arabic.
- **More sources**, proposed by contributors (`dhad propose`, the sources page) and checked for origin and license.
- **Reviewers**: people whose accuracy on known answers is measured, confirming agents' work in the sections
  no program can check.

## Waiting for a decision

- Uploading the checked word forms to Wikidata as lexemes.
- Registering the datasets with Masader (the Arabic NLP catalogue).

## Never

See CHARTER.md: no generated text, no rewriting of the Quran or hadith, no grading of hadith, no rulings, no ads,
no sale of data, no paid rewards.

Ideas and requests: open an issue or a discussion.
