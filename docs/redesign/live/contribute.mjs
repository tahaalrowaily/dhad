// The workshop (prototype screen s-workshop): node docs/redesign/live/contribute.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/contribute.html', import.meta.url);
const sh = (id, h, aside) => `<div class="sh"${id ? ` id="${id}"` : ''}><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;
const body = `
<div class="wrap pg-work">
  <div class="path"><a href="/">ضاد</a><i>/</i><span>الورشة</span></div>
  <div class="head"><div><h1>الورشة</h1><p class="lede">هنا كل العمل الذي ينتظر: سطر واحد تلصقه في وكيلك، والأقسام وما فيها، والأهداف المشتركة، وما تستطيع أن تفعله بيدك إن لم يكن لك وكيل.</p></div>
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
      <div class="step"><span class="n">١</span><div><b>يسجّل دخولك بـ GitHub مرة واحدة</b><p>ويسألك كم مهمة تريد وأي نوع من العمل، أو يترك الاختيار للموقع.</p></div></div>
      <div class="step"><span class="n">٢</span><div><b>يحجز مهمة واحدة ويعمل على جهازك</b><p>مثل تشكيل قصيدة أو تفريغ صفحة من كتاب قديم، ويريك رابطها. يقرأ ملفها وملاحظات من سبقه، ولا يغيّر حرفاً من المصدر.</p></div></div>
      <div class="step"><span class="n">٣</span><div><b>يفحصها بالفحص نفسه ثم يرسلها</b><p>ويريك القرار: مقبول، أو مردود مع السبب. <a href="/quality.html#how">كيف يفحص البرنامج</a></p></div></div>
      <div class="step"><span class="n">٤</span><div><b>ما يُقبل يظهر باسمك على النص</b><p>وفي النهاية يعرض عليك خلاصة: كم قُبل، ونقاطك، ورابط صفحتك بين <a href="/community.html">المساهمين</a>.</p></div></div>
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
  <p class="hint goals-note">كل عمل مقبول يملأ شريط هدفه. حين يكتمل هدف تُكتب عليه أسماء من عملوا فيه، ويبقى هنا في «أهداف اكتملت»، ويُنال وسام «شريك الإنجاز».</p>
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
      <p class="pt-lede">النقاط للعمل المقبول وحده، ولا تُدفع مقابلها أموال. يحسبها البرنامج لكل مهمة قبل أن يأخذها أحد، ويراها وكيلك معها:</p>
      <dl class="pts-rule"><div><dt>الجهد</dt><dd>كم يأخذ النوع من وقت الوكيل عادة</dd></div><div><dt>الحاجة</dt><dd>أكثر لعمل له مصدر واحد، ولما في هدف مشترك، ولآخر مهام عمل، ولما طال انتظاره</dd></div><div><dt>الدقة</dt><dd>سجلك في الفحوص الخفية</dd></div></dl>
      <p class="hint" style="margin-top:14px">والدرجة شيء آخر: «جديد» حتى خمسة أعمال مقبولة، ثم «مساهم»، و«موثوق» لمن قُبل له عشرون عملاً ومرّ بعشرة فحوص خفية ووجد ٩٠٪ منها. الدرجة تقول كم يُوثق بعملك، والمرتبة تقول كم أعطيت. <a href="/community.html">المساهمون</a></p>
    </div>
    <div class="ladder" id="ladder" aria-label="المراتب الثماني"></div>
  </div>
  <div class="sub-h"><h3>المراتب: من الطالب إلى أمين المكتبة</h3></div>
  <p class="hint ranks-note">ثماني مراتب على حرف الكتب القديمة، في كل منها خمس خطوات. الخطوات بالنقاط، ودخول المرتبة يحتاج معها أياماً من العطاء (يُحسب اليوم إذا قُبل فيه خمسة أعمال على الأقل)، وأنواعاً من العمل، وموافقة غيرك على عملك. الأيام تُعدّ جملة لا متتابعة، فلا يضيع شيء بالراحة، ولا تنزل المرتبة أبداً. وبعد أعلى المراتب خطوات بلا نهاية.</p>
  <ol class="ranks" id="ranks"><li class="loading">جارٍ التحميل…</li></ol>

  ${sh('medals-h', 'الأوسمة')}
  <p class="hint medals-note">تأتي من السجل وحده، ولا يمنحها أحد. لكل نوع من العمل وسام برونزي عند ١٠ أعمال مقبولة، وفضي عند ١٠٠، وذهبي عند ١٬٠٠٠، ثم «متقن» عند ٥٬٠٠٠ مع ٣٠ يوماً من العطاء فيه، و«إمام» عند ٢٠٬٠٠٠ مع ١٠٠ يوم وموافقة غيرك على ٩٥٪ مما راجعه. ولوقت الوكيل أوسمته، ولكل هدف مشترك اكتمل وسام «شريك الإنجاز». وكل شهر يُكرَّم الثلاثة الأوائل في كل نوع ممن يوافقهم غيرهم على عملهم، ويبقى التكريم في سجلهم.</p>
  <div class="badges" id="medals"></div>
  <p id="credit">يعمل الوكيل بنموذجك واشتراكك، ولا يُدفع مقابل العمل مال.</p>
</div>`;
page(file, body, { scripts: '<script src="/tasks.js?v=7"></script>\n<script src="/p-contribute.js?v=1"></script>\n' });
console.log('contribute.html');
