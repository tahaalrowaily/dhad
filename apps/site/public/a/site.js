/* The site's only script. Every page reads and works without it: the pages come written from the server, and each
   link below is an ordinary link. The script adds the sheet, the suggestions while you write, the lines of verse
   drawn to one measure, reading comfort, and copying. */
"use strict";
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, app = $("#app"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get(k, d) { try { return localStorage.getItem("dhad-" + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("dhad-" + k, v); } catch { /* private window */ } } };
const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', MINUS = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';

/* ---------- copying ---------- */
function copyText(s, btn) {
  const old = () => { const x = document.createElement("textarea"); x.value = s; x.style.cssText = "position:fixed;top:0;opacity:0"; ($(".sheet-p") || document.body).append(x); x.select(); document.execCommand("copy"); x.remove(); };
  navigator.clipboard?.writeText ? navigator.clipboard.writeText(s).catch(old) : old();
  const l = $(".lb", btn); if (l) { l.dataset.was ??= l.textContent; l.textContent = "نُسخ"; }
  btn.classList.add("did"); clearTimeout(btn._t); btn._t = setTimeout(() => { if (l) l.textContent = l.dataset.was; btn.classList.remove("did"); }, 1600);
}

/* ---------- reading comfort: size, spacing, tone, kept for the next visit ---------- */
const TONES = ["paper", "day", "night"], clamp = (v, hi, d) => (Number.isInteger(+v) ? Math.max(0, Math.min(hi, +v)) : d);
const cm = { size: clamp(store.get("size", 2), 5, 2), lead: clamp(store.get("lead", 2), 4, 2), tone: TONES.includes(store.get("tone")) ? store.get("tone") : "paper" };
function comfort() {
  root.dataset.tone = cm.tone; root.style.setProperty("--rs", [0.86, 0.93, 1, 1.12, 1.26, 1.42][cm.size]); root.style.setProperty("--rl", [0.88, 0.94, 1, 1.1, 1.2][cm.lead]);
  const m = $('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(app).backgroundColor || m.content;
}
const save = () => { for (const k in cm) store.set(k, cm[k]); };
const box = () => `<div class="cmf" role="dialog" aria-label="راحة القراءة"><div class="cmf-r"><span>الحجم</span><div class="step"><button type="button" data-cm="size-" aria-label="أصغر">${MINUS}</button><b class="smp" aria-hidden="true">أب</b><button type="button" data-cm="size+" aria-label="أكبر">${PLUS}</button></div></div>
<div class="cmf-r"><span>السطور</span><div class="step"><button type="button" data-cm="lead-" aria-label="أقرب">${MINUS}</button><i class="lds" aria-hidden="true"><u></u><u></u><u></u></i><button type="button" data-cm="lead+" aria-label="أبعد">${PLUS}</button></div></div>
<div class="cmf-r"><span>الإضاءة</span><div class="tones">${[["paper", "ورق"], ["day", "أبيض"], ["night", "ليل"]].map(([k, t]) => `<button type="button" data-tone="${k}" aria-pressed="${cm.tone === k}">${t}</button>`).join("")}</div></div></div>`;
function shutComfort(focus) { const w = $(".cmf-w"); if (!w) return false; w.remove(); $$("[data-aa]").forEach((b) => { if (b.getAttribute("aria-expanded") === "true") { b.setAttribute("aria-expanded", "false"); if (focus) b.focus({ preventScroll: true }); } }); return true; }
function popComfort(btn) {
  const mine = btn.getAttribute("aria-expanded") === "true"; shutComfort(); if (mine) return;
  const w = document.createElement("div"); w.className = "cmf-w"; w.innerHTML = box(); app.append(w); btn.setAttribute("aria-expanded", "true");
  const b = btn.getBoundingClientRect(), up = b.top > innerHeight / 2; w.style.position = "fixed"; w.style[up ? "bottom" : "top"] = (up ? innerHeight - b.top + 8 : b.bottom + 8) + "px";
  const bw = w.offsetWidth; w.style.left = Math.max(12, Math.min(root.clientWidth - bw - 12, b.left + b.width / 2 - bw / 2)) + "px"; $("button", w).focus({ preventScroll: true });
}

/* ---------- one sheet for details: from the foot on a phone, at the side on a wide screen ---------- */
let back = null, pushed = false;
function sheet(html, cls = "") {
  drop(); back ??= document.activeElement;
  const w = document.createElement("div"); w.className = "sheet " + cls;
  w.innerHTML = `<div class="sheet-bg" data-close></div><section class="sheet-p" role="dialog" aria-modal="true" aria-label="تفاصيل" tabindex="-1"><button type="button" class="sheet-x" data-close aria-label="أغلق">${X}</button><div class="sheet-c">${html}</div></section>`;
  app.append(w); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add("on"))); const h = $("h2", w); if (h) { h.id ||= "sheet-h"; $(".sheet-p", w).setAttribute("aria-labelledby", h.id); $(".sheet-p", w).removeAttribute("aria-label"); }
  $(".sheet-p", w).focus({ preventScroll: true }); root.classList.add("held"); if (!pushed) { history.pushState({ sheet: 1 }, ""); pushed = true; } return w;
}
function drop() { const w = $(".sheet"); if (w) w.remove(); root.classList.remove("held"); }
/* the browser's back button closes the sheet, as it does in an app */
function closeSheet(fromBack) { if (!$(".sheet")) return; drop(); $$(".rd .on").forEach((x) => x.classList.remove("on")); if (pushed && !fromBack) history.back(); pushed = false; back?.focus?.({ preventScroll: true }); back = null; }
addEventListener("popstate", () => { if (pushed) closeSheet(true); });
const tpl = (id) => { const t = document.getElementById(id); return t ? t.innerHTML : ""; };
const held = new Map();
async function openLink(a) {
  const u = new URL(a.href); u.searchParams.set("frag", "1"); const k = u.pathname + u.search;
  const w = a.closest(".sheet .tfs") && $(".sheet-c"); // another tafsir in the open sheet changes what is in it, and the sheet stays where it is
  a.setAttribute("aria-busy", "true"); const slow = w ? 0 : setTimeout(() => sheet('<p class="wait" role="status">لحظة…</p>'), 350);
  try {
    let h = held.get(k); if (!h) { const r = await fetch(k); if (!r.ok) throw 0; h = await r.text(); held.set(k, h); }
    clearTimeout(slow); if (w?.isConnected) { w.innerHTML = h; $(".tfs [aria-current]", w)?.focus({ preventScroll: true }); } else sheet(h); inRow($(".sheet")); watch($(".sheet"));
  } catch { clearTimeout(slow); location.href = a.href; } finally { a.removeAttribute("aria-busy"); }
}

