// The reviewers' page (prototype screen s-review: one place, one question): node docs/redesign/live/review.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/review.html', import.meta.url);
const body = `
<div class="wrap pg-review">
  <div class="path" id="crumbs"><a href="/">ضاد</a><i>/</i><a href="/reviewers.html">المراجعون</a><i>/</i><span>وقّع مراجعة</span></div>
  <div class="review">
    <div class="rv-top"><a id="back" href="/reviewers.html">→ المراجعون</a><span id="who"></span></div>
    <div id="body"><p class="loading">جارٍ التحميل…</p></div>
  </div>
  <p id="credit">البيانات كاملة في <a href="https://github.com/tahaalrowaily/dhad/tree/main/data/results">GitHub</a>.</p>
</div>`;
page(file, body, { scripts: '<script src="/p-review.js?v=1"></script>\n' });
console.log('review.html');
