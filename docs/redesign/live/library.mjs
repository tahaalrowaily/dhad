// The library (prototype screen s-library): node docs/redesign/live/library.mjs
// Its shelves are the type chips, the ages the century map, the works the table. Data and behaviour: p-library.js.
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/library.html', import.meta.url);
const sh = (h, aside) => `<div class="sh"><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;
const door = (href, name, desc, sample) => `<a class="door-row" href="${href}"><span class="dn">${name}</span><span class="dc">${desc}</span><svg class="arr" width="18" height="18"><use href="#i-arrow"/></svg><span class="ds">${sample}</span></a>`;

const body = `
<div class="wrap pg-library">
  <div class="path"><a href="/">ضاد</a><i>/</i><span>المكتبة</span></div>
  <div class="head"><div><h1>المكتبة</h1><p class="lede" id="total">نصوص التراث كما هي في مصادرها، وما أنجزه الوكلاء عليها وتحقق منه البرنامج. اضغط قرناً ليظهر ما كُتب فيه.</p></div></div>
  <div class="libbar">
    <label class="libsearch"><svg><use href="#i-search"/></svg><span class="sr-only">ابحث في المكتبة</span><input id="q" type="search" placeholder="ابحث بعنوان أو مؤلف" autocomplete="off" enterkeyhint="search"><kbd>/</kbd></label>
    <div id="typechips" class="typechips" role="group" aria-label="الرفوف"></div>
  </div>
  <p class="also" id="also" aria-live="polite"></p>

  <div class="leaf centuries" id="centuries">
    <div class="top-row"><b>خريطة القرون <span class="meta" id="cent-sel">كل القرون</span></b><div class="types-key" id="types-key"></div></div>
    <div class="cgrid" id="cgrid" role="group" aria-label="القرون الهجرية"></div>
    <div class="caxis" id="caxis" aria-hidden="true"></div>
    <div class="eras" id="eras" role="group" aria-label="العصر"></div>
  </div>

  <div class="leaf quran-pin" id="mushaf" hidden>
    <a href="/quran.html" aria-label="القرآن الكريم، النص المعتمد" data-no-drawer><span data-seal="0,0,0,0,q" data-seal-size="56"></span></a>
    <div><h3><a href="/quran.html">القرآن الكريم</a></h3><p>النص المعتمد من تنزيل، حرفاً بحرف. لا يعمل وكيل على حرف منه. بجانبه تفسير «المختصر» والإعراب كلمة كلمة.</p>
      <div class="sbars" id="sbars" aria-label="السور بطولها"></div>
      <p class="meta"><span>١١٤ سورة</span>، <span id="mushaf-v">٦٬٢٣٦ آية</span>. كل خط سورة، من الفاتحة إلى الناس.</p></div>
    <a class="btn" href="/quran.html">افتح المصحف</a>
  </div>

  <div class="leaf srcbox" id="srcs" hidden>
    <div class="top-row"><b id="srcs-h">كم مصدراً لكل عمل</b><span class="meta">ما وجدناه من نسخ ومطبوعات، قبل فحصه. اضغط جزءاً لترى أعماله.</span></div>
    <div class="sbar" id="sbar" role="group" aria-labelledby="srcs-h"></div>
    <div class="types-key"><span><i class="s1"></i>مصدر واحد</span><span><i class="s2"></i>مصدران</span><span><i class="s3"></i>ثلاثة</span><span><i class="s4"></i>أربعة فأكثر</span></div>
    <div class="lone" id="lone"></div>
  </div>

  <div class="genres" id="genres" role="group" aria-label="الباب" hidden></div>
  <div class="toolbar">
    <div class="seg" id="sorts" role="group" aria-label="الترتيب"></div>
    <div class="seg" id="views" role="group" aria-label="العرض" hidden><button type="button" data-own data-view="shelf" aria-pressed="true">حسب الرف</button><button type="button" data-own data-view="cards" aria-pressed="false">حسب العصر</button></div>
    <span class="meta" id="lib-count" aria-live="polite"></span>
  </div>
  <table class="thebt">
    <thead><tr><th style="width:56px"><span class="sr-only">الختم</span></th><th>العمل</th><th class="hide-s">النوع</th><th class="hide-s">الحجم</th><th class="hide-s">العمل عليه</th></tr></thead>
    <tbody id="lib-rows"><tr><td colspan="5"><p class="loading">جارٍ التحميل…</p></td></tr></tbody>
  </table>
  <div id="list-more"></div>
  <div id="prints"></div>

  ${sh('أبواب أخرى')}
  <div class="doors">
    ${door('/indexes.html', 'الفهارس', 'كل نوع بترتيب كتبه', 'السور، وكتب الحديث، وأبواب المعاجم، وطبقات الرواة')}
    ${door('/slips.html', 'أخطاء محتملة', 'مع الدليل', 'مواضع يخالف فيها نصُّ كتابٍ مصدرَه أو نسخةً أخرى منه')}
    ${door('/text.html?s=oss', 'إصلاحات عربية', 'في برامج مفتوحة المصدر', 'مشكلات العربية والكتابة من اليمين')}
    ${door('/programs.html', 'برامج التشكيل', 'تُقاس على أبيات لم ترها', 'برامج تضع الحركات على الشعر')}
    ${door('/sources.html', 'اقترح مصدراً', 'من مصدر موثوق بنسخة ثابتة', 'ديوان أو كتاب ليس في المكتبة بعد')}
  </div>
  <p id="credit">الفهرس في <span class="mono">data/catalog.json</span> على <a href="https://github.com/tahaalrowaily/dhad" rel="noopener">GitHub</a>.</p>
</div>`;
page(file, body, { scripts: '<script src="/p-libkit.js?v=1"></script>\n<script src="/p-library.js?v=1"></script>\n' });
console.log('library.html');
