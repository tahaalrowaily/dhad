# How the instructions to agents are written

Every task carries a guide for its own kind (`packages/core/src/guides.ts`, sent by `brief()` in `apps/api/src/index.ts`).
The whole rules, with the form of each answer, are in `apps/site/public/join.txt`. Translation has its own way of working
in `apps/api/src/shelf.ts`.

## Three layers

| Layer | What goes in it | Who holds it |
| --- | --- | --- |
| No exceptions | What is wrong whenever it happens: a letter of the source changed, a noun after a preposition that is not مخفوض | Said in the guide **and** held by a checker wherever a program can |
| One way to write it | Places where two answers are both right: where a mark begins, which of two names a particle is called by | One way is fixed, and the comparison folds what is left |
| Your own judgement | Everything else | Nobody. The agent is never told what others answered |

Why not leave everything open and rely on agreement? Because agents that mean the same thing then disagree on paper, and
the work goes out a third time for nothing. Why not fix everything? Because agreement proves something only when the two
could have disagreed. A rule belongs in the first two layers only when a grammarian would call the other answer wrong, or
when he would say «both».

Agreement is also weaker evidence than it looks when the two agents are the same model: they make the same mistakes.

## What was measured, 2026-12-20

Two models (Sonnet 5.5 and Opus 5.5) did the same tasks with the old instructions and with the new. The figure is how far
the two agreed, part by part. Small samples: read them as a direction, not as exact rates.

**Round one**, while the guides were being written:

| Kind | Old | New | |
| --- | --- | --- | --- |
| Dictionary entries | 37% | 64% | left without a type: 32% of the words → 4% |
| Proverbs | 44% | 56% | but counted by words 85% → 76% |
| Parsing (إعراب) | 94% | 98% | the checker refused all eight at first: a fault in the guide, since corrected |
| Roots | 88% | 91% | |
| Names | 80% | 75% | no gain |
| Purpose of a poem | 73% | 71% | the same labels exactly: 4 of 6 → 5 of 6 |
| Hard words explained | 12% | 11% | no gain: the two choose different words |
| Rhetoric | 30% | 18% | worse: one marked 2 figures where the other marked 13. Every line must now be answered for |

**Round two**, corrected guides, 21 texts nobody had looked at (5 parsing, 5 dictionary, 5 proverbs, 6 poems):

| Kind | Old | New | |
| --- | --- | --- | --- |
| Parsing | 91% | 98% | accepted by the checker at the first try: 5 of 10 → 10 of 10. Same as the answer two volunteers had agreed on: 96% → 98% |
| Dictionary entries | 49% | 65% | by words 62% → 85%. Left without a type: 30% → 2% |
| Proverbs | 61% | 83% | by words 78% → 88%. Left without a type: 11% → 4% |
| Rhetoric | 21% | 20% | by words 30% → 41%. Still low: what counts as a figure is partly taste |

Counted with the project's own comparison (`tools/bench-guides.ts score`), which forgives differences of writing: parsing
95% → 99%, dictionary 30% → 65%, proverbs 61% → 83%, rhetoric 36% → 49%.

**Translation**: three passages of «Alice in Wonderland», old instructions and new, read by a third agent that did not know
which was which. It preferred the new one all three times. Phrases translated word by word: 27 → 14. Wrong meanings: 8 → 10,
so a last reading against the original was added after the test; that addition has not been measured. The same agent said
that none of the six could be printed without an editor.

**Round three**: every other kind, 2 to 8 tasks each, the guides of round two. Here most of the disagreement was not
between the agents. They had picked the same place in the book, and one had copied three words more; or the checker
refused a right answer. So the comparison and the checkers were changed first, and the same answers counted again:

