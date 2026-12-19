// The diwans (prototype screen s-work): node docs/redesign/live/browse.mjs
// ?c=<collection> is one diwan's page; with no ?c= the page lists the diwans. Data and behaviour: p-browse.js.
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/browse.html', import.meta.url);
const sh = (h, aside, id) => `<div class="sh"${id ? ` id="${id}"` : ''}><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;

const body = `
<div class="wrap pg-browse">
  <div class="path" id="path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span>الدواوين</span></div>

  <!-- every diwan -->
  <section id="v-list" hidden>
    <div class="head"><div><h1>الدواوين</h1><p class="lede" id="l-lede">دواوين الشعر العربي من الجاهلية إلى عصر النهضة، كل قصيدة فيها كما في مصدرها.</p></div></div>
    <div class="libbar">
      <label class="libsearch"><svg><use href="#i-search"/></svg><span class="sr-only">ابحث عن شاعر</span><input id="sf" type="search" placeholder="ابحث عن شاعر أو ديوان" autocomplete="off" enterkeyhint="search"></label>
      <div class="seg" id="l-sort" role="group" aria-label="الترتيب"><button type="button" data-own data-v="time" aria-pressed="true">بالزمن</button><button type="button" data-own data-v="name" aria-pressed="false">بالاسم</button><button type="button" data-own data-v="size" aria-pressed="false">بالحجم</button><button type="button" data-own data-v="done" aria-pressed="false">بالتقدم</button></div>
      <span class="meta" id="l-count"></span>
    </div>
    <table class="thebt">
      <thead><tr><th style="width:56px"><span class="sr-only">الختم</span></th><th>الديوان</th><th class="hide-s">العصر</th><th class="hide-s">الحجم</th><th class="hide-s">العمل عليه</th></tr></thead>
      <tbody id="l-rows"><tr><td colspan="5"><p class="loading">جارٍ التحميل…</p></td></tr></tbody>
    </table>
  </section>

  <!-- one diwan -->
  <section id="v-work" hidden>
    <div class="work-head">
      <div>
        <h1 id="w-title">الديوان</h1>
        <p class="by" id="w-by"></p>
        <p class="w-tags" id="w-tags"></p>
      </div>
      <span id="w-seal"></span>
    </div>
    <div class="facts lib-facts" id="w-facts"></div>

    <div class="anatomy">
      <div class="leaf">
        <h3>بحوره <span>اضغط بحراً لترى قصائده</span></h3>
        <div class="meters" id="meters"></div>
        <div class="mkeys" id="mkeys"></div>
        <h3 style="margin-top:26px">على حرف الروي <span>عدد القصائد</span></h3>
        <div class="rawi" id="rawi" role="group" aria-label="حروف الروي"></div>
      </div>
      <div class="leaf">
        <h3>نسخه <span id="ed-n"></span></h3>
        <div class="editions" id="editions"></div>
        <p class="hint" style="margin-top:12px" id="ed-hint">يُعرض الخلاف بين النسخ في كل قصيدة حين يضع الوكلاء النسخ في مكانها.</p>
      </div>
    </div>

    ${sh('القصائد', '<span class="aside">بترتيب الطبعة</span>', 'poems-h')}
    <div class="ptools">
      <label class="libsearch"><svg><use href="#i-search"/></svg><span class="sr-only">ابحث في مطالع القصائد</span><input id="q" type="search" placeholder="ابحث في مطالع القصائد" autocomplete="off"></label>
      <div class="seg" id="sw" role="group" aria-label="الحالة"><button type="button" data-own data-s="all" aria-pressed="true">الكل</button><button type="button" data-own data-s="done" aria-pressed="false">مشكولة</button><button type="button" data-own data-s="open" aria-pressed="false">تنتظر وكيلاً</button></div>
      <span class="meta" id="p-count" aria-live="polite"></span>
    </div>
    <p class="pfilter" id="pfilter" hidden></p>
    <div class="poems" id="poems"><p class="loading">جارٍ تحميل الفهرس…</p></div>
    <p class="hint" style="margin-top:12px">القصيدة المشكولة تُعرض مشكولة ومقطّعة بعد أن يقبلها البرنامج، والباقية تنتظر وكيلاً.</p>

    ${sh('كل ما عُمل على الديوان', '<span class="aside" id="wp-aside"></span>')}
    <div class="wprog" id="wprog"></div>
    <div class="goal" id="goal" style="border-top:1px solid var(--rule);margin-top:30px"></div>
  </section>
  <p id="credit">نصوص الدواوين من OpenITI بترخيص CC BY-NC-SA 4.0.</p>
</div>`;
page(file, body, { scripts: '<script src="/p-libkit.js?v=1"></script>\n<script src="/p-browse.js?v=1"></script>\n' });
console.log('browse.html');
