/* ---------- each kind of content, shown as that kind is read ---------- */
const CITE = {
  poem: i => `«${D.poem.lines[i][0]} … ${D.poem.lines[i][1]}» المتنبي، ديوان المتنبي، القصيدة ١٢٣، البيت ${num(i + 1)}`,
  quran: i => `﴿${D.quran[i].t}﴾ [${suraName(SURA)}: ${num(i + 1)}]`,
  prose: i => `"${D.prose.paras[i].filter(x => typeof x === "string").join(" ")}" الجاحظ، البخلاء`,
};
/* the printed page, typed as it stands: line places are parts of a hundred of the picture's height */
const SCAN = [[8.3, "c", "٥٤٨"], [12.5, "p", "اى أتاهم مَساؤُهم يفترشون الحريرَ فبيّتهم وقتلهم ليلا حتّى جُدّلوا على الارض مقتولين مع الصباح"], [15.8, "v", "ومَنْ فى كَفِّهِ منهم قَناةٌ", "كمَنْ فى كَفِّهِ مِنْهُمْ خِضابُ", "٣٨"], [19, "p", "اى صار الرجال كالنساء تخاذُلا وانقيادا واعطاء باليد"],
  [22.3, "v", "بَنو قَتْلَى أبيك بأَرْضِ نَجْدٍ", "ومَن أَبْقَى وأَبْقَتْهُ الحِرابُ", "٣٩"], [25.6, "p", "يريد ما كان من ابى الهيجاء والدِ سيف الدولة مع بنى كلاب من الحرب"], [28.9, "v", "عَفا عَنْهُمْ وأَعْتَقَهُمْ صِغارا", "وفى أعناقِ أَكْثَرِهِم سِخابُ", "٤٠"],
  [32.1, "p", "يريد انّ والدَك قتلَ آباءهم وعفا عن الابناء فأعتقهم وهم صغار متقلّدو قلائدَ والسخاب قلادة"], [35.5, "p", "من قرنفل يلبسها الصبيان"], [38.7, "v", "فكُلُّكُمْ أَتَى مَأْتَى أبيهِ", "وكُلُّ فَعالِ كُلِّكُمُ عُجابُ", "٤١"],
  [42, "p", "اى هم تقيّلوا آباءهم فى الخطأ وأنت تقيّلت اباك فى العفو ففعلهم عجبٌ حين عصوك ولم يعتبروا"], [45.3, "p", "بآبائهم وفعلك ايضا عجبٌ فى المنّ عليهم والابقاء على باقيهم"], [48.6, "v", "كَذا فَلْيَسْرِ مَنْ طَلَبَ الأعادى", "ومِثْلُ سُراكَ فَلْيَكُنِ الطِلابُ", "٤٢"],
  [51.8, "p", "وقال يمدحه ويذكر بناءه ثغر الحدث ومنازلتَه اصنافَ جيش الروم سنة ٣٤٣"], [55.2, "v", "عَلى قَدْرِ أَهْلِ العَزْمِ تَأْتى العَزائِمُ", "وتَأْتى على قَدْرِ الكِرامِ المَكارِمُ", "١"], [58.4, "p", "العزيمة ما يُعزم عليه من الأمر يقول العزائم انّما تكون على قدر اصحاب العزم فمنْ كان كبيرَ"],
  [61.7, "p", "الهمّة قوىَّ العزم عظُم الامر الّذى يَعزِم عليه وكذالك المكارم انّما تكون على قدر اهلها فمن"], [65, "p", "كان اكرمَ كان ما يأتيه من المكرمات اعظمَ والمعنى انّ الرجال قَوالبُ الاحوالِ فاذا صغُروا"], [68.2, "p", "صغُرت واذا كُبروا كُبرت وهذا كقول عبد الله بن طاهر ، إِنَّ الفُتوحَ على قَدْرِ المُلوكِ وهِمَّـاتِ"], [71.5, "p", "الوُلاةِ وإِقْدامِ المَقاديمِ ،"],
  [74.8, "v", "وتَعْظُمُ فى عَيْنِ الصَغيرِ صِغارُها", "وتَصْغُرُ فى عَيْنِ العَظيمِ العَظائِمُ", "٢"], [78, "p", "اى صغارُ الأمورِ عظيمةٌ فى عين الصغيرِ القدر وعظامها صغيرة فى عين العظيمِ القدر"], [81.3, "v", "يُكَلِّفُ سيفُ الدولَةِ الجَيْشَ هَمَّهُ", "وقد عَجَزَتْ عنه الجُيوشُ الخَضارِمُ", "٣"],
  [84.6, "p", "يكلّف جيشَه ما فى همّته من الغزوات والغارات ولا يقوم بتحمُّل ذلك الجيوشُ الكثيرة لأنّ ما"], [87.9, "p", "فى همّته ليس فى طاقةِ البشر تحمُّلُه والخِضرِم الكثير العظيم والرواية الصحيحة الجيوش والبحورُ"], [91.2, "p", "لا وجهَ له فى المعنى ومن رواه غالطٌ وانّما اتى من لفظ الخضارم ظنّا انّ الخضرِم لا يكون"]];
