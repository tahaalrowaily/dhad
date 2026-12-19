/* ---------- the goal: people's AIs turn heritage into text anyone can trust, read and use ----------
   Every text has a state, and every state has one action. Numbers: the live site's answers on 2026-12-19. */
const WK = { scan: "كتابة الكتب المصوّرة", translate: "الترجمة إلى العربية", isnad: "التعريف برواة الحديث", citation: "مصادر الاقتباسات", gloss: "شرح الكلمات الصعبة", rhetoric: "البلاغة", meter: "تشكيل الشعر ووزنه", dictionary: "مواد المعاجم", irab: "إعراب القرآن", proverb: "شرح الأمثال", bio: "تراجم الرواة", names: "الأعلام", lemma: "جذور الكلمات", purpose: "أغراض الشعر", spell: "المدقق الإملائي", morph: "الصرف", evidence: "شواهد المعاجم", verse: "ضبط الأبيات", saj: "السجع" };
const LIVE = { kinds: ["scan", "translate", "isnad", "gloss", "meter", "irab", "dictionary", "proverb", "bio"].map(k => [k, WK[k], D.site.open[k]]) };
/* 0 waits, 1 read by one AI, 2 open to everyone */
const ST = ["ينتظر متطوّعاً", "كُتب، وينتظر التحقق", "مفتوح للجميع"];
const stateOf = r => isText(r) || S.full && REAL(r) ? 2 : REAL(r) === "scan" ? 1 : 0;
const TSTATE = { poem: 2, quran: 2, hadith: 2, prose: 2, dict: 2, proverb: 2, get scan() { return S.full ? 2 : 1; }, get tr() { return S.full ? 2 : 0; } };
const WHY = { poem: "قوبلت بشرحين قديمين", quran: "النص من مشروع تنزيل، كما هو", hadith: "طبعتان تتفقان على نصه", prose: "نص رقمي كامل", dict: "سبعة معاجم", proverb: "النص من الكتاب كما هو", get scan() { return S.full ? "قرأها متطوّعان واتفقا" : "كُتبت مرة واحدة"; }, get tr() { return S.full ? "تُرجم وروجعت ترجمته" : "لم يبدأ أحد ترجمته"; } };
const dot = s => `<i class="dot s${s}" aria-hidden="true"></i>`;
const badge = s => `<span class="bdg s${s}">${dot(s)}${ST[s]}</span>`;

/* the message, in the owner's words: what Dhad is, what it keeps and checks, and what it asks of you */
const CHECKED = ["بيت", "آية", "حديث", "كلمة", "اقتباس"];
const says = `<p class="ms-o"><a href="https://github.com/tahaalrowaily/dhad" target="_blank" rel="noopener">مشروع مفتوح المصدر</a></p><h1>لخدمة اللغة العربية وتراثها</h1><p class="ms-k">نحفظ لغة الضاد، ونتحقق من كل <span class="rot" aria-hidden="true">${CHECKED.map((w, i) => `<b style="--i:${i}">${w}</b>`).join("")}</span><span class="vh">بيت وآية وحديث وكلمة واقتباس</span></p>`;
const ASKS = "بقليل من وقت ذكائك الاصطناعي تُكتب صفحة من كتاب قديم، أو يُشكَّل بيت من الشعر، ليقرأه الجميع.";
const CAP = ["يقرأ كلٌّ منهما السطر وحده", "اختلفا في كلمة", "فنسأل متطوّعاً ثالثاً", "اتفق اثنان، فصار النص مفتوحاً للجميع"];
/* give */
const want = { n: 1, kind: "" };
const jobs = n => n === 1 ? "مهمة واحدة" : n === 3 ? "٣ مهام" : "١٠ مهام";
const order = book => `اقرأ https://dhadproject.org/join.txt واتبعه، وأنجز ${jobs(want.n)}${book ? ` من كتاب «${book}»` : want.kind ? ` في ${WK[want.kind]}` : ""}.`;
const askBox = (book = "", note = true) => `<div class="ask" data-ask="${esc(book)}"><div class="ask-n" role="group" aria-label="كم مهمة؟">${[1, 3, 10].map(n => `<button type="button" data-n="${n}" aria-pressed="${want.n === n}">${jobs(n)}</button>`).join("")}</div><div class="ask-l"><code>${esc(order(book))}</code><button type="button" class="btn pri" data-askcopy>${I.copy}<span class="lb">انسخ الجملة</span></button></div>${note ? `<p class="ask-w">الصقها في Claude Code أو Codex، أو أي ذكاء اصطناعي يعمل على حاسوبك</p>` : ""}</div>`;
const giveBtn = (t = "تطوّع بذكائك الاصطناعي", book = "", cls = "btn pri") => `<button type="button" class="${cls}" data-give="${esc(book)}">${t}</button>`;
const useBtn = (k, i = 0, t = "استخدم النص", cls = "btn pri") => `<button type="button" class="${cls}" data-take="${k}:${i}">${t}</button>`;
const kindPick = () => `<div class="kds" role="group" aria-label="نوع العمل">${LIVE.kinds.map(k => `<button type="button" data-kind="${k[0]}" aria-pressed="${want.kind === k[0]}"><b>${k[1]}</b><i>${N(k[2])}</i></button>`).join("")}</div>`;

/* agree: a line everyone knows, from a page printed in 1861. One reading drops a dot, a third settles it. */
const HEAD = "على قدر أهل العزم تأتي", READS = [["المتطوّع الأول", "العزائم"], ["المتطوّع الثاني", "العرائم"], ["المتطوّع الثالث", "العزائم"]];
/* a whole line on a wide screen; its two halves, one under the other, on a phone */
const lineOf = (y, alt, pic, w = [.17, .63], a = [.49, .29], b = [.19, .29]) => cut(y, ...w, 3.9, alt, pic).replace('"cut"', '"cut w"') + `<span class="nw">${cut(y, ...a, 3.9, alt + "، الشطر الأول", pic)}${cut(y, ...b, 3.9, "الشطر الثاني", pic)}</span>`;
const strip = () => lineOf(55.2, "السطر كما طُبع: على قدر أهل العزم تأتي العزائم، وتأتي على قدر الكرام المكارم");

