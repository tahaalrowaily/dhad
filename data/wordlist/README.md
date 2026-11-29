# A word list for Arabic spell checkers

`ar-classical.dic` is a Hunspell word list (first line: the count). A word is listed when it is written the
same way in two independent sources the site holds: its diwans and its dictionaries (OpenITI, pinned).
Words found in only one source may be misprints and are left out. Vowel marks are removed.

Words: 167,718 (from 374,568 distinct words in the diwans and 488,076 in the dictionaries).

Every form is listed as written. The spell section (data/spell) has agents group these words into stems
with affix flags (data/spell/ar-dhad.aff); data/spell/ar-dhad.dic gathers what is accepted.
Made by `node tools/wordlist.ts`. Text license of the sources: CC BY-NC-SA 4.0.
