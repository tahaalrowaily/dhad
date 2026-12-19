// scan.html: a scanned page with its typed text (prototype s-scan), a scanned book read page by page (s-book),
// and the list of scanned books: node docs/redesign/live/scan.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/scan.html', import.meta.url);
const body = `
<div class="wrap pg-scan" id="scan">
  <nav class="path" aria-label="المسار"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/scan.html">المطبوعات المصوّرة</a></nav>
  <p class="loading">جارٍ التحميل…</p>
</div>`;
page(file, body, { scripts: '<script src="/p-readers3.js?v=2"></script>\n<script src="/p-scan.js?v=1"></script>\n' });
console.log('scan.html');
