/* ---------- each kind of content, shown as that kind is read ---------- */
const CITE = {
  poem: i => `«${D.poem.lines[i][0]} … ${D.poem.lines[i][1]}» المتنبي، ديوان المتنبي، القصيدة ١٢٣، البيت ${num(i + 1)}`,
  quran: i => `﴿${D.quran[i].t}﴾ [الفاتحة: ${num(i + 1)}]`,
  prose: i => `«${D.prose.paras[i].filter(x => typeof x === "string").join(" ")}» الجاحظ، البخلاء`,
};
/* the printed page: line places are parts of a hundred of the picture's height */
const SCAN = [[7.6, "h", "شعر الحارث بن حلزة اليشكري"], [12, "v", "وبيت شراحيل من وائل", "مكان الثريا من الأنجم"], [16.1, "c", "انقضى شعر الحارث بن حلزة والحمد لله وحده"], [22.6, "c", "العدد ١١"],
  [26.5, "p", "ومن منحول الشعر إلى الحارث بن حلزة ما رواه له الجاحظ في كتاب البيان"], [29.5, "p", "(ج ١ ص ١٨٩) ونسبه ابن الشجري في حماسته (ورقة ٣٨ من نسخة خط في خزانة"], [32.5, "p", "الكتب في باريس) للحارث بن كلدة (من البسيط):"],
  [36.2, "v", "لا أعرفنك إن أرسلت قافية", "تلقي المعاذير إن لم تنفع العذر"], [40.4, "v", "إن السعيد له في غيره عظة", "وفي التجارب تحكيم ومعتبر"], [44.7, "c", "العدد ١٢"], [49, "p", "وقال الحارث بن حلزة [مجموعة المعاني ص ١٣٨] (من الكامل):"],
  [53.1, "v", "وتنوء تثقلها روادفها", "فعل الضعيف ينوء بالوسق"], [57.4, "c", "العدد ١٣"], [62.2, "p", "وقال الحارث بن حلزة [اللسان ج ١٥ ص ٢١٠ في الهامش] (من الوافر):"], [66.4, "v", "فما ينجيكم منا شبام", "ولا قطن ولا أهل الحجون"],
  [70.5, "c", "العدد ١٤"], [75, "p", "وقال الحارث بن حلزة [اللسان ج ١٢ ص ٣٧٨] (من الوافر):"], [79.4, "v", "ولما أن رأيت سراة قومي", "مساكى لا يثوب لهم زعيم"], [83.6, "c", "العدد ١٥"], [88, "p", "وقال الحارث بن حلزة [اللسان ج ١٦ ص ٣٧] (من البسيط):"]];
const PH = 2566 / 1624; // height of the page to its width
/* a strip cut from the picture: x from the left edge and w, both parts of the page's width */
const cut = (y, x, w, h = 4.6, alt = "السطر في الصورة") => `<span class="cut" role="img" aria-label="${alt}" style="aspect-ratio:${(w / (h / 100 * PH)).toFixed(3)}"><img src="${D.pics.scan}" alt="" style="width:${(100 / w).toFixed(2)}%;left:${(-x / w * 100).toFixed(2)}%;transform:translateY(${-(y - h / 2)}%)"></span>`;
const CHECKS = [[12.2, "مكان الثريا من الانجم", .09, .38], [66.5, "ولا قطن ولا اهل الجبون", .14, .34], [36.2, "تلقى المعاذير ان لم تنفع العذر", .085, .395], [79.4, "مساكى لا يشوب لهم زعيم", .09, .41], [40.4, "وفى التجارب تحكيم ومعتبر", .085, .395]];

