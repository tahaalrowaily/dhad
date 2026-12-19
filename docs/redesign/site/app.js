"use strict";
/* ---------- shared core: address, tone, small helpers ---------- */
const D = window.DATA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const N = n => Number(n).toLocaleString("ar-EG").replace(/,/g, "٬");
const num = s => String(s).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const bare = s => String(s).replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get(k, d) { try { return localStorage.getItem("dhad-" + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("dhad-" + k, v); } catch { } } };
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : N(n) + " " + (n % 100 >= 3 && n % 100 <= 10 ? few : n % 100 > 10 || n < 100 && n > 10 ? many : one);

/* the sura being read; everywhere else the Fatiha */
let SURA = 1; Object.defineProperty(D, "quran", { get: () => D.suras[SURA] }); const suraName = n => D.site.suras[n - 1][0];
/* the catalogue: [title, author, died, kind, hall, size, printed] */
const CAT = D.cat.rows, KINDS = D.cat.K, HALLS = D.cat.G;
const KIND_AR = { scan: "كتاب مصوَّر", book: "كتاب", diwan: "ديوان", dictionary: "معجم", hadith: "كتاب حديث", quran: "القرآن الكريم", proverbs: "أمثال", narrators: "رواة", tr: "كتاب يُترجم" };
const KIND_MANY = { scan: "الكتب المصوَّرة", book: "الكتب المكتوبة", diwan: "الدواوين", dictionary: "المعاجم", hadith: "كتب الحديث" };
const UNIT = { scan: ["صفحة", "صفحتان", "صفحات", "صفحة"], book: ["جزء", "جزآن", "أجزاء", "جزءاً"], diwan: ["قصيدة", "قصيدتان", "قصائد", "قصيدة"], dictionary: ["مادة", "مادتان", "مواد", "مادة"], hadith: ["رواية", "روايتان", "روايات", "رواية"], quran: ["سورة", "سورتان", "سور", "سورة"], proverbs: ["مثل", "مثلان", "أمثال", "مثلاً"], narrators: ["راوٍ", "راويان", "رواة", "راوياً"], tr: ["مقطع", "مقطعان", "مقاطع", "مقطعاً"] };
const TYPE_OF = { scan: "scan", book: "prose", diwan: "poem", dictionary: "dict", hadith: "hadith", quran: "quran", proverbs: "proverb", narrators: "hadith", tr: "tr" };
const ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر"];
const cent = r => r[2] ? Math.min(14, Math.max(1, Math.ceil(r[2] / 100))) : 15;
const centName = c => c === 15 ? "بلا تاريخ" : c === 1 ? "القرن الأول وما قبله" : "القرن " + ORD[c - 1];
const isText = r => KINDS[r[3]] !== "scan" && KINDS[r[3]] !== "tr";
const size = r => r[5] ? count(r[5], ...UNIT[KINDS[r[3]]]) : "";
const TYPES = [["poem", "قصيدة"], ["quran", "سورة"], ["hadith", "حديث"], ["prose", "كتاب"], ["dict", "معجم"], ["scan", "صفحة مصوَّرة"], ["proverb", "مثل"], ["tr", "كتاب مترجَم"]];
const REAL = r => r[0] === "ديوان المتنبي" ? "poem" : r[0] === "البخلاء" && r[1] === "الجاحظ" ? "prose" : /^مقامات بديع الزمان/.test(r[0]) ? "maqama" : r[0] === "تقريب التهذيب" && KINDS[r[3]] === "narrators" ? "man" : r[0] === "لسان العرب" ? "dict" : r[0] === "صحيح البخاري" ? "hadith" : r[0] === "مغامرات أليس في بلاد العجائب" ? "tr" : KINDS[r[3]] === "quran" ? "quran" : r[0] === "ديوان أبي الطيب المتنبي" && r[6] === 1861 ? "scan" : "";

/* hand-drawn marks, one stroke weight */
const I = {
  find: '<svg viewBox="0 0 24 24"><circle cx="13.5" cy="10.5" r="6.5"/><path d="M8.8 15.2 4 20"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><path d="M9 8h10v12H9zM5 16V4h10"/></svg>', go: '<svg viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6"/></svg>', back: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.6-5-2-8-1.6v13.4c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V4.4c-3-.4-6 0-8 1.6zm0 0v13.4"/></svg>', shelf: '<svg viewBox="0 0 24 24"><path d="M4 20h16M6 20V6h4v14M10 20V9h4v11M15 20 13.8 8l3.9-.6L19 20"/></svg>',
  give: '<svg viewBox="0 0 24 24"><path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>', ok: '<svg viewBox="0 0 24 24"><path d="m5 13 4.5 4.5L19 7"/></svg>', map: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>',
};

