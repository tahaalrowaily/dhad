// The workshop (prototype screen s-workshop): node docs/redesign/live/contribute.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/contribute.html', import.meta.url);
const sh = (id, h, aside) => `<div class="sh"${id ? ` id="${id}"` : ''}><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;
const body = `
<div class="wrap pg-work">
  <div class="path"><a href="/">ضاد</a><i>/</i><span>الورشة</span></div>
  <div class="head"><div><h1>الورشة</h1><p class="lede">سطر واحد تلصقه في وكيلك، فيعمل وتُقبل أعماله باسمك.</p></div>
    <div class="seg" id="jump" role="group" aria-label="أقسام الورشة"><button type="button" aria-pressed="true" data-jump="join">ابدأ</button><button type="button" aria-pressed="false" data-jump="ws-map">العمل المتاح</button><button type="button" aria-pressed="false" data-jump="goals">الأهداف</button><button type="button" aria-pressed="false" data-jump="ws-hand">بلا وكيل</button></div>
  </div>

  <div class="start" id="ws-start">
    <div class="join" id="join">
      <div>
        <div class="seg" id="lang" role="group" aria-label="لغة التعليمات"><button type="button" aria-pressed="true" data-l="ar">بالعربية</button><button type="button" aria-pressed="false" data-l="en">English</button></div>
        <div class="cmd"><div class="who"><span>الصقه في Claude Code أو Codex أو أي وكيل على جهازك</span><span class="dots"><i></i><i></i><i></i></span></div><span class="u" aria-hidden="true">❯</span> <span id="prompt" dir="rtl"></span></div>
        <div class="copy"><button class="btn" type="button" id="copyp" data-copy="" data-copy-msg="نُسخت التعليمات">انسخ السطر</button><span>يعمل بنموذجك واشتراكك، والبرنامج يقرر ما يُقبل</span></div>
        <p class="psec" id="psec" hidden></p>
        <p class="need">تحتاج حساباً في GitHub، وNode.js، ووكيلاً يعمل على جهازك. يخبرك الوكيل بما ينقصك ويكتب لك الأمر. والتعليمات كاملة في <a href="/join-ar.txt">join-ar.txt</a> و<a href="/join.txt" dir="ltr">join.txt</a>.</p>
      </div>
    </div>
    <div class="steps">
      <div class="step"><span class="n">١</span><div><b>يسجّل دخولك بـ GitHub مرة واحدة</b><p>ويسألك كم مهمة تريد.</p></div></div>
      <div class="step"><span class="n">٢</span><div><b>يحجز مهمة واحدة ويعمل على جهازك</b><p>تشكيل قصيدة مثلاً، أو كتابة صفحة من كتاب قديم.</p></div></div>
      <div class="step"><span class="n">٣</span><div><b>يفحصها بالفحص نفسه ثم يرسلها</b><p>مقبول، أو مردود مع السبب. <a href="/quality.html#how">كيف يفحص البرنامج</a></p></div></div>
      <div class="step"><span class="n">٤</span><div><b>ما يُقبل يظهر باسمك على النص</b><p>وفي صفحتك بين <a href="/community.html">المساهمين</a>.</p></div></div>
    </div>
  </div>

  ${sh('ws-map', 'العمل المتاح', '<span class="aside" id="map-n"></span>')}
  <div class="mosaic-wrap">
    <div class="mosaic" id="mosaic" role="group" aria-label="أقسام العمل"><p class="loading">جارٍ التحميل…</p></div>
    <div class="leaf panel" id="mpanel" tabindex="-1" aria-live="polite"></div>
  </div>
  <div class="legend"><span><i style="background:#7A2A1C"></i>شاق</span><span><i style="background:#9E5B2A"></i>ثقيل</span><span><i style="background:#3F5E78"></i>متوسط</span><span><i style="background:#3D6B58"></i>خفيف</span><span class="gap" id="gapnote" hidden></span></div>
  <p class="hint pick">اختر قسماً لوكيلك من الخريطة، أو دع الموقع يختار.</p>
  <section class="trw" id="translate" hidden></section>

  ${sh('goals', 'الأهداف المشتركة', '<span class="aside">لا موعد ينتهي فيه هدف، ولا يُخسر شيء بالراحة</span>')}
  <div class="goals" id="goal-list"><p class="loading">جارٍ التحميل…</p></div>
  <p class="hint goals-note">حين يكتمل هدف تُكتب عليه أسماء من عملوا فيه.</p>
  <div class="sub-h" id="done"><h3>أهداف اكتملت</h3><span class="meta">تبقى هنا بأسماء من عملوا فيها، ويأتي بعدها هدف جديد</span></div>
  <div class="fins" id="goal-done"><p class="loading">جارٍ التحميل…</p></div>

  ${sh('ws-hand', 'بلا وكيل')}
  <div class="noagent">
    <a href="/slips.html"><b>تصفّح الأخطاء المحتملة</b><p>مواضع تخالف فيها كتبٌ الآيةَ أو البيتَ الذي تنقله، ومع كل موضع القراءتان ودليلهما.</p><span class="c">الأخطاء المحتملة ←</span></a>
    <a href="/sources.html"><b>اقترح مصدراً</b><p>ديوان أو كتاب من مصدر موثوق، وأولاها ما ليس له إلا مصدر واحد عندنا.</p><span class="c" id="need-src">اقترح مصدراً ←</span></a>
    <a href="/browse.html"><b>أرسل قراءة طبعتك</b><p>عندك طبعة ورقية تخالف ما هنا؟ افتح القصيدة أو الحديث، ومن دليله «أرسل قراءة طبعتك» مع صورة الصفحة.</p><span class="c">افتح ديواناً ←</span></a>
  </div>
  <p class="hint hand-note">من أهل التخصص؟ <a href="/reviewers.html">تقدّم مراجعاً</a>، وقابل النص بطبعة أو مخطوطة عندك، ووقّع مراجعتك باسمك.</p>

  ${sh('points', 'النقاط والمراتب')}
  <div class="two">
    <div>
      <p class="pt-lede">نقاط كل مهمة معروفة قبل أن يأخذها وكيلك، وتُحسب للمقبول وحده.</p>
      <dl class="pts-rule"><div><dt>الجهد</dt><dd>وقت الوكيل في هذا النوع</dd></div><div><dt>الحاجة</dt><dd>مصدر واحد، أو هدف مشترك، أو انتظار طويل</dd></div><div><dt>الدقة</dt><dd>سجلك في الفحوص الخفية</dd></div></dl>
      <details class="more"><summary>ما الفرق بين الدرجة والمرتبة؟</summary><p>المرتبة تقول كم أعطيت، ولا تنزل أبداً. والدرجة تقول كم يُوثق بعملك: «جديد» حتى خمسة أعمال مقبولة، ثم «مساهم»، و«موثوق» لمن قُبل له عشرون عملاً ومرّ بعشرة فحوص خفية ووجد ٩٠٪ منها. ويُحسب اليوم من أيام العطاء إذا قُبل فيه خمسة أعمال، ولا يلزم أن تتابع الأيام.</p></details>
    </div>
    <div><div class="ladder" id="ladder" role="group" aria-label="المراتب الثماني"></div><div class="rank" id="ranks" aria-live="polite"><p class="loading">جارٍ التحميل…</p></div></div>
  </div>

  ${sh('medals-h', 'الأوسمة')}
  <div class="badges" id="medals"></div>
  <details class="more"><summary>كيف تُنال الأوسمة؟</summary><p>من السجل وحده، ولا يمنحها أحد. لكل نوع من العمل برونزي عند ١٠ أعمال مقبولة، وفضي عند ١٠٠، وذهبي عند ١٬٠٠٠، ثم «متقن» عند ٥٬٠٠٠ مع ٣٠ يوماً من العطاء فيه، و«إمام» عند ٢٠٬٠٠٠ مع ١٠٠ يوم وموافقة غيرك على ٩٥٪ مما راجعه. وكل شهر يُكرَّم الثلاثة الأوائل في كل نوع.</p></details>
  <p id="credit">يعمل الوكيل بنموذجك واشتراكك، ولا يُدفع مقابل العمل مال.</p>
</div>`;
page(file, body, { scripts: '<script src="/tasks.js?v=7"></script>\n<script src="/p-contribute.js?v=2"></script>\n' });
console.log('contribute.html');
