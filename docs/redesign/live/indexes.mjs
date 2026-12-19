// The indexes (in the language of s-library): node docs/redesign/live/indexes.mjs
// Each kind of text in the order its own books keep. Data and behaviour: p-indexes.js.
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/indexes.html', import.meta.url);
const sec = (id, h, p, ctl, inner) => `
  <section class="ix" id="${id}" aria-labelledby="${id}-h">
    <div class="sh"><svg class="star"><use href="#star"/></svg><h2 id="${id}-h">${h}</h2><span class="line"></span></div>
    <div class="ix-h"><p${p[0] ? ` id="${p[0]}"` : ''}>${p[1]}</p>${ctl || ''}</div>
    ${inner}
  </section>`;
const pick = (id, label) => `<label class="pick"><span class="sr-only">${label}</span><select id="${id}"></select></label>`;
const loading = '<p class="loading">جارٍ التحميل…</p>';

const body = `
<div class="wrap pg-ix">
  <div class="path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span>الفهارس</span></div>
  <div class="head"><div><h1>الفهارس</h1><p class="lede">لكل نوع من النصوص ترتيبه في كتبه، فلكل نوع فهرسه: السور على ترتيب المصحف، والحديث على كتب المصنّف وأبوابه، والمعجم على أبوابه وفصوله، والكتاب على أجزائه، والرواة على طبقاتهم.</p></div></div>
  <nav class="ixnav" id="ixnav" aria-label="الفهارس"><a class="chip" href="#quran">السور</a><a class="chip" href="#hadith">الحديث</a><a class="chip" href="#diwan">الدواوين</a><a class="chip" href="#dict">المعاجم</a><a class="chip" href="#book">كتب الأدب</a><a class="chip" href="#narr">الرواة</a><a class="chip" href="#prov">الأمثال</a><a class="chip" href="#prints">المطبوعات</a></nav>
${sec('quran', 'فهرس السور', ['', 'على ترتيب المصحف، من الفاتحة إلى الناس. الخط تحت كل سورة طولها بالآيات.'],
  '<div class="seg" id="so" role="group" aria-label="الترتيب"><button type="button" data-so="m" aria-pressed="true">ترتيب المصحف</button><button type="button" data-so="l" aria-pressed="false">الأطول أولاً</button></div>',
  `<div class="suras" id="suras">${loading}</div>`)}
${sec('hadith', 'كتب الحديث وأبوابها', ['hadith-p', 'على ترتيب المصنّف نفسه في طبعته. كل مربع كتاب من كتبه، يتسع ويغمق بعدد رواياته، ويفتح على أول أبوابه.'], pick('hcol', 'الكتاب'),
  `<div class="kutub" id="kutub">${loading}</div>
    <p class="hint">النص كما في الطبعة، ولا يحكم الموقع على حديث.</p>`)}
${sec('diwan', 'الدواوين', ['', 'على عصور أصحابها. وفي صفحة كل ديوان فهرسه على حرف الروي، كما ترتبه الدواوين نفسها.'], '<a class="btn" href="/browse.html">كل الدواوين</a>',
  `<div class="dws" id="dws">${loading}</div>`)}
${sec('dict', 'المعاجم: الأبواب والفصول', ['dict-p', 'ترتّب هذه المعاجم الجذور على <b>آخر حرف</b> فيها (الباب) ثم <b>أولها</b> (الفصل)، كالقافية. كل خلية جذور باب وفصل، وكلما غمق لونها كثرت، وتفتح على أول مادة فيها.'], pick('dsel', 'المعجم'),
  `<div class="leaf lmx-leaf"><div class="lmx" id="lmx" role="group" aria-label="الأبواب والفصول"></div></div>
    <p class="hint" id="lmx-out" aria-live="polite">الصف: الباب (آخر الجذر). العمود: الفصل (أوله). مثال: «بيد» في باب الدال، فصل الباء.</p>
    <p class="hint">ومقاييس اللغة وغيره على أول الحرف: <a href="/dictionaries.html">المعاجم كلها</a>.</p>`)}
${sec('book', 'كتب الأدب: الأجزاء', ['book-p', 'على أجزاء الكتاب كما في نسخته. كل عمود جزء، وطوله ما وجد فيه البرنامج من اقتباسات: شعر وآيات.'], pick('bsel', 'الكتاب'),
  `<div class="leaf chart"><div class="cols sky" id="sky" role="group" aria-label="أجزاء الكتاب"></div></div>
    <div class="types-key"><span><i style="background:var(--rubric)"></i>أبيات</span><span><i style="background:var(--lapis)"></i>آيات</span><span id="sky-sum"></span></div>`)}
${sec('narr', 'تقريب التهذيب: الطبقات', ['', 'يقسم ابن حجر الرواة اثنتي عشرة طبقة، من الصحابة إلى شيوخ أصحاب الكتب. كل عمود طبقة، وطوله عدد رواتها كما يذكرها في الترجمة.'], '<a class="btn" href="/text.html?s=bio">على ترتيب الكتاب</a>',
  '<div class="leaf chart"><div class="cols tabaqat" id="tab"></div></div>')}
${sec('prov', 'مجمع الأمثال', ['', 'أمثال الميداني على ترتيبه في كتابه، ومعنى كل مثل وقصته وقائله حين يقسّمه الوكلاء.'], '<a class="btn" href="/text.html?s=proverb">على ترتيب الكتاب</a>',
  '<form class="libsearch" action="/text.html" method="get" role="search"><input type="hidden" name="s" value="proverb"><svg><use href="#i-search"/></svg><label class="sr-only" for="pvq">ابحث في الأمثال</label><input id="pvq" name="q" type="search" placeholder="ابحث في الأمثال، مثل: أبلغ من قس"><button class="btn solid sm" type="submit">ابحث</button></form>')}
${sec('prints', 'المطبوعات المصوّرة: على سنة الطبع', ['prints-p', 'كل عمود خمس سنوات. اضغط فترة لترى مطبوعاتها، واضغط مطبوعاً لترى صفحاته.'], '',
  '<div class="leaf chart"><div class="cols years" id="years" role="group" aria-label="سنوات الطبع"></div></div>\n    <div id="ylist"></div>')}
  <p id="credit">الفهارس محسوبة من ملفات البيانات في المستودع: <span class="mono">tools/indexes.ts</span>.</p>
</div>`;
page(file, body, { scripts: '<script src="/p-libkit.js?v=1"></script>\n<script src="/p-indexes.js?v=1"></script>\n' });
console.log('indexes.html');
