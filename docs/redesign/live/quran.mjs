// The Quran: the list of suras, and a sura as a page of a mushaf (prototype screen s-sura).
// node docs/redesign/live/quran.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/quran.html', import.meta.url);
const sh = (h, aside, id) => `<div class="sh"${id ? ` id="${id}"` : ''}><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside ? `<span class="aside">${aside}</span>` : ''}</div>`;
const views = [['flow', 'متصل كالمصحف'], ['t', 'التفسير'], ['i', 'الإعراب'], ['g', 'الغريب'], ['r', 'الجذور'], ['n', 'الأعلام']];
const body = `
<div class="wrap pg-read pg-sura" id="pg">
  <div class="path" id="q-path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span>القرآن الكريم</span></div>
  <div class="loading" id="q-wait">جارٍ التحميل…</div>

  <div id="q-list" hidden>
    <div class="work-head">
      <div><h1>القرآن الكريم</h1><p class="by">١١٤ سورة، والنص من مشروع تنزيل كما هو حرفاً بحرف</p></div>
      <span class="rd-seal"></span>
    </div>
    <p class="rd-lead">لا يكتب الوكلاء من نص المصحف حرفاً، وعملهم حوله: يعربون كلماته، ويربطون غريبه بالمعاجم، ويفحص البرنامج كل ذلك. وتحت كل آية تفسيرها من كتاب تختاره، منقولاً بنصه: التفاسير المعاصرة من موسوعة القرآن الكريم، شريك ضاد، وتفاسير المتقدمين كالطبري وابن كثير والقرطبي من الموسوعة القرآنية.</p>
    <p class="rd-lead rd-agree" id="q-all" hidden></p>
    <div class="qs-list" id="q-suras"></div>
  </div>

  <div id="q-sura" hidden>
    <div class="work-head">
      <div><h1 id="q-h1"></h1><p class="by" id="q-by"></p></div>
      <span class="rd-seal"></span>
    </div>
    <div class="lensbar" id="sura-lens">
      <div class="seg mode" role="group" aria-label="طريقة العرض"><button type="button" aria-pressed="false" data-mode="read">قراءة</button><button type="button" aria-pressed="true" data-mode="study">دراسة</button></div>
      <div class="lgrp"><div class="seg" role="group" aria-label="ما يظهر مع الآيات">${views.map(([k, n], i) => `<button type="button" aria-pressed="${!i}" data-view="${k}">${n}</button>`).join('')}</div></div>
      <label class="tf-pick" id="tf-pick" hidden><span>من</span><select data-tf aria-label="اختر التفسير"></select></label>
    </div>
    <div class="reader">
      <div class="mushaf"><div class="frame">
        <div class="cartouche"><span id="q-c1"></span><b id="q-c2"></b><span id="q-c3"></span></div>
        <p class="rd-tfc" id="q-credit" hidden></p>
        <p class="basmala" id="q-basm" hidden></p>
        <div class="ayat readable" id="ayat"></div>
        <div class="catch" id="q-catch"></div>
      </div></div>
      <aside class="margin" aria-label="الحاشية" id="q-margin"></aside>
    </div>
    <div class="rd-acts"><span id="q-tools"></span></div>
    <div class="study">
    <div id="q-src" hidden>
    ${sh('النص في المصادر', 'قابله البرنامج آيةً آية')}
    <div class="leaf rd-leaf" id="q-ver"></div>
    </div>
    ${sh('كل ما عُمل حول هذه السورة', 'لا يعمل وكيل على حرف من النص', 'work')}
    <div class="worklog" id="q-work"></div>
    </div>
  </div>
</div>
<div id="credit">نص القرآن الكريم من <a href="https://tanzil.net" rel="noopener">مشروع تنزيل</a> كما هو، دون أي تغيير.</div>`;
page(file, body, { scripts: '<script src="/p-reader.js?v=1"></script>\n<script src="/p-quran.js?v=1"></script>\n' });
console.log('quran.html');
