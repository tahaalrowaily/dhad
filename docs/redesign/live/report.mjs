// أرسل قراءة طبعتك (report.html), in the language of s-review and s-method: node docs/redesign/live/report.mjs
import { page } from './head.mjs';
import { head, CREDIT_ALL } from './method-parts.mjs';
const file = new URL('../../../apps/site/public/report.html', import.meta.url);
const body = `
<div class="wrap mt pg-report">
  <div class="path"><a href="/">ضاد</a><i>/</i><span id="crumbs"><a href="/sources.html">المصادر</a></span><i>/</i><span>أرسل قراءة طبعتك</span></div>
  ${head('أرسل قراءة طبعتك', 'إن كان عندك كتاب مطبوع يقرأ هذا النص بغير ما هنا، فصوّر الصفحة وأرسلها مع قراءتها. لا نأخذ بقراءة بلا صورة، ولا نغيّر النص بها مباشرة: تُكتب الصفحة من الصورة ثم تُعرض بين مصادر النص.')}
  <div id="body"><div class="rp"><div class="leaf rp-have"><div class="skel" style="width:50%;height:14px"></div><div class="skel" style="margin-top:22px;height:18px"></div><div class="skel" style="margin-top:12px;height:18px;width:80%"></div></div><div class="leaf mt-form"><div class="skel" style="height:120px"></div><div class="skel" style="height:38px"></div></div></div></div>
  ${CREDIT_ALL}
</div>`;
page(file, body, { scripts: '<script src="/p-report.js?v=1"></script>\n' });
