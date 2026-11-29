# Wikidata as a second source

`authors.json`: every poet and author on the site with the Wikidata item that names the same person, taken only
when the death years agree (within 3 years; a Jahili poet before 640 CE). Made by `node tools/wikidata-authors.ts`;
Wikidata data is CC0. The catalog links each work to its author's item, so the same person connects across works.

Matched: 190 of 215.

## Where the two sources differ

A Wikidata person with the same name but another death year. Some are namesakes (another person); some are real
disagreements between the historical sources, and both years stay visible. Al-Barudi is corrected: he died in
1322 AH (1904 CE), not 1332 as OpenITI files him (data/openiti/corrections.json).

| Name on the site | Site (AH) | Wikidata | Wikidata (AH) |
| --- | --- | --- | --- |
| الجوهري | 393 | [عبد الرحمن بن إسحاق الجوهري](https://www.wikidata.org/wiki/Q141126510) | 320 |
| ابن رشيق القيرواني | 463 | [ابن رشيق القيرواني](https://www.wikidata.org/wiki/Q3147452) | 456 |
| ابن الخياط | 517 | [ابن الخياط](https://www.wikidata.org/wiki/Q28713068) | 513 |
| الميداني | 518 | [محمد بن محمد الميداني](https://www.wikidata.org/wiki/Q141127100) | 1033 |
| ابن بطوطة | 779 | [ابن بطوطة](https://www.wikidata.org/wiki/Q7331) | 769 |
| محسن أبو الحب | 1305 | [محسن ابو الحب](https://www.wikidata.org/wiki/Q129488096) | 1368 |
| محمود سامي البارودي | 1332 | [محمود سامي البارودي](https://www.wikidata.org/wiki/Q2528405) | 1321 |

## Not found on Wikidata (18)

شعراء هذيل، حاجب بن ذبيان، علقمة الفحل، عمرو بن كلثوم والحارث بن حلزة، عمرو بن مالك، الأحوص الأنصاري، ابن بشير الخارجي، شعراء المفضليات، شعراء الحماسة، ابن أبي حصينة، ابن الخياط الدمشقي، أبو الصلت الأندلسي، العماد الأصفهاني، ضياء الدين ابن الأثير، الحسن بن علي الهبل، كاظم الأزري، علي النبهاني، أبو مسلم البهلاني
