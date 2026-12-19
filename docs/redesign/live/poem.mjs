// The poem page (prototype screen s-poem): node docs/redesign/live/poem.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/poem.html', import.meta.url);
const sh = (h, aside, id) => `<div class="sh"${id ? ` id="${id}"` : ''}><svg class="star"><use href="#star"/></svg><h2>${h}</h2><span class="line"></span>${aside ? `<span class="aside">${aside}</span>` : ''}</div>`;
const lens = [['none', 'النص وحده'], ['meter', 'الوزن'], ['irab', 'الإعراب'], ['gloss', 'الغريب'], ['root', 'الجذور']];
const body = `
<div class="wrap pg-read pg-poem" id="pg">
  <div class="path" id="p-path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/browse.html">الدواوين</a></div>
  <p class="loading" id="p-wait">جارٍ تحميل القصيدة…</p>
  <div id="p-all" hidden>
  <div class="work-head">
    <div>
      <h1 id="p-h1"></h1>
      <p class="by" id="p-by"></p>
      <div class="rd-tags" id="tags"></div>
    </div>
    <span id="p-seal"></span>
  </div>

  <div class="lensbar" id="poem-lens">
    <div class="seg mode" role="group" aria-label="طريقة العرض"><button type="button" aria-pressed="false" data-mode="read">قراءة</button><button type="button" aria-pressed="true" data-mode="study">دراسة</button></div>
    <div class="lgrp"><span class="lab">تحت كل بيت</span>
    <div class="seg" role="group" aria-label="ما يظهر تحت كل بيت">
      ${lens.map(([k, n], i) => `<button type="button" aria-pressed="${!i}" data-lens="${k}">${n}</button>`).join('')}
    </div></div>
    <div class="lgrp"><span class="lab">وعلّم في النص</span>
    <div class="marks" role="group" aria-label="ما يُعلَّم في النص"><button type="button" aria-pressed="false" data-mark="names" style="--c:var(--verd)"><i></i>الأعلام<small id="n-names"></small></button><button type="button" aria-pressed="false" data-mark="rh" style="--c:var(--ochre)"><i></i>البلاغة<small id="n-rh"></small></button></div></div>
    <div class="tools"><button class="btn sm" type="button" data-do="copy" title="انسخ مع مصدره"><svg><use href="#i-copy"/></svg><span>انسخ مع مصدره</span></button><button class="btn sm" type="button" data-do="share" title="شارك"><svg><use href="#i-share"/></svg><span>شارك</span></button></div>
  </div>

  <div class="reader">
    <article class="sheet" id="poem-sheet">
      <div class="runhead"><span id="p-rh1"></span><span id="p-rh2"></span></div>
      <p class="occ" id="p-occ" hidden></p>
      <div id="abyat" class="readable"></div>
      <div class="catch" id="p-catch" hidden></div>
      <form class="rd-jump" id="p-jump" hidden></form>
    </article>
    <aside class="margin" aria-label="الحاشية" id="p-margin"></aside>
  </div>
  <div class="rd-acts"><span id="p-tools"></span><span class="rd-acts-c"><button class="btn sm" type="button" data-do="copy"><svg><use href="#i-copy"/></svg>انسخ القصيدة مع مصدرها</button><button class="btn sm" type="button" data-do="share"><svg><use href="#i-share"/></svg>شارك</button></span></div>

  <div class="study">
  <div id="p-src" hidden>
  ${sh('النص في المصادر', 'قابله البرنامج كلمة بكلمة')}
  <div class="leaf rd-leaf" id="p-ver"></div>
  </div>
  ${sh('كل ما عُمل على هذه القصيدة', 'من فهم البيت إلى نسخ الديوان', 'work')}
  <div class="worklog" id="p-work"></div>
  </div>
  </div>
</div>
<div id="credit">نصوص الدواوين من OpenITI بترخيص <bdi dir="ltr">CC BY-NC-SA 4.0</bdi>.</div>`;
page(file, body, { scripts: '<script src="/p-reader.js?v=1"></script>\n<script src="/p-poem.js?v=2"></script>\n' });
console.log('poem.html');
