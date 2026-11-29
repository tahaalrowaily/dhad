# Grammar as code

`packages/core/src/grammar.ts` writes the rules of **الآجرومية** (Ibn Ajurrum, d. 723 AH) as tables: the
cases and the signs each may show (باب معرفة علامات الإعراب), the roles and their cases (المرفوعات،
المنصوبات، المخفوضات، التوابع), and the particle lists (حروف الخفض، النواصب، الجوازم، إن وأخواتها، كان وأخواتها).
Each role names the chapter it comes from. The parsing checker (irab-0.1.0) holds every submitted
parse to these tables and to the poem's proven vowelling.

Read from these texts (OpenITI, CC BY-NC-SA 4.0), each pinned:

| Book | Repository | Commit | Path |
| --- | --- | --- | --- |
| الآجرومية، ابن آجروم | OpenITI/0725AH | `056df249d6` | data/0723IbnAjrum/0723IbnAjrum.Ajrumiyya/0723IbnAjrum.Ajrumiyya.Shamela0011371-ara1 |
| الألفية، ابن مالك | OpenITI/0675AH | `36a31aa05a` | data/0672IbnMalik/0672IbnMalik.Alfiyya/0672IbnMalik.Alfiyya.Shamela0008522-ara1 |
| شرح ابن عقيل على الألفية | OpenITI/0775AH | `61b0c78916` | data/0769IbnCaqilBahaDinMisri/0769IbnCaqilBahaDinMisri.SharhCalaAlfiyya/0769IbnCaqilBahaDinMisri.SharhCalaAlfiyya.JK001328-ara1 |

The first version follows al-Ajurrumiyya only, plus two allowances every grammar states: a present verb
مجزوم in answer to a command (جواب الطلب: «قفا نبكِ»), and a built noun (pronoun, demonstrative, relative)
standing in any role with its place (محل). The Alfiyya and Ibn Aqil are for the next rules: الممنوع من
الصرف by its causes, the five nouns' conditions, the exceptions of الاستثناء. A grammarian's review is
welcome, as for the meter table.

## Second version (irab-0.2.0): from the Alfiyya

The Alfiyya of Ibn Malik, read with Ibn Aqil's commentary (both pinned above), adds the chapters al-Ajurrumiyya
does not have. Each new role names its chapter («الألفية: …»):

- ما ولا ولات وإن المشبهات بليس: the particle (حرف مشبه بليس), اسم ما مرفوع, خبر ما منصوب.
- لا التي لنفي الجنس: خبر لا مرفوع (اسم لا was already there).
- أفعال المقاربة: فعل مقاربة (كاد وأخواتها, by root: كاد كرب أوشك عسى حرى اخلولق شرع أنشأ طفق أخذ جعل علق هبّ قام) and
  اسم كاد مرفوع; its predicate is the present verb that follows, parsed as a verb.
- أعلم وأرى: مفعول ثالث منصوب.
- نعم وبئس وما جرى مجراهما: فعل مدح أو ذم (نعم، بئس، ساء، حبذا) with its فاعل, and المخصوص بالمدح أو الذم مرفوع.
- أسماء الأفعال: اسم فعل, built, which may take a فاعل and a مفعول به.
- التحذير والإغراء: a noun منصوب by a verb left unsaid.
- الندبة: مندوب, with وا among the calling particles.
- حروف الجر: كي، خلا، عدا، حاشا as prepositions.

Not yet: a participle or a masdar acting as a verb (إعمال اسم الفاعل والمصدر), which needs the parse to say which
noun is acting; Qatr al-Nada and Shudhur al-Dhahab come after. These tables wait for a grammarian's review.
