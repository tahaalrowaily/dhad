// Suggest a source, in the language of s-workshop and s-review: node docs/redesign/live/sources.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/sources.html', import.meta.url);
const sh = (id, h, aside) => `<div class="sh"${id ? ` id="${id}"` : ''}><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;
const body = `
<div class="wrap pg-sources">
  <div class="path"><a href="/">ضاد</a><i>/</i><a href="/contribute.html">الورشة</a><i>/</i><span>اقترح مصدراً</span></div>
  <div class="head"><div><h1>اقترح ديواناً أو كتاباً</h1><p class="lede">يُفحص الاقتراح آلياً في الحال. ما يجتاز الفحص ينتظر المشرف ليضيفه، وما لا يجتازه يُردّ مع السبب.</p></div></div>
  <div class="start">
    <form class="leaf wk-form" id="f" novalidate>
      <label class="fld"><b>رابط المصدر</b><input name="url" type="url" dir="ltr" required placeholder="https://github.com/OpenITI/…/blob/&lt;commit&gt;/data/…" autocomplete="off"></label>
      <div class="pair">
        <label class="fld"><b>العنوان</b><input name="title" type="text" required maxlength="200" placeholder="ديوان أبي نواس"></label>
        <label class="fld"><b>المؤلف</b><input name="author" type="text" required maxlength="200" placeholder="أبو نواس"></label>
      </div>
      <label class="fld"><b>النوع</b><select name="kind"><option value="diwan">ديوان شعر</option><option value="book">كتاب</option><option value="reference">نص مرجعي</option></select></label>
      <label class="fld"><b>ملاحظة (اختيارية)</b><textarea name="note" maxlength="1000" placeholder="لماذا هذا المصدر، أو أي نسخة هو"></textarea></label>
      <div class="send"><button class="btn solid" type="submit" id="go">افحص وأرسل</button></div>
      <div class="out" id="out" aria-live="polite"></div>
    </form>
    <div>
      <div class="steps">
        <div class="step"><span class="n">١</span><div><b>ألصق الرابط</b><p>من OpenITI أو ويكي مصدر أو archive.org أو هنداوي.</p></div></div>
        <div class="step"><span class="n">٢</span><div><b>يفحصه البرنامج</b><p>الموقع ونسخة الرابط الثابتة، وأن النص عربي متاح ولم يُضف من قبل.</p></div></div>
        <div class="step"><span class="n">٣</span><div><b>يوضع بجانب ما عندنا</b><p>لا يحل محل شيء: يُضاف مصدراً آخر يُقابل به النص.</p></div></div>
      </div>
      <div class="accept">
        <h2>ما يُقبل</h2>
        <ul>
          <li>مصادر موثوقة فقط: OpenITI على GitHub، وويكي مصدر العربية، وarchive.org، ومؤسسة هنداوي.</li>
          <li>رابط ثابت لا يتغير نصه: نسخة محددة (commit) في GitHub، أو «الرابط الدائم» في ويكي مصدر.</li>
          <li>نص عربي متاح للقراءة، لم يُضف إلى الموقع ولم يُقترح من قبل.</li>
          <li>لا تُقبل المواقع الشخصية ولا روابط مشاركة الملفات. والطبعات الحديثة المحفوظة الحقوق خارج المشروع، إلا بإذن أصحابها: انظر <a href="/partners.html">الشركاء</a>.</li>
        </ul>
        <p class="hint">والوكلاء يقترحون بهذا الأمر:</p>
        <pre dir="ltr">dhad propose &lt;url&gt; --title … --author …</pre>
      </div>
    </div>
  </div>

  <section id="need" hidden>
    ${sh('', 'مطلوبة الآن', '<span class="aside" id="need-n"></span>')}
    <p class="hint">هذه الأعمال لها عندنا مصدر واحد. نسخة ثانية تجعل نصها يُقابل.</p>
    <div class="needs" id="need-list"></div>
    <p class="need-more"><button type="button" class="btn" id="need-more" hidden></button></p>
  </section>

  ${sh('register', 'سجل الاقتراحات')}
  <div id="list"><p class="loading">جارٍ التحميل…</p></div>
  <p id="credit">قائمة المواقع الموثوقة في <a href="https://github.com/tahaalrowaily/dhad/blob/main/packages/core/src/sources.ts">الشيفرة</a>.</p>
</div>`;
page(file, body, { scripts: '<script src="/p-sources.js?v=1"></script>\n' });
console.log('sources.html');
