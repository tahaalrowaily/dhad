// الشركاء (partners.html), in the language of s-about: node docs/redesign/live/partners.mjs
import { page } from './head.mjs';
import { sh, path, head, partners, CREDIT_ALL } from './method-parts.mjs';
const file = new URL('../../../apps/site/public/partners.html', import.meta.url);
const vow = (n, b, p) => `<div class="vow"><span class="n">${n}</span><div><b>${b}</b><p>${p}</p></div></div>`;
const body = `
<div class="wrap mt pg-partners">
  ${path(['عن ضاد', '/about.html'], 'الشركاء')}
  ${head('الشركاء', 'بعض أوثق النصوص الرقمية لا تُستعمل إلا بإذن أصحابها. ولا يأخذ ضاد نصاً بغير إذن. فإن أذن صاحب المصدر صار نصه شاهداً في كل نص يرويه: يُعرض، ويُنسب إليه، ويُحسب بين المصادر.')}
  ${partners}
  <p class="hint" style="margin-top:12px">يُعرض ما يقدمونه بنصه، ومع ذكر مصدره في كل موضع. <a href="/data.html#license">المصادر وتراخيصها</a></p>

  ${sh('ما يأخذه الشريك')}
  <div class="vows">
    ${vow('١', 'يُعرض نصه كما هو', 'بجانب النص في دليله، ولا يُغيَّر منه حرف.')}
    ${vow('٢', 'يُنسب إليه', 'باسمه ورابطه في كل موضع، وفي كل استشهاد، وفي ملفات التنزيل.')}
    ${vow('٣', 'يُحسب بين المصادر', 'كل نص يتفق مع نصه يقوى به، وكل خلاف بينهما يظهر في موضعه.')}
    ${vow('٤', 'يرى أين يخالف نصُّه غيرَه', 'كلمة بكلمة، فيعرف مواضع الخطأ المطبعي فيه إن وُجدت.')}
    ${vow('٥', 'بشروطه', 'نلتزم ترخيصه وما يطلبه من ذكر أو قيد، ونرفع نصه متى طلب.')}
  </div>

  ${sh('تواصل معنا', '', 'contact')}
  <p class="note">إن كان عندك مصدر لا يُستعمل إلا بإذنك، فاكتب إلينا، أو اقترح مصدراً.</p>
  <div class="mt-contact"><a class="btn solid" href="mailto:hello@dhadproject.org"><bdi dir="ltr">hello@dhadproject.org</bdi></a><a class="btn" href="/sources.html">اقترح مصدراً</a></div>
  ${CREDIT_ALL}
</div>`;
page(file, body);
