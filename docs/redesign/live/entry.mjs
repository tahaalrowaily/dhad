// entry.html, a dictionary entry and its root across the dictionaries (prototype s-root): node docs/redesign/live/entry.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/entry.html', import.meta.url);
const body = `
<div class="wrap pg-entry">
  <nav class="path" aria-label="المسار"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/dictionaries.html">المعاجم</a><i>/</i><a id="dlink" href="/dictionaries.html">…</a><i>/</i><span id="crumb">مادة</span></nav>
  <div class="root-head">
    <div class="root-letters" id="root"></div>
    <div><h1 id="title">مادة من معجم</h1><p id="lead"></p></div>
    <div class="r3-seal" id="sealbox"></div>
  </div>
  <div class="leaf timeline study" id="tlbox" hidden><div class="tl" id="tl"></div></div>
  <div class="lensbar" id="root-lens">
    <div class="seg mode" role="group" aria-label="طريقة العرض"><button type="button" aria-pressed="false" data-mode="read">قراءة</button><button type="button" aria-pressed="true" data-mode="study">دراسة</button></div>
    <div class="lgrp" id="split" hidden></div>
    <div class="r3-tools" id="partsrow" hidden></div>
    <div class="tools r3-tools" id="tools"></div>
  </div>
  <div class="entry-read" id="read">
    <article class="sheet">
      <div class="runhead"><span id="dict-name">…</span><span id="dict-death"></span></div>
      <div class="entry-text readable" id="text"><p class="loading">جارٍ التحميل…</p></div>
      <div class="r3-legend" id="legend" hidden><span style="--c:var(--rubric)"><i></i>الكلمة المشروحة، والأرقام للمعاني</span><span style="--c:var(--verd)"><i></i>الصيغة</span><span style="--c:var(--lapis)"><i></i>القرآن</span><span style="--c:var(--ochre)"><i></i>الحديث</span><span style="--c:var(--ink-2)"><i></i>العالِم المنقول عنه</span></div>
      <nav class="catch" id="pager" aria-label="المادتان المجاورتان"></nav>
    </article>
    <aside class="margin" id="side"></aside>
  </div>
  <div class="study">
    <div id="others"></div>
    <div id="linked"></div>
    <div id="workh"></div>
    <section id="work"></section>
  </div>
  <span id="credit" hidden><span id="cr"></span></span>
</div>`;
page(file, body, { scripts: '<script src="/p-readers3.js?v=1"></script>\n<script src="/p-entry.js?v=1"></script>\n' });
console.log('entry.html');