/* reading comfort: size, spacing, tone. Kept for the next visit. */
const comfort = { size: +store.get("size", 2), lead: +store.get("lead", 2), tone: store.get("tone", "paper") };
function applyComfort() {
  const r = document.documentElement;
  r.dataset.tone = comfort.tone; r.style.setProperty("--rs", [0.86, 0.93, 1, 1.12, 1.26, 1.42][comfort.size]); r.style.setProperty("--rl", [0.88, 0.94, 1, 1.1, 1.2][comfort.lead]);
  for (const k in comfort) store.set(k, comfort[k]);
}
function comfortBox() {
  return `<div class="cmf" role="dialog" aria-label="راحة القراءة"><div class="cmf-r"><span>الحجم</span><div class="step"><button data-cm="size-" aria-label="أصغر">${I.minus}</button><b class="smp" aria-hidden="true">أب</b><button data-cm="size+" aria-label="أكبر">${I.plus}</button></div></div>
  <div class="cmf-r"><span>السطور</span><div class="step"><button data-cm="lead-" aria-label="أقرب">${I.minus}</button><i class="lds" aria-hidden="true"><u></u><u></u><u></u></i><button data-cm="lead+" aria-label="أبعد">${I.plus}</button></div></div>
  <div class="cmf-r"><span>الإضاءة</span><div class="tones">${[["paper", "ورق"], ["day", "أبيض"], ["night", "ليل"]].map(([k, t]) => `<button data-tone="${k}" aria-pressed="${comfort.tone === k}">${t}</button>`).join("")}</div></div></div>`;
}
function popComfort(btn) {
  const old = $(".cmf-w"); if (old) { old.remove(); btn.setAttribute("aria-expanded", "false"); return; }
  const w = document.createElement("div"); w.className = "cmf-w"; w.innerHTML = comfortBox(); $("#app").append(w); btn.setAttribute("aria-expanded", "true");
  const b = btn.getBoundingClientRect(), up = b.top > innerHeight / 2; w.style.position = "fixed"; w.style[up ? "bottom" : "top"] = (up ? innerHeight - b.top + 8 : b.bottom + 8) + "px";
  const bw = w.offsetWidth; w.style.left = Math.max(12, Math.min(innerWidth - bw - 12, b.left + b.width / 2 - bw / 2)) + "px"; $("button", w).focus({ preventScroll: true });
}
addEventListener("click", e => {
  const t = e.target, c = t.closest("[data-cm]"), o = t.closest("[data-tone]"), a = t.closest("[data-aa]");
  if (a) return popComfort(a);
  if (c) { const k = c.dataset.cm.slice(0, -1), up = c.dataset.cm.endsWith("+"); comfort[k] = Math.max(0, Math.min(k === "size" ? 5 : 4, comfort[k] + (up ? 1 : -1))); applyComfort(); refit(); return; }
  if (o) { comfort.tone = o.dataset.tone; applyComfort(); $$("[data-tone]").forEach(b => b.setAttribute("aria-pressed", b === o)); dispatchEvent(new Event("tone")); return; }
  if (!t.closest(".cmf-w")) $(".cmf-w")?.remove();
  const cp = t.closest("[data-copy]"); if (cp) { const s = cp.dataset.copy; (navigator.clipboard?.writeText(s) || Promise.reject()).catch(() => { const x = document.createElement("textarea"); x.value = s; document.body.append(x); x.select(); document.execCommand("copy"); x.remove(); }); const l = $(".lb", cp) || cp, was = l.textContent; l.textContent = "نُسخ"; cp.classList.add("did"); setTimeout(() => { l.textContent = was; cp.classList.remove("did"); }, 1600); }
});
addEventListener("keydown", e => { if (e.key === "Escape") { $(".cmf-w")?.remove(); closeSheet(); } });

