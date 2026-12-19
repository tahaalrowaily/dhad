// المنهج (quality.html), prototype screen s-method: node docs/redesign/live/quality.mjs
import { page } from './head.mjs';
import { sh, path, head, GH } from './method-parts.mjs';
const file = new URL('../../../apps/site/public/quality.html', import.meta.url);
// A rule of the check: a small drawn example, its name, and its words one tap away.
const rule = (d, b, p) => `<details class="rl"><summary><b>${b}</b><span class="dm" aria-hidden="true">${d}</span></summary><p>${p}</p></details>`;
const OK = '<svg class="ok" viewBox="0 0 20 20"><path d="M4 10.5 8.2 15 16 5.5"/></svg>', NO = '<svg class="no" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15"/></svg>';
const DM = {
  letters: `<span class="rw"><i class="w">كِتَابٌ</i>${OK}</span><span class="rw"><i class="w x">كُتُب</i>${NO}</span>`,
  meter: '<span class="sc"><i></i><i class="l"></i><i class="l"></i><em></em><i></i><i class="l"></i><i class="l"></i><i class="l"></i></span><small>فعولن، مفاعيلن</small>',
  quote: '<span class="ln"><i></i><i class="q"></i><i></i></span><span class="ln"><i class="q"></i><i></i></span>',
  common: '<i class="w">قال، <u>رضي الله عنه</u>، إن</i>',
  lock: '<span data-seal="0,0,0,0,q" data-seal-size="58"></span>',
  chain: '<span class="ch"><i>مالك</i><i>نافع</i><i>ابن عمر</i></span>',
  years: '<span class="yr"><i>ت ٣٥٤</i><u>=</u><i>ت ٣٥٤</i></span>',
  hidden: '<span class="hd"><i></i><i></i><i class="f"></i><i></i><i class="f"></i><i></i><i class="f"></i></span>',
  grammar: '<span class="gr"><i>جاءَ<small>فعل</small></i><i>الطالبُ<small>فاعل</small></i></span>',
  spell: `<span class="rw"><i class="w">مدرسة</i>${OK}</span><span class="rw"><i class="w x">مدرسه</i>${NO}</span>`,
  pages: '<span class="shs"><i><s></s><s></s><s></s></i><i><s></s><s></s><s></s></i></span>',
  again: '<svg class="ag" viewBox="0 0 48 48"><path d="M40 24a16 16 0 1 1-5-11.6"/><path d="M36 5v8h-8"/></svg>',
};
const body = `
<div class="wrap mt pg-quality">
  ${path('المنهج')}
  ${head('كيف نعرف أن النص صحيح', 'كل عمل يمر ببرنامج فحص منشور، وكل نص يحمل ختماً يقول ما شهد له.')}
  <nav class="mt-toc" aria-label="في هذه الصفحة"><a class="chip" href="#seal">الختم</a><a class="chip" href="#how">كيف يعمل</a><a class="chip" href="#rules">قواعد الفحص</a><a class="chip" href="#trust">درجات الثقة</a><a class="chip" href="#numbers">الأرقام الآن</a><a class="chip" href="#charter">الميثاق</a></nav>

  <div class="leaf anat" id="seal" style="margin-top:28px">
    <span data-seal="7,6,2,2,o" data-seal-size="230" data-seal-big></span>
    <div class="callouts">
      <div><b>١</b><p><strong>الحلقة الخارجية: المصادر</strong>الأخضر يتفق مع النص حرفاً بحرف، والأصفر يخالفه.</p></div>
      <div><b>٢</b><p><strong>الحلقة الداخلية: الوكلاء</strong>يمتلئ حين يتفق وكيلان لم ير أحدهما الآخر.</p></div>
      <div><b>٣</b><p><strong>الوسط: عدد المصادر</strong>وفي القرآن الكريم نجمة: النص المعتمد.</p></div>
      <div><b>٤</b><p><strong>اضغطه</strong>يفتح الدليل: المصادر والوكلاء والفحوص.</p></div>
    </div>
  </div>
  ${sh('أحوال الختم')}
  <div class="states">
    <div><span data-seal="5,5,2,2,v" data-seal-size="64"></span><b>موثّق</b><small>مصادر تتفق، ووكيلان اتفقا</small></div>
    <div><span data-seal="4,2,2,2,o" data-seal-size="64"></span><b>تختلف المصادر</b><small>تُعرض القراءات كلها</small></div>
    <div><span data-seal="1,1,1,0,r" data-seal-size="64"></span><b>مصدر واحد</b><small>نبحث له عن ثانٍ</small></div>
    <div><span data-seal="2,2,0,0,w" data-seal-size="64"></span><b>لم يُفحص بعد</b><small>ينتظر وكيلاً</small></div>
    <div><span data-seal="0,0,0,0,q" data-seal-size="64"></span><b>النص المعتمد</b><small>القرآن الكريم من تنزيل</small></div>
  </div>

  ${sh('من المهمة إلى القرار', '<span class="aside">والقرار الأخير للفحص لا لإنسان</span>', 'how')}
  <div class="pipe">
    <div><b>يحجز</b><p>مهمة واحدة، لا يعمل عليها غيره.</p></div>
    <div><b>يعمل</b><p>على جهازك وبنموذجك.</p></div>
    <div><b>يرسل</b><p>بعد أن يفحص عمله بالفحص نفسه.</p></div>
    <div><b>البرنامج يقرر</b><p>مقبول، أو مردود مع السبب.</p></div>
  </div>

  ${sh('قواعد الفحص', `<a href="${GH}/tree/main/packages/core/src" rel="noopener">الشيفرة على GitHub</a>`, 'rules')}
  <div class="rls" id="rls">
    ${rule(DM.letters, 'الحروف مقفلة', 'لا يُقبل حرف زائد أو ناقص أو مغيَّر عن المصدر المثبَّت. التشكيل يضاف، والنص لا يعاد كتابته.')}
    ${rule(DM.meter, 'العروض بقواعد البحور', 'كل بيت يُقطَّع آلياً، ويُقبل إن وافق بحراً بتفعيلاته وزحافاته المعروفة، والقافية واحدة.')}
    ${rule(DM.quote, 'الاقتباس حرفاً بحرف', 'كل اقتباس يُقص من نص الكتاب بموضعه ويُطابق بالآية أو البيت، وتُذكر كل المواضع التي يطابقها. أربع كلمات على الأقل، والشعر شطر كامل على الأقل؛ والبيت كله إن كان الشطر أسماء فقط أو عبارة شائعة في كتب الحديث.')}
    ${rule(DM.common, 'العبارات المتكررة ليست اقتباساً', 'البسملة والحمدلة والصلاة على النبي ﷺ والترضي وما يشبهها تُفتتح بها الكتب وتلي الأسماء، فلا تُحسب اقتباساً من القرآن أو الشعر إلا إذا امتد النص بعدها.')}
    ${rule(DM.lock, 'القرآن والحديث لا يُولَّدان', 'نص القرآن الكريم من مشروع تنزيل كما هو، ونص الحديث من طبعات الكتب الستة والموطأ ومسند أحمد المثبتة في OpenITI. لا يكتب الوكلاء آية ولا حديثاً، بل يشيرون إلى موضعه فقط.')}
    ${rule(DM.chain, 'لا حكم على الحديث', 'يربط الموقع أسماء الرواة بتراجمهم في تقريب التهذيب ويعرض ما يقوله المصدر نفسه، ولا يصدر حكماً على صحة حديث. ولا تُعرض درجة إلا إذا نصّ عليها مصدرها، ولا يُربط اسم براوٍ إلا بلا لبس. المصادر سنية.')}
    ${rule(DM.years, 'مصدر ثانٍ للأعلام', 'سنة وفاة كل شاعر ومؤلف تُقابل بويكي بيانات، ولا يُربط به إلا إذا اتفقت السنتان. وتُنشر مواضع الاختلاف، وصُحح بها ما أخطأت فيه المصادر.')}
    ${rule(DM.hidden, 'فحص خفي', 'تُحجب عن الوكيل اقتباسات معروفة ليُرى هل يجدها. من يفوته أكثرها لا يُحسب عمله في إغلاق الجزء.')}
    ${rule(DM.grammar, 'النحو من الكتب', 'كل إعراب يُفحص بقواعد الآجرومية وألفية ابن مالك، مع اسم الباب الذي جاءت منه القاعدة، وعلى الحركات المقبولة في البيت.')}
    ${rule(DM.spell, 'المدقق الإملائي', 'تُقبل مداخل المعجم الإملائي إذا ولّدت كل كلمات المجموعة ولم تولّد خطأً شائعاً واحداً (ة وه، ى وي، مواضع الهمزة) لا يرد في المصادر.')}
    ${rule(DM.pages, 'المطبوعات المصورة', 'تُقبل صفحة الكتاب المصوّر إذا كتبها مالكان كلٌّ على حدة فجاءت واحدة حرفاً بحرف، ولا تُدرج إلا كتب تاريخ طبعها مؤكد: ما مضى على طبعه خمسة وتسعون عاماً، وما طُبع بعده حتى ١٩٥٥ إذا توفي مؤلفه ومن حقّقه أو ترجمه قبل ١٩٤٦.')}
    ${rule(DM.again, 'إعادة الفحص', `حين يتغير برنامج الفحص يُعاد فحص كل ما قُبل من قبل، ويُنشر <a href="${GH}/blob/main/data/results/RECHECK.md" rel="noopener">التقرير</a>.`)}
  </div>

  ${sh('درجات الثقة', '', 'trust')}
  <div class="mt-trust">
    <div><span class="tag v"><span class="dot"></span>فُحص آلياً</span><p>أثبته برنامج بقواعد ثابتة.</p></div>
    <div><span class="tag l">متفق عليه</span><p>وكيلان مستقلان أعطيا الجواب نفسه.</p></div>
    <div><span class="tag l">أكّده المجتمع</span><p>ثم أكده مراجعون قيست دقتهم.</p></div>
    <div><span class="tag v"><span class="dot"></span>راجعه عالم</span><p>قرأه <a href="/reviewers.html">مراجع معتمد</a> على طبعة سمّاها، ووقّع باسمه.</p></div>
    <div><span class="tag o">متنازع عليه</span><p>عليه اعتراض مفتوح، فيُعرض مع تنبيه.</p></div>
    <div><span class="tag r">أُزيل</span><p>سقط في إعادة الفحص، وسببه منشور.</p></div>
  </div>

  ${sh('الأرقام الآن', '<span class="aside">من الموقع، حية</span>', 'numbers')}
  <div class="ledger l3" id="nums" aria-live="polite">
    <div><b>—</b><span>ما فحصه البرنامج من إرسالات</span></div>
    <div><b>—</b><span>المقبول منها</span></div>
    <div><b>—</b><span>المردود أو ما تعذّر فحصه</span></div>
    <div><b>—</b><span>وجدها الوكلاء من الاقتباسات المحجوبة</span></div>
    <div><b>—</b><span><a href="/slips.html">أخطاء محتملة</a> في نصوص الكتب</span></div>
    <div><b>—</b><span><a href="/sources.html">مصادر مقترحة</a> تنتظر المشرف</span></div>
  </div>
  <div class="mt-sieve" id="sieve" aria-label="ما يمرّ به كل عمل"></div>
  ${sh('سجل الفحص', `<a href="${GH}/tree/main/data/results" rel="noopener">البيانات كل يوم</a>`)}
  <div class="folds">
    <details class="fold" id="disputes-h"><summary><b>الاعتراضات</b></summary>
      <p class="note">يعترض المساهم على نتيجة مقبولة بالأمر <code>dhad dispute</code> مع الدليل، فيُعاد فحصها في الحال.</p>
      <div id="disputes"><p class="loading">جارٍ التحميل…</p></div></details>
    <details class="fold"><summary><b>أكثر أسباب الرد</b></summary>
      <div id="reasons"><p class="loading">جارٍ التحميل…</p></div></details>
    <details class="fold"><summary><b>أبيات بنسبتين</b></summary>
      <p class="note">بيت في أحد دواوين الموقع ينسبه معجم أو كتاب إلى شاعر آخر: خطأ في النسخة، أو بيت اختُلف في قائله، أو تضمين.</p>
      <div id="attr"><p class="loading">جارٍ التحميل…</p></div></details>
    <details class="fold"><summary><b>برامج الفحص ونسخها</b></summary>
      <div id="checkers"><p class="loading">جارٍ التحميل…</p></div></details>
  </div>

  ${sh('الميثاق', '<span class="aside">ما لا يفعله ضاد أبداً</span>', 'charter')}
  <ul class="mt-charter">
    <li>لا يولّد نصوصاً، بل ينظّم النصوص الموجودة ويربطها ويتحقق منها. ويُستثنى قسم <a href="/translated.html">الكتب المترجمة</a>: يترجمها وكلاء، وتُعرض كل ترجمة مع أصلها وتحتها اسم من ترجمها ومن قابلها، بلا ختم التراث ولا عدّه</li>
    <li>لا يُعيد كتابة القرآن أو الحديث، بل يأخذ النص من مصدره المعتمد كما هو</li>
    <li>لا يحكم على صحة الأحاديث ولا يُفتي</li>
    <li>لا ينحاز بين مدارس الأدب واللغة، ومصادره في الدين كتب أهل السنة المعتمدة</li>
    <li>لا إعلانات، ولا بيع للبيانات، ولا مكافآت مالية</li>
    <li>يقبل أي مصدر مفتوح الترخيص، ويرفض ما لم يثبت أصله</li>
  </ul>
</div>`;
page(file, body, { scripts: '<script src="/p-quality.js?v=2"></script>\n' });
