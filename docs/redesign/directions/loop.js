/* ---------- the goal: people's AIs turn heritage into text anyone can trust, read and use ----------
   Every text has a state, and every state has one action. Numbers: the live site's answers on 2026-12-19. */
const LIVE = { pages: 2552119, open: 4224800, day: 237, kinds: [["scan", "كتابة الكتب المصوّرة", 2552119], ["isnad", "التعريف برواة الحديث", 251847], ["gloss", "شرح الكلمات الصعبة", 134576], ["meter", "تشكيل الشعر", 70465], ["irab", "إعراب القرآن", 2621], ["translate", "الترجمة إلى العربية", 127]], top: [["jadmadi", 2120], ["tahaalrowaily", 548], ["root-secyrity", 261], ["jolieojoli-sys", 9], ["AhmadXDev", 3]] };
/* 0 waits, 1 read by one AI, 2 open to everyone */
const ST = ["ينتظر متطوّعاً", "كُتب، وينتظر التحقق", "مفتوح للجميع"];
const stateOf = r => isText(r) ? 2 : REAL(r) === "scan" ? 1 : 0;
const TSTATE = { poem: 2, quran: 2, hadith: 2, prose: 2, dict: 2, scan: 1, tr: 0 };
const WHY = { poem: "طبعتان تتفقان على نصها", quran: "النص من مشروع تنزيل، كما هو", hadith: "في أربعة كتب أخرى", prose: "نص رقمي كامل", dict: "سبعة معاجم", scan: "كتبها الذكاء الاصطناعي لمتطوّع واحد", tr: "لم يبدأ أحد ترجمته" };
const dot = s => `<i class="dot s${s}" aria-hidden="true"></i>`;
const badge = s => `<span class="bdg s${s}">${dot(s)}${ST[s]}</span>`;

/* the message, in the owner's words: what Dhad is, what it keeps and checks, and what it asks of you */
const CHECKED = ["بيت", "آية", "حديث", "كلمة", "اقتباس"];
const says = `<p class="ms-o"><a href="https://github.com/tahaalrowaily/dhad" target="_blank" rel="noopener">مشروع مفتوح المصدر</a></p><h1>لخدمة اللغة العربية وتراثها</h1><p class="ms-k">نحفظ لغة الضاد، ونتحقق من كل <span class="rot" aria-hidden="true">${CHECKED.map((w, i) => `<b style="--i:${i}">${w}</b>`).join("")}</span><span class="vh">بيت وآية وحديث وكلمة واقتباس</span></p>`;
const ASKS = "نطلب منك أن تتطوّع بالذكاء الاصطناعي الذي تستخدمه: يكتب صفحة من كتاب قديم أو يشكّل بيتاً، ثم يتحقق منه ذكاء متطوّع آخر، فيصير النص مفتوحاً للجميع.";
const CAP = ["يقرأ كلٌّ منهما السطر وحده", "اختلفا في كلمة", "فنسأل متطوّعاً ثالثاً", "اتفق اثنان، فصار النص مفتوحاً للجميع"];
/* give */
const want = { n: 3, kind: "" };
const jobs = n => n === 1 ? "مهمة واحدة" : n === 3 ? "٣ مهام" : "١٠ مهام";
const order = book => `اقرأ https://dhadproject.org/join.txt واتبعه، وأنجز ${jobs(want.n)}${book ? ` من كتاب «${book}»` : want.kind ? ` في ${LIVE.kinds.find(k => k[0] === want.kind)[1]}` : ""}.`;
const askBox = (book = "", note = true) => `<div class="ask" data-ask="${esc(book)}"><div class="ask-n" role="group" aria-label="كم مهمة؟">${[1, 3, 10].map(n => `<button type="button" data-n="${n}" aria-pressed="${want.n === n}">${jobs(n)}</button>`).join("")}</div><div class="ask-l"><code>${esc(order(book))}</code><button type="button" class="btn pri" data-askcopy>${I.copy}<span class="lb">انسخ الجملة</span></button></div>${note ? `<p class="ask-w">الصقها في Claude Code أو Codex، أو أي ذكاء اصطناعي يعمل على حاسوبك</p>` : ""}</div>`;
const giveBtn = (t = "تطوّع بذكائك الاصطناعي", book = "", cls = "btn pri") => `<button type="button" class="${cls}" data-give="${esc(book)}">${t}</button>`;
const useBtn = (k, i = 0, t = "استخدم النص", cls = "btn pri") => `<button type="button" class="${cls}" data-take="${k}:${i}">${t}</button>`;
const kindPick = () => `<div class="kds" role="group" aria-label="نوع العمل">${LIVE.kinds.map(k => `<button type="button" data-kind="${k[0]}" aria-pressed="${want.kind === k[0]}"><b>${k[1]}</b><i>${N(k[2])}</i></button>`).join("")}</div>`;
const board = () => `<ol class="brd">${LIVE.top.map((p, i) => `<li><i>${num(i + 1)}</i><b dir="ltr">${p[0]}</b><u>${count(p[1], "مهمة", "مهمتان", "مهام", "مهمة")}</u></li>`).join("")}</ol>`;

