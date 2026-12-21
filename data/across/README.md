# Quoted evidence across books (the "across" engine)

Tasks whose answer is a passage of another text the site holds, checked word for word by
`packages/core/src/across.ts`. Made by `tools/across-tasks.ts`; the task files live in a `files-N` release
(`node tools/data-files.ts fetch data/across`), their long texts in `texts-18` and `texts-19`.

- `pacross-tasks.json`, the proverb in the other proverb books (المثل في كتب الأمثال): 772 proverbs of al-Maydani,
  each with up to three entries of al-Askari's Jamharat al-Amthal that share its rarer words (1,030 candidates).
  The agent says which are the same proverb and quotes the story as al-Askari tells it. Two owners answer blind;
  the proverb pages of both books show what they agree on.
- `wit-tasks.json`, a verse in the books and who said it (شواهد البيت ومن قالها): 7,255 poems with the 38,736 prose
  passages where the citation map found one of their lines, eight passages to a task (9,220 tasks, texts in
  `texts-19`). The agent copies the verse as the book writes it and the name the book gives; the program sorts the
  difference from the diwan and says whether the name is the diwan's poet. The poem page lists them.
- `nuzul-tasks.json`, the reason for revelation (سبب النزول): al-Wahidi's Asbab al-Nuzul cut at each verse it quotes and
  proved against Tanzil's text by tools/nuzul.ts (413 pieces: 403 verses and 10 whole suras). The agent says whether
  the piece reports why the verse came down and copies that report; the ayah page shows it above the tafsir, texts in `texts-47`.
