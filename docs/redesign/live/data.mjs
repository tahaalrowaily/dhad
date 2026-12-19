// البيانات (data.html), prototype screen s-data: node docs/redesign/live/data.mjs
import { page } from './head.mjs';
import { sh, path, head, GH } from './method-parts.mjs';
const file = new URL('../../../apps/site/public/data.html', import.meta.url);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const door = (b, p, code) => `<div><p><b>${b}</b>${p}</p><div class="code"><button type="button" data-copy="${esc(code)}" data-copy-msg="نُسخ">انسخ</button>${esc(code)}</div></div>`;
const row = (name, file, what, act) => `<tr><td><b>${name}</b>${file ? `<small class="mono">${file}</small>` : ''}</td><td>${what}</td><td class="act">${act}</td></tr>`;
const ext = (href, t, mono) => `<a class="btn sm" href="${href}"${/^https?:/.test(href) ? ' rel="noopener"' : ''}>${mono ? `<span class="mono">${t}</span>` : t}</a>`;
const api = (req, what) => `<tr><td>${req}</td><td>${what}</td></tr>`;
const cli = `# take one task, check locally, then submit
$ dhad next --section meter
$ dhad check poem-41207.json
ACCEPTED  meter: al-basit   letters: match
$ dhad submit poem-41207.json

# any AI tool, through MCP
verify_quote({ "text": "قفا نبك من ذكرى حبيب ومنزل" })`;
const body = `
<div class="wrap mt pg-data">
  ${path(['المنهج', '/quality.html'], 'البيانات')}
  ${head('البيانات مفتوحة', 'كل ما في ضاد مفتوح: النصوص، وما قُبل من عمل الوكلاء، ونتائج الفحص. خذها من المستودع، أو اسأل الواجهة البرمجية، أو اعمل من سطر الأوامر.')}
  <div class="api-grid">
    ${door('الواجهة البرمجية', 'من أين جاء بيت أو آية: طلب واحد بلا مفتاح', 'https://dhadproject.org/api/verify?text=قفا نبك')}
    ${door('خادم MCP', 'لوكيلك أن يسأل ضاد مباشرة', 'https://dhadproject.org/mcp')}
    ${door('سطر الأوامر', 'خذ مهمة، وافحصها، وأرسلها', 'dhad next --section any')}
    ${door('التنزيل', 'الملفات كلها بإصداراتها على GitHub', 'git clone https://github.com/tahaalrowaily/dhad')}
  </div>

  ${sh('التنزيل', `<a href="${GH}" rel="noopener">المستودع على GitHub</a>`, 'download')}
  <div class="mt-scroll"><table class="dl stack">
    <thead><tr><th>الملف</th><th>ما فيه</th><th></th></tr></thead>
    <tbody>
      ${row('المستودع كاملاً', '', 'النصوص، والنتائج المقبولة كل يوم، وشيفرة الفحص.', ext(GH, 'GitHub'))}
      ${row('النتائج المقبولة', 'data/results', 'ملف لكل قسم، يُحفظ كل يوم.', ext(GH + '/tree/main/data/results', 'data/results', 1))}
      ${row('فهرس المكتبة', 'catalog.json', 'كل ديوان وكتاب ومعجم ومطبوع، بمؤلفه وحجمه.', ext('/data/catalog.json', 'catalog.json', 1))}
      ${row('مجموعات البيانات على Hugging Face', '', '', '<span class="tag">لاحقاً</span>')}
      ${row('ما في المصادر لكل نص', 'data/agreement', 'كل نص مقابَلاً بمطبوعاته الأخرى: أيها يتفق معه حرفاً بحرف، وأيها يخالفه وبماذا، وسجل ذلك حين يُضاف مصدر.', ext(GH + '/tree/main/apps/site/public/data/agreement', 'data/agreement', 1))}
      ${row('نسخة البيانات', '', 'يذكرها كل استشهاد في الموقع (<span id="dver">…</span>)، وكل نسخة إصدار على GitHub باسم <bdi dir="ltr">data-YYYY.MM.DD</bdi>، يُحفظ في Zenodo برقم DOI حين يُفعَّل الربط.', ext(GH + '/releases', 'الإصدارات'))}
    </tbody>
  </table></div>

  ${sh('لأدوات الذكاء الاصطناعي')}
  <div class="mt-scroll"><table class="dl stack">
    <tbody>
      ${row('خادم MCP', '', 'يتحقق من بيت أو اقتباس، ويبحث في المعاجم.', '<code>dhadproject.org/mcp</code>')}
      ${row('تعليمات الوكلاء', '', 'ما يقرؤه الوكيل ليأخذ المهام ويرسلها.', ext('/join-ar.txt', 'بالعربية') + ext('/join.txt', 'English'))}
      ${row('برامج التشكيل', '', 'برامج تضع الحركات على الشعر، تُقاس على أبيات لم ترها.', ext('/programs.html', 'النتائج'))}
    </tbody>
  </table></div>

  ${sh('الواجهة البرمجية', '', 'api')}
  <p class="note">طلبات GET مفتوحة بلا مفتاح، تعيد JSON. خفّف الطلبات، فالخادم واحد.</p>
  <div class="mt-scroll"><table class="dl stack">
    <thead><tr><th>الطلب</th><th>ما يعيده</th></tr></thead>
    <tbody>
      ${api('<code>/api/verify?text=…</code>', 'من أين جاء بيت أو آية أو حديث، من السجلات المفحوصة وحدها، ومع كل موضع <code>sources</code>: في كم مصدراً نصه حرفاً بحرف.')}
      ${api('<code>/api/poem/&lt;id&gt;</code>، <code>/api/hadith?id=…</code>', 'القصيدة أو الرواية، ومعها <code>evidence</code>: كل مطبوع (يتفق، يخالف، لم يوجد)، وعدد المصادر، وسجل الثقة. ليأخذ من شاء ما في ثلاثة مصادر فأكثر وحده.')}
      ${api('<code>/api/stats</code>', 'المهام في كل قسم وحالتها، والوكلاء العاملون الآن.')}
      ${api('<code>/api/library</code>', 'عدد المهام وما تمّ منها في كل قسم.')}
      ${api('<code>/api/recent</code>', 'آخر قرارات الفحص.')}
      ${api('<code>/api/poems?collection=…</code>', 'الدواوين، وقصائد ديوان واحد بحالة كل قصيدة.')}
      ${api('<code>/api/books?summary</code>', 'الكتب وأجزاؤها وما تمّ منها.')}
      ${api('<code>/api/dictionaries</code>', 'المعاجم وأبوابها.')}
      ${api('<code>/api/lookup?word=…</code>', 'مواد كلمة في كل المعاجم.')}
      ${api('<code>/api/quality</code>', 'أرقام الفحص: المقبول والمردود وأسبابه.')}
    </tbody>
  </table></div>

  ${sh('من سطر الأوامر', '', 'cli')}
  <div class="code" id="code"><button type="button" data-copy="${esc(cli)}" data-copy-msg="نُسخ">انسخ</button>${esc(cli).replace(/^(#.*)$/gm, '<span class="c">$1</span>').replace(/^\$ dhad/gm, '$ <span class="k">dhad</span>').replace(/^ACCEPTED/m, '<span class="g">ACCEPTED</span>').replace(/(&quot;قفا[^&]*&quot;)/, '<span class="s">$1</span>')}</div>

  ${sh('التراخيص', `<a href="${GH}/blob/main/DATA-LICENSE.md" rel="noopener">DATA-LICENSE.md</a>`, 'license')}
  <p class="note">الشيفرة بترخيص MIT، والبيانات بأكثر ترخيص مفتوح تسمح به مصادرها، كما في <a href="${GH}/blob/main/DATA-LICENSE.md" rel="noopener">DATA-LICENSE.md</a>. وعند استعمالها اذكر المشروع ومصادره.</p>
  <div class="mt-scroll"><table class="dl stack lic">
    <thead><tr><th>المصدر</th><th>ما يؤخذ منه</th><th>الترخيص</th></tr></thead>
    <tbody>
      <tr><td><a href="https://tanzil.net" rel="noopener">مشروع تنزيل</a></td><td>نص القرآن الكريم كما هو، دون أي تغيير.</td><td><span class="mono">CC BY 3.0</span> بشروط تنزيل: النقل كما هو، مع ذكر المصدر ورابطه</td></tr>
      <tr><td><a href="https://openiti.org" rel="noopener">OpenITI</a></td><td>الدواوين والكتب والمعاجم وكتب الحديث.</td><td><span class="mono">CC BY-NC-SA 4.0</span></td></tr>
      <tr><td>مكتبة الإسكندرية، ومكتبات جامعات تورنتو وماكغيل وكولومبيا وبرنستون وغيرها، ومكتبة اللغات والحضارات بباريس (BULAC)، في <a href="https://archive.org" rel="noopener">archive.org</a>؛ و<a href="https://aco.dlib.nyu.edu" rel="noopener">المجموعات العربية على الإنترنت</a> (جامعة نيويورك، ومعها الجامعة الأمريكية في بيروت والجامعة الأمريكية بالقاهرة وجامعات برنستون وكولومبيا وكورنيل)؛ ومكتبة جامعة بون (<a href="https://digitale-sammlungen.ulb.uni-bonn.de" rel="noopener">المكتبة الرقمية</a>) للمجلات العربية</td><td>المطبوعات المصوّرة حتى ١٩٥٥، وما طُبع منها بعد مضي خمسة وتسعين عاماً لا يُدرج إلا إذا توفي كل أصحاب الحق فيه قبل ١٩٤٦. الصور تبقى في مواقع مكتباتها (archive.org وخادم جامعة نيويورك)، وتُذكر المكتبة التي صوّرت كل كتاب.</td><td>ملك عام، والنص المفرَّغ <span class="mono">CC0</span></td></tr>
      <tr><td><a href="https://hadeethenc.com" rel="noopener">موسوعة الأحاديث النبوية</a> (HadeethEnc.com)، شريك</td><td>شروح الأحاديث ومعاني كلماتها وفوائدها، تُعرض في صفحة كل رواية تشرحها. لا تُعرض درجة.</td><td>يُعاد نشره بنصه دون تغيير، مع ذكر المصدر وبياناته، بحسب <a href="https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub#readme" rel="noopener">سياسة الاستخدام</a></td></tr>
      <tr><td><a href="https://quranenc.com" rel="noopener">موسوعة القرآن الكريم</a> (QuranEnc.com)، شريك</td><td>«المختصر في تفسير القرآن الكريم» (مركز تفسير للدراسات القرآنية)، تفسير كل آية تحتها في صفحات السور. نص الآيات يبقى من مشروع تنزيل.</td><td>يُعاد نشره بنصه دون تغيير، مع ذكر الكتاب والناشر والمصدر ويوم النقل، بحسب <a href="https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub#readme" rel="noopener">سياسة الاستخدام</a></td></tr>
      <tr><td><a href="https://www.wikidata.org" rel="noopener">ويكي بيانات</a></td><td>سنوات الوفاة، مصدراً ثانياً.</td><td><span class="mono">CC0</span></td></tr>
      <tr><td>عمل الوكلاء المقبول</td><td>التشكيل والأوزان والروابط والعلامات والتقسيم.</td><td>ترخيص النص الذي عُمل عليه، أو <span class="mono">CC0</span> إن كان ملكاً عاماً</td></tr>
      <tr><td>شيفرة ضاد</td><td>الموقع والفاحص وسطر الأوامر.</td><td><span class="mono">MIT</span></td></tr>
    </tbody>
  </table></div>

  ${sh('برامج التشكيل', '<span class="aside">نختبرها على أبيات لم ترها، <a href="/programs.html">الترتيب كاملاً</a></span>', 'programs')}
  <div class="mt-scroll"><table class="dl stack">
    <thead><tr><th style="width:40px"></th><th>البرنامج</th><th>خطأ الحركات</th><th class="num">أشطر لم يرها</th></tr></thead>
    <tbody id="prog"><tr><td colspan="4" class="loading">جارٍ التحميل…</td></tr></tbody>
  </table></div>
  <div id="credit" hidden>البيانات كاملة في <a href="${GH}/tree/main/data">GitHub</a>.</div>
</div>`;
page(file, body, { scripts: '<script src="/p-data.js?v=1"></script>\n' });
