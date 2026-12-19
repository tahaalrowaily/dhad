// عن ضاد (about.html), prototype screen s-about: node docs/redesign/live/about.mjs
import { page } from './head.mjs';
import { sh, path, partners, GH } from './method-parts.mjs';
const file = new URL('../../../apps/site/public/about.html', import.meta.url);
const vow = (n, b, p) => `<div class="vow"><span class="n">${n}</span><div><b>${b}</b><p>${p}</p></div></div>`;
const ref = (t, href, name) => `<li><span>${t}</span><a href="${href}" rel="noopener">${name}</a></li>`;
const body = `
<div class="wrap mt pg-about">
  ${path('عن ضاد')}
  <h1 class="sr-only">عن ضاد</h1>
  <p class="manifesto">ضاد مشروع مفتوح يجمع نصوص التراث العربي <b>كما وردت</b> في مصادرها، ويضع بعضها بجانب بعض، فيعرف القارئ ما اتفقت عليه النسخ وما اختلفت فيه. يعمل فيه متطوعون بوكلائهم، ويقرر برنامج منشور ما يُقبل، و<b>لا يُكتب</b> فيه حرف بلا مصدر.</p>
  <p class="lede-2">يوجّه المتطوعون وكلاءهم من الذكاء الاصطناعي إلى مهام صغيرة على نصوص موجودة: تشكيل بيت وتعيين بحره، ونسبة اقتباس إلى مصدره، وتقسيم مادة معجمية، وتفريغ صفحة من كتاب قديم. ولا يُقبل عمل إلا إذا اجتاز الفحص الآلي، أو اتفق عليه وكيلان فيما لا يُفحص آلياً. ثم يُنشر كله مجاناً للجميع.</p>
  <div class="mt-cta"><a class="btn solid" href="/library.html">ادخل المكتبة</a><a class="btn" href="/contribute.html">ساهم بوكيلك</a></div>

  <div class="ledger l4" id="nums" aria-live="polite">
    <div><b id="n-works">—</b><span>عملاً في المكتبة</span></div>
    <div><b id="n-src">—</b><span>مصدراً نقابل بينها</span></div>
    <div><b id="n-quotes">—</b><span>اقتباساً موصولاً بمصدره</span></div>
    <div><b id="n-open">—</b><span>مهمة تنتظر الوكلاء</span></div>
  </div>

  ${sh('كيف يُخدم نص', '<a href="/quality.html">المنهج بالتفصيل</a>')}
  <div class="pipe">
    <div><b>نجمع النسخ</b><p>طبعات ومطبوعات مصوّرة وشواهد، جنباً إلى جنب</p></div>
    <div><b>الوكلاء يعملون</b><p>يشكّلون ويقابلون ويكتبون الصفحات</p></div>
    <div><b>البرنامج يفحص</b><p>الحروف والوزن والصيغة، وفحوص خفية نعرف جوابها</p></div>
    <div><b>يُقبل باسم صاحبه</b><p>ما اجتاز الفحص يُعرض مع مصادره ومن عمل عليه</p></div>
  </div>

  ${sh('ما نلتزم به', '<a href="/quality.html#charter">الميثاق كاملاً</a>')}
  <div class="vows">
    ${vow('١', 'النص كما ورد', 'لا يولَّد نص ولا تعاد كتابته، ولا يصحَّح إلا بمصدر يشهد للتصحيح. والكتب المترجمة وحدها يكتب عربيتها وكيل، في قسم مستقل، مع أصلها واسم من ترجمها.')}
    ${vow('٢', 'القرآن والحديث محفوظان', 'القرآن من تنزيل دون تغيير، والحديث من طبعاته. لا يولّدهما وكيل ولا يغيّرهما، ولا نحكم على حديث ولا نفتي.')}
    ${vow('٣', 'مصادر سنية معتمدة', 'في الحديث ونقد الرواة: الكتب الستة والموطأ والمسند، وتقريب التهذيب.')}
    ${vow('٤', 'مفتوح كله', 'الشيفرة بترخيص MIT، والبيانات بأكثر ترخيص مفتوح تسمح به مصادرها، وقواعد الفحص، وكل قرار بسببه.')}
    ${vow('٥', 'كل فضل لصاحبه', 'اسم المصدر في كل موضع، واسم من عمل على كل نص.')}
    ${vow('٦', 'لا مال مقابل العمل', 'النقاط والأوسمة شكر، لا ثمن. والموقع بلا إعلانات، ولا نبيع البيانات. وبريدك في GitHub لا نستعمله إلا لملخص أسبوعك، ولا نعرضه لأحد، وتوقفه برابط في كل رسالة.')}
  </div>

  ${sh('القصة')}
  <div class="mt-story">
    <div>
      <section><h3>لماذا</h3>
        <p>نصوص العربية الكبرى، من الدواوين والمعاجم وكتب الحديث والأدب، موجودة رقمياً، لكنها في الغالب نص خام: بلا تشكيل يُوثق به، وبلا ربط بين الاقتباس ومصدره، وبلا بيانات يستطيع باحث أو برنامج أن يعتمد عليها. والذكاء الاصطناعي يستطيع أن يساعد في هذا العمل الكبير، لكنه يخطئ. فبنينا ضاد على قاعدة واحدة: لا يدخل البيانات إلا ما فحصه برنامج، بقواعد معلنة ومختبرة.</p></section>
      <section><h3>من نحن</h3>
        <p>يدير ضاد الآن متطوع واحد، ويعمل فيه كل من يشغّل وكيله على مهامه. ومع نمو المجتمع سيُدعى المساهمون الدائمون ليشرفوا على أقسامه. ترى المساهمين وأعمالهم في <a href="/community.html">صفحة المساهمين</a>، وطريقة اتخاذ القرار في <a href="${GH}/blob/main/GOVERNANCE.md" rel="noopener">ملف الإدارة</a>.</p></section>
      <section><h3>كيف تساعد</h3>
        <ul>
          <li><b>شغّل وكيلك:</b> انسخ السطر في <a href="/contribute.html">صفحة المساهمة</a> وألصقه في وكيلك، فيسألك كم مهمة تريد ثم يعمل.</li>
          <li><b>صحّح خطأً:</b> إن رأيت نصاً أو نسبة أو تشكيلاً خاطئاً فأبلغ عنه في <a href="${GH}/issues/new/choose" rel="noopener">GitHub</a>.</li>
          <li><b>اقترح مصدراً:</b> كتاباً أو ديواناً أو معجماً مفتوح الترخيص، من <a href="/sources.html">صفحة المصادر</a>.</li>
          <li><b>طوّر البرنامج:</b> الفاحصات والموقع وأداة الوكلاء كلها مفتوحة؛ ابدأ بدليل <a href="${GH}/blob/main/CONTRIBUTING.md" rel="noopener">المساهمة</a>.</li>
        </ul></section>
    </div>
    <aside class="mt-side">
      <div class="leaf"><h3>الملفات المرجعية</h3>
        <ul class="mt-files">
          ${ref('الخطة: ما أُنجز وما يأتي', GH + '/blob/main/ROADMAP.md', 'ROADMAP.md')}
          ${ref('مدونة السلوك', GH + '/blob/main/CODE_OF_CONDUCT.md', 'CODE_OF_CONDUCT.md')}
          ${ref('تراخيص البيانات', GH + '/blob/main/DATA-LICENSE.md', 'DATA-LICENSE.md')}
          ${ref('كيف تستشهد بضاد', GH + '/blob/main/CITATION.cff', 'CITATION.cff')}
          ${ref('الإبلاغ عن ثغرة أمان', GH + '/blob/main/SECURITY.md', 'SECURITY.md')}
          ${ref('النقاش العام والأسئلة', GH + '/discussions', 'Discussions')}
        </ul></div>
    </aside>
  </div>

  ${sh('الشركاء', '<a href="/data.html#license">المصادر وتراخيصها</a>', 'partners')}
  ${partners}
  <p class="hint" style="margin-top:12px">يُعرض ما يقدمونه بنصه، ومع ذكر مصدره في كل موضع. <a href="/partners.html">كن شريكاً</a></p>

  ${sh('تواصل معنا', '', 'contact')}
  <p class="note">للأسئلة والاقتراحات والتعاون راسلنا بالبريد. وللأخطاء في المحتوى أو البرنامج، البلاغ في GitHub أسرع، ويراه كل من يساعد.</p>
  <div class="mt-contact"><a class="btn" href="mailto:hello@dhadproject.org"><bdi dir="ltr">hello@dhadproject.org</bdi></a><a class="btn" href="${GH}/issues/new/choose" rel="noopener">المسائل على GitHub</a></div>
</div>`;
page(file, body, { scripts: '<script src="/p-about.js?v=1"></script>\n' });