/* agree: a real line of a page printed in 1922. One AI misreads a letter, a third settles it. */
const HEAD = "ولا قطن ولا أهل", READS = [["المتطوّع الأول", "الحجون"], ["المتطوّع الثاني", "الجبون"], ["المتطوّع الثالث", "الحجون"]];
const strip = () => cut(66.5, .14, .34, 4.9, "السطر كما طُبع: ولا قطن ولا أهل الحجون");

/* what an AI receives and what comes out, one real example of each kind of work */
const WORK = () => { const v = D.poem.lines[0], m = D.hadith.men, q = D.quran[1]; return [
  { k: "scan", t: "يكتب صفحة من كتاب مصوَّر", a: cut(40.7, .085, .395, 4.2, "سطر من صورة الصفحة"), b: `<p class="v">وفي التجارب تحكيم ومعتبر</p>`, s: 1, go: "read/scan" },
  { k: "meter", t: "يشكّل بيت شعر ويعرف وزنه", a: `<p class="v">${bareLine(v[0])}</p><p class="v">${bareLine(v[1])}</p>`, b: `<p class="v">${v[0]}</p><p class="v">${v[1]}</p><p class="ft-s">${v[2].split(" ").map(x => `<span>${x}</span>`).join("")}</p>`, s: 2, go: "read/poem" },
  { k: "irab", t: "يُعرب آية كلمةً كلمة", a: `<p class="q">${q.t}</p>`, b: `<dl class="ib-l">${q.i.slice(0, 4).map(x => { const j = x.indexOf(":"); return `<div><dt>${x.slice(0, j)}</dt><dd>${x.slice(j + 1).trim()}</dd></div>`; }).join("")}</dl>`, s: 2, go: "read/quran" },
  { k: "isnad", t: "يعرّف براوٍ في حديث", a: `<p class="v">حدثنا سفيان</p>`, b: `<p class="v">سفيان بن عيينة</p><p class="nt">الكوفي ثم المكي، ت ١٩٨ هـ</p>`, s: 1, go: "read/hadith" },
  { k: "translate", t: "يترجم كتاباً إلى العربية", a: `<p lang="en" dir="ltr">${esc(D.tr.paras[1])}</p>`, b: `<p class="nt">لم يُترجم بعد</p>`, s: 0, go: "read/tr" },
]; };

