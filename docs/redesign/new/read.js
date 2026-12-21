/* The reading pages. Every one is built the same way: the text in the middle (matn), and beside it a margin (hashiya)
   that answers whatever is chosen in the text. On a phone the margin rises from the foot of the screen. */
const crumbs = L => `<nav class="cr" aria-label="المسار">${L.map(([t, h]) => h ? `<a href="#${h}">${t}</a>` : `<span aria-current="page">${t}</span>`).join("")}</nav>`;
const pairs = L => `<dl class="wd">${L.map(([w, m]) => `<div><dt>${w}</dt><dd>${m}</dd></div>`).join("")}</dl>`;
const by = L => `<div class="by"><h3>من عمل على هذا النص</h3><p>${L.map(([w, a, b]) => `<span><b>${w}</b>${dot()}<bdi>${a}</bdi>${b ? `${dot()}<bdi>${b}</bdi>` : ""}</span>`).join("")}</p></div>`;
/** The page: who = colour of its door, tabs = the notes its kind has. notes(tab, i) writes the margin for place i. */
function reader({ door, trail, title, sub, facts = [], tools = "", matn, tabs, foot = "", state = 2, wide = "" }) {
  return `<article class="rd d-${door} ${wide}"><header class="rh"><div class="wrap">${letter(door, "rh-l")}<div>${crumbs(trail)}<h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${facts.length ? `<dl>${facts.map(([a, b, h]) => `<div><dt>${a}</dt><dd>${h ? `<a href="#${h}">${b}</a>` : b}</dd></div>`).join("")}</dl>` : ""}</div></header>
<div class="wrap rb"><section class="mt" aria-label="النص"><div class="mt-t">${trust(state)}<span class="sp"></span>${tools}<button class="chip" data-size aria-label="حجم الخط">أ<small>أ</small></button><button class="chip" data-copy aria-label="انسخ بمصدره">${I.copy}<span>انسخ بمصدره</span></button></div>${matn}${foot}</section>
<button class="hs-o" id="hs-o"><span></span></button><aside class="hs" id="hs" aria-label="الحاشية"><div class="hs-in"><button class="hs-x ib" aria-label="أغلق الحاشية">${I.x}</button><p class="hs-h" id="hs-h"></p><div class="tabs" role="tablist">${tabs.map((t, i) => `<button role="tab" aria-selected="${!i}" data-tab="${t[0]}">${t[1]}</button>`).join("")}</div><div class="hs-b" id="hs-b" role="tabpanel"></div></div></aside></div></article>`;
}
/** Joins the text to its margin. places: every [data-i] in the text can be chosen; head(i) names it; note(tab, i) answers. */
function margin(m, { head, note, start = 0, cite, go }) {
  const hs = $("#hs", m), b = $("#hs-b", m); let i = start, tab = $("[data-tab]", hs).dataset.tab;
  const draw = () => { $("#hs-h", m).innerHTML = head(i); $("#hs-o span", m).innerHTML = `<b>${head(i)}</b>${$(`[data-tab="${tab}"]`, hs).textContent}`; b.innerHTML = note(tab, i) || `<p class="no">${dot("o")}لا شيء هنا بعد. <a href="#give">تطوّع لكتابته</a></p>`; b.scrollTop = 0; b.classList.remove("in"); void b.offsetWidth; b.classList.add("in"); $$("[data-tab]", hs).forEach(x => x.setAttribute("aria-selected", x.dataset.tab === tab)); $$("[data-i]", m).forEach(x => x.classList.toggle("on", x.dataset.i === String(i))); };
  const op = $("#hs-o", m); op.onclick = () => sheet(true); const sheet = on => { document.body.classList.toggle("sheet", on); };
  m.addEventListener("click", e => { const p = e.target.closest("[data-i]"), t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; draw(); } else if (p) { i = isNaN(p.dataset.i) ? p.dataset.i : +p.dataset.i; if (p.dataset.to) tab = p.dataset.to; draw(); sheet(true); if (innerWidth < 1000) setTimeout(() => { const r = p.getBoundingClientRect(); if (r.bottom > innerHeight * .42 || r.top < 70) scrollBy({ top: r.top - 90, behavior: "smooth" }); }, 60); } });
  m.addEventListener("keydown", e => { const p = e.target.closest?.("[data-i][tabindex]"); if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); p.click(); } });
  let y0 = 0; const grip = $("#hs-h", hs); grip.onpointerdown = e => { y0 = e.clientY; grip.setPointerCapture(e.pointerId); }; grip.onpointermove = e => { if (y0 && e.clientY - y0 > 46) { y0 = 0; sheet(false); } }; grip.onpointerup = () => y0 = 0;
  $(".hs-x", hs).onclick = () => sheet(false); window.shut = () => sheet(false);
  const sz = $("[data-size]", m), S = [1, 1.14, 1.3, .9]; let k = 0; if (sz) sz.onclick = () => { k = (k + 1) % S.length; m.style.setProperty("--z", S[k]); };
  const cp = $("[data-copy]", m); const say = t => $("span", cp).textContent = t; if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(cite(i)); say("نُسخ"); } catch { say("لم يُنسخ"); } setTimeout(() => say("انسخ بمصدره"), 1600); };
  draw(); go?.(n => { i = n; draw(); });
}

