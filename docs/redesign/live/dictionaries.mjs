// The dictionaries (in the language of s-library, s-work and s-root's timeline): node docs/redesign/live/dictionaries.mjs
// With no ?d= the list; ?d=<id>&l=<letter> is one dictionary by its chapters; ?q= looks a word up in all of them.
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/dictionaries.html', import.meta.url);
const sh = (h, aside) => `<div class="sh"><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside || ''}</div>`;

const body = `
<div class="wrap pg-dicts">
  <div class="path" id="path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span>المعاجم</span></div>

  <div id="v-head">
    <div class="head"><div><h1>المعاجم</h1><p class="lede" id="lead">كل مادة تُعرض كما في المعجم، وتبحث في المعاجم كلها بكلمة واحدة.</p></div></div>
  </div>

  <!-- one dictionary -->
  <section id="v-work" hidden>
    <div class="work-head">
      <div><h1 id="w-title"></h1><p class="by" id="w-by"></p></div>
      <span id="w-seal"></span>
    </div>
    <div class="facts lib-facts" id="w-facts"></div>
  </section>

  <form class="libsearch lookup" id="lf" action="/dictionaries.html" role="search" autocomplete="off"><svg><use href="#i-search"/></svg><label class="sr-only" for="lq">ابحث عن كلمة في كل المعاجم</label><input id="lq" name="q" type="search" placeholder="ابحث عن كلمة في كل المعاجم، مثل: قلب" enterkeyhint="search"><button class="btn solid sm" type="submit">ابحث</button></form>
  <section class="leaf found" id="found" hidden aria-live="polite"></section>

  <section id="v-letters" hidden>
    <div class="anatomy">
      <div class="leaf">
        <h3>أبوابه <span>عدد المواد في كل باب</span></h3>
        <div class="rawi" id="letters" role="group" aria-label="الحروف"></div>
        <p class="hint" id="order" hidden style="margin-top:14px"></p>
      </div>
      <div class="leaf">
        <h3>نسخه <span>ما وجدناه منه</span></h3>
        <div class="editions" id="editions"></div>
      </div>
    </div>
    <div class="sh"><svg class="star"><use href="#star"/></svg><h2 id="l-name">المواد</h2><span class="line"></span><span class="aside" id="count" aria-live="polite"></span></div>
    <div class="types-key"><span><i class="sg s-open"></i>تنتظر وكيلاً</span><span><i class="sg s-wait"></i>قسّمها وكيل</span><span><i class="sg s-done"></i>تمّت باتفاق وكيلين</span></div>
    <div class="rootsgrid" id="roots"><p class="loading">جارٍ التحميل…</p></div>

    ${sh('كل ما عُمل على المعجم', '<span class="aside" id="wp-aside"></span>')}
    <div class="wprog" id="wprog"></div>
  </section>

  ${sh('المعاجم عبر القرون', '<span class="aside">كل معجم بسنة وفاة مؤلفه</span>')}
  <div class="leaf timeline"><div class="tl" id="tl"></div></div>
  <p class="hint" style="margin-top:10px">كلما كبرت الدائرة كثرت مواد المعجم. اضغط معجماً لتتصفح أبوابه.</p>

  <section id="v-list">
    ${sh('كل المعاجم', '<span class="aside" id="d-count"></span>')}
    <table class="thebt">
      <thead><tr><th style="width:56px"><span class="sr-only">الختم</span></th><th>المعجم</th><th class="hide-s">العصر</th><th class="hide-s">الحجم</th><th class="hide-s">العمل عليه</th></tr></thead>
      <tbody id="rows"><tr><td colspan="5"><p class="loading">جارٍ التحميل…</p></td></tr></tbody>
    </table>
    <p class="hint" style="margin-top:14px;max-width:80ch">يقسّم وكيلان كلٌّ على حدة كل مادة إلى أجزائها: الكلمة المشروحة، والمعنى، والصيغ، والشاهد، والمنقول عن العلماء. لا يُغيَّر حرف، ويُقبل ما اتفقا عليه.</p>
  </section>
  <p id="credit">نصوص المعاجم من OpenITI بترخيص CC BY-NC-SA 4.0.</p>
</div>`;
page(file, body, { scripts: '<script src="/p-libkit.js?v=1"></script>\n<script src="/p-dictionaries.js?v=1"></script>\n' });
console.log('dictionaries.html');
