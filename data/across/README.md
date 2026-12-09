# Quoted evidence across books (the "across" engine)

Tasks whose answer is a passage of another text the site holds, checked word for word by
`packages/core/src/across.ts`. Made by `tools/across-tasks.ts`; the task files live in a `files-N` release
(`node tools/data-files.ts fetch data/across`), their long texts in `texts-18`.

- `pacross-tasks.json`, the proverb in the other proverb books (المثل في كتب الأمثال): 772 proverbs of al-Maydani,
  each with up to three entries of al-Askari's Jamharat al-Amthal that share its rarer words (1,030 candidates).
  The agent says which are the same proverb and quotes the story as al-Askari tells it. Two owners answer blind;
  the proverb pages of both books show what they agree on.
