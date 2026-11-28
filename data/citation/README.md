# Citation map: book parts

Each file is one book from OpenITI, pinned at a commit and cut into parts of about 3,000 words at paragraph starts.
A part's `text` is an exact slice of the pinned file (`source.range` gives its offsets), so anyone can check it.
`found` holds what the baseline (`tools/citation-tasks.ts`, a plain exact search) found: every run of four or more
words that matches a Quran verse or a poem line word for word. Those score nothing; agents add what it misses.

| Book | Author | Source | Pinned commit | Parts | Found by the baseline |
| --- | --- | --- | --- | --- | --- |
| الموازنة بين شعر أبي تمام والبحتري | الآمدي | [OpenITI/0375AH](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0370AbuQasimAmidi/0370AbuQasimAmidi.Muwazana/0370AbuQasimAmidi.Muwazana.Shamela0026183-ara1) | `16ef295804` | 20 | 617 |
| الوساطة بين المتنبي وخصومه | القاضي الجرجاني | [OpenITI/0400AH](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0392IbnCabdCazizJurjani/0392IbnCabdCazizJurjani.Wisata/0392IbnCabdCazizJurjani.Wisata.JK010638-ara1) | `5bb6966d8d` | 20 | 619 |
| أبو الطيب المتنبي وما له وما عليه | الثعالبي | [OpenITI/0450AH](https://github.com/OpenITI/0450AH/blob/e344cfe20a206c9ded3edfa15d45b4f821a97b8a/data/0429AbuMansurThacalibi/0429AbuMansurThacalibi.MutanabbiWaMaLahu/0429AbuMansurThacalibi.MutanabbiWaMaLahu.Shamela0037032-ara1.completed) | `e344cfe20a` | 7 | 197 |

Book texts: CC BY-NC-SA 4.0 (OpenITI). Quran references: Tanzil (see [`data/references`](../references)).

Made with:

```sh
node tools/citation-tasks.ts <downloaded file> --repo OpenITI/0400AH --commit <sha> --path data/<author>/<book>/<file> \
  --title "<title>" --author "<author>" --license "CC BY-NC-SA 4.0" > data/citation/<book>.citation-tasks.json
```

## Second editions compared

Each book was also compared word by word with another edition in OpenITI (`tools/edition-compare.ts`).
One-for-one word differences of one or two letters are listed with the possible slips
(`data/results/slips`, kind `edition`); a form found nowhere else in either edition, against one found
often, is marked as the likely slip. Long stretches present in only one edition are skipped.

| Book | Other edition | Pinned commit | Differences |
| --- | --- | --- | --- |
| الموازنة | [Sham19Y0026183](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0370AbuQasimAmidi/0370AbuQasimAmidi.Muwazana/0370AbuQasimAmidi.Muwazana.Sham19Y0026183-ara1.mARkdown) | `16ef295804` | 41 |
| الوساطة | [Shamela0000489](https://github.com/OpenITI/0400AH/blob/5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29/data/0392IbnCabdCazizJurjani/0392IbnCabdCazizJurjani.Wisata/0392IbnCabdCazizJurjani.Wisata.Shamela0000489-ara1) | `5bb6966d8d` | 1 |
| أبو الطيب المتنبي وما له وما عليه | no second edition in OpenITI | | |
