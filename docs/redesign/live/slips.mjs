// أخطاء محتملة (slips.html), in the language of s-method and s-review: node docs/redesign/live/slips.mjs
import { page } from './head.mjs';
import { path, head, CREDIT_ALL } from './method-parts.mjs';
const file = new URL('../../../apps/site/public/slips.html', import.meta.url);
const b = (c, t, title, on) => `<button type="button" class="chip" data-c="${c}" aria-pressed="${on ? 'true' : 'false'}"${title ? ` title="${title}"` : ''}>${t}</button>`;
const body = `
<div class="wrap mt pg-slips">
  ${path(['المنهج', '/quality.html'], 'أخطاء محتملة')}
  ${head('أخطاء محتملة في نصوص الكتب', 'مواضع يخالف فيها الكتابُ ما يقتبسه من آية أو بيت. لم يُغيَّر فيها شيء.',
  '<details class="more"><summary>هل كل فرق خطأ؟</summary><p>بعضها خطأ في النسخة الرقمية، وبعضها رسم قديم، وبعضها رواية أخرى للبيت أو سهو من المؤلف. وما خالف فيه نصُّ الآية مصحفَ تنزيل قد يكون قراءةً من القراءات المتواترة لا خطأً، فلا يُحكم عليه من هذا الفرق وحده.</p></details>')}
  <div class="filters mt-filter" role="group" aria-label="النوع">
    ${b('all', 'الكل', '', 1)}${b('dots', 'تصحيف', 'الحروف نفسها بنقط مختلفة')}${b('letters', 'تحريف', 'حرف أو حرفان تغيّرا')}${b('missing', 'سقط', 'كلمة سقطت من الكتاب')}${b('added', 'زيادة', 'كلمة زائدة في الكتاب')}${b('spelling', 'فرق في الرسم')}${b('word', 'كلمة مختلفة')}${b('edition', 'بين نسختين')}
  </div>
  <div id="list"><div class="skel" style="width:40%;height:18px;margin-top:48px"></div><div class="skel" style="margin-top:22px"></div><div class="skel" style="margin-top:10px;width:85%"></div><div class="skel" style="margin-top:10px;width:70%"></div></div>
  ${CREDIT_ALL}
</div>`;
page(file, body, { scripts: '<script src="/p-slips.js?v=1"></script>\n' });