/* ---------- lines of verse drawn to one measure with the long stroke, as a printed diwan does ---------- */
const JOIN = "بتثجحخسشصضطظعغفقكلمنهيئ", MARK = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/;
function spots(s) {
  const out = []; let i = 0;
  while (i < s.length) { if (JOIN.includes(s[i])) { let j = i + 1; while (j < s.length && MARK.test(s[j])) j++; const nx = s[j]; if (nx && /[\u0621-\u064a]/.test(nx) && nx !== "ء" && !(s[i] === "ل" && "اأإآ".includes(nx)) && !(s[i] === "ل" && s[i + 1] === "ل")) out.push(j); } i++; }
  return out;
}
const wide = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
function fitLine(el, width) {
  const raw = el.dataset.raw; let gap = width - wide(el); if (gap <= 2) return;
  const words = raw.split(" "), can = words.map((w, i) => ({ i, p: spots(w).pop() })).filter((x) => x.p); if (!can.length) return;
  const p = document.createElement("span"); p.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap"; p.textContent = "ــــــــــ"; el.append(p); const one = p.getBoundingClientRect().width / 10; p.remove(); if (!one) return;
  const total = Math.min(Math.floor((gap * 0.8) / one), can.length * 5), add = can.map((_, k) => Math.floor(total / can.length) + (k >= can.length - (total % can.length) ? 1 : 0));
  can.forEach((c, k) => { const w = words[c.i]; words[c.i] = w.slice(0, c.p) + "ـ".repeat(add[k]) + w.slice(c.p); }); el.textContent = words.join(" ");
  gap = width - wide(el); if (gap > 0 && words.length > 1) el.style.wordSpacing = (gap - 0.5) / (words.length - 1) + "px";
}
/* what is read aloud and copied is the line as written: the strokes are for the eye only */
function refit() {
  for (const pm of $$(".pm")) {
    const hs = $$(".hs", pm); if (!hs.length) continue;
    for (const h of hs) { if (h.childElementCount) { h.dataset.mk = "1"; continue; } h.dataset.raw ??= h.textContent; h.textContent = h.dataset.raw; h.style.wordSpacing = ""; }
    pm.style.setProperty("--shrink", 1); const w0 = hs[0].getBoundingClientRect().width, widest = Math.max(...hs.map(wide));
    if (widest > w0) pm.style.setProperty("--shrink", Math.max(0.62, (w0 / widest) * 0.985));
    const w = hs[0].getBoundingClientRect().width; for (const h of hs) if (!h.dataset.mk) fitLine(h, w);
  }
}
let rz; const later = (ms) => { clearTimeout(rz); rz = setTimeout(refit, ms); };
addEventListener("resize", () => later(120)); document.fonts?.addEventListener?.("loadingdone", () => later(60));
document.addEventListener("copy", (e) => { const s = String(getSelection()); if (s.includes("ـ") && $(".pm")) { e.clipboardData.setData("text/plain", s.replace(/ـ/g, "")); e.preventDefault(); } });