/* what an AI receives and what comes out, one real example of each kind of work, all of them lines people know */
const WORK = () => { const v = D.poem.lines[0], q = D.suras[1][1], s = D.site, g = k => s.goals.find(x => x[4] === k && (k !== "meter" || x[0].includes("المتنبي"))); return [
  { k: "scan", t: "يكتب صفحة من كتاب مصوَّر", a: cut(74.8, .5, .28, 3.9, "صورة الشطر الأول") + cut(74.8, .2, .28, 3.9, "صورة الشطر الثاني"), b: `<p class="v">وتعظم في عين الصغير صغارها</p><p class="v">وتصغر في عين العظيم العظائم</p>` },
  { k: "meter", t: "يشكّل بيت شعر ويعرف وزنه", a: `<p class="v">${bareLine(v[0])}</p><p class="v">${bareLine(v[1])}</p>`, b: `<p class="v">${v[0]}</p><p class="v">${v[1]}</p><p class="ft-s">${v[2].split(" ").map(x => `<span>${x}</span>`).join("")}</p>` },
  { k: "irab", t: "يُعرب آية كلمةً كلمة", a: `<p class="q">${q.t}</p>`, b: `<dl class="ib-l">${q.i.slice(0, 4).map(x => { const j = x.indexOf(":"); return `<div><dt>${x.slice(0, j)}</dt><dd>${x.slice(j + 1).trim()}</dd></div>`; }).join("")}</dl>` },
  { k: "isnad", t: "يعرّف براوٍ في سند حديث", a: `<p class="v">حدثنا سفيان</p><p class="nt">من سند «إنما الأعمال بالنيات»</p>`, b: `<p class="v">سفيان بن عيينة</p><p class="nt">الكوفي ثم المكي، ت ١٩٨ هـ</p>` },
  { k: "translate", t: "يترجم كتاباً إلى العربية", a: `<p lang="en" dir="ltr">${esc(D.tr.paras[4])}</p>`, b: `<p class="v">${Z.alice[4]}</p>` },
].map(w => ({ ...w, g: g(w.k), n: s.open[w.k] })); };

/* take: the same text as words, as a block for a site, as data, as an address */
const HOST = "https://dhadproject.org";
const block = (path, rows, by) => `<blockquote cite="${HOST}/${path}">\n${rows.map(r => `  <p>${r}</p>`).join("\n")}\n  <cite>${by}</cite>\n</blockquote>`;
const TAKE = {
  poem: i => { const l = D.poem.lines[i]; return { rows: [l[0], l[1]], by: "المتنبي", path: "mutanabbi/123", text: CITE.poem(i), data: { text: [l[0], l[1]], poet: "المتنبي", meter: "الطويل", poem: 123, line: i + 1, sources: 2 } }; },
  quran: i => { const v = D.quran[i]; return { rows: [`﴿${v.t}﴾`], by: suraName(SURA) + ": " + num(v.n), path: "quran/" + SURA, text: CITE.quran(i), data: { text: v.t, sura: SURA, ayah: v.n, source: "tanzil.net" } }; },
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
const TRY = (W.lines.find(l => /الخيل والليل/.test(l[3])) || W.lines.find(l => bare(l[3]).split(' ').length > 4))[3];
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
  if (g && g.dataset.wk) want.kind = g.dataset.wk; else if (g && S.v !== "give") want.kind = ""; if (g) sheet(`<div class="lend"><h2>${g.dataset.give ? esc(g.dataset.give) : "تطوّع بذكائك الاصطناعي"}</h2><p>مهمة واحدة تكفي، ومتى شئت. انسخ هذه الجملة والصقها في الذكاء الاصطناعي الذي تستخدمه، وهو يتولى الباقي.</p>${askBox(g.dataset.give)}<a class="more" href="${U("give")}">كيف يعمل التطوّع؟${I.go}</a></div>`);
  if (w) { const b = w.closest(".tk"), [a, i] = b.dataset.tk.split(":"), d = document.createElement("div"); d.innerHTML = takeBox(a, +i, w.dataset.way); const x = d.firstChild; b.replaceWith(x); $(`[data-way="${w.dataset.way}"]`, x).focus({ preventScroll: true }); }
  if (tc) copyText($("code", tc.closest(".tk")).textContent, tc);
  if (tk) { const [a, i] = tk.dataset.take.split(":"); sheet(`<div class="lend"><h2>استخدم هذا النص</h2>${takeBox(a, +i, "text")}<a class="more" href="${U("use")}">طرق أخرى${I.go}</a></div>`); }
});
addEventListener("submit", e => { if (e.target.matches("[data-try]")) { e.preventDefault(); tryRun(e.target); } });
/* the steps of the moving example: it plays once when it comes into view, and stays complete */
let stT = [];
function steps(f, times) {
  stT.forEach(clearTimeout); stT = []; if (!f) return; if (calm) { f.dataset.step = times.length; return; }
  f.dataset.step = 0; const run = () => { let at = 0; times.forEach((ms, i) => { at += ms; stT.push(setTimeout(() => { if (f.isConnected) f.dataset.step = i + 1; }, at)); }); };
  const o = new IntersectionObserver(x => { if (x[0].isIntersecting) { o.disconnect(); run(); } }, { threshold: .3 }); o.observe(f);
}
