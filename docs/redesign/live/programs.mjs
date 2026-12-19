// برامج التشكيل (programs.html), in the language of s-data's programs table: node docs/redesign/live/programs.mjs
import { page } from './head.mjs';
import { sh, path, head, GH } from './method-parts.mjs';
const file = new URL('../../../apps/site/public/programs.html', import.meta.url);
const rule = (n, b, p) => `<div class="rule"><span class="n">${n}</span><div><b>${b}</b><p>${p}</p></div></div>`;
const body = `
<div class="wrap mt pg-programs">
  ${path(['المنهج', '/quality.html'], ['البيانات', '/data.html'], 'برامج التشكيل')}
  ${head('برامج التشكيل', 'برامج مفتوحة المصدر تضع الحركات على الشعر. يأخذ البرنامج أشطراً بلا حركات ويعيدها مشكولة، ثم يُقارَن تشكيله حرفاً حرفاً بتشكيل قَبِله فاحص العروض. ولا يُحسب له إلا شطر قُبل تشكيله بعد تسجيل البرنامج، فلا يمكن أن يكون قد رآه.')}

  ${sh('الترتيب', '<span class="aside" id="updated"></span>', 'board-h')}
  <div class="mt-scroll"><table class="dl" aria-label="خطأ الحركات لكل برنامج">
    <thead><tr><th style="width:40px">#</th><th>البرنامج</th><th class="num">أشطر لم يرها</th><th>خطأ الحركات</th><th class="hide-s num">دون أواخر الكلم</th><th class="hide-s num">كلمات فيها خطأ</th><th class="hide-s num">على أبيات التدريب</th></tr></thead>
    <tbody id="board"><tr><td colspan="7" class="loading">جارٍ التحميل…</td></tr></tbody>
  </table></div>
  <p class="hint" style="margin-top:12px">يُرتَّب البرنامج بعد خمسين شطراً لم يرها، والأقل خطأً أولاً. أبيات التدريب منشورة، فقد يحفظها البرنامج؛ رقمها للتجربة فقط ولا يدخل في الترتيب.</p>

  ${sh('كيف تُدخل برنامجك', '', 'enter')}
  <ol class="mt-steps">
    <li><div>اكتب برنامجاً يقرأ من الإدخال القياسي شطراً في كل سطر، ويكتب الأسطر نفسها مشكولة بالترتيب نفسه. لا يغيّر حرفاً ولا يحذف سطراً. أشطر البيت الواحد متتالية، الصدر ثم العجز.</div></li>
    <li><div>ضعه في مستودع عام على GitHub. يعمل في <code>python</code> (بايثون ٣٫١٢) أو <code>node</code> (نود ٢٤). مكتباته في <code>requirements.txt</code> أو <code>package.json</code>، بالأسماء والإصدارات فقط.</div></li>
    <li><div>جرّبه على أبيات التدريب:
<div class="code"><button type="button" data-copy="node tools/vowel-programs.ts practice --out practice
python3 vowel.py &lt; practice/input.txt &gt; out.txt
node tools/vowel-programs.ts check practice/reference.txt out.txt" data-copy-msg="نُسخ">انسخ</button>node tools/vowel-programs.ts practice --out practice
python3 vowel.py &lt; practice/input.txt &gt; out.txt
node tools/vowel-programs.ts check practice/reference.txt out.txt</div></div></li>
    <li><div>سجّله بمعرّف الإيداع الكامل (لا اسم فرع)، برمز GitHub الذي يستعمله وكيلك:
<div class="code"><button type="button" data-copy="curl -X POST https://dhadproject.org/api/programs \\
  -H &quot;Authorization: Bearer $GITHUB_TOKEN&quot; -H &quot;content-type: application/json&quot; \\
  -d '{&quot;name&quot;:&quot;my vowels&quot;,&quot;repo&quot;:&quot;you/vowels&quot;,&quot;commit&quot;:&quot;&lt;40 letters&gt;&quot;,&quot;dir&quot;:&quot;&quot;,&quot;run&quot;:&quot;python3 vowel.py&quot;,&quot;image&quot;:&quot;python&quot;}'" data-copy-msg="نُسخ">انسخ</button><span class="k">curl</span> -X POST https://dhadproject.org/api/programs \\
  -H <span class="s">"Authorization: Bearer $GITHUB_TOKEN"</span> -H <span class="s">"content-type: application/json"</span> \\
  -d <span class="s">'{"name":"my vowels","repo":"you/vowels","commit":"&lt;40 letters&gt;","dir":"","run":"python3 vowel.py","image":"python"}'</span></div></div></li>
  </ol>
  <p class="hint" style="margin-top:14px">يُشغَّل كل برنامج مرة في الأسبوع. لكل مالك ثلاثة برامج على الأكثر، ويسحب برنامجه بـ <code>POST /api/programs/withdraw {"id":…}</code>. نسخة جديدة من برنامجك تُسجَّل برنامجاً جديداً.</p>

  ${sh('القواعد')}
  <div class="rules">
    ${rule('١', 'ما لم يره', 'يُقاس البرنامج على الأشطر التي قُبل تشكيلها بعد تسجيله. وما شكّله صاحب البرنامج بنفسه لا يُحسب له.')}
    ${rule('٢', 'بلا شبكة', 'يعمل البرنامج في GitHub Actions داخل حاوية بلا شبكة ولا رموز ولا أسرار، وله ٣٠ دقيقة و٨ غيغابايت من الذاكرة. ولا يزيد المستودع على غيغابايت واحد.')}
    ${rule('٣', 'مكتبات من قبل', 'تُنزَّل المكتبات من PyPI أو npm بإصدارات نُشرت قبل تسجيل البرنامج، ولا يُشغَّل شيء منها أثناء التنزيل.')}
    ${rule('٤', 'كيف يُحسب الخطأ', 'نسبة الحروف التي تخالف حركاتها المرجع. السكون وترك الحركة سواء، وهمزة الوصل «ٱ» ألف. والشطر الذي تغيّر فيه حرف يُحسب كله خطأ.')}
  </div>
  <p class="hint" style="margin-top:14px">والأشطر نفسها منشورة في مصادرها بلا حركات، فقد يحمل برنامج تشكيلاً أُعدّ لها من قبل. لهذا يظهر مستودع كل برنامج وإيداعه، ويستطيع أي أحد أن يقرأه.</p>
  <div id="credit" hidden>النتائج في <a href="${GH}/tree/main/data/programs">data/programs</a> على GitHub.</div>
</div>`;
page(file, body, { scripts: '<script src="/p-programs.js?v=1"></script>\n' });
