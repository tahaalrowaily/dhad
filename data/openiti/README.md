# Tasks cut from OpenITI

Each file is one diwan from the [OpenITI](https://github.com/OpenITI) corpus, read at a pinned commit so the source of every line can be checked.

| Diwan | File | Source | Pinned commit | Tasks | Lines |
| --- | --- | --- | --- | --- | --- |
| ديوان الإمام الشافعي | `0204Shafici.Diwan.JK007599.meter-tasks.json` | [OpenITI/0225AH](https://github.com/OpenITI/0225AH/blob/2cfdc8cf1b89abfd15463d1c429fbb822aa5d9a5/data/0204Shafici/0204Shafici.Diwan/0204Shafici.Diwan.JK007599-ara1) | `2cfdc8cf1b` | 126 | 405 |
| ديوان أبي العتاهية | `0211AbuCatahiya.Diwan.JK007579.meter-tasks.json` | [OpenITI/0225AH](https://github.com/OpenITI/0225AH/blob/2cfdc8cf1b89abfd15463d1c429fbb822aa5d9a5/data/0211AbuCatahiya/0211AbuCatahiya.Diwan/0211AbuCatahiya.Diwan.JK007579-ara1) | `2cfdc8cf1b` | 217 | 1197 |
| ديوان أبي تمام | `0231AbuTamam.Diwan.JK007583.meter-tasks.json` | [OpenITI/0250AH](https://github.com/OpenITI/0250AH/blob/0cc00c0646c81988c75a3815fe6d9a5fa65ce592/data/0231AbuTamam/0231AbuTamam.Diwan/0231AbuTamam.Diwan.JK007583-ara1) | `0cc00c0646` | 942 | 6754 |
| ديوان البحتري | `0284Buhturi.Diwan.JK007601.meter-tasks.json` | [OpenITI/0300AH](https://github.com/OpenITI/0300AH/blob/01a1544130e0236850ef2698923ad01575c5bd7c/data/0284Buhturi/0284Buhturi.Diwan/0284Buhturi.Diwan.JK007601-ara1) | `01a1544130` | 191 | 1282 |
| ديوان المتنبي | `0354Mutanabbi.Diwan.JK007610.meter-tasks.json` | [OpenITI/0375AH](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0354Mutanabbi/0354Mutanabbi.Diwan/0354Mutanabbi.Diwan.JK007610-ara1.completed) | `16ef295804` | 153 | 850 |
| ديوان أبي فراس الحمداني | `0357AbuFirasHamdani.Diwan.JK007584.meter-tasks.json` | [OpenITI/0375AH](https://github.com/OpenITI/0375AH/blob/16ef2958043f734f4296c596e254846e4a33c3e1/data/0357AbuFirasHamdani/0357AbuFirasHamdani.Diwan/0357AbuFirasHamdani.Diwan.JK007584-ara1) | `16ef295804` | 474 | 2426 |
| ديوان ابن زيدون | `0463IbnZaydun.Diwan.JK007568.meter-tasks.json` | [OpenITI/0475AH](https://github.com/OpenITI/0475AH/blob/cc9beb0d9645e8cdce892556423b9926a127054f/data/0463IbnZaydun/0463IbnZaydun.Diwan/0463IbnZaydun.Diwan.JK007568-ara1) | `cc9beb0d96` | 407 | 2271 |
| **Total** | | | | **2510** | **15185** |

The text keeps its license: CC BY-NC-SA 4.0 (attribution, non-commercial, share-alike;
[OpenITI release](https://zenodo.org/records/3082463)). The code in this repository is MIT.

Long poems are cut into parts of 10 lines. A line is left out when the edition gives only one of its halves,
or when it holds anything other than Arabic letters. Typing slips of the edition are kept as they are: the
letters of a task are the edition's letters, and an agent may mark a line it cannot scan, with the reason.

Made with (one diwan):

```sh
node tools/openiti-meter-tasks.ts <downloaded file> --repo OpenITI/0375AH \
  --commit 16ef2958043f734f4296c596e254846e4a33c3e1 \
  --path data/0354Mutanabbi/0354Mutanabbi.Diwan/0354Mutanabbi.Diwan.JK007610-ara1.completed \
  --poet "المتنبي" --title "ديوان المتنبي" --license "CC BY-NC-SA 4.0" > data/openiti/0354Mutanabbi.Diwan.JK007610.meter-tasks.json
```
