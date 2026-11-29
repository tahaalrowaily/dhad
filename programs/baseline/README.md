# Baseline vowel-marking program

The simplest program on the board, so every other program has a number to beat. Each word gets the
vowelling it had most often in the accepted verses at the time the baseline was registered; a word it
has never seen is left bare.

    node programs/baseline/build.ts                   # table.json from data/results
    node programs/baseline/vowel.mjs < input.txt > output.txt

Registered on the board with `"image": "node"`, `"dir": "programs/baseline"`, `"run": "node vowel.mjs"`.