/* ---------- search: answers while you write ---------- */
let sgT, sgC; const shown = new Map();
const hideSg = (b) => { b.hidden = true; $("input", b.parentNode).setAttribute("aria-expanded", "false"); };
async function suggest(inp) {
  const b = $(".sg", inp.parentNode); if (!b) return; const q = inp.value.trim(); if (q.length < 2) return hideSg(b);
  sgC?.abort(); sgC = new AbortController(); let h = shown.get(q);
  if (h === undefined) { try { const r = await fetch("/suggest?q=" + encodeURIComponent(q), { signal: sgC.signal }); h = r.ok ? await r.text() : ""; shown.set(q, h); } catch { return; } }
  if (inp.value.trim() !== q || !inp.isConnected) return; if (!h) return hideSg(b); b.innerHTML = h; b.hidden = false; inp.setAttribute("aria-expanded", "true");
}
function openSearch() {
  const i = $$(".sf input").find((x) => x.offsetParent && x.hasAttribute("role")); if (i && !$(".sheet")) { i.focus(); i.select(); i.scrollIntoView({ block: "nearest" }); return; }
  const w = sheet(tpl("t-search"), "s-top"); $("input", w).focus();
}
addEventListener("input", (e) => {
  const t = e.target; if (t.matches(".sf input[role]")) { clearTimeout(sgT); sgT = setTimeout(() => suggest(t), 110); }
  if (t.matches(".fnd input")) narrow(t.form);
  if (t.matches(".wipe input")) t.closest(".wipe").style.setProperty("--w", t.value + "%");
});
addEventListener("focusin", (e) => { $$(".sg:not([hidden])").forEach((b) => { if (!b.parentNode.contains(e.target)) hideSg(b); }); });
addEventListener("pointerdown", (e) => $$(".sg:not([hidden])").forEach((b) => { if (!b.parentNode.contains(e.target)) hideSg(b); }));

/* ---------- a long list on the page is narrowed as you write: a name, or a number where the list is numbered ---------- */
const flat = (s) => s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s+/g, " ").trim();
function narrow(f) {
  const q = flat($("input", f).value).replace(/^سوره /, ""), L = $(f.dataset.find); if (!L) return; let n = 0;
  for (const a of $$("a", L)) { const on = !q || (/^\d+$/.test(q) ? flat($("i", a)?.textContent ?? "") === q : flat($("b", a).textContent).includes(q)); a.hidden = !on; n += on; }
  for (const s of $$("section", L)) s.hidden = !$("a:not([hidden])", s);
  for (const x of $$(".era,.one-h")) x.hidden = !!q; f.nextElementSibling.hidden = n > 0;
}

/* ---------- giving: the sentence to copy ---------- */
function ask(a) { const b = $('[data-n][aria-pressed="true"]', a); $("[data-job]", a).textContent = b.dataset.j; $(".ask-h", a).textContent = b.dataset.l; }

