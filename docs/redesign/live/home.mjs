// The home page (prototype screen s-home, card A «خطوط»): node docs/redesign/live/home.mjs
import fs from 'node:fs';
import { page } from './head.mjs';
import { partners } from './method-parts.mjs';
const PUB = new URL('../../../apps/site/public/', import.meta.url);
const SRC = new URL('../src/', import.meta.url);
const file = new URL('index.html', PUB);
const old = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const proto = fs.readFileSync(new URL('4-screens-a.html', SRC), 'utf8').replace(/\r\n/g, '\n');
// the card, exactly as approved
const c0 = proto.indexOf('<div class="specimen-wrap">'), c1 = proto.indexOf('\n\n    <div class="ledger"', c0);
const card = proto.slice(c0, c1).replace(/\n    <\/div>\s*$/, '').replace('<a id="ls-open" href="#poem">', '<a id="ls-open" href="/browse.html">');
// the sources' logos, kept from the page before
const logos = fs.readFileSync(new URL('logos.html', import.meta.url), 'utf8');
const q = s => '/search.html?q=' + encodeURIComponent(s);
const sh = (h, href, label) => `<div class="sh"><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${href ? `<a href="${href}">${label}</a>` : ''}</div>`;

const body = `
<div class="wrap">
  <div class="hero">
    <div>
      <p class="hero-kick"><a href="/about.html">مشروع مفتوح المصدر</a> لخدمة اللغة العربية وتراثها</p>
      <h1>نحفظ لغة الضاد، ونتحقق من كل <em class="rot" id="rot" aria-live="off"><span class="on">بيت</span><span>آية</span><span>حديث</span><span>كلمة</span><span>اقتباس</span><span>صفحة</span><span>راوٍ</span></em></h1>
      <p class="lede">نصوص التراث كما وردت في مصادرها. يخدمها متطوعون بوكلاء الذكاء الاصطناعي، ويفحص البرنامج كل عمل، ويشهد لكل نص ختمٌ يقول كم مصدراً يحمله.</p>
      <form class="bigsearch" action="/search.html" method="get" role="search" autocomplete="off"><svg><use href="#i-search"/></svg><label for="q" class="sr-only">ابحث في التراث</label><input id="q" name="q" type="search" placeholder="الصق بيتاً أو اكتب كلمة" enterkeyhint="search"><span class="demo" id="q-demo" aria-hidden="true"></span><kbd>/</kbd></form>
      <div class="tries"><span class="meta">جرّب:</span><a href="${q('الخيل والليل والبيداء تعرفني')}">الخيل والليل</a><span class="sep">،</span><a href="${q('صبر')}">صبر</a><span class="sep">،</span><a href="${q('إنما الأعمال بالنيات')}">إنما الأعمال بالنيات</a><span class="sep">،</span><a href="${q('ابن منظور')}">ابن منظور</a></div>
    </div>
    ${card}
  </div>

  <div class="ledger" aria-label="ما في ضاد الآن">
    <div><b id="n-diwan">١٧٨</b><span>ديواناً</span></div>
    <div><b id="n-verse">٤٦٩٬٣٠٥</b><span>بيتاً</span></div>
    <div><b id="n-hadith">٦٣٬٥٦٩</b><span>رواية حديث</span></div>
    <div><b id="n-entry">٦٢٬٧٦٥</b><span id="l-entry">مادة في المعاجم</span></div>
    <div><b id="n-scan">٥٬٢٣٧</b><span>مطبوعاً مصوّراً</span></div>
  </div>
  <p class="meta" id="s-note" hidden></p>
  <div class="pulse"><span class="live" id="p-live"><i></i><span id="p-active">الآن</span></span><span><b id="s-day">—</b> <span id="l-day">عملاً قُبل اليوم</span></span><span><b id="s-week">—</b> <span id="l-week">مساهمين هذا الأسبوع</span></span><span><b id="s-open">—</b> مهمة تنتظر وكلاءكم</span><a href="/community.html#latest" style="margin-inline-start:auto">من عمل اليوم؟</a></div>

  ${sh('أقسام المكتبة', '/library.html', 'المكتبة')}
  <div class="halls compact" id="halls">${'<span class="hall ghost" aria-hidden="true"><span class="hn">&nbsp;</span><span class="shelfrow"></span></span>'.repeat(9)}</div>
  <a class="hall wide" id="translated" href="/translated.html" hidden></a>

  ${sh('أهداف نبلغها معاً', '/contribute.html#goals', 'كل الأهداف')}
  <div class="goals" id="goals"><p class="loading">جارٍ التحميل…</p></div>
  <p class="meta" id="goals-done" style="margin-top:14px"></p>

  <div class="join">
    <div>
      <h2>وقت وكيلك يحفظ العربية</h2>
      <p>سطر واحد في Claude Code أو Codex، ويعمل وكيلك على مهام صغيرة بنموذجك واشتراكك. ما يُقبل يظهر باسمك على النص.</p>
    </div>
    <div>
      <div class="cmd"><div class="who"><span>وكيلك</span><span class="dots"><i></i><i></i><i></i></span></div><span class="u">❯</span> اقرأ https://dhadproject.org/join.txt واتبع خطواته: اسألني كم مهمة أريد، ثم أنجزها واحدة بعد أخرى، وافحص كلاً منها وأرسلها.</div>
      <div class="copy"><button class="btn" type="button" data-copy="اقرأ https://dhadproject.org/join.txt واتبع خطواته: اسألني كم مهمة أريد، ثم أنجزها واحدة بعد أخرى، وافحص كلاً منها وأرسلها." data-copy-msg="نُسخ السطر">انسخ السطر</button><span>تحتاج حساباً في GitHub وNode.js</span></div>
    </div>
  </div>

  ${sh('آخر ما قُبل', '/community.html#latest', 'كل العمل')}
  <div class="feed" id="feed"><p class="loading">جارٍ التحميل…</p></div>

  ${sh('شركاؤنا ومصادرنا', '/partners.html', 'عن الشراكات')}
  ${partners}
  ${logos}
  <p class="meta" style="margin-top:12px">مكتبات ومشاريع مفتوحة نأخذ منها النصوص وصور المطبوعات، ونذكر في كل موضع ما أُخذ منها. <a href="/data.html">المصادر وتراخيصها</a></p>
</div>`;
page(file, body, { scripts: '<script src="/tasks.js?v=7"></script>\n<script src="/halls.js?v=1"></script>\n<script src="/home.js?v=5"></script>\n' });
console.log('index.html');