/* ---------- a poem ---------- */
const PL = D.poem.lines, wordsOf = l => [...l.a.split(" "), ...l.b.split(" ")];
const said = c => `<figure class="qt"><blockquote>${esc(c.t).replace(/ ?%~% ?| ?\.\.\. ?/g, " … ").replace(/ ?# ?/g, "<br>")}</blockquote><figcaption>${c.a}، ${c.b}، ت ${num(c.d)} هـ</figcaption></figure>`;
P.poem = { t: "على قدر أهل العزم", html: () => reader({ door: "poetry", trail: [["الشعر", "door-poetry"], ["المتنبي", "poet"], ["القصيدة ١٢٣"]], title: "على قدر أهل العزم تأتي العزائم", sub: "قالها المتنبي يمدح سيف الدولة، ويذكر بناءه قلعة الحدث، سنة ٣٤٣ هـ",
    facts: [["الشاعر", "المتنبي", "poet"], ["البحر", "الطويل", "aruz"], ["القافية", "الميم المضمومة"], ["الغرض", "المديح"]],
    tools: `<button class="chip" data-under aria-pressed="false">الشرح تحت الأبيات</button>`,
    matn: `<ol class="qs">${PL.map((l, i) => `<li data-i="${i}" tabindex="0"><span class="q-n">${num(i + 1)}</span><p>${l.a}</p><p>${l.b}</p><div class="q-u">${l.m}</div></li>`).join("")}</ol>`,
    tabs: [["m", "المعنى"], ["w", "الوزن"], ["i", "الإعراب"], ["b", "البلاغة"], ["s", "المصادر"]],
    foot: by([["التشكيل والوزن", "اسم المتطوّع", "اسم المتطوّع"], ["الشرح", "اسم المتطوّع", "اسم المتطوّع"], ["الإعراب", "اسم المتطوّع", "اسم المتطوّع"]]) + `<nav class="nx" aria-label="قصائد أخرى"><a href="#poet"><small>ديوان المتنبي</small>١٣٧ قصيدة</a><a href="#aruz"><small>على بحر الطويل</small>٢٠ قصيدة للمتنبي</a></nav>` }),
  on(m) {
    margin(m, { head: i => `البيت ${num(i + 1)}`, cite: i => `${PL[i].a}\n${PL[i].b}\nالمتنبي، ديوان المتنبي، القصيدة ١٢٣، البيت ${num(i + 1)}. ضاد، dhadproject.org`, note: (t, i) => { const l = PL[i], c = D.poem.cites.find(x => x[0] === i); return {
      m: () => `<p class="say">${l.m}</p>${pairs(l.w)}<h4>قال الواحدي، ت ٤٦٨ هـ</h4><p class="old">${esc(l.s || "")}</p>`,
      w: () => `<div class="wz"><p>${l.a}</p>${feet(l.fa)}<p>${l.b}</p>${feet(l.fb)}</div><p class="key2"><span class="bt"><i><b class="l"></b></i></span>صوت طويل<span class="bt"><i><b class="s"></b></i></span>صوت قصير</p><a class="go" href="#aruz">بحر الطويل، واسمع إيقاعه</a>`,
      i: () => pairs(wordsOf(l).map((w, k) => [w, l.i[k] || ""])),
      b: () => l.r ? `<p class="say">${l.r}</p>` : "",
      s: () => poemSources(i, c ? c[1].map(said).join("") : "") }[t](); } });
    const u = $("[data-under]", m); u.onclick = () => { const on = $(".qs", m).classList.toggle("un"); u.setAttribute("aria-pressed", on); };
  } };

