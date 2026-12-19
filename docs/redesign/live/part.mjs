// part.html, a part of a book (prototype s-part): node docs/redesign/live/part.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/part.html', import.meta.url);
const body = `
<div class="wrap pg-part" id="read">
  <nav class="path" aria-label="المسار"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a id="crumb" href="/books.html">الكتب</a><i>/</i><span id="where">جزء من كتاب</span></nav>
  <div class="work-head">
    <div><h1 id="title">جزء من كتاب</h1><p class="by" id="by"></p><p class="meta" id="facts"></p></div>
    <div class="r3-seal" id="sealbox"></div>
  </div>
  <div class="lensbar" id="part-lens" hidden>
    <div class="seg mode" role="group" aria-label="طريقة العرض"><button type="button" aria-pressed="false" data-mode="read">قراءة</button><button type="button" aria-pressed="true" data-mode="study">دراسة</button></div>
    <div class="lgrp" id="layers" hidden></div>
    <div class="tools r3-tools" id="tools"></div>
  </div>
  <div class="r3-sub" id="sub" hidden>
    <form class="r3-jump" id="jump"></form>
    <div class="r3-eds" id="eds" hidden></div>
    <div class="r3-key study" id="key"></div>
  </div>
  <div class="reader" id="reader">
    <article class="sheet">
      <div class="runhead"><span id="rh1">…</span><span id="rh2"></span></div>
      <div class="prose readable" id="text"><p class="loading">جارٍ تحميل النص…</p></div>
      <nav class="catch" id="pnav" aria-label="الجزآن المجاوران"></nav>
    </article>
    <section class="r3-print" id="print" hidden aria-label="صفحة المطبوع"></section>
    <aside class="margin" id="side" aria-label="الحواشي"></aside>
  </div>
  <div class="study">
    <div id="linked"></div>
    <div id="workh"></div>
    <section id="work"></section>
  </div>
  <span id="credit" hidden><span id="cr">نص القرآن الكريم من <a href="https://tanzil.net">مشروع تنزيل</a>.</span></span>
</div>`;
page(file, body, { scripts: '<script src="/p-readers3.js?v=1"></script>\n<script src="/p-part.js?v=1"></script>\n' });
console.log('part.html');