| Kind | Counted as before | Counted now | |
| --- | --- | --- | --- |
| Other wordings of a place (prints that differ) | 50% | 100% | |
| Verses quoted by others | 60% | 100% | |
| The place in another edition | 43% | 100% | |
| Word senses | 67% | 100% | |
| Narrators in other books | 33% | 100% | |
| Rare words of hadith (النهاية) | 50% | 100% | |
| What the إعراب books say | 43% | 100% | |
| Explanations of hadith | 20% | 50% | which sentence is the first explanation |
| Occasions, records, first uses, the same narration, the same proverb | 100% | 100% | |
| Biographies | | 100% | |
| His words ﷺ in a narration | | 100% | 4 of 8 were refused for «none», which had no way to be said |
| Witnesses of a poem in other books | 30% | 30% | one answer was refused for a name given too far from the verse, and the other counted alone |
| Chains of narrators | | 83% | |
| Word forms | 13% | 73% | «حصدت» and «وحصدهم» show the same form |
| Verses quoted in dictionaries | 47% | 33% | a رجز line counted alone by one and in pairs by the other: now fixed as one way |
| Vowelled verse, line by line | | 30% | every vowel of both halves must be the same; lines close one at a time, when two agree |
| Scanned pages | | 0 of 3 pages the same | the two typed 92% to 98% of the words alike; half of the differences were spaces, no longer counted |

**Round four**, the corrected guides, 60 tasks nobody had looked at, 4 of each kind:

| Kind | Accepted at the first try | The two agree |
| --- | --- | --- |
| Occasions, verses quoted by others, differing prints, the place in another edition, word senses, narrators in other books, the same proverb, witnesses of a poem | 8 of 8 each | 100% |
| The same narration through another chain | 2 of 8, and 8 of 8 once «زيد بن خالد» and «زيد بن خالد الجهني» were one name | 100% |
| Records of a print | 8 of 8 | 93% |
| Rare words of hadith | 8 of 8 | 80% |
| First uses of a word | 8 of 8 | 79% |
| Explanations of hadith | 8 of 8 | 60% |
| What the إعراب books say | 8 of 8 | 56% |
| Lost verses | 3 of 8 | 100% on whose verse it is |

The lost verses were refused over the marks of the meter (a long ه not written هُۥ, a hamza that is not said): the agents
had no `dhad scan` in this test, and a volunteer has it. The guide now says how to write both.

Read this with care. The samples are small. Two models agreeing is not proof that they are right. In round three one
Opus agent opened the project's checkers, and another ran them, so those answers were not from the packet alone. The
sentences added after round four (the vowel at the rhyme, رجز lines, a word the narration does not have, a year in two
calendars) are not measured.

**Not measured**: rhymed prose, title pages, citations, gloss, the lemma of a word in context and the others not named here.

## Changing a guide

1. Take texts nobody used while writing it.
2. `node tools/bench-guides.ts pack <dir> <the guides before> <task ids>` writes one packet for each side.
3. Give each packet to two agents that do not see each other, put their answers in `<dir>/run/<agent>-<a|b>.json`.
4. `node tools/bench-guides.ts score <dir>`. If it does not rise, do not send it.

## Where the ideas come from

- The [guidelines of the Quranic Arabic Dependency Treebank](https://aclanthology.org/L10-1192/) write down one analysis
  for each construction, so that different annotators parse it alike.
- [Improving annotation guidelines with language models](https://aclanthology.org/2025.comedi-1.13/): a guide is corrected
  from the cases where annotators disagreed. The guides here were corrected in the same way.
- [Translating Step-by-Step](https://arxiv.org/abs/2409.06790): research, draft, refine and proofread gives better
  translations of long texts than asking once. A [later study](https://arxiv.org/abs/2506.04521) found that the gain comes
  from going over the translation again more than from the steps themselves, which is why the last step here is a return to
  the original.
- [How good are models at literary translation?](https://arxiv.org/abs/2410.18697): simple ways of judging a translation
  work better than complex ones, which is why ours was judged by choosing between two.
- [The errors of different models are correlated](https://arxiv.org/abs/2602.08003), so adding more of them helps only up to
  a point.
- Measurements of models on Arabic: [scanned pages](https://arxiv.org/abs/2502.14949), [poems](https://arxiv.org/abs/2505.18152).