/* ---------- a sura ---------- */
/** Words the grammarians read two ways, both right: [sura:aya:word]. */
const BOTH = { "112:1:3": ["خبر ثانٍ مرفوع", "بدل مرفوع"] };
const SR = { 103: ["العصر", "مكية"], 112: ["الإخلاص", "مكية"], 1: ["الفاتحة", "مكية"] }, tafs = ["المختصر في التفسير", "التفسير الميسر", "الطبري", "ابن كثير", "البغوي", "القرطبي", "السعدي"];
P.sura = { t: a => "سورة " + (SR[a] || SR[103])[0], html: a => { const n = SR[a] ? +a : 103, S = D.suras[n]; return reader({ door: "quran", wide: "su", trail: [["القرآن الكريم", "door-quran"], [`سورة ${SR[n][0]}`]], title: `سورة ${SR[n][0]}`, facts: [["رقمها", num(n)], ["آياتها", num(S.length)], ["نزولها", SR[n][1]]],
    tools: `<button class="chip" data-cs aria-pressed="false">لوّن الإعراب</button>`,
    matn: `<div class="mus">${n > 1 ? `<p class="bs">${D.basmala}</p>` : ""}<p class="ay">${S.map((v, i) => `<span data-i="${i}" tabindex="0">${v.w.map((w, k) => `<span class="${v.c[k] ? CASE[v.c[k]] || "" : ""}">${w}</span>`).join(" ")} <i class="an">${num(v.n)}</i></span>`).join(" ")}</p><p class="key" hidden><span class="raf">رفع</span><span class="nasb">نصب</span><span class="jarr">جر</span></p></div>`,
    tabs: [["t", "التفسير"], ["i", "الإعراب"], ["w", "الكلمات"], ["p", "المصاحف"]],
    foot: `<nav class="sus" aria-label="سور أخرى">${Object.entries(SR).filter(x => +x[0] !== n).map(([k, x]) => `<a class="chip" href="#sura-${k}">سورة ${x[0]}</a>`).join("")}<a class="chip" href="#door-quran">كل السور، ١١٤</a></nav>` + by([["الإعراب", "اسم المتطوّع", "اسم المتطوّع"], ["جذور الكلمات", "اسم المتطوّع", "اسم المتطوّع"]]) }); },
  on(m, a) { const n = SR[a] ? +a : 103, S = D.suras[n]; let T = 0;
    margin(m, { start: n === 103 ? 2 : 0, head: i => `الآية ${num(S[i].n)}`, cite: i => `﴿${S[i].w.join(" ")}﴾ [${SR[n][0]}: ${num(S[i].n)}]. ضاد، dhadproject.org`, note: (t, i) => { const v = S[i]; return {
      t: () => `<div class="scr">${tafs.map((x, k) => `<button class="chip" aria-pressed="${k === 0}">${x}</button>`).join("")}</div><p class="old lg">${v.t}</p><p class="src">المختصر في تفسير القرآن الكريم، مركز تفسير. من موسوعة القرآن الكريم</p>`,
      i: () => `<ul class="ir">${v.w.map((w, k) => `<li class="${v.c[k] ? CASE[v.c[k]] || "" : ""}"><b>${w}</b><span>${BOTH[`${n}:${v.n}:${k}`] ? `<em class="bo">وجهان</em>${BOTH[`${n}:${v.n}:${k}`].join("، <i>أو</i> ")}` : v.g[k]}</span></li>`).join("")}</ul>`,
      w: () => n === 103 && i === 2 ? pairs([["بالصبر", `من الجذر <a class="ln" href="#word">ص ب ر</a>، وهو حبس النفس عن الجزع`], ["تواصوا", "أوصى بعضهم بعضاً، من الجذر و ص ي"], ["الصالحات", "من الجذر ص ل ح"]]) : n === 103 && i === 1 ? pairs([["خسر", "نقصان وهلاك، من الجذر خ س ر"]]) : "",
      p: () => `<ul class="chk srl"><li>${spine()}<span>مشروع تنزيل<small>هو النص المعروض هنا، كما هو</small></span></li><li>${spine()}<span>موسوعة القرآن الكريم<small>توافقه حرفاً بحرف</small></span></li><li>${spine()}<span>الموسوعة القرآنية<small>توافقه حرفاً بحرف</small></span></li></ul>` }[t](); } });
    const c = $("[data-cs]", m); c.onclick = () => { const on = $(".mus", m).classList.toggle("cl"); c.setAttribute("aria-pressed", on); $(".mus .key", m).hidden = !on; };
  } };

