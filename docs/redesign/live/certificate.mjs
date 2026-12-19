// A contributor's certificate, in the language of s-people / s-profile, made to print: node docs/redesign/live/certificate.mjs
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/certificate.html', import.meta.url);
const body = `
<div class="wrap pg-people pg-cert">
  <div class="path no-print"><a href="/">ضاد</a><i>/</i><a href="/community.html">المساهمون</a><i>/</i><span>شهادة المساهمة</span></div>
  <div class="head no-print"><div><h1>شهادة المساهمة</h1><p class="lede">ما قُبل من عمل مساهم في ضاد، من السجل العام يوم صدورها. لكل شهادة رمز يتحقق به أي أحد من صحتها في هذه الصفحة. والساعات تقدير من المدة المعتادة لكل نوع من العمل، لا قياس.</p></div></div>
  <div id="cert"></div>
  <form class="ct-check no-print" id="ct-form"><label for="ct-code">تحقق من شهادة برمزها</label><input id="ct-code" name="code" maxlength="12" autocomplete="off" placeholder="ABCD2345EF"><button class="btn" type="submit">تحقق</button></form>
</div>
<div id="credit">البيانات كاملة في <a href="https://github.com/tahaalrowaily/dhad/tree/main/data/results">GitHub</a>.</div>`;
page(file, body, { scripts: '<script src="/tasks.js?v=7"></script>\n<script src="/p-certificate.js?v=1"></script>\n' });
console.log('certificate.html');
