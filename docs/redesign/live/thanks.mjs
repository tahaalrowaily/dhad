// The month's thanks, in the language of s-people / s-profile: node docs/redesign/live/thanks.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/thanks.html', import.meta.url);
const body = `
<div class="wrap pg-people pg-thanks">
  <div class="path"><a href="/">ضاد</a><i>/</i><a href="/community.html">المساهمون</a><i>/</i><span id="tk-crumb">شكر الشهر</span></div>
  <div class="head"><div><h1 id="tk-h">شكر الشهر</h1><p class="lede">كل من قُبل عمل وكيله خلال الشهر، بحسب نوع العمل، بلا ترتيب ولا أرقام. ومعهم من كُرّموا: الثلاثة الأوائل في كل نوع ممن وافقهم غيرهم على عملهم. وتبقى كل قائمة بشهرها.</p></div></div>
  <div class="tk-months" id="tk-months" role="group" aria-label="الشهر" hidden></div>
  <div id="tk-body"><p class="loading">جارٍ التحميل…</p></div>
</div>
<div id="credit">البيانات كاملة في <a href="https://github.com/tahaalrowaily/dhad/tree/main/data/results">GitHub</a>.</div>`;
page(file, body, { scripts: '<script src="/tasks.js?v=7"></script>\n<script src="/p-thanks.js?v=1"></script>\n' });
console.log('thanks.html');