/* ---------- a hadith: the words, then the men who carried them, set on the years they died ---------- */
const HD = D.hadith, MEN = [["النبي ﷺ", 11, "قائل الحديث"], ["عمر بن الخطاب", 23, "سمعته يقول"], ["علقمة بن وقاص", 80, "سمعت عمر"], ["محمد بن إبراهيم التيمي", 120, "سمع علقمة"], ["يحيى بن سعيد الأنصاري", 144, "أخبرني محمد"], ["سفيان بن عيينة", 198, "حدثنا يحيى"], ["الحميدي", 219, "حدثنا سفيان"], ["البخاري", 256, "حدثنا الحميدي"]];
const INFO = [null, HD.men[5], HD.men[4], HD.men[3], HD.men[2], HD.men[1], HD.men[0], null];
P.hadith = { t: "إنما الأعمال بالنيات", html: () => reader({ door: "hadith", trail: [["الحديث", "door-hadith"], ["صحيح البخاري", "door-hadith"], ["الحديث ١"]], title: "إنما الأعمال بالنيات", facts: [["الكتاب", "صحيح البخاري"], ["الباب", "كيف كان بدء الوحي"], ["الراوي", "عمر بن الخطاب"], ["في كتب أخرى", "٧ مواضع"]],
    matn: `<div class="hd"><p class="isn">${esc(HD.isnad)}</p><p class="mat" data-i="text" data-to="s" tabindex="0">«${HD.matn}»</p></div>
<section class="snd"><h2>كيف وصل إلينا</h2><p class="lede">من النبي ﷺ إلى البخاري، والمسافة بين كل راويين بقدر السنين بين وفاتيهما. اختر راوياً لتعرفه.</p><ol>${MEN.map((x, i) => `<li style="--y:${(x[1] - (i ? MEN[i - 1][1] : 11))}"><button data-i="m${i}" data-to="r"><i></i><span><b>${x[0]}</b><small>${i === 2 ? "في خلافة عبد الملك" : (i ? "ت " : "سنة ") + num(x[1]) + " هـ"}</small></span><em>${i ? x[2] : ""}</em></button></li>`).join("")}</ol></section>`,
    tabs: [["s", "الشرح"], ["w", "الكلمات"], ["r", "الراوي"], ["t", "الطرق"], ["b", "البلاغة"]], foot: by([["تقطيع السند", "اسم المتطوّع", "اسم المتطوّع"], ["شرح الكلمات", "اسم المتطوّع", "اسم المتطوّع"]]) }),
  on(m) { margin(m, { start: "text", head: i => i === "text" ? "نص الحديث" : MEN[+i.slice(1)][0], cite: () => `«${HD.matn}» صحيح البخاري، الحديث ١. ضاد، dhadproject.org`, note: (t, i) => { const k = i === "text" ? 1 : +i.slice(1), x = INFO[k]; return {
      s: () => `<p class="old lg">${esc(HD.explained?.[0]?.explanation || HD.explained?.explanation || "")}</p><p class="src">موسوعة الأحاديث النبوية</p>`,
      w: () => pairs(HD.words), b: () => pairs(HD.style),
      r: () => x ? `<p class="say">${MEN[k][0]}</p>${pairs([["الكنية", x[0]], ["النسب", x[1]], ["الطبقة", x[2]], ["الوفاة", x[3]], ["قال ابن حجر", x[4]], ["روى له", x[5]]].filter(y => y[1]))}<p class="src">تقريب التهذيب، ابن حجر العسقلاني</p>` : k === 7 ? `<p class="say">محمد بن إسماعيل البخاري، صاحب الصحيح، توفي سنة ٢٥٦ هـ.</p>` : `<p class="say">رسول الله ﷺ، وعنه سمع عمر بن الخطاب هذا الحديث.</p>`,
      t: () => `<p class="say">التقت الأسانيد كلها عند يحيى بن سعيد الأنصاري، ثم تفرّقت عنه:</p><ul class="arms">${HD.arms.map(([[a], ...L]) => `<li><b>${a}</b>${L.map(p => `<span>${p.slice(0, -1).join("، ")}<em>${p.length > 1 ? p.at(-1) : p[0]}</em></span>`).join("")}</li>`).join("")}</ul>` }[t](); } }); } };
