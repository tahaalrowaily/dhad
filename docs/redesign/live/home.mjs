// The home page (prototype screen s-home, card A «خطوط»): node docs/redesign/live/home.mjs
import fs from 'node:fs';
import { page } from './head.mjs';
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
const door = (href, name, id, desc, sample, quran) => `<a class="door-row" href="${href}"><span class="dn">${name}</span><span class="dc"${id ? ` id="${id}"` : ''}>${desc}</span><svg class="arr" width="18" height="18"><use href="#i-arrow"/></svg><span class="ds"${quran ? ' style="font-family:var(--f-quran)"' : ''}>${sample}</span></a>`;

const body = `
<div class="wrap">
  <div class="hero">
    <div>
      <p class="hero-kick"><a href="/about.html">مشروع مفتوح المصدر</a> لخدمة اللغة العربية وتراثها</p>
      <h1>نحفظ لغة الضاد، ونتحقق من كل <em class="rot" id="rot" aria-live="off"><span class="on">بيت</span><span>آية</span><span>حديث</span><span>كلمة</span><span>اقتباس</span><span>صفحة</span><span>راوٍ</span></em></h1>
      <p class="lede">نصوص التراث كما وردت في مصادرها. يخدمها متطوعون بوكلاء الذكاء الاصطناعي، ويفحص البرنامج كل عمل، ويشهد لكل نص ختمٌ يقول كم مصدراً يحمله.</p>
      <form class="bigsearch" action="/search.html" method="get" role="search" autocomplete="off"><svg><use href="#i-search"/></svg><label for="q" class="sr-only">ابحث في التراث</label><input id="q" name="q" type="search" placeholder="الصق بيتاً أو اكتب كلمة" enterkeyhint="search"><kbd>/</kbd></form>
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

  ${sh('ادخل من أي باب', '/library.html', 'المكتبة كلها')}
  <div class="doors">
    ${door('/browse.html', 'الشعر', 'd-diwan', 'دواوين من الجاهلية إلى النهضة', 'قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ')}
    ${door('/quran.html', 'القرآن الكريم', '', 'نص تنزيل، والتفسير والإعراب بجانبه', 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 1)}
    ${door('/hadith.html', 'الحديث', 'd-hadith', 'الكتب الستة والموطأ والمسند', 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى')}
    ${door('/dictionaries.html', 'المعاجم', 'd-dict', 'من العين إلى التاج', 'الصبر: حبس النفس عن الجزع')}
    ${door('/books.html', 'كتب الأدب', 'd-book', 'كل اقتباس إلى مصدره', 'الود للقربى ولكن عرفه للأبعد الأوطان دون الأقرب')}
    ${door('/library.html?k=scan', 'المطبوعات المصوّرة', 'd-scan', 'مطبوعات تُكتب كما طُبعت', 'في سالف الازمان وتلافوا الامر في عجوز سنى الهلال')}
    ${door('/text.html?s=bio', 'الرواة', '', 'تقريب التهذيب، مربوطاً بالأسانيد', 'يحيى بن سعيد الأنصاري، من الخامسة، مات سنة ١٤٤')}
    ${door('/text.html?s=proverbs', 'الأمثال', '', 'مجمع الأمثال وجمهرة الأمثال', 'ارعَيْ فزارةُ لا هناكِ المرتعُ')}
  </div>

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
  <div class="partners">
    <a href="https://islamiccontent.org" rel="noopener"><span class="lgp"><img class="lt" src="/partners/islamiccontent.png" alt=""><img class="dk" src="/partners/islamiccontent-dark.png" alt=""></span><b>جمعية خدمة المحتوى الإسلامي باللغات</b><span>فريق IslamHouse.com</span></a>
    <a href="https://hadeethenc.com" rel="noopener"><span class="lgp"><img class="he" src="/partners/hadeethenc.webp" alt=""></span><b>موسوعة الأحاديث النبوية</b><span>شرح الحديث ومعاني كلماته، في صفحات الحديث</span></a>
    <a href="https://quranenc.com" rel="noopener"><span class="lgp"><img class="lt" src="/partners/quranenc.svg" alt=""><img class="dk" src="/partners/quranenc-dark.svg" alt=""></span><b>موسوعة القرآن الكريم</b><span>«المختصر في تفسير القرآن الكريم»، في صفحات السور</span></a>
  </div>
  ${logos}
  <p class="meta" style="margin-top:12px">مكتبات ومشاريع مفتوحة نأخذ منها النصوص وصور المطبوعات، ونذكر في كل موضع ما أُخذ منها. <a href="/data.html">المصادر وتراخيصها</a></p>
</div>`;
page(file, body, { scripts: '<script src="/tasks.js?v=7"></script>\n<script src="/home.js?v=3"></script>\n' });
console.log('index.html');
