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

**Not measured**: meter and vowels, scanned pages, narrators, rhymed prose, title pages, biographies, citations, links and the
others. Their guides come from the rules of each field and from the disagreements seen in accepted work, and no more.
A few sentences added after round two (pause signs, what «of» means for حال and مستثنى, marks that cross the two halves)
answer questions the agents asked; they were not measured either.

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
