// The text page: narrators (s-narrator), proverbs (s-book), the spelling list and open-source issues: node docs/redesign/live/text.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/text.html', import.meta.url);
page(file, `
<div class="wrap pg-text" id="pg">
  <div id="view"><p class="loading" style="padding-top:40px">جارٍ التحميل…</p></div>
  <div id="credit">نصوص الكتب من OpenITI، كل نص مثبت بإصداره.</div>
</div>`, { scripts: '<script src="/p-readers2.js?v=1"></script>\n<script src="/p-text.js?v=1"></script>\n' });
console.log('text.html');