/* ---------- forms that send something: the answer is shown in place ---------- */
function shrink(file) {
  return new Promise((ok, no) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { URL.revokeObjectURL(u); let k = Math.min(1, 1600 / Math.max(im.width, im.height)), q = 0.82, s = ""; do { const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); s = c.toDataURL("image/jpeg", q); q -= 0.14; k *= 0.86; } while (s.length > 880e3 && q > 0.2); s.length > 880e3 ? no(new Error("الصورة كبيرة جداً. جرّب صورة أصغر.")) : ok(s); };
    im.onerror = () => no(new Error("لم نستطع قراءة الصورة.")); im.src = u;
  });
}
async function send(f) {
  const o = $("[role=status]", f), b = $("button:not([type=button])", f), body = {}; if (!f.reportValidity()) return;
  b.disabled = true; o.textContent = "نرسله…";
  try {
    for (const [k, v] of new FormData(f)) { if (v instanceof File) { if (v.size) body[k] = await shrink(v); } else if (String(v).trim()) body[k] = /^(line|n)$/.test(k) ? +v : String(v).trim(); }
    const r = await fetch(f.action, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok || d.error) throw new Error(/[ء-ي]/.test(d.error || "") ? d.error : /too large/.test(d.error || "") ? "الصورة كبيرة. جرّب صورة أصغر." : r.status === 429 ? "وصلنا منك الكثير اليوم، شكراً لك. أكمل غداً." : "لم يصل. جرّب بعد قليل.");
    o.textContent = f.dataset.ok || "وصل، شكراً لك."; f.reset();
  } catch (e) { o.textContent = e.message && /[ء-ي]/.test(e.message) ? e.message : "لم يصل. تأكد من الاتصال وجرّب مرة أخرى."; } finally { b.disabled = false; }
}
/* an answer drawn inside the page: «where is this verse from?» */
async function answer(f) {
  const o = $("output", f), q = $("input", f).value.trim(); if (q.split(/\s+/).length < 3) { o.innerHTML = "<p>اكتب ثلاث كلمات على الأقل.</p>"; return; } o.innerHTML = "<p>نبحث…</p>";
  try { const r = await fetch(f.action + "?frag=1&q=" + encodeURIComponent(q)); if (!r.ok) throw 0; o.innerHTML = await r.text(); } catch { o.innerHTML = "<p>تعذّر البحث الآن. جرّب بعد قليل.</p>"; }
}
/* a list of choices sends only what was chosen, so the address stays short */
function trim(f) { $$("select,input", f).forEach((x) => { if (x.name && !x.value) x.disabled = true; }); }

/* ---------- how a text is checked: the scenes are fetched when the reader comes near them ---------- */
const show = $("[data-show]"), VER = document.currentScript.src.split("?")[1] ?? "";
if (show && "IntersectionObserver" in window) {
  const o = new IntersectionObserver((x) => { if (!x[0].isIntersecting) return; o.disconnect(); const d = show.dataset, svg = $(".sh-0", show), pic = $(".sh-pg img", show);
    import("/a/show.js?" + VER).then(async (m) => { await pic.decode().catch(() => 0); m.default(show, { pic: d.pic, sadr: d.sadr.split(" "), ayat: d.ayat.split(",").map(Number), h: svg.viewBox.baseVal.height, line: $$("path", svg).map((p) => [0, 0, 0, p.getAttribute("d")]) }, calm); }).catch(() => show.classList.add("off")); }, { rootMargin: "500px 0px" }); o.observe(show);
} else show?.classList.add("off");
function tab(b) { const L = b.closest('[role="tablist"]'); $$('[role="tab"]', L).forEach((x) => { const on = x === b; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on; }); }

/* ---------- the small drawings move once, when they come into view ---------- */
const MOVES = ".mv,.brs,.hls,.pl,.tml,.isn,.qt,.kb-l,.vp,.cel>div,.root", play = (t, k = 0) => setTimeout(() => t.classList.add("in"), 90 * k);
const view = "IntersectionObserver" in window && !calm ? new IntersectionObserver((L) => { let k = 0; for (const x of L) if (x.isIntersecting) { view.unobserve(x.target); play(x.target, k++); } }, { rootMargin: "0px 0px -12% 0px" }) : null;
const watch = (o = document) => $$(MOVES, o).forEach((x) => { if (!x.matches(".mv")) [...x.children].forEach((c, i) => c.style.setProperty("--k", Math.min(i, x.matches(".cel>div") ? 240 : 14))); view ? view.observe(x) : x.classList.add("in"); });
watch();

