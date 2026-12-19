// The hadith page (prototype screen s-hadith; the shelf takes the home page's doors): node docs/redesign/live/hadith.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/hadith.html', import.meta.url);
const sh = (h, aside) => `<div class="sh"><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside ? `<span class="aside">${aside}</span>` : ''}</div>`;
const rule = (t, p) => `<div><b>${t}</b><p>${p}</p></div>`;
const body = `
<div class="wrap pg-hadith" id="pg">
  <div id="view"></div>
  <div id="intro" hidden>
    <div class="path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span>الحديث</span></div>
    <div class="head"><div><h1>كتب الحديث</h1><p class="lede">الكتب الستة والموطأ ومسند أحمد، بنصها كما في طبعاتها المثبتة في OpenITI. لكل رواية صفحتها: سندها، ورواته مربوطين بتراجمهم في تقريب التهذيب، وشرحها إن وُجد، وما يوافقها في الكتب الأخرى.</p></div></div>
    <div class="doors" id="books"><p class="loading">جارٍ التحميل…</p></div>
    <p class="r2-also"><a href="/text.html?s=bio">تراجم الرواة من تقريب التهذيب</a><a href="/quran.html">القرآن الكريم</a><a href="/search.html">ابحث عن حديث أو آية</a></p>
    ${sh('هدف نبلغه معاً')}
    <div id="goal"><p class="loading">جارٍ التحميل…</p></div>
    ${sh('ما نعرضه وما لا نعرضه')}
    <div class="r2-rules">
      ${rule('لا يُكتب حديث', 'نص الحديث من طبعته كما هو. لا يكتب الوكلاء حديثاً ولا يغيّرون حرفاً، بل يشيرون إلى موضعه.')}
      ${rule('لا حكم على حديث', 'لا يصدر الموقع حكماً على صحة حديث. ولا تُعرض درجة إلا إذا نصّ عليها الكتاب نفسه، كقول الترمذي «حسن صحيح».')}
      ${rule('الرواة بلا لبس', 'يُربط اسم في السند بترجمة في تقريب التهذيب فقط إذا كان الربط مؤكداً، ويُفحص أن الراوي وشيخه من طبقتين متتاليتين.')}
      ${rule('مصادر سنية', 'كتب الحديث ونقد الرواة من المصادر السنية المعتمدة: الكتب الستة والموطأ ومسند أحمد، وتقريب التهذيب لابن حجر.')}
    </div>
  </div>
  <div id="credit">نصوص الكتب من OpenITI، كل نص مثبت بإصداره.</div>
</div>`;
page(file, body, { scripts: '<script src="/p-readers2.js?v=1"></script>\n<script src="/p-hadith.js?v=1"></script>\n' });
console.log('hadith.html');