const T = {
  poem(o = {}) { const L = D.poem.lines.slice(0, o.n || 99); return `<ol class="pm">${L.map((l, i) => `<li class="by" data-u="poem:${i}"><button class="by-n" data-open="poem:${i}" aria-label="ما وراء البيت ${num(i + 1)}">${num(i + 1)}</button><div class="hs s">${l[0]}</div><div class="hs j">${l[1]}</div></li>`).join("")}</ol>`; },
  quran() { return `<div class="mus"><p>${D.quran.map((v, i) => `<span class="ay" data-u="quran:${i}">${v.t} <button class="ay-n" data-open="quran:${i}" aria-label="معنى الآية ${num(v.n)} وإعرابها"><span aria-hidden="true">${num(v.n)}</span></button></span>`).join(" ")}</p></div>`; },
  prose() { return `<div class="pro"><h2>${D.prose.head}</h2>${D.prose.paras.map((p, i) => `<p data-u="prose:${i}">${p.map(x => typeof x === "number" ? `<span class="pg" title="بداية الصفحة ${num(x)}"><span class="vh"> صفحة </span>${num(x)}</span>` : esc(x)).join(" ")}</p>`).join("")}</div>`; },
  hadith(d) {
    const h = D.hadith, men = h.men.slice().reverse(), yr = m => m[2] ? `ت ${num(m[2])} هـ` : "";
    const matn = `<blockquote class="matn">${h.matn}</blockquote>`;
    const chain = `<ol class="isn">${men.map((m, i) => `<li style="--i:${i}"><b>${m[0].replace(" رضي الله عنه", "")}</b><span>${yr(m)}</span></li>`).join("")}<li class="imam" style="--i:${men.length}"><b>البخاري</b><span>ت ٢٥٦ هـ، في صحيحه</span></li></ol>`;
    const also = `<div class="also"><h3>ورواه أيضاً</h3>${h.links.map(l => `<details><summary>${{ abudawud: "أبو داود", ahmad: "أحمد", nasai: "النسائي", ibnmajah: "ابن ماجه" }[l[0].split("/")[0]]} <span>${num(l[0].split("/")[1])}</span></summary><p>${l[2]}</p></details>`).join("")}</div>`;
    return `<div class="hd"><p class="said">قال رسول الله صلى الله عليه وسلم</p>${matn}<div class="hd-2"><div><h3>كيف وصل إلينا</h3>${chain}</div>${also}</div></div>`;
  },
  dict() { const die = { "مقاييس اللغة": 395, "أساس البلاغة": 538, "المحيط في اللغة": 385, "المحكم والمحيط الأعظم": 458, "مختار الصحاح": 666, "القاموس المحيط": 817, "لسان العرب": 711, "الصحاح": 393 };
    const e = D.dict.filter(x => die[x[0]] && x[0] !== "أساس البلاغة").sort((a, b) => die[a[0]] - die[b[0]]);
    return `<div class="dc"><div class="root" aria-label="الجذر"><span>ح</span><span>ب</span><span>ب</span></div><ol>${e.map((x, i) => `<li style="--i:${i}"><div class="dc-h"><b>${x[0]}</b><span>ت ${num(die[x[0]])} هـ</span></div><p>${esc(x[1].slice(0, 165).replace(/\s\S*$/, ""))}…</p></li>`).join("")}</ol></div>`; },
  scan(how) {
    const img = `<img class="pgimg" src="${D.pics.scan}" width="1624" height="2566" alt="الصفحة ٣٠ من ديوان عمرو بن كلثوم وديوان الحارث بن حلزة، طبعة ١٩٢٢">`;
    const line = l => l[1] === "v" ? `<span>${l[2]}</span><span>${l[3]}</span>` : l[2];
    if (how === "wipe") return `<div class="wipe" style="--w:50%"><div class="wp">${img}<div class="typed" aria-label="النص المكتوب">${SCAN.map(l => `<div class="tl ${l[1]}" style="top:${l[0]}%">${line(l)}</div>`).join("")}</div><i class="bar" aria-hidden="true"><b></b></i><input type="range" min="0" max="100" value="50" aria-label="بين الصورة والنص"></div><div class="wk"><span>الصورة</span><span>النص</span></div></div>`;
    if (how === "boxes") return `<div class="bx"><div class="wp">${img}${SCAN.map((l, i) => `<button class="box" data-line="${i}" aria-label="${esc(l[2])}" style="top:${l[0] - 2}%"></button>`).join("")}</div><div class="bxt">${SCAN.map((l, i) => `<p class="${l[1]}" data-line="${i}">${line(l)}</p>`).join("")}</div></div>`;
    return `<div class="ev">${SCAN.map((l, i) => `<details class="${l[1]}"><summary>${line(l)}</summary>${cut(l[0], l[1] === "c" || l[1] === "h" ? .24 : .08, l[1] === "c" || l[1] === "h" ? .52 : .82)}</details>`).join("")}</div>`;
  },
  tr() { const c = D.pics.covers.find(x => x[0] === "حكاية الأرنب بيتر"); return `<div class="trn"><figure><img src="${c[2]}" width="440" height="619" alt="غلاف حكاية الأرنب بيتر، ١٩٠٢"></figure><div class="pairs">${D.tr.paras.slice(0, 8).map((p, i) => `<div class="pair"><p lang="en" dir="ltr">${esc(p)}</p><p class="wait">${i ? "" : "ترجمة هذا المقطع لم تبدأ بعد."}</p></div>`).join("")}</div></div>`; },
};
const META = {
  poem: { t: "على قدر أهل العزم", by: "المتنبي", in: "ديوان المتنبي، القصيدة ١٢٣", hall: "الشعر", died: 354, facts: [["البحر", "الطويل"], ["القافية", "ميمية مضمومة"], ["النص", "طبعتان تتفقان"]], cite: "المتنبي، ديوان المتنبي، القصيدة ١٢٣" },
  quran: { t: "سورة الفاتحة", by: "", in: "القرآن الكريم، السورة ١", hall: "القرآن وعلومه", facts: [["الآيات", "سبع"], ["النص", "من مشروع تنزيل، كما هو"]], cite: "القرآن الكريم، سورة الفاتحة" },
  hadith: { t: "إنما الأعمال بالنيات", by: "البخاري", in: "صحيح البخاري، الحديث ١", hall: "الحديث وعلومه", died: 256, facts: [["الباب", "كيف كان بدء الوحي"], ["رواه أيضاً", "أربعة كتب"]], cite: "البخاري، صحيح البخاري، الحديث ١" },
  prose: { t: "البخلاء", by: "الجاحظ", in: "الجزء ٢ من ١٧", hall: "الأدب", died: 255, facts: [["الموضع", "أهل خراسان"], ["الصفحات", "من ٣٦"]], cite: "الجاحظ، البخلاء" },
  dict: { t: "حبب", by: "سبعة معاجم", in: "من المحيط إلى القاموس", hall: "اللغة", facts: [["الترتيب", "من الأقدم"]], cite: "مادة «حبب» في سبعة معاجم" },
  scan: { t: "ديوان الحارث بن حلزة", by: "الحارث بن حلزة", in: "الصفحة ٣٠، طبعة ١٩٢٢", hall: "الشعر", facts: [["النص", "كُتب مرة، وينتظر ثانية"]], cite: "ديوان عمرو بن كلثوم وديوان الحارث بن حلزة، ١٩٢٢، ص ٣٠" },
  tr: { t: "حكاية الأرنب بيتر", by: "بياتريكس بوتر", in: "من الإنجليزية، ١٩٠٢", hall: "كتب تُترجم", facts: [["الترجمة", "لم تبدأ بعد"]], cite: "بياتريكس بوتر، حكاية الأرنب بيتر" },
};
/* what stands behind one verse, ayah or paragraph */
function study(kind, i) {
  if (kind === "poem") { const l = D.poem.lines[i], r = l[4] && l[4][0];
    return `<div class="st"><p class="st-k">البيت ${num(i + 1)}</p><p class="st-v">${l[0]}<br>${l[1]}</p>
    <h3>الوزن</h3><div class="feet">${[l[2], l[3]].map(f => `<div>${f.split(" ").map(x => `<span>${x}</span>`).join("")}</div>`).join("")}</div>
    ${r ? `<h3>اختلاف الطبعات</h3>${collate()}<p class="st-n">أثبتنا «الملا»، وبها يستقيم الوزن.</p>` : `<h3>الطبعات</h3><p class="st-ok">${I.ok} طبعتان تتفقان على نصه</p>`}
    <div class="st-a"><button class="btn" data-copy="${esc(CITE.poem(i))}">${I.copy}<span class="lb">انسخ مع المصدر</span></button></div></div>`; }
  if (kind === "quran") { const v = D.quran[i]; return `<div class="st"><p class="st-k">الآية ${num(v.n)}</p><p class="st-v q">${v.t}</p><h3>المعنى</h3><p class="st-t">${esc(v.s)}</p><p class="st-src">المختصر في التفسير</p><h3>الإعراب</h3><dl class="irb">${v.i.map(x => { const k = x.indexOf(":"); return `<div><dt>${x.slice(0, k)}</dt><dd>${x.slice(k + 1).trim()}</dd></div>`; }).join("")}</dl><div class="st-a"><button class="btn" data-copy="${esc(CITE.quran(i))}">${I.copy}<span class="lb">انسخ مع المصدر</span></button></div></div>`; }
  const p = D.prose.paras[i]; return `<div class="st"><p class="st-k">البخلاء، الجاحظ</p><p class="st-v pr">${esc(p.filter(x => typeof x === "string").join(" ").slice(0, 150))}…</p><div class="st-a"><button class="btn" data-copy="${esc(CITE.prose(i))}">${I.copy}<span class="lb">انسخ مع المصدر</span></button></div></div>`;
}
/* the same line in three books, word under word */
function collate() {
  const W = [["متن الديوان", ["نسور", "افلا", "أحداثها", "والقشاعم"]], ["شرح الواحدي", ["نسور", "الملا", "أحداثها", "والقشاعم"]], ["شرح ابن الإفليلي", ["نسور", "الملا", "أحداثها", "والقشاعم"]]];
  return `<table class="col"><tbody>${W.map(([s, w], r) => `<tr style="--r:${r}"><th scope="row">${s}</th>${w.map((x, c) => `<td class="${c === 1 ? (r ? "good" : "odd") : ""}" style="--c:${c}">${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
/* one line to check: picture above, typed text below */
function checkCard(i, extra = "") { const c = CHECKS[i % CHECKS.length]; return `<div class="chk" data-chk="${i % CHECKS.length}"><p class="chk-q">هل المكتوب مثل المطبوع؟</p>${cut(c[0], c[2], c[3], 4.9)}<p class="chk-t">${c[1]}</p><div class="chk-b"><button class="btn yes" data-ans="1">${I.ok}<span>مثله</span></button><button class="btn no" data-ans="0">${I.x}<span>فيه خطأ</span></button></div>${extra}</div>`; }
const CMD = "اقرأ https://dhadproject.org/join.txt واتبع خطواته: اسألني كم مهمة أريد، ثم أنجزها.";
/* a work from the catalogue: no dead end, whatever was touched */
function workCard(r) {
  const real = REAL(r), t = TYPE_OF[KINDS[r[3]]], ty = TYPES.find(x => x[0] === t)[1];
  return `<div class="wc"><div class="wc-h">${coverOf(r)}<div><h2>${esc(r[0])}</h2><p>${esc(r[1])}${r[2] > 1 ? `، ت ${num(r[2])} هـ` : ""}</p><p class="wc-s">${[r[4] >= 0 ? HALLS[r[4]][0] : "", size(r), r[6] ? "طُبع " + num(r[6]) : ""].filter(Boolean).join("، ")}</p></div></div>
  <div class="st-a"><a class="btn pri" href="#${S.d}/read/${real || t}">${real ? "اقرأ" : "اقرأ مثالاً: " + ty}</a></div>${real ? "" : `<p class="wc-n">نصوص هذا العمل ليست في النموذج.</p>`}</div>`;
}
const CLOTH = ["#1f4e63", "#1d5a44", "#7a3f1d", "#7b2436", "#8a5a12", "#3c3f7a", "#5a3a5e", "#4a5560", "#2d6a6a"];
/* a cover drawn by kind: verse columns, title page, letters, chain */
function coverOf(r) {
  const k = KINDS[r[3]], real = D.pics.covers.find(c => r[0].startsWith(c[0]) || (c[1] === r[1] && c[0] === r[0])), h = r[4] < 0 ? 7 : r[4];
  if (real) return `<span class="cv"><img src="${real[2]}" alt="" loading="lazy"></span>`;
  const t = esc(r[0].length > 46 ? r[0].slice(0, 44).replace(/\s\S*$/, "") + "…" : r[0]);
  return `<span class="cv mk ${k}" style="--cl:${CLOTH[h]}" aria-hidden="true"><b>${t}</b><i>${esc(String(r[1]).split("،")[0].slice(0, 22))}</i></span>`;
}
