/* Small tools every page uses */
const AR = s => String(s).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]), num = n => AR(Number(n).toLocaleString("en").replace(/,/g, "٬")), esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
/** Counts in Arabic: one, two, a few (3 to 10), many (11 to 99, and what ends like them), hundreds. */
const count = (n, one, two, few, many, hund = one.split(" ")[0]) => { const r = n % 100; return n === 1 ? one : n === 2 ? two : num(n) + " " + (r >= 3 && r <= 10 ? few : r >= 11 ? many : hund); };
const letter = (k, c = "") => `<svg class="${c}" viewBox="0 0 ${LETTERS[k].w} 1000" aria-hidden="true">${LETTERS[k].d.map((d, i) => `<path${i ? ' class="d"' : ""} d="${d}"/>`).join("")}</svg>`;
const dot = (c = "") => `<i class="dt ${c}" aria-hidden="true"></i>`;
/** How sure a text is: no reading yet, one AI, two that agree. Always with its words. */
const trust = (n, t) => `<span class="tr"><span>${n ? dot().repeat(n) : dot("o")}</span>${t ?? ["ينتظر أول قراءة", "قرأه ذكاء واحد", "اتفق عليه ذكاءان", "حسمه ذكاء ثالث"][n]}</span>`;
const I = Object.fromEntries(Object.entries({ find: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>', home: '<path d="M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z"/>', doors: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500z"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', copy: '<path d="M9 9h11v11H9z"/><path d="M15 9V4H4v11h5"/>', play: '<path d="M8 5v14l11-7z"/>' }).map(([k, d]) => [k, `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`]));

/** The six doors. Everything about Arabic has one place here; a new branch is one more line. [name, address, how much, 0 = not begun] */
const DOORS = [
  { k: "quran", t: "القرآن الكريم", s: "النص كما في المصحف، ومعه تفسيره وإعرابه وكلماته", hand: "بالخط الكوفي", B: [["السور", "door-quran", "١١٤ سورة"], ["التفسير", "sura", "١٦ تفسيراً"], ["الإعراب", "sura", "كلمةً كلمة"], ["معاني الكلمات", "sura", "من كتب الغريب"], ["أسباب النزول", "sura", "من كتبها"], ["القراءات", 0], ["التجويد", 0]] },
  { k: "hadith", t: "الحديث", s: "المتن والسند، ومن رواه، ومن شرحه", hand: "بخط النسخ", B: [["كتب الحديث", "door-hadith", "٦٣٬٥٦٩ رواية"], ["الأسانيد", "hadith", "راوياً راوياً"], ["الرواة", "hadith", "من تقريب التهذيب"], ["الشروح", "hadith", "لكل حديث"], ["غريب الحديث", "hadith", "من كتب الغريب"], ["السيرة النبوية", 0]] },
  { k: "poetry", t: "الشعر", s: "من الجاهلية إلى عصر النهضة، بوزنه وشرحه", hand: "بخط النستعليق", B: [["الدواوين", "door-poetry", "٢٦٩ ديواناً"], ["الشعراء", "poet", "بعصورهم"], ["البحور", "aruz", "١٦ بحراً"], ["الأغراض", "door-poetry", "مدح ورثاء وغزل"], ["مناسبات القصائد", "poem", "ومتى قيلت"], ["شروح الشعر", "poem", "بيتاً بيتاً"], ["الموشحات والزجل", 0]] },
  { k: "books", t: "الكتب", s: "كتب التراث، وما طُبع منها قديماً، وما يُترجم إلى العربية", hand: "بخط أهل كانو في نيجيريا", B: [["كتب التراث", "scan", "٥٬٨٤٠ كتاباً"], ["المطبوعات القديمة", "scan", "٧٬٨٠٧ كتب"], ["كتب تُترجم", "scan", "١٠٦٬٣١٣ كتاباً"], ["الأمثال", "proverb", "٧٬١٢٥ مثلاً"], ["المقامات والرسائل", "scan", "بسجعها وغريبها"], ["الصحف والمجلات", "scan", "٧٥٨ عنواناً"], ["الخطب", 0]] },
  { k: "lang", t: "اللغة", s: "الكلمة ومعناها وأصلها، وعلوم العربية كلها", hand: "بالخط الكوفي الحديث", B: [["المعاجم", "word", "١١ معجماً"], ["الجذور", "word", "كلمة وما اشتُق منها"], ["النحو والإعراب", "sura", "بالأمثلة"], ["الصرف", "word", "أوزان الكلمات"], ["البلاغة", "poem", "في مواضعها"], ["العروض", "aruz", "أوزان الشعر"], ["الإملاء", "use", "والمدقق الإملائي"], ["اللهجات", 0], ["الخط العربي", 0], ["المصطلحات الحديثة", 0]] },
  { k: "people", t: "الناس والأماكن", s: "من قال ومن روى ومن ألّف، ومتى عاش وأين", hand: "بخط الرقعة", B: [["الشعراء", "poet", "بدواوينهم"], ["الرواة", "hadith", "٨٬٨٢٤ راوياً"], ["المؤلفون", "poet", "بكتبهم"], ["القرون", "map", "من الأول إلى الرابع عشر"], ["الأماكن", 0], ["الكنى والألقاب", 0]] },
];
const DOOR = Object.fromEntries(DOORS.map(d => [d.k, d])), lt = k => `<span class="lt d-${k}">${letter(k)}</span>`;

/* Verses drawn to one measure with the long stroke, as a printed diwan does. The strokes are for the eye: what is copied is the line as written. */
const JOIN = "بتثجحخسشصضطظعغفقكلمنهيئ", MARK = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/, LONG = "\u0640";
function spots(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) if (JOIN.includes(s[i])) { let j = i + 1; while (j < s.length && MARK.test(s[j])) j++; const nx = s[j]; if (nx && /[\u0621-\u064a]/.test(nx) && nx !== "ء" && !(s[i] === "ل" && "اأإآ".includes(nx)) && !(s[i] === "ل" && s[i + 1] === "ل")) out.push(j); }
  return out;
}
const wide = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
function fit(root = document) {
  const L = $$(".bayt p,.qs li>p", root).filter(el => el.offsetWidth);
  for (const el of L) { el.dataset.raw ??= el.textContent; if (el.textContent !== el.dataset.raw) el.textContent = el.dataset.raw; el.style.textAlignLast = "start"; }
  const M = L.map(el => { const c = getComputedStyle(el); return el.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - wide(el); });
  L.forEach((el, n) => {
    const gap = M[n], words = el.dataset.raw.split(" "), can = words.map((w, i) => ({ i, p: spots(w).pop() })).filter(x => x.p);
    if (gap > 3 && can.length) {
      const p = document.createElement("span"); p.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap"; p.textContent = LONG.repeat(10); el.append(p); const one = p.getBoundingClientRect().width / 10; p.remove();
      const total = Math.min(Math.floor(gap * .82 / one), can.length * 5), add = can.map((_, k) => Math.floor(total / can.length) + (k >= can.length - total % can.length ? 1 : 0));
      can.forEach((c, k) => { const w = words[c.i]; words[c.i] = w.slice(0, c.p) + LONG.repeat(add[k]) + w.slice(c.p); }); el.textContent = words.join(" ");
    }
    el.style.textAlignLast = "";
  });
}
document.addEventListener("copy", e => { const t = String(getSelection()); if (t.includes(LONG)) { e.clipboardData.setData("text/plain", t.replaceAll(LONG, "")); e.preventDefault(); } });
let refit; addEventListener("resize", () => { clearTimeout(refit); refit = setTimeout(() => fit(), 150); });
