# Vowel-marking programs

`scores.json` is written once a week by the GitHub Action `vowel-programs` (`tools/vowel-programs.ts`,
`tools/run-program.sh`). The board: https://dhad.pages.dev/programs.html

Each program is a public GitHub repository at a fixed commit, registered on the site
(`POST /api/programs`). It is scored only on hemistichs whose vowelling was accepted after it was
registered and that its owner did not vowel. `hidden` is that score; `practice` is the score on the first
2,000 published hemistichs, which a program may have learned from, and is not ranked.

- `der`: letters whose marks differ from the accepted vowelling, over all letters.
- `der_no_end`: the same without each word's last letter (its case ending).
- `wer`: words with any wrong mark.
- No mark and sukun count the same; alif wasla «ٱ» is a plain alif; a line whose letters changed counts
  all its letters wrong.

The accepted vowellings are checked by the meter checker, not by a person: they scan, but they can
still be wrong in places the meter does not decide.