/* take: the same text as words, as a block for a site, as data, as an address */
const HOST = "https://dhadproject.org";
const block = (path, rows, by) => `<blockquote cite="${HOST}/${path}">\n${rows.map(r => `  <p>${r}</p>`).join("\n")}\n  <cite>${by}</cite>\n</blockquote>`;
const TAKE = {
  poem: i => { const l = D.poem.lines[i]; return { rows: [l[0], l[1]], by: "المتنبي", path: "mutanabbi/123", text: CITE.poem(i), data: { text: [l[0], l[1]], poet: "المتنبي", meter: "الطويل", poem: 123, line: i + 1, sources: 2 } }; },
  quran: i => { const v = D.quran[i]; return { rows: [`﴿${v.t}﴾`], by: "الفاتحة: " + num(v.n), path: "quran/1", text: CITE.quran(i), data: { text: v.t, sura: 1, ayah: v.n, source: "tanzil.net" } }; },
  hadith: () => { const h = D.hadith; return { rows: [h.matn], by: "صحيح البخاري، ١", path: "bukhari/1", text: `«${h.matn}» البخاري، صحيح البخاري، الحديث ١`, data: { matn: h.matn, book: "صحيح البخاري", number: 1 } }; },
  prose: i => { const s = D.prose.paras[i].filter(x => typeof x === "string").join(" "); return { rows: [s], by: "الجاحظ، البخلاء", path: "jahiz/bukhala", text: CITE.prose(i), data: { text: s, author: "الجاحظ", book: "البخلاء" } }; },
};
const WAYS = [["text", "بمصدره"], ["html", "لموقعك"], ["json", "بيانات"], ["url", "رابط"]];
const form = (t, w) => w === "text" ? t.text : w === "html" ? block(t.path, t.rows, t.by) : w === "json" ? JSON.stringify(t.data, null, 2) : `${HOST}/${t.path}`;
const takeBox = (k, i = 0, w = "html") => `<div class="tk" data-tk="${k}:${i}"><div class="tk-w" role="group" aria-label="كيف تريده؟">${WAYS.map(x => `<button type="button" data-way="${x[0]}" aria-pressed="${x[0] === w}">${x[1]}</button>`).join("")}</div><pre dir="${w === "text" ? "rtl" : "ltr"}" class="w-${w}" tabindex="0"><code>${esc(form(TAKE[k](i), w))}</code></pre><button type="button" class="btn pri" data-tkcopy>${I.copy}<span class="lb">انسخ</span></button></div>`;
const siteView = () => `<div class="sv" aria-label="مثال: البيت في موقع آخر"><div class="sv-b"><i></i><i></i><i></i><span dir="ltr">your-site.com</span></div><div class="sv-c"><u></u><u></u><blockquote><p>${D.poem.lines[0][0]}</p><p>${D.poem.lines[0][1]}</p><cite>المتنبي، عن ضاد</cite></blockquote><u></u><u class="sh"></u></div></div>`;
const API = [["/api/verify?text=", "من أين جاء هذا البيت أو الحديث؟"], ["/api/poem/{id}", "قصيدة بوزنها ومصادرها"], ["/api/hadith?id=", "حديث برواته ومواضعه"], ["/api/lookup?word=", "كلمة في كل المعاجم"]];
const copyRow = (shown, full, say) => `<div class="cpl${say ? "" : " one"}"><code dir="ltr">${shown}</code>${say ? `<span>${say}</span>` : ""}<button type="button" class="ib" data-copy="${full}" aria-label="انسخ ${say || shown}">${I.copy}</button></div>`;
/* where did this line come from? answered from the lines inside the prototype */
const TRY = (W.lines.find(l => /قفا نبك|ألا ليت شعري|ألا كل شيء|لا تنه عن/.test(l[3])) || W.lines.find(l => bare(l[3]).split(' ').length > 4))[3];
const tryBox = () => `<form class="try" data-try><label for="try">اكتب بيتاً لتعرف قائله</label><div><input id="try" autocomplete="off" value="${esc(TRY)}"><button class="btn pri">تحقّق</button></div><output aria-live="polite"></output></form>`;
function tryRun(f) {
  const s = bare($("input", f).value), o = $("output", f); if (s.split(" ").length < 3) { o.innerHTML = `<p>اكتب ثلاث كلمات على الأقل.</p>`; return; }
  const i = lineBare().findIndex(x => x.includes(s)); if (i < 0) { o.innerHTML = `<p>ليس في أبيات هذا النموذج. الموقع نفسه يبحث في كل الدواوين.</p>`; return; }
  const l = W.lines[i], p = W.poets[l[0]]; o.innerHTML = `<p class="v">${esc(l[3])}</p><p class="v">${esc(l[4])}</p><p class="ok">${I.ok}${esc(p[0])}، ${esc(p[2])}</p>`;
}
function copyText(s, btn) { (navigator.clipboard?.writeText(s) || Promise.reject()).catch(() => { const x = document.createElement("textarea"); x.value = s; document.body.append(x); x.select(); document.execCommand("copy"); x.remove(); }); const l = $(".lb", btn), was = l.dataset.was || l.textContent; l.dataset.was = was; l.textContent = "نُسخ"; btn.classList.add("did"); setTimeout(() => { l.textContent = was; btn.classList.remove("did"); }, 1600); }
addEventListener("click", e => {
  const t = e.target, n = t.closest("[data-n]"), k = t.closest("[data-kind]"), c = t.closest("[data-askcopy]"), g = t.closest("[data-give]"), w = t.closest("[data-way]"), tc = t.closest("[data-tkcopy]"), tk = t.closest("[data-take]");
  if (n) want.n = +n.dataset.n; if (k) want.kind = want.kind === k.dataset.kind ? "" : k.dataset.kind;
  if (n || k) { $$(".ask").forEach(a => { $("code", a).textContent = order(a.dataset.ask); $$("[data-n]", a).forEach(x => x.setAttribute("aria-pressed", +x.dataset.n === want.n)); }); $$("[data-kind]").forEach(x => x.setAttribute("aria-pressed", x.dataset.kind === want.kind)); }
  if (c) copyText($("code", c.closest(".ask")).textContent, c);
  if (g) sheet(`<div class="lend"><h2>${g.dataset.give ? esc(g.dataset.give) : "تطوّع بذكائك الاصطناعي"}</h2><p>انسخ هذه الجملة والصقها في الذكاء الاصطناعي الذي تستخدمه. ينجز المهمة، ثم يتحقق منها ذكاء متطوّع آخر.</p>${askBox(g.dataset.give)}<a class="more" href="${U("give")}">كيف يعمل التطوّع؟${I.go}</a></div>`);
  if (w) { const b = w.closest(".tk"), [a, i] = b.dataset.tk.split(":"), d = document.createElement("div"); d.innerHTML = takeBox(a, +i, w.dataset.way); const x = d.firstChild; b.replaceWith(x); $(`[data-way="${w.dataset.way}"]`, x).focus({ preventScroll: true }); }
  if (tc) copyText($("code", tc.closest(".tk")).textContent, tc);
  if (tk) { const [a, i] = tk.dataset.take.split(":"); sheet(`<div class="lend"><h2>استخدم هذا النص</h2>${takeBox(a, +i, "text")}<a class="more" href="${U("use")}">طرق أخرى${I.go}</a></div>`); }
});
addEventListener("submit", e => { if (e.target.matches("[data-try]")) { e.preventDefault(); tryRun(e.target); } });
/* the steps of the moving example; each design draws the steps its own way */
let stT = [];
function steps(f, times) { stT.forEach(clearTimeout); stT = []; if (!f || calm) { if (f) f.dataset.step = times.length; return; } const run = () => { stT.forEach(clearTimeout); stT = []; f.dataset.step = 0; let at = 0; times.forEach((ms, i) => { at += ms; if (i < times.length) stT.push(setTimeout(() => { if (f.isConnected) f.dataset.step = i + 1; }, at)); }); stT.push(setTimeout(() => { if (f.isConnected) run(); }, at + 6500)); }; const o = new IntersectionObserver(x => { if (x[0].isIntersecting) { o.disconnect(); run(); } }, { threshold: .3 }); o.observe(f); }
