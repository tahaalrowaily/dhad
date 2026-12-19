// The reviewers, in the language of s-people / s-profile: node docs/redesign/live/reviewers.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/reviewers.html', import.meta.url);
const sh = (h, top) => `<div class="sh"${top ? ' style="margin-top:0"' : ''}><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span></div>`;
const AR = '١٢٣٤٥٦';
const RULES = [
  ['عمل منشور يُرى', 'له عمل منشور في مجاله يمكن أن يُرى: تحقيق أو كتاب أو بحث محكّم، أو تدريس في جامعة.'],
  ['يتقدم بنفسه', 'يتقدم من هذه الصفحة، ويذكر أين يُرى عمله. يتحقق القائم على الموقع من ذلك، ثم يعتمده أو يعتذر إليه.'],
  ['يوقّع باسمه', 'يُعطى المعتمد مفتاحاً يوقّع به، ويظهر اسمه وصفته مع كل مراجعة.'],
  ['يشهد ولا يغيّر', 'لا يغيّر المراجع النص: يشهد أن النص هنا يطابق طبعة أو مخطوطة سمّاها، أو يذكر لفظها حيث تخالف. ويبقى الخلاف ظاهراً بين المصادر.'],
  ['لا حكم ولا مقابل', 'لا حكم على حديث ولا فتوى، كما في <a href="https://github.com/tahaalrowaily/dhad/blob/main/CHARTER.md">الميثاق</a>. ولا مقابل مالي.'],
  ['مراجعاته باقية', 'مراجعاته كلها منشورة ولا تُحذف. ومن توقف بقيت مراجعاته بتاريخها.'],
];
const body = `
<div class="wrap pg-people pg-rev">
  <div class="path"><a href="/">ضاد</a><i>/</i><a href="/community.html">المساهمون</a><i>/</i><span>المراجعون</span></div>
  <div class="head"><div><h1>المراجعون</h1><p class="lede">في ضاد مقياسان للثقة: <a href="/sources.html">المصادر</a> التي يتفق نصها، وعمل الوكلاء الذي يفحصه البرنامج. والمقياس الثالث عالمٌ أو محقق معروف يقرأ النص على طبعة أو مخطوطة، ثم يوقّع باسمه. مراجعته نادرة وبطيئة، لكنها أقوى ما يطمئن إليه القارئ.</p></div></div>
  <div class="two">
    <div>
      ${sh('كيف يُختار المراجع', 1)}
      <div class="rules">${RULES.map(([b, p], i) => `<div class="rule"><span class="n">${AR[i]}</span><div><b>${b}</b><p>${p}</p></div></div>`).join('')}</div>
      ${sh('المراجعون المعتمدون')}
      <div class="feed rv-list" id="rv-list"><p class="loading">جارٍ التحميل…</p></div>
    </div>
    <div>
      <form class="leaf rv-form" id="rv-form" novalidate>
        <b>تقدّم مراجعاً</b>
        <label class="fld">اسمك<small>كما يظهر مع مراجعاتك.</small><input type="text" name="name" required autocomplete="name"></label>
        <label class="fld">صفتك<small>مثلاً: أستاذ الأدب العربي في جامعة كذا، أو محقق ديوان كذا.</small><input type="text" name="title" required></label>
        <label class="fld">مجالك<select name="field"><option value="poetry">الشعر</option><option value="hadith">الحديث</option><option value="language">اللغة والمعاجم</option></select></label>
        <label class="fld">أين يُرى عملك<small>كتب حققتها أو ألفتها، أبحاث، صفحتك في جامعتك.</small><textarea name="proof" required></textarea></label>
        <label class="fld">كيف نتواصل معك<small>بريد أو هاتف. لا يُنشر.</small><input type="text" name="contact" required autocomplete="email"></label>
        <div class="rv-send"><button class="btn solid" type="submit">أرسل الطلب</button><p class="rv-msg" id="rv-msg" role="status"></p></div>
      </form>
    </div>
  </div>
</div>
<div id="credit">البيانات كاملة في <a href="https://github.com/tahaalrowaily/dhad/tree/main/data/results">GitHub</a>.</div>`;
page(file, body, { scripts: '<script src="/p-reviewers.js?v=1"></script>\n' });
console.log('reviewers.html');