/* ---------- the home page, section by section: the one being read stands in full ink, and a scroll that stops just
 * short of a section (or just past it) is finished for the reader. It goes the way the reader was going, never back to
 * the place just left, so that nobody is held. (The browser's own scroll-snap was tried: it pulled short scrolls back.) ---------- */
const secs = $$(".v-home main>section");
if (secs.length && !calm) {
  const bar = $("header"); let on = null, due = 0, by = false, from = scrollY, held = null, touch = false, t = 0;
  const lit = () => { const m = innerHeight * 0.5, end = scrollY + innerHeight > root.scrollHeight - 40, s = end ? secs.at(-1) : secs.filter((x) => x.getBoundingClientRect().top <= m).at(-1) ?? secs[0]; if (s !== on) { on = s; secs.forEach((x) => x.classList.toggle("on", x === s)); } };
  /** Where the page stands when a section is in its place: in the middle when it fits, from its heading when it is longer. */
  const place = (x, i) => { if (!i) return 0; const free = innerHeight - bar.offsetHeight, h = x.offsetHeight; return Math.round(scrollY + x.getBoundingClientRect().top - bar.offsetHeight - (h < free - 16 ? (free - h) / 2 : 20)); };
  const rest = () => {
    if (touch) return; const y = scrollY, dir = Math.sign(y - from), max = root.scrollHeight - innerHeight, go = by; by = false; from = y; // «from»: where the page last stood still
    if (!go || !dir || root.matches(".held") || document.activeElement?.matches("input,select,textarea") || String(getSelection()) || innerHeight < 520) return;
    const to = secs.map(place).filter((p) => p <= max && p !== held && Math.abs(p - y) > 3 && ((p - y) * dir > 0 ? Math.abs(p - y) < innerHeight * 0.3 : Math.abs(p - y) < innerHeight * 0.1)).sort((p, q) => Math.abs(p - y) - Math.abs(q - y))[0];
    if (to === undefined) { held = null; return; } held = to; scrollTo({ top: to, behavior: "smooth" });
  };
  const mine = () => { by = true; };
  for (const e of ["wheel", "touchmove"]) addEventListener(e, mine, { passive: true });
  addEventListener("keydown", (e) => { if (/^(Arrow(Up|Down)|Page|Space$)/.test(e.code) && !e.target.matches("input,textarea,select")) mine(); });
  addEventListener("touchstart", () => { touch = true; }, { passive: true });
  for (const e of ["touchend", "touchcancel"]) addEventListener(e, () => { touch = false; clearTimeout(t); t = setTimeout(rest, 180); }, { passive: true });
  addEventListener("scroll", () => { due ||= requestAnimationFrame(() => { due = 0; lit(); }); clearTimeout(t); t = setTimeout(rest, 180); }, { passive: true });
  lit(); root.classList.add("one-in"); new ResizeObserver(lit).observe($("main"));
}

