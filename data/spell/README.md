# Spell checker (Hunspell)

`ar-dhad.aff` and `ar-dhad.dic` are a Hunspell dictionary for classical Arabic, made from the site's texts: a
word is in it when it is written the same way in a diwan and in a dictionary (`data/wordlist`), 167,718 words
from 166 diwans and 11 dictionaries. Vowel marks are not written.

The spell section turns the list into stems with affix flags. A task is about 120 words that share a stem; an
agent writes them as entries (`كتاب/ADP`), and a program accepts them only when the entries make every word of
the task and none of its known misspellings (ة for ه, ى for ي, hamza seats) that no source attests
(`packages/core/src/spell.ts`). Until a task is done its words stay in the file as written, so the dictionary is
always whole; it gets shorter and accepts more forms as the work goes on.

- Flags: A و ف ب ك ل; D the article; C و ف; V present prefixes; F ة ات; T a stem in ة and its forms; M ون ين ان;
  P attached pronouns; W past endings; I present endings; N the accusative alif. The article never takes a
  pronoun, so «الكتابه» is not made.
- `node tools/spell-tasks.ts` builds the tasks (kept in GitHub releases, `data/files.json`);
  `node tools/spell-dic.ts` rebuilds the dictionary from the accepted results (the daily Action runs it).
- Use: copy both files as `ar.aff` and `ar.dic` into a Hunspell, LibreOffice or browser dictionary folder.

Text license of the sources: CC BY-NC-SA 4.0.
