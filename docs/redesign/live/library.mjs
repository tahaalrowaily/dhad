// The library: node docs/redesign/live/library.mjs
// Two steps, one thing at a time. The front is nine halls, each a shelf of its own books, and the centuries. A hall
// (or a search, a century) is its shelves, its centuries and its works. The halls come from data/halls.json
// (tools/halls.ts), the works from data/catalog.json. Behaviour: p-library.js.
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/library.html', import.meta.url);
const tile = '<span class="hall ghost" aria-hidden="true"><span class="hn">&nbsp;</span><span class="shelfrow"></span></span>';
const body = `
<div class="wrap pg-library" data-v="front">
  <nav class="path" aria-label="المسار"><a href="/">ضاد</a><i>/</i><span id="crumb"><span>المكتبة</span></span></nav>
  <div class="lib-top">
    <h1 id="lib-h">المكتبة</h1>
    <label class="libsearch"><svg><use href="#i-search"/></svg><span class="sr-only">ابحث في المكتبة</span><input id="q" type="search" placeholder="عنوان أو مؤلف" autocomplete="off" enterkeyhint="search"><kbd>/</kbd></label>
  </div>

  <div class="halls" id="halls">${tile.repeat(9)}</div>
  <a class="hall wide" id="translated" href="/translated.html" hidden></a>

  <div id="pin"></div>
  <div class="lib-shelves" id="shelves" role="group" aria-label="الرفوف" hidden></div>
  <section class="ages" id="ages" aria-label="المؤلفات بالقرون الهجرية">
    <div class="ages-top"><h2>بالقرن الهجري</h2><span class="meta" id="age-sel"></span></div>
    <div class="agebars" id="agebars"></div>
  </section>

  <div id="listing" hidden>
    <div class="toolbar">
      <div class="seg" id="forms" role="group" aria-label="نوع النسخة"></div>
      <span class="meta" id="lib-count" aria-live="polite"></span>
      <label class="sortby"><span class="sr-only">الترتيب</span><select id="sort"></select></label>
    </div>
    <div class="works" id="lib-rows"><p class="loading">جارٍ التحميل…</p></div>
    <div id="list-more"></div>
  </div>

  <nav class="also-doors" id="doors" aria-label="أبواب أخرى">
    <a href="/indexes.html">الفهارس</a><a href="/slips.html">أخطاء محتملة</a><a href="/programs.html">برامج التشكيل</a><a href="/text.html?s=oss">إصلاحات عربية</a><a href="/sources.html">اقترح مصدراً</a><a href="/library.html?h=other" id="unsorted" hidden></a>
  </nav>
</div>`;
page(file, body, { scripts: '<script src="/p-libkit.js?v=2"></script>\n<script src="/halls.js?v=1"></script>\n<script src="/p-library.js?v=2"></script>\n' });
console.log('library.html');