/* ---------- a lens over a text: what a marked word says, under it ---------- */
const unpop = () => { $(".mkp")?.remove(); $$(".mk.on,.wr-w.on").forEach((m) => m.classList.remove("on")); };
function popMark(m) {
  const was = m.classList.contains("on"); unpop(); if (was) return;
  const p = document.createElement("div"), b = document.createElement("b"), s = document.createElement("span"); p.className = "mkp"; p.setAttribute("role", "status");
  b.textContent = m.textContent; s.textContent = m.dataset.m; p.append(b, s); app.append(p); m.classList.add("on");
  const r = m.getClientRects()[0] ?? m.getBoundingClientRect(), w = p.offsetWidth, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
  p.style.top = scrollY + r.bottom + 10 + "px"; p.style.left = scrollX + x + "px"; p.style.setProperty("--ax", r.left + r.width / 2 - x + "px");
}
$$(".lz[hidden]").forEach((l) => { l.hidden = false; });
/* figures of speech that come in pairs (طباق، مقابلة، جناس): the first with the second, the third with the fourth */
const PAIRED = new Set(["طباق", "مقابلة", "جناس"]);
function arcs() {
  $$("svg.arcs").forEach((x) => x.remove()); $$(".mk.tg").forEach((x) => x.classList.remove("tg"));
  const pg = $(".pg-r"); if (!pg || pg.dataset.lens !== "r") return;
  for (const box of $$("[data-arc]", pg)) {
    const by = {}; for (const m of $$('.mk[data-k="r"]', box)) if (PAIRED.has(m.dataset.m)) (by[m.dataset.m] ??= []).push(m);
    const B = box.getBoundingClientRect(), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "arcs"); svg.setAttribute("aria-hidden", "true");
    for (const L of Object.values(by)) for (let i = 0; i + 1 < L.length; i += 2) {
      const a = L[i], b = L[i + 1], ra = a.getClientRects()[0], rb = b.getClientRects()[0]; if (!ra || !rb) continue;
      if (Math.abs(ra.top - rb.top) > 12) { a.classList.add("tg"); b.classList.add("tg"); continue; }
      const c = getComputedStyle(a).getPropertyValue("--c"), x1 = ra.left + ra.width / 2 - B.left, x2 = rb.left + rb.width / 2 - B.left, y = ra.top - B.top + 6, top = y - 8 - Math.min(10, Math.abs(x1 - x2) * 0.04);
      const p = document.createElementNS(NS, "path"); p.setAttribute("d", `M${x1},${y} Q${(x1 + x2) / 2},${top - 6} ${x2},${y}`); p.style.setProperty("--c", c);
      svg.append(p); if (!calm) { const n = p.getTotalLength() + 1; p.style.strokeDasharray = n; p.animate([{ strokeDashoffset: n }, { strokeDashoffset: 0 }], { duration: 600, easing: "cubic-bezier(.2,.7,.2,1)" }); }
    }
    if (svg.childNodes.length) box.append(svg);
  }
}
/* the book part's map: it sits under the reading bar, and its frame follows the part of the text on screen */
function mapAt() {
  const m = $(".qmap"), pro = $(".pro"); if (!m || !pro) return;
  const rb = $(".r-bar"); if (rb) document.documentElement.style.setProperty("--rbb", Math.round(rb.getBoundingClientRect().bottom > 0 ? parseFloat(getComputedStyle(rb).top) + rb.offsetHeight : 138) + "px");
  const r = pro.getBoundingClientRect(), H = Math.max(1, r.height), top = Math.min(Math.max(0, -r.top + innerHeight * 0.3), H), f = $(".qm-f", m);
  f.style.setProperty("--at", ((top / H) * 100).toFixed(2) + "%"); f.style.setProperty("--sz", Math.min(100, (innerHeight / H) * 100).toFixed(2) + "%");
}
let mapR = 0; addEventListener("scroll", () => { if (!mapR) mapR = requestAnimationFrame(() => { mapR = 0; mapAt(); }); }, { passive: true }); addEventListener("resize", mapAt); mapAt();
let arcT; addEventListener("resize", () => { clearTimeout(arcT); arcT = setTimeout(arcs, 150); }); document.fonts?.ready.then(arcs);
/* ---------- every click ---------- */
const jump = (id) => { const u = document.getElementById(id); if (!u) return false; u.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); u.classList.add("fl"); setTimeout(() => u.classList.remove("fl"), 1500); return true; };
addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const t = e.target, at = (s) => t.closest?.(s); let x;
  if ((x = at("[data-aa]"))) return popComfort(x);
  if ((x = at("[data-cm]"))) { const k = x.dataset.cm.slice(0, -1); cm[k] = Math.max(0, Math.min(k === "size" ? 5 : 4, cm[k] + (x.dataset.cm.endsWith("+") ? 1 : -1))); comfort(); save(); refit(); return; }
  if ((x = at("button[data-tone]"))) { cm.tone = x.dataset.tone; comfort(); save(); $$("button[data-tone]").forEach((b) => b.setAttribute("aria-pressed", b === x)); return; }
  if (!at(".cmf-w")) shutComfort();
  if (at("[data-close]")) return closeSheet();
  if (at("[data-search]")) { e.preventDefault(); return openSearch(); }
  if (at("[data-menu]")) { e.preventDefault(); return void sheet(tpl("t-menu")); }
  if (at("[data-toc]")) return void sheet(tpl("t-toc")); if (at("[data-filter]")) return void sheet(tpl("t-filter"));
  if ((x = at("[data-copy]"))) return copyText(x.dataset.copy, x);
  if ((x = at("[data-askcopy]"))) return copyText($("code", x.closest(".ask")).textContent, x);
  if ((x = at("[data-tkcopy]"))) return copyText($("pre:not([hidden]) code", x.closest(".tk")).textContent, x);
  if ((x = at("[data-n]"))) { const a = x.closest(".ask"); $$("[data-n]", a).forEach((b) => b.setAttribute("aria-pressed", b === x)); ask(a); return; }
  if ((x = at("[data-way]"))) { const k = x.closest(".tk"); $$("[data-way]", k).forEach((b) => b.setAttribute("aria-pressed", b === x)); $$("pre", k).forEach((p) => { p.hidden = !p.classList.contains("w-" + x.dataset.way); }); return; }
  if (!at(".mk,.mkp,.wr-w")) unpop();
  if ((x = at("[data-lens]"))) { const pg = x.closest(".pg-r"); $$("[data-lens]", x.parentNode).forEach((b) => b.setAttribute("aria-pressed", b === x)); if (pg) pg.dataset.lens = x.dataset.lens; unpop(); requestAnimationFrame(arcs); return; }
  if ((x = at(".mk[data-m]")) && x.closest(`[data-lens="${x.dataset.k}"]`)) return void popMark(x);
  if ((x = at(".wr-w"))) { const on = !x.classList.contains("on"); unpop(); x.classList.toggle("on", on); return; }
  if ((x = at("[data-whole]"))) { const f = x.closest(".bq"), on = f.classList.toggle("all"); x.setAttribute("aria-expanded", on); x.textContent = on ? "أقل" : "النص كاملاً"; return; }
  if ((x = at('[role="tab"]'))) return show?.contains(x) ? undefined : tab(x);
  if ((x = at("a.skip"))) { e.preventDefault(); $("#main").focus(); return; }
  if ((x = at("[data-jump]"))) { const id = decodeURIComponent(new URL(x.href).hash.slice(1)), here = new URL(x.href).pathname === location.pathname; if (here && document.getElementById(id)) { e.preventDefault(); back = null; closeSheet(); setTimeout(() => jump(id), 40); } return; }
  if (at("[data-print]")) return void print();
  if ((x = at("a[data-zoom]")) && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); const z = x.closest("figure"), on = z.classList.toggle("zm"), r = x.getBoundingClientRect(); if (on) { const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; x.scrollTo({ left: -(1 - px) * (x.scrollWidth - x.clientWidth), top: py * (x.scrollHeight - x.clientHeight) }); } return; }
  if ((x = at("a[data-sheet]"))) { e.preventDefault(); mark(x); return void openLink(x); }
  if ((x = at("a[data-keep]"))) { try { sessionStorage.setItem("dhad-y", JSON.stringify([new URL(x.href).pathname, scrollY])); } catch { /* none */ } return; }
  if (at("a,button,input,select,summary,label")) return;
  if ((x = at(".rd [data-u]")) && !at(".un") && !String(getSelection())) { const a = $("a[data-sheet]", x); if (a) { mark(a); openLink(a); } }
});
const mark = (a) => { const u = a.closest(".rd [data-u]"); if (!u) return; $$(".rd .on").forEach((x) => x.classList.remove("on")); u.classList.add("on"); };
addEventListener("change", (e) => { const s = e.target; if (s.matches("select[data-f]")) { const f = s.form; trim(f); f.submit(); } });
addEventListener("submit", (e) => {
  const f = e.target; if (f.matches("[data-form]")) { e.preventDefault(); return void send(f); } if (f.matches("[data-try]")) { e.preventDefault(); return void answer(f); }
  const i = $("input[name=q],input[name=w]", f); if (i && f.matches(".sf,.wdf") && i.value.trim().length < 1) { e.preventDefault(); i.focus(); return; } if (f.matches("[data-trim]")) trim(f);
  if (f.matches("[data-find]")) { e.preventDefault(); const L = $$("a:not([hidden])", $(f.dataset.find)); if (L.length === 1) location.href = L[0].href; }
});
addEventListener("keydown", (e) => {
  const t = e.target, f = t.closest?.(".sf");
  if (e.key === "Escape" && $(".mkp,.wr-w.on")) { unpop(); return; }
  if (e.key === "Escape") { const b = f && $(".sg:not([hidden])", f); if (b) { hideSg(b); $("input", f).focus(); } else if (!shutComfort(true)) closeSheet(); return; }
  if (f && (e.key === "ArrowDown" || e.key === "ArrowUp")) { const b = $(".sg", f); if (!b || b.hidden) return; const L = $$("a", b), i = L.indexOf(document.activeElement), j = i + (e.key === "ArrowDown" ? 1 : -1); if (!L.length) return; e.preventDefault(); j < 0 ? $("input", f).focus() : L[Math.min(L.length - 1, j)].focus(); return; }
  const r = t.closest?.('[role="tab"]'); if (r && /^Arrow/.test(e.key)) { e.preventDefault(); const L = $$('[role="tab"]', r.parentNode), n = L[(L.indexOf(r) + (/Left|Down/.test(e.key) ? 1 : -1) + L.length) % L.length]; n.focus(); show?.contains(n) ? show.dispatchEvent(new CustomEvent("show-tab", { detail: n.dataset.k })) : tab(n); return; }
  if (e.key === "Tab" && $(".sheet")) { const L = $$("a[href],button:not([disabled]),input,select,textarea,summary,[tabindex='0']", $(".sheet-p")).filter((x) => x.offsetParent), a = L[0], z = L[L.length - 1]; if (!L.length) return; if (e.shiftKey && (document.activeElement === a || document.activeElement === $(".sheet-p"))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
  if (t.closest?.("input,textarea,select,pre")) return;
  if (e.key === "/" && !e.ctrlKey && !e.metaKey || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openSearch(); return; }
  if (e.altKey || e.ctrlKey || e.metaKey || $(".sheet")) return; const g = e.key === "ArrowLeft" ? $('main a[rel="next"]') : e.key === "ArrowRight" ? $('main a[rel="prev"]') : null; if (g) location.href = g.href;
});

/* ---------- the page as it opens ---------- */
// On a phone the years of a paper are a row to slide: the chosen one is in sight.
const inRow = (w = document) => $$(".yrs [aria-current]", w).forEach((a) => { const n = a.parentNode; n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - (n.clientWidth - a.offsetWidth) / 2; });
inRow();
const prg = $(".prg"); let tick = 0;
const onScroll = () => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; root.classList.toggle("sc", scrollY > 24); if (prg) { const m = root.scrollHeight - innerHeight; prg.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; } }); };
addEventListener("scroll", onScroll, { passive: true });
addEventListener("pageshow", (e) => { if (e.persisted) { drop(); pushed = false; $$("select[data-f],form [disabled]").forEach((x) => { x.disabled = false; }); } });
/* a picture that does not come leaves the letter or the card under it */
const lost = (i) => { const f = i.closest(".sc-i"); i.closest(".fc-i") ? i.remove() : f ? f.classList.add("gone") : i.closest(".ck.pic")?.classList.add("gone"); };
addEventListener("error", (e) => { if (e.target.tagName === "IMG") lost(e.target); }, true);
$$(".sc-i img").forEach((i) => { if (i.complete && !i.naturalWidth) lost(i); });
$$(".fc-i img").forEach((i) => { if (i.complete && !i.naturalWidth) i.remove(); });
comfort(); refit(); onScroll();
try { const y = JSON.parse(sessionStorage.getItem("dhad-y")); sessionStorage.removeItem("dhad-y"); if (y && y[0] === location.pathname) scrollTo(0, y[1]); } catch { /* none */ }
if (location.hash) { const u = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (u?.matches(".rd [data-u]")) setTimeout(() => jump(u.id), 80); }
document.fonts?.ready.then(refit);
})();
