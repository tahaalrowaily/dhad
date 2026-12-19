// The contributors (prototype screens s-people and s-profile): node docs/redesign/live/community.mjs
// One page: the board by default, one person's page with ?u=<handle>. The data and behaviour are in p-community.js.
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/community.html', import.meta.url);
const sh = (h, aside) => `<div class="sh"><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;
const KINDS = [['', 'كل الأنواع'], ['meter', 'الوزن'], ['scan', 'الصفحات'], ['isnad', 'الأسانيد'], ['dictionary', 'المعاجم'], ['irab', 'الإعراب'], ['evidence', 'الشواهد'], ['gloss', 'الغريب']];

const body = `
<div class="wrap pg-people" id="people" hidden>
  <div class="path"><a href="/">ضاد</a><i>/</i><span>المساهمون</span></div>
  <div class="head"><div><h1>المساهمون</h1><p class="lede">كل من قُبل له عمل. النقاط للعمل المقبول وحده، ولا تُدفع مقابلها أموال. ودقة الفحص الخفي: كم وجد وكيله مما حُجب عنه عمداً ليُختبر به.</p></div>
    <div class="seg" role="group" aria-label="المدة" id="pp-when"><button type="button" data-m="0" aria-pressed="true">كل الوقت</button><button type="button" data-m="1" aria-pressed="false">هذا الشهر</button></div></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px" id="pp-kinds" role="group" aria-label="نوع العمل">${KINDS.map(([b, n]) => `<button type="button" class="chip" data-b="${b}" aria-pressed="${b ? 'false' : 'true'}">${n}</button>`).join('')}</div>
  <table class="board">
    <thead><tr><th></th><th>المساهم</th><th>المرتبة</th><th class="hide-s">الدرجة</th><th class="hide-s"><span class="sr-only">نسبته إلى الأول</span></th><th style="text-align:end" id="pp-col">النقاط</th><th class="hide-s" style="text-align:end" id="pp-spot">الفحص الخفي</th></tr></thead>
    <tbody id="board"><tr><td colspan="7"><p class="loading">جارٍ التحميل…</p></td></tr></tbody>
  </table>
  <p class="hint" id="pp-note" style="margin-top:10px"></p>

  <div class="two" style="margin-top:12px">
    <div id="latest">
      ${sh('آخر ما قُبل', '<span class="aside">من كل المساهمين</span>')}
      <div class="feed" id="feed"><p class="loading">جارٍ التحميل…</p></div>
      <p class="hint" style="margin-top:10px">العمل المتتابع من نوع واحد يُجمع في سطر، وكل شريط فيه عمل مقبول. اضغط السطر لتراها واحداً واحداً.</p>
      <button type="button" class="btn sm" id="more" style="margin-top:12px" hidden>اعرض المزيد</button>
    </div>
    <div>
      ${sh('شكر الشهر', '<span class="aside" id="pp-thanks-m"></span>')}
      <div class="feed" id="pp-thanks"><p class="loading">جارٍ التحميل…</p></div>
    </div>
  </div>

  ${sh('النقاط والمراتب')}
  <div class="two">
    <div>
      <p style="color:var(--ink-2)">النقاط للعمل المقبول وحده. والمرتبة ثمانٍ، في كل منها خمس خطوات: الخطوات بالنقاط، ودخول المرتبة يحتاج معها أياماً من العطاء، وأنواعاً من العمل، وموافقة الآخرين. وتُحسب الأيام جملةً لا متتابعة، فلا يُخسر شيء بالراحة.</p>
      <p class="hint" style="margin-top:12px">والدرجة غير المرتبة: «جديد» حتى خمسة أعمال مقبولة، ثم «مساهم». و«موثوق» لمن قُبل له عشرون عملاً فأكثر، ومرّ بعشرة فحوص خفية على الأقل ووجد ٩٠٪ منها. الدرجة تقول كم يُوثق بعمله، والمرتبة كم أعطى، وكلتاهما تُحسب من السجل وحده ولا يمنحها أحد.</p>
      <p class="hint" style="margin-top:12px">وانظر <a href="/quality.html">صفحة الجودة</a> لأرقام الفحص كلها، أو <a href="/contribute.html">ساهم بوكيلك</a>.</p>
    </div>
    <div class="ladder" id="ladder" aria-label="المراتب الثماني"></div>
  </div>
</div>

<div class="wrap pg-people" id="profile" hidden>
  <div class="path"><a href="/">ضاد</a><i>/</i><a href="/community.html">المساهمون</a><i>/</i><span id="pf-crumb"></span></div>
  <div class="prof">
    <span class="av" id="pf-av"></span>
    <div><h1 id="pf-name"></h1><div id="pf-dn" hidden></div><div class="sub" id="pf-sub"><span class="meta">جارٍ التحميل…</span></div></div>
    <a class="btn" id="pf-cert" href="/certificate.html">شهادة المساهمة</a>
  </div>
  <div id="pf-body"></div>
</div>

<div id="credit">البيانات كاملة في <a href="https://github.com/tahaalrowaily/dhad/tree/main/data">GitHub</a>.</div>`;
page(file, body, { scripts: '<script src="/tasks.js?v=7"></script>\n<script src="/p-community.js?v=1"></script>\n' });
console.log('community.html');
