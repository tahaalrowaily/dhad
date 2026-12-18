// Three directions for the home page's live card, each showing the seven kinds of text, each kind with its own idea.
// node build.mjs → cards.html
import fs from "fs";
const here = new URL(".", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");

const KINDS = ["بيت", "آية", "حديث", "كلمة", "كتاب", "صفحة", "راوٍ"];
// what each kind's proof is: sources [all, agreeing], agents [all, agreeing], caption, where it opens
const PROOF = [
  { s: [7, 7], a: [2, 2], cap: "٧ نسخ تتفق، ووكيلان اتفقا", src: "ديوان المتنبي" },
  { s: [2, 2], a: [2, 2], cap: "نص المصحف، وإعراب اتفق عليه وكيلان", src: "سورة الفاتحة، الآية ٢", q: 1 },
  { s: [2, 2], a: [2, 1], cap: "طبعتان تتفقان، ووكيل ينتظر ثانياً", src: "صحيح البخاري، الحديث ١" },
  { s: [3, 2], a: [2, 2], cap: "٣ نسخ تخالف إحداها، ووكيلان اتفقا", src: "مقاييس اللغة، لابن فارس" },
  { s: [2, 1], a: [2, 1], cap: "طبعتان تخالف إحداهما، ووكيل ينتظر ثانياً", src: "الحيوان، للجاحظ" },
  { s: [1, 1], a: [2, 2], cap: "قرأه وكيلان من الصورة واتفقا", src: "مطبوع سنة ١٨٩٨، ص ٢١٨" },
  { s: [3, 3], a: [2, 2], cap: "٣ كتب تراجم، ووكيلان اتفقا", src: "تقريب التهذيب، لابن حجر" }
];
const H1 = "عَلى قَدْرِ أَهْلِ العَزْمِ تَأْتي العَزائِمُ", H2 = "وَتَأْتي عَلى قَدْرِ الكِرامِ المَكارِمُ";
const FEET = [["فعولن", "s l l"], ["مفاعيلن", "s l l l"], ["فعولن", "s l l"], ["مفاعلن", "s l s l"]];
const NOTE = { "فعولن": "//٥/٥", "مفاعيلن": "//٥/٥/٥", "مفاعلن": "//٥//٥" };
const AYAH = [["الْحَمْدُ", "مبتدأ"], ["لِلَّهِ", "خبر"], ["رَبِّ", "نعت"], ["الْعَالَمِينَ", "مضاف إليه"]];
// the chain of al-Bukhari's first hadith, with death years where they are well known
const CHAIN = [["البخاري", 256], ["الحميدي", 219], ["سفيان بن عيينة", 198], ["يحيى بن سعيد", 144], ["محمد بن إبراهيم التيمي", 120], ["علقمة بن وقاص", 0], ["عمر بن الخطاب", 23], ["النبي ﷺ", 11]];
const MEAN = ["الحبس", "أعالي الشيء", "جنس من الحجارة"];
const LATER = [["دلائل الإعجاز", "عبد القاهر الجرجاني", "٤٧١"], ["كتاب الصناعتين", "أبو هلال العسكري", "٣٩٥"]];
const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

const scene = (k, ws, body) => `<div class="sc" data-k="${k}" data-ws="${ws}">${body}</div>`;
const wrap = (id, name, tag, desc, scenes) => `
<section class="opt opt${id}" aria-label="${name}">
  <header class="oh"><span class="ol">${id}</span><div><h2>${name}</h2><p>${desc}</p></div><span class="ot">${tag}</span></header>
  <div class="card">
    <div class="tb" role="group" aria-label="أنواع النصوص">${KINDS.map((t, i) => `<button type="button" aria-pressed="${i ? "false" : "true"}">${t}<i></i></button>`).join("")}</div>
    <div class="cbody">
      <div class="src"></div>
      <div class="stage">${scenes.join("")}</div>
      <div class="foot"><span class="seal"></span><p class="cap"></p><a href="#">افتحه</a></div>
    </div>
  </div>
</section>`;

/* ---------- A «خطوط»: a diagram drawn in ink lines for each kind ---------- */
const A = [
  scene(0, 260, [H1, H2].map((h, r) => `<div class="a-hm"><p>${h}</p><div class="trk">${FEET.map((f, k) => `<span class="fo" data-st="${r * 4 + k}">${f[1].split(" ").map(x => `<i class="${x}"></i>`).join("")}<small>${f[0]}</small></span>`).join("")}</div></div>`).join("")),
  scene(1, 650, `<div class="a-ay"><div class="ws">${AYAH.map((w, k) => `<span>${w[0]}</span>`).join("")}</div>
    <svg class="arcs" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
      <path data-st="1" pathLength="1" d="M250 2 Q300 62 350 2"/><path data-st="2" pathLength="1" d="M150 2 Q200 62 250 2"/><path data-st="3" pathLength="1" d="M50 2 Q100 62 150 2"/></svg>
    <span class="al" data-st="0" style="right:12.5%">مبتدأ</span><span class="al" data-st="1" style="right:25%">خبر</span><span class="al" data-st="2" style="right:50%">نعت</span><span class="al" data-st="3" style="right:75%">مضاف إليه</span></div>`),
  scene(2, 380, `<div class="a-tl"><p class="matn">إنما الأعمال بالنيات…</p><div class="axis"><span class="tk" style="right:0">٠</span><span class="tk" style="right:38.5%">١٠٠ هـ</span><span class="tk" style="right:77%">٢٠٠ هـ</span>
    ${CHAIN.map((c, k) => { const y = c[1] || 80; return `<span class="nd ${k % 2 ? "dn" : "up"}" data-st="${k}" style="right:${(y / 260 * 100).toFixed(1)}%"><i></i><b>${c[0].split(" ")[0] === "محمد" ? "التيمي" : c[0].split(" ").slice(0, c[0].startsWith("النبي") ? 2 : 1).join(" ")}</b>${c[1] ? `<small>ت ${ar(c[1])}</small>` : ""}</span>`; }).join("")}</div></div>`),
  scene(3, 600, `<div class="a-rt"><b class="root">ص ب ر</b><svg class="br" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path data-st="0" pathLength="1" d="M150 0 C150 30 250 25 255 60"/><path data-st="1" pathLength="1" d="M150 0 L150 60"/><path data-st="2" pathLength="1" d="M150 0 C150 30 50 25 45 60"/></svg>
    <div class="mns">${MEAN.map((m, k) => `<span data-st="${k}">${m}</span>`).join("")}</div></div>`),
  scene(4, 700, `<div class="a-ec"><small class="from">الجاحظ، ت ٢٥٥ هـ</small><p><span class="ph" data-st="0">والمعاني مطروحة في الطريق</span></p>
    <svg class="ln" viewBox="0 0 300 50" preserveAspectRatio="none" aria-hidden="true"><path data-st="1" pathLength="1" d="M150 0 C150 30 240 20 250 50"/><path data-st="2" pathLength="1" d="M150 0 C150 30 60 20 50 50"/></svg>
    <div class="later">${LATER.map((l, k) => `<span data-st="${k + 1}"><b>${l[0]}</b><small>${l[1]}، ت ${l[2]} هـ</small></span>`).join("")}</div></div>`),
  scene(5, 620, `<div class="a-rd"><div class="scan"><span class="pn">٢١٨</span><span class="pl">وكان من أمرهم ما كان في تلك الأيام</span><span class="pl">وكتب إليه يذكر ما جرى بينهما</span><span class="pl tg" data-st="0">في سالف الازمان وتلافوا الامر</span><span class="pl">في عجوز سنى الهلال وقد مضى</span><span class="pl">وأقام على ذلك مدة من الزمان</span><span class="pl">ثم رجع إلى ما كان عليه أولاً</span><span class="pl">والسلام عليك ورحمة الله</span></div><svg class="lk" viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true"><path data-st="1" pathLength="1" d="M40 36 C20 36 20 50 0 50"/></svg>
    <div class="rd"><small class="ed">طبعة بعبدا، ١٨٩٨</small><div class="rows"><p data-st="1"><i>أ</i><span>في سالف الازمان وتلافوا الامر</span></p><p data-st="1"><i>ب</i><span>في سالف <em class="x" data-st="2">الأزمان</em><em class="y" data-st="3">الازمان</em> وتلافوا الامر</span></p></div><p class="ok" data-st="4">اتفقتا، كما طُبع</p></div></div>`),
  scene(6, 600, `<div class="a-id"><div class="who"><span class="mono">ي</span><div><b>يحيى بن سعيد</b><small>الأنصاري</small></div></div>
    <div class="facts"><div data-st="0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg><b>المدينة</b></div>
    <div data-st="1" class="life"><span class="rl"><i style="right:72%"></i></span><b>ت ١٤٤ هـ</b></div>
    <div data-st="2" class="stamp"><b>ثقة ثبت</b></div></div></div>`)
];

/* ---------- B «ورق»: the work done on paper objects ---------- */
const B = [
  scene(0, 260, `<div class="b-strip">${[H1, H2].map((h, r) => `<div class="hm"><div class="nt">${FEET.map((f, k) => `<span data-st="${r * 4 + k}">${NOTE[f[0]]}</span>`).join("")}</div><p>${h}</p></div>`).join("")}</div>`),
  scene(1, 600, `<div class="b-mus"><div class="frame"><p>${AYAH.map((w, k) => `<span class="w"><small data-st="${k}">${w[1]}</small>${w[0]}</span>`).join(" ")} <span class="an">﴿٢﴾</span></p></div></div>`),
  scene(2, 300, `<div class="b-cards">${CHAIN.map((c, k) => `<span class="ic${k === CHAIN.length - 1 ? " last" : ""}" data-st="${k}" style="--x:${k}"><b>${c[0].startsWith("محمد") ? "التيمي" : c[0]}</b></span>`).join("")}</div>`),
  scene(3, 650, `<div class="b-dict"><div class="col"><b class="hw">(صبر)</b> الصاد والباء والراء أصول ثلاثة: الأول ${MEAN.map((m, k) => `${k ? (k === 1 ? "، والثاني " : "، والثالث ") : ""}<span class="cir" data-st="${k}" data-n="${ar(k + 1)}">${m}</span>`).join("")}.</div></div>`),
  scene(4, 700, `<div class="b-book"><div class="slips">${LATER.map((l, k) => `<span data-st="${k + 1}">${l[0]}</span>`).join("")}</div><div class="page"><p><span class="mk" data-st="0">والمعاني مطروحة في الطريق</span>، يعرفها العجمي والعربي، والبدوي والقروي، والمدني…</p><small>الحيوان، للجاحظ</small></div></div>`),
  scene(5, 900, `<div class="b-scan"><div class="photo"><i></i><i class="on2"></i><i></i><i></i><span class="beam" data-st="0"></span></div><p class="tx" data-st="1">في سالف الازمان وتلافوا الامر</p><span class="st" data-st="2">قرأه اثنان، فاتفقا</span></div>`),
  scene(6, 520, `<div class="b-cat"><div class="cc"><div class="row" data-st="0"><small>الاسم</small><b>يحيى بن سعيد الأنصاري</b></div><div class="row" data-st="1"><small>البلد</small><b>المدينة</b></div><div class="row" data-st="2"><small>الوفاة</small><b>سنة ١٤٤ هـ، أو بعدها</b></div><span class="rs" data-st="3">ثقة ثبت</span><i class="hole"></i></div></div>`)
];

/* ---------- C «ملصق»: large type that moves, on a dark poster ---------- */
const C = [
  scene(0, 300, `<div class="c-dial"><svg viewBox="0 0 120 120" aria-hidden="true">${Array.from({ length: 8 }, (_, k) => { const a0 = k / 8 * 2 * Math.PI + 0.06, a1 = (k + 1) / 8 * 2 * Math.PI - 0.06, r = 52, p = (a) => [60 + r * Math.sin(a), 60 - r * Math.cos(a)].map(v => v.toFixed(2)).join(" "); return `<path data-st="${k}" d="M${p(a0)} A${r} ${r} 0 0 1 ${p(a1)}"/>`; }).join("")}</svg><div class="mid"><b>الطويل</b><small>ثمانية أجزاء</small></div><p class="vv">${H1}</p></div>`),
  scene(1, 700, `<div class="c-one">${AYAH.map((w, k) => `<div class="w" data-st="${k}"><b>${w[0]}</b><small>${w[1]}</small></div>`).join("")}<p class="line" data-st="4">${AYAH.map((w, k) => `<span class="r${k}">${w[0]}</span>`).join(" ")}</p></div>`),
  scene(2, 420, `<div class="c-roll"><ol>${CHAIN.map((c, k) => `<li data-st="${k}">${c[0]}${c[1] ? `<small>${ar(c[1])} هـ</small>` : ""}</li>`).join("")}</ol></div>`),
  scene(3, 650, `<div class="c-root"><div class="lt"><b>ص</b><b>ب</b><b>ر</b></div><div class="mm">${MEAN.map((m, k) => `<span data-st="${k}">${m}</span>`).join("")}</div></div>`),
  scene(4, 700, `<div class="c-echo"><p data-st="0">والمعاني<br>مطروحة في الطريق</p>${LATER.map((l, k) => `<span class="e e${k}" data-st="${k + 1}"><b>${l[0]}</b>${l[2]} هـ</span>`).join("")}<span class="e e2" data-st="0"><b>الجاحظ</b>٢٥٥ هـ</span></div>`),
  scene(5, 380, `<div class="c-asm"><p>${"في سالف الازمان وتلافوا الامر".split(" ").map((w, k) => `<span data-st="${k}" style="--r:${[-14, 9, -6, 12, -10][k]}deg;--y:${[-28, 22, -18, 30, -24][k]}px">${w}</span>`).join(" ")}</p><small>من صورة مطبوع سنة ١٨٩٨</small></div>`),
  scene(6, 600, `<div class="c-big"><small data-st="0">يحيى بن سعيد الأنصاري</small><b data-st="1">١٤٤</b><div class="tg"><span data-st="2">المدينة</span><span data-st="3">ثقة ثبت</span></div></div>`)
];

const roll = [0, 1, 2, 3, 4, 5, 6, 7].map(k => `.sc[data-at="${k}"] .c-roll ol{transform:translateY(${101 - k * 48}px)}.sc[data-at="${k}"] .c-roll li[data-st="${k}"]{opacity:1;color:${k === 7 ? "#E8896F" : "#EDE6D8"}}`).join("");
const css = fs.readFileSync(here + "cards.css", "utf8").replace("/*ROLL*/", roll);
const js = fs.readFileSync(here + "cards.js", "utf8");
const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ضاد: ثلاث طرق لبطاقة الصفحة الرئيسية</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=El+Messiri:wght@400;500;600;700&family=Scheherazade+New:wght@400;500;700&family=Readex+Pro:wght@300;400;500;600;700&family=Lateef:wght@400;600&family=Amiri+Quran&display=swap">
<style>${css}</style></head>
<body>
<main>
  <header class="intro"><h1>ثلاث طرق لبطاقة الصفحة الرئيسية</h1><p>كل طريقة تعرض الأنواع السبعة، ولكل نوع فكرته: ما يُعمل عليه يظهر بالصورة التي تناسبه. اختر طريقة، ثم أبدّلها في الصفحة.</p></header>
  ${wrap("أ", "خطوط", "رسم بالحبر على الورق", "كل عمل يُرسم مخططاً هادئاً: إيقاع البيت، وأقواس الإعراب، والسند على خط الزمن، وفروع الجذر.", A)}
  ${wrap("ب", "ورق", "أشياء يُعمل عليها", "كل نص شيء تمسّه اليد: شريط عليه علامات العروض بالأحمر، وصفحة مصحف، وبطاقات رواة، وبطاقة فهرس يُختم عليها.", B)}
  ${wrap("ج", "ملصق", "حروف كبيرة تتحرك", "لوحة داكنة بحروف كبيرة: دائرة البحر، وكلمة بعد كلمة، وأسماء تصعد إلى النبي ﷺ، وسنة كبيرة للراوي.", C)}
</main>
<script>window.PROOF=${JSON.stringify(PROOF)};${js}</script>
</body></html>`;
fs.writeFileSync(here + "cards.html", html);
console.log("ok", html.length);