const PH = 1622 / 1200; // height of the page to its width
/* a strip cut from the picture: x from the left edge and w, both parts of the page's width */
const cut = (y, x, w, h = 4, alt = "السطر في الصورة", pic = "scan") => `<span class="cut" role="img" aria-label="${alt}" style="aspect-ratio:${(w / (h / 100 * PH)).toFixed(3)}"><img src="${D.pics[pic]}" alt="" style="width:${(100 / w).toFixed(2)}%;left:${(-x / w * 100).toFixed(2)}%;transform:translateY(${-(y - h / 2)}%)"></span>`;

const T = {
  poem(o = {}) { const L = D.poem.lines.slice(0, o.n || 99); return `<ol class="pm">${L.map((l, i) => `<li class="by" data-u="poem:${i}"><button class="by-n" data-open="poem:${i}" aria-label="ما وراء البيت ${num(i + 1)}">${num(i + 1)}</button><div class="hs s">${l[0]}</div><div class="hs j">${l[1]}</div></li>`).join("")}</ol>`; },
  quran() { return `<div class="mus">${SURA > 1 ? `<p class="bsm">${D.basmala}</p>` : ""}<p>${D.quran.map((v, i) => `<span class="ay" data-u="quran:${i}">${v.t} <button class="ay-n" data-open="quran:${i}" aria-label="معنى الآية ${num(v.n)} وإعرابها"><span aria-hidden="true">${num(v.n)}</span></button></span>`).join(" ")}</p></div>`; },
  prose() { return `<div class="pro"><h2>${D.prose.head}</h2>${D.prose.paras.map((p, i) => `<p data-u="prose:${i}">${p.map(x => typeof x === "number" ? `<span class="pg" title="بداية الصفحة ${num(x)}"><span class="vh"> صفحة </span>${num(x)}</span>` : esc(x)).join(" ")}</p>`).join("")}</div>`; },
  hadith(d) {
    const h = D.hadith, men = h.men.slice().reverse(), yr = m => m[2] ? `ت ${num(m[2])} هـ` : "";
    const matn = `<blockquote class="matn">${h.matn}</blockquote>`;
    const N6 = men.length - 1, chain = `<ol class="isn${S.full ? " op" : ""}">${men.map((m, i) => S.full ? `<li style="--i:${i}">${manOf(m, N6 - i)}</li>` : `<li style="--i:${i}"><b>${m[0].replace(" رضي الله عنه", "")}</b><span>${yr(m)}</span></li>`).join("")}<li class="imam" style="--i:${men.length}"><b>البخاري</b><span>ت ٢٥٦ هـ، في صحيحه</span></li></ol>`;
    const also = `<div class="also"><h3>ورواه أيضاً</h3>${h.links.map(l => `<details><summary>${{ abudawud: "أبو داود", ahmad: "أحمد", nasai: "النسائي", ibnmajah: "ابن ماجه" }[l[0].split("/")[0]]} <span>${num(l[0].split("/")[1])}</span></summary><p>${l[2]}</p></details>`).join("")}</div>`;
    return `<div class="hd"><p class="said">قال رسول الله صلى الله عليه وسلم</p>${matn}<div class="hd-x"><h3>شرحه</h3>${h.ex.t.map(p => `<p>${esc(p)}</p>`).join("")}<ul>${h.ex.hints.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="st-src">${h.ex.by}</p></div>${S.full ? hadithWords() : ""}<div class="hd-2"><div><h3>كيف وصل إلينا</h3>${chain}</div>${also}</div></div>`;
  },
  dict() {
    const sabr = S.q.w === "sabr", die = Object.fromEntries(X.dicts.map(x => [x[0], x[2]])), alt = { "القاموس المحيط": 817, "مختار الصحاح": 666 }, y = n => die[n] || alt[n] || 0, e = (sabr ? X.sabr : D.dict.filter(x => x[0] !== "أساس البلاغة")).filter(x => y(x[0])).sort((a, b) => y(a[0]) - y(b[0]));
    return `<div class="dc"><form class="wdf" data-word><input aria-label="كلمة" placeholder="كلمة أخرى، مثل: صبر"><button class="btn">ابحث</button></form><div class="root" aria-label="الجذر">${(sabr ? "صبر" : "حبب").split("").map(c => `<span>${c}</span>`).join("")}</div>${S.full ? entryOf() : ""}<ol>${e.map((x, i) => `<li style="--i:${i}"><div class="dc-h"><b>${x[0]}</b><span>ت ${num(y(x[0]))} هـ</span></div><p>${esc(x[1].slice(0, 165).replace(/\s\S*$/, ""))}…</p></li>`).join("")}</ol></div>`; },
  scan(how) {
    const img = `<img class="pgimg" src="${D.pics.scan}" width="1200" height="1622" alt="الصفحة ٥٤٨ من ديوان أبي الطيب المتنبي بشرح الواحدي، طبعة ١٨٦١">`;
    const line = l => l[1] === "v" ? `<span><small>${l[4]}</small>${l[2]}</span><span>${l[3]}</span>` : l[2];
    if (how === "wipe") return `<div class="wipe" style="--w:50%"><div class="wp">${img}<div class="typed" aria-label="النص المكتوب">${SCAN.map(l => `<div class="tl ${l[1]}" style="top:${l[0]}%">${line(l)}</div>`).join("")}</div><i class="bar" aria-hidden="true"><b></b></i><input type="range" min="0" max="100" value="50" aria-label="بين الصورة والنص"></div><div class="wk"><span>الصورة</span><span>النص</span></div></div>`;
    if (how === "boxes") return `<div class="bx"><div class="wp">${img}${SCAN.map((l, i) => `<button class="box" data-line="${i}" aria-label="${esc(l[2])}" style="top:${l[0] - 2}%"></button>`).join("")}</div><div class="bxt">${SCAN.map((l, i) => `<p class="${l[1]}" data-line="${i}">${line(l)}</p>`).join("")}</div></div>`;
    return `<div class="ev">${SCAN.map((l, i) => `<details class="${l[1]}"><summary>${line(l)}</summary>${cut(l[0], l[1] === "c" ? .3 : l[1] === "v" ? .12 : .09, l[1] === "c" ? .4 : l[1] === "v" ? .75 : .78)}</details>`).join("")}</div>`;
  },
  tr() { if (S.full) return `<div class="trn one">${aliceCover()}<div class="pro">${Z.alice.map((p, i) => i ? `<p>${p}</p>` : `<h2>${p}</h2>`).join("")}</div></div>`; const c = D.pics.covers.find(x => x[0] === "مغامرات أليس في بلاد العجائب"); return `<div class="trn"><figure><img src="${c[2]}" width="400" height="552" alt="غلاف مغامرات أليس في بلاد العجائب"></figure><div class="pairs">${D.tr.paras.slice(0, 8).map((p, i) => `<div class="pair"><p lang="en" dir="ltr">${esc(p)}</p><p class="wait">${i ? "" : "ترجمة هذا المقطع لم تبدأ بعد."}</p></div>`).join("")}</div></div>`; },
};
const META = {
  poem: { t: "على قدر أهل العزم", by: "المتنبي", in: "ديوان المتنبي، القصيدة ١٢٣", hall: "الشعر", died: 354, get facts() { return [["البحر", "الطويل"], ["القافية", "ميمية مضمومة"], ...(S.full ? Z.poem.facts : [])]; }, cite: "المتنبي، ديوان المتنبي، القصيدة ١٢٣" },
  quran: { get t() { return "سورة " + suraName(SURA); }, by: "", get in() { return "القرآن الكريم، السورة " + num(SURA); }, hall: "القرآن وعلومه", get facts() { return [["الآيات", num(D.quran.length)], ["النص", "من مشروع تنزيل، كما هو"]]; }, get cite() { return "القرآن الكريم، سورة " + suraName(SURA); } },
  hadith: { t: "إنما الأعمال بالنيات", by: "البخاري", in: "صحيح البخاري، الحديث ١", hall: "الحديث وعلومه", died: 256, get facts() { return [["الباب", "كيف كان بدء الوحي"], ["رواه أيضاً", S.full ? "خمسة كتب" : "أربعة كتب"]]; }, cite: "البخاري، صحيح البخاري، الحديث ١" },
  prose: { t: "البخلاء", by: "الجاحظ", in: "الجزء ٢ من ١٧", hall: "الأدب", died: 255, get facts() { return [["الموضع", "أهل خراسان"], ...(S.full ? [["موضوعه", Z.prose.about]] : []), ["الصفحات", "من ٣٦"]]; }, cite: "الجاحظ، البخلاء" },
  dict: { get t() { return S.q.w === "sabr" ? "صبر" : "حبب"; }, by: "في سبعة معاجم", in: "", hall: "اللغة", facts: [["الترتيب", "من الأقدم"]], get cite() { return `مادة «${this.t}» في سبعة معاجم، ضاد`; } },
  scan: { t: "ديوان أبي الطيب المتنبي", by: "بشرح الواحدي", in: "الصفحة ٥٤٨، طبعة ١٨٦١", hall: "الشعر", get facts() { return [["الصورة", "مكتبة الإسكندرية"], ["النص", S.full ? "كُتب مرتين، واتفقت القراءتان" : "كُتب مرة، وينتظر ثانية"]]; }, cite: "ديوان أبي الطيب المتنبي بشرح الواحدي، ١٨٦١، ص ٥٤٨" },
  tr: { t: "مغامرات أليس في بلاد العجائب", by: "لويس كارول", in: "من الإنجليزية، الفصل ١ من ١٢", hall: "كتب تُترجم", get facts() { return [["الأصل", "مشروع غوتنبرغ"], ["الترجمة", S.full ? "متطوّعو ضاد" : "لم تبدأ بعد"]]; }, cite: "لويس كارول، مغامرات أليس في بلاد العجائب" },
};
/* what stands behind one verse, ayah or paragraph */
function study(kind, i) {
  if (kind === "poem") { const l = D.poem.lines[i], r = l[4] && l[4][0];
    return `<div class="st"><p class="st-k">البيت ${num(i + 1)}</p><p class="st-v">${l[0]}<br>${l[1]}</p>${S.full ? `<h3>المعنى</h3><p class="st-t">${Z.poem.lines[i].m}</p><h3>الكلمات</h3>${pairsOf(Z.poem.lines[i].w)}${rootChips(Z.poem.roots[i])}${Z.poem.lines[i].r ? `<h3>البلاغة</h3><p class="st-n">${Z.poem.lines[i].r}</p>` : ""}` : ""}
    <h3>الوزن</h3><div class="feet">${[l[2], l[3]].map(f => `<div>${f.split(" ").map(x => `<span>${x}</span>`).join("")}</div>`).join("")}</div>
    ${r && r.note ? `<h3>اختلاف الطبعات</h3><p class="st-n">${r.note}</p>` : r ? `<h3>اختلاف الطبعات</h3>${collate()}<p class="st-n">أثبتنا «الملا»، وبها يستقيم الوزن.</p>` : `<h3>الطبعات</h3><p class="st-ok">${I.ok} طبعتان تتفقان على نصه</p>`}${S.full ? `<div class="st-f">${fold("الإعراب", lineIrab(i))}${wahidi(i)}${poemCites(i)}</div>` : ""}
    <div class="st-a"><button class="btn" data-copy="${esc(CITE.poem(i))}">${I.copy}<span class="lb">انسخ مع المصدر</span></button></div></div>`; }
  if (kind === "quran") { const v = D.quran[i]; return `<div class="st"><p class="st-k">الآية ${num(v.n)}</p><p class="st-v q">${v.t}</p><h3>المعنى</h3><p class="st-t">${esc(v.s)}</p><p class="st-src">المختصر في التفسير</p>${S.full && serajOf(i).length ? `<h3>الكلمات</h3>${pairsOf(serajOf(i))}<p class="st-src">السراج في بيان غريب القرآن</p>` : ""}${S.full ? rootsOf(v) : ""}<h3>الإعراب</h3><dl class="irb">${v.i.map(x => { const k = x.indexOf(":"); return `<div><dt>${x.slice(0, k)}</dt><dd>${x.slice(k + 1).trim()}</dd></div>`; }).join("")}</dl>${S.full ? `<div class="st-f">${gramOf(i)}</div>` : ""}<div class="st-a"><button class="btn" data-copy="${esc(CITE.quran(i))}">${I.copy}<span class="lb">انسخ مع المصدر</span></button></div></div>`; }
  const p = D.prose.paras[i]; return `<div class="st"><p class="st-k">البخلاء، الجاحظ</p><p class="st-v prq">${esc(p.filter(x => typeof x === "string").join(" ").slice(0, 150).replace(/\s\S*$/, ""))}…</p>${S.full && Z.prose.notes[i].length ? `<h3>الحواشي</h3>${pairsOf(Z.prose.notes[i])}` : ""}<div class="st-a"><button class="btn" data-copy="${esc(CITE.prose(i))}">${I.copy}<span class="lb">انسخ مع المصدر</span></button></div></div>`;
}
/* the same line in three books, word under word */
function collate() {
  const W = [["متن الديوان", ["نسور", "افلا", "أحداثها", "والقشاعم"]], ["شرح الواحدي", ["نسور", "الملا", "أحداثها", "والقشاعم"]], ["شرح ابن الإفليلي", ["نسور", "الملا", "أحداثها", "والقشاعم"]]];
  return `<table class="col"><tbody>${W.map(([s, w], r) => `<tr style="--r:${r}"><th scope="row">${s}</th>${w.map((x, c) => `<td class="${c === 1 ? (r ? "good" : "odd") : ""}" style="--c:${c}">${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
const CMD = "اقرأ https://dhadproject.org/join.txt واتبع خطواته: اسألني كم مهمة أريد، ثم أنجزها.";
/* a work from the catalogue: no dead end, whatever was touched */
function workCard(r) {
  const real = REAL(r), t = TYPE_OF[KINDS[r[3]]], ty = TYPES.find(x => x[0] === t)[1];
  return `<div class="wc"><div class="wc-h">${coverOf(r)}<div><h2>${esc(r[0])}</h2><p>${esc(r[1])}${r[2] > 1 ? `، ت ${num(r[2])} هـ` : ""}</p><p class="wc-s">${[r[4] >= 0 ? HALLS[r[4]][0] : "", size(r), r[6] ? "طُبع " + num(r[6]) : ""].filter(Boolean).join("، ")}</p></div></div>
  <div class="st-a"><a class="btn pri" href="#read/${real || t}">${real ? "اقرأ" : "اقرأ مثالاً: " + ty}</a></div>${real ? "" : `<p class="wc-n">نصوص هذا العمل ليست في النموذج.</p>`}</div>`;
}
const CLOTH = ["#1f4e63", "#1d5a44", "#7a3f1d", "#7b2436", "#8a5a12", "#3c3f7a", "#5a3a5e", "#4a5560", "#2d6a6a"];
/* a cover drawn by kind: verse columns, title page, letters, chain */
function coverOf(r) {
  const k = KINDS[r[3]], real = D.pics.covers.find(c => r[0].startsWith(c[0]) || (c[1] === r[1] && c[0] === r[0])), h = r[4] < 0 ? 7 : r[4];
  if (real) return `<span class="cv"><img src="${real[2]}" alt=""></span>`;
  const t = esc(r[0].length > 46 ? r[0].slice(0, 44).replace(/\s\S*$/, "") + "…" : r[0]);
  return `<span class="cv mk ${k}" style="--cl:${CLOTH[h]}" aria-hidden="true"><b>${t}</b><i>${esc(String(r[1]).split("،")[0].slice(0, 22))}</i></span>`;
}