/* one sheet for details: from the foot on a phone, at the side on a wide screen */
let sheetBack = null;
function sheet(html, cls = "") {
  closeSheet(true); sheetBack = document.activeElement;
  const w = document.createElement("div"); w.className = "sheet " + cls; w.innerHTML = `<div class="sheet-bg" data-close></div><section class="sheet-p" role="dialog" aria-modal="true" tabindex="-1"><button class="sheet-x" data-close aria-label="أغلق">${I.x}</button><div class="sheet-c">${html}</div></section>`;
  $("#app").append(w); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add("on"))); $(".sheet-p", w).focus({ preventScroll: true }); document.documentElement.classList.add("held"); return w;
}
function closeSheet(now) { const w = $(".sheet"); if (!w) return; document.documentElement.classList.remove("held"); w.classList.remove("on"); w.remove(); if (!now) sheetBack?.focus?.({ preventScroll: true }); dispatchEvent(new Event("sheetclose")); }
addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet(); });

/* a long list drawn only where the eye is: the same for ten thousand rows or ten million */
function longList(box, rows, rowH, draw) {
  let a = -1, b = -1; box.style.position = "relative"; box.style.height = Math.max(1, rows.length) * rowH + "px";
  const paint = () => { if (!box.isConnected) { removeEventListener("scroll", paint); removeEventListener("resize", paint); return; } const t = box.getBoundingClientRect().top, f = Math.max(0, Math.floor(-t / rowH) - 8), l = Math.min(rows.length, Math.ceil((innerHeight - t) / rowH) + 8); if (f === a && l === b) return; a = f; b = l; let h = ""; for (let i = f; i < l; i++) h += draw(rows[i], i, i * rowH); box.innerHTML = h; };
  addEventListener("scroll", paint, { passive: true }); addEventListener("resize", paint); paint();
}

/* lines of verse drawn to one measure with the long stroke (kashida), as a printed diwan does */
const JOIN = "بتثجحخسشصضطظعغفقكلمنهيئ", MARK = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/;
function spots(s) {
  const out = []; let i = 0;
  while (i < s.length) { if (JOIN.includes(s[i])) { let j = i + 1; while (j < s.length && MARK.test(s[j])) j++; const nx = s[j]; if (nx && /[\u0621-\u064a]/.test(nx) && nx !== "ء" && !(s[i] === "ل" && "اأإآ".includes(nx)) && !(s[i] === "ل" && s[i + 1] === "ل")) out.push(j); } i++; }
  return out;
}
function fitLine(el, width) {
  const raw = el.dataset.raw || (el.dataset.raw = el.textContent); el.textContent = raw; el.style.wordSpacing = "";
  const w0 = el.scrollWidth, r = document.createRange(); r.selectNodeContents(el); const now = r.getBoundingClientRect().width; let gap = width - now; if (gap <= 2) return;
  const words = raw.split(" "), can = words.map((w, i) => ({ i, p: spots(w).pop() })).filter(x => x.p); if (!can.length) return;
  const probe = document.createElement("span"); probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap"; probe.textContent = "ــــــــــ"; el.append(probe); const one = probe.getBoundingClientRect().width / 10; probe.remove();
  const total = Math.min(Math.floor(gap * 0.8 / one), can.length * 5), add = can.map((_, k) => Math.floor(total / can.length) + (k >= can.length - total % can.length ? 1 : 0));
  can.forEach((c, k) => { const w = words[c.i]; words[c.i] = w.slice(0, c.p) + "ـ".repeat(add[k]) + w.slice(c.p); }); el.textContent = words.join(" ");
  r.selectNodeContents(el); gap = width - r.getBoundingClientRect().width; if (gap > 0 && words.length > 1) el.style.wordSpacing = (gap - .5) / (words.length - 1) + "px";
}
function refit() {
  $$(".pm").forEach(pm => { const hs = $$(".hs", pm); if (!hs.length) return; hs.forEach(h => { if (h.dataset.raw) { h.textContent = h.dataset.raw; h.style.wordSpacing = ""; } });
    let f = parseFloat(getComputedStyle(pm).getPropertyValue("--hf")) || 1; pm.style.setProperty("--shrink", 1);
    const box = hs[0].getBoundingClientRect().width, widest = Math.max(...hs.map(h => { const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().width; }));
    if (widest > box) pm.style.setProperty("--shrink", Math.max(.62, box / widest * .985)); const w = hs[0].getBoundingClientRect().width; hs.forEach(h => fitLine(h, w)); });
}
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(refit, 120); });
document.fonts?.addEventListener?.("loadingdone", () => { clearTimeout(rz); rz = setTimeout(refit, 60); });
