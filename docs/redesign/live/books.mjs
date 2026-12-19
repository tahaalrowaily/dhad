// The books (in the language of the prototype's s-work): node docs/redesign/live/books.mjs
// With no ?b= the map of quotations and the list of books; ?b=<id> is one book. Data and behaviour: p-books.js.
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/books.html', import.meta.url);
const sh = (h, aside) => `<div class="sh"><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;

const body = `
<div class="wrap pg-books">
  <div class="path" id="path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span>خريطة الاقتباسات</span></div>

  <!-- every book -->
  <section id="v-list" hidden>
    <div class="head"><div><h1>خريطة الاقتباسات</h1><p class="lede" id="l-lede">من يقتبس ماذا: ما في كتب التراث من آيات القرآن الكريم ومن أبيات الدواوين. كل اقتباس معلَّم مطابق لمصدره حرفاً بحرف؛ وجد البحث الآلي الحرفي منها، ويكمل الوكلاء ما فاته.</p></div></div>
    <div class="leaf flow" id="flow"><p class="loading">جارٍ التحميل…</p></div>

    ${sh('كل الكتب', '<span class="aside" id="l-count" aria-live="polite"></span>')}
    <div class="libbar">
      <label class="libsearch"><svg><use href="#i-search"/></svg><span class="sr-only">ابحث في الكتب</span><input id="f" type="search" placeholder="ابحث بعنوان أو مؤلف" autocomplete="off" enterkeyhint="search"></label>
      <div class="seg" id="l-sort" role="group" aria-label="الترتيب"><button type="button" data-own data-v="time" aria-pressed="true">بالزمن</button><button type="button" data-own data-v="cites" aria-pressed="false">الأكثر اقتباساً</button><button type="button" data-own data-v="name" aria-pressed="false">بالاسم</button><button type="button" data-own data-v="size" aria-pressed="false">بالحجم</button></div>
      <div class="types-key"><span><i class="q"></i>آيات</span><span><i class="p"></i>أبيات</span></div>
    </div>
    <table class="thebt">
      <thead><tr><th>الكتاب</th><th class="cite">ما يقتبسه</th><th class="hide-s">الحجم</th><th class="hide-s">العمل عليه</th></tr></thead>
      <tbody id="l-rows"><tr><td colspan="4"><p class="loading">جارٍ التحميل…</p></td></tr></tbody>
    </table>
    <div id="l-more"></div>
  </section>

  <!-- one book -->
  <section id="v-work" hidden>
    <p class="loading" id="w-load">جارٍ التحميل…</p>
    <div id="w-body" hidden>
      <div class="work-head">
        <div><h1 id="w-title"></h1><p class="by" id="w-by"></p></div>
        <span id="w-seal"></span>
      </div>
      <div class="facts lib-facts" id="w-facts"></div>
      <div class="anatomy">
        <div class="leaf">
          <h3>ما يقتبسه <span>من المصحف والدواوين</span></h3>
          <div class="split" id="split"></div>
          <div class="mkeys" id="split-key"></div>
          <h3 style="margin-top:26px">أين الاقتباسات <span>كل عمود جزء من الكتاب</span></h3>
          <div class="sky" id="sky" role="group" aria-label="اقتباسات كل جزء"></div>
        </div>
        <div class="leaf">
          <h3>نسخه <span>ما وجدناه منه</span></h3>
          <div class="editions" id="editions"></div>
          <p class="hint" style="margin-top:12px" id="ed-hint"></p>
        </div>
      </div>

      ${sh('الأجزاء', '<span class="aside">بترتيب النسخة</span>')}
      <div class="ptools">
        <label class="jump">اذهب إلى الجزء <input id="j" type="text" inputmode="numeric" autocomplete="off"></label>
        <div class="types-key"><span><i class="sg s-open"></i>ينتظر وكيلاً</span><span><i class="sg s-wait"></i>عمل عليه وكيل</span><span><i class="sg s-done"></i>تمّ باتفاق وكيلين</span></div>
        <span class="meta">الرقم الصغير عدد الاقتباسات المعلَّمة</span>
      </div>
      <div class="partsgrid" id="parts"></div>

      ${sh('كل ما عُمل على الكتاب', '<span class="aside" id="wp-aside"></span>')}
      <div class="wprog" id="wprog"></div>
    </div>
  </section>
  <p id="credit">نصوص الكتب من OpenITI بترخيص CC BY-NC-SA 4.0.</p>
</div>`;
page(file, body, { scripts: '<script src="/p-libkit.js?v=1"></script>\n<script src="/p-books.js?v=1"></script>\n' });
console.log('books.html');
