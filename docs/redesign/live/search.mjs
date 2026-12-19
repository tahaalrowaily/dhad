// The search page (prototype screen s-search): node docs/redesign/live/search.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/search.html', import.meta.url);
const q = s => '/search.html?q=' + encodeURIComponent(s);
const body = `
<div class="wrap pg-search">
  <div class="path"><a href="/">ضاد</a><i>/</i><span>ابحث</span></div>
  <h1 class="sr-only">ابحث في التراث</h1>
  <div class="sb-top">
    <form class="sbox" id="f" action="/search.html" method="get" role="search" autocomplete="off"><svg><use href="#i-search"/></svg><label class="sr-only" for="q">ابحث في التراث</label><input id="q" name="q" type="search" placeholder="الصق بيتاً، أو اكتب كلمة، أو اسم كتاب أو شاعر" enterkeyhint="search"><span class="mode" id="smode" hidden></span><button class="sr-only" type="submit">ابحث</button></form>
    <div class="tries"><span class="meta">جرّب:</span><a href="${q('إذا رأيت نيوب الليث بارزة')}">إذا رأيت نيوب الليث</a><span class="sep">،</span><a href="${q('الخيل والليل والبيداء تعرفني')}">الخيل والليل</a><span class="sep">،</span><a href="${q('القمر')}">كلمة: القمر</a><span class="sep">،</span><a href="${q('المتنبي')}">شاعر: المتنبي</a><span class="sep">،</span><a href="${q('لسان العرب')}">كتاب: لسان العرب</a></div>
  </div>
  <div id="verdict" aria-live="polite"></div>
  <div class="sres" id="sres" hidden>
    <nav class="facets" id="facets" aria-label="نوع النتيجة"></nav>
    <div><div id="out" aria-live="polite"></div></div>
  </div>
  <div class="how first" id="how">
    <div class="step"><span class="n">١</span><div><b>ثلاث كلمات فأكثر</b><p>مصدر النص في القرآن الكريم والدواوين، بلا تشكيل أو به، ولو اختلفت كلمة.</p></div></div>
    <div class="step"><span class="n">٢</span><div><b>كلمة أو كلمتان</b><p>موادها في المعاجم وجذرها، وما ورد منها في الدواوين.</p></div></div>
    <div class="step"><span class="n">٣</span><div><b>اسم كتاب أو شاعر</b><p>فهرس المكتبة كلها.</p></div></div>
    <p class="hint">يبحث في القرآن الكريم (نص مشروع تنزيل كما هو)، وأبيات دواوين المكتبة، ومعاجمها، وفهرس كتبها. لا تولّد الصفحة أي نص: تعرض المحفوظ ومصدره فقط. وإن لم نجد نصاً فليس معنى ذلك أنه غير موجود، بل أنه ليس في المصادر المدرجة حتى الآن. <a href="/sources.html">اقترح مصدراً</a></p>
  </div>
</div>`;
page(file, body, { scripts: '<script src="/p-search.js?v=1"></script>\n' });
console.log('search.html');
