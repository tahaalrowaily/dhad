/* The site's only script. Every page reads and works without it: the pages come written from the server, and each
   link below is an ordinary link. The script adds the margin that follows the line you choose, the sheet, the
   suggestions while you write, the lines of verse drawn to one measure, reading comfort, and copying. */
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
  const m = $('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(document.body).backgroundColor || m.content;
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

/* ---------- the place where reading stopped: one for each work, kept by this browser and sent nowhere ---------- */
const places = () => { try { const L = JSON.parse(store.get("places", "[]")); return Array.isArray(L) ? L.filter((x) => x && x.k && x.h) : []; } catch { return []; } };
const keepPlaces = (L) => { store.set("places", JSON.stringify(L.slice(0, 24))); root.classList.toggle("kept", L.length > 0); };
const digits = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]), safe = (s) => String(s).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
{
  let me = null; try { me = JSON.parse(app.dataset.at ?? "null"); } catch { /* a page of no longer work */ }
  if (me) {
    const [k, t, p] = me, UNIT = { a: "الآية", v: "البيت", p: /^\/translations/.test(k) ? "المقطع" : "الفقرة" }; let tm = 0;
    // The first line that is not yet above the top of the screen. A page only opened and left again keeps nothing.
    const note = () => {
      const u = $$(".rd [data-u][id]").find((x) => x.getBoundingClientRect().bottom > 130), n = u && /^([avp])(\d+)$/.exec(u.id), first = !n || n[2] === "1";
      keepPlaces([{ k, t, p: p + (first ? "" : `، ${UNIT[n[1]]} ${digits(n[2])}`), h: location.pathname + (first ? "" : "#" + u.id) }, ...places().filter((x) => x.k !== k)]);
    };
    addEventListener("scroll", () => { if (scrollY < 160) return; clearTimeout(tm); tm = setTimeout(note, 600); }, { passive: true }); setTimeout(() => { if (!document.hidden) note(); }, 12000);
  }
  for (const a of $$("a[data-go]")) { const x = places().find((y) => y.k === a.dataset.go); if (x) { a.href = x.h; a.textContent = "تابع القراءة"; a.title = x.p; } }
}
const mine = () => {
  const L = places();
  return `<h2>ما كنت تقرؤه</h2>${L.length ? `<ul class="mine">${L.map((x) => `<li><a href="${safe(x.h)}"><b>${safe(x.t)}</b><span>${safe(x.p)}</span></a><button type="button" class="ib" data-forget="${safe(x.k)}" aria-label="أزل ${safe(x.t)}" title="أزله">${X}</button></li>`).join("")}</ul>` : '<p class="mine-0">افتح كتاباً أو سورة أو قصيدة، وتجد هنا الموضع الذي وقفت عنده.</p>'}<p class="nt">يُحفظ هذا في متصفحك وحده، ولا يُرسل إلى أحد.</p>`;
};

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
function closeSheet(fromBack) { if (!$(".sheet")) return; drop(); if (pushed && !fromBack) history.back(); pushed = false; back?.focus?.({ preventScroll: true }); back = null; }
addEventListener("popstate", () => { if (pushed) closeSheet(true); else if (root.matches(".noted")) shutNote(true); });
const tpl = (id) => { const t = document.getElementById(id); return t ? t.innerHTML : ""; };
const held = new Map();
async function openLink(a) {
  const u = new URL(a.href); u.searchParams.set("frag", "1"); const k = u.pathname + u.search;
  a.setAttribute("aria-busy", "true"); const slow = setTimeout(() => sheet('<p class="wait" role="status">لحظة…</p>'), 350);
  try {
    let h = held.get(k); if (!h) { const r = await fetch(k); if (!r.ok) throw 0; h = await r.text(); held.set(k, h); }
    clearTimeout(slow); sheet(h); inRow($(".sheet"));
  } catch { clearTimeout(slow); location.href = a.href; } finally { a.removeAttribute("aria-busy"); }
}

/* ---------- the margin: what is known of the line that was chosen. It stands beside the text on a wide screen, and
 * comes up from the foot of a phone's screen. The part being read (its sense, its metre, its parsing) stays the same
 * from line to line. ---------- */
const hsh = $(".hsh"), hc = hsh && $(".hsh-c", hsh), narrowed = matchMedia("(max-width: 999px)"); let turn = 0, noteBack = false;
const units = () => $$(".rd [data-u]"), unitOf = (a) => a.closest(".rd [data-u]");
const pane = (k, w = hsh) => { const T = $$("[data-tab]", w); if (!T.some((t) => t.dataset.tab === k)) return; T.forEach((t) => { const on = t.dataset.tab === k; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on) { const r = t.parentNode; r.scrollLeft += t.getBoundingClientRect().left - r.getBoundingClientRect().left - (r.clientWidth - t.offsetWidth) / 2; } }); $$("[data-pane]", w).forEach((p) => { p.hidden = p.dataset.pane !== k; }); const b = $(".hsh-b", w); if (b) { b.scrollTop = 0; b.classList.remove("in"); void b.offsetWidth; b.classList.add("in"); } };
const kept = () => { try { return sessionStorage.getItem("dhad-tab"); } catch { return null; } }, keepTab = (k) => { try { sessionStorage.setItem("dhad-tab", k); } catch { /* private window */ } };
function named() { const o = $(".hsh-o"), h = hc && $(".hsh-h", hc); if (o && h) { $("b", o).textContent = h.textContent; $("span", o).textContent = $$("[data-tab]", hc).slice(0, 3).map((t) => t.textContent).join("، "); } }
function shutNote(fromBack) { if (!root.matches(".noted")) return; root.classList.remove("noted"); if (noteBack && !fromBack) history.back(); noteBack = false; }
function openNote() { if (!narrowed.matches || root.matches(".noted")) return; root.classList.add("noted"); if (!noteBack) { history.pushState({ note: 1 }, ""); noteBack = true; } }
async function getNote(href) { const u = new URL(href, location.href); u.hash = ""; u.searchParams.set("frag", "1"); const k = u.pathname + u.search; let h = held.get(k); if (!h) { const r = await fetch(k); if (!r.ok) throw 0; h = await r.text(); held.set(k, h); } return h; }
/* a: a link to what the margin should say. open: the reader asked for it; on a phone it comes up. */
async function noteOn(a, open = true) {
  const u = unitOf(a), me = ++turn, on = a.dataset.note || $('[data-tab][aria-selected="true"]', hc)?.dataset.tab; if (u) { units().forEach((x) => x.classList.toggle("on", x === u)); }
  const slow = setTimeout(() => hc.setAttribute("aria-busy", "true"), 120); if (open) openNote();
  try { const h = await getNote(a.href); if (me !== turn) return; hc.innerHTML = h; if (on) pane(on, hc); named(); inRow(hc); if (u && open && narrowed.matches) { const r = u.getBoundingClientRect(), low = innerHeight * 0.4; if (r.top < 70 || r.bottom > low) scrollBy({ top: r.top - Math.max(74, low - r.height), behavior: calm ? "auto" : "smooth" }); } ahead(u); }
  catch { if (me === turn) location.href = a.href; } finally { clearTimeout(slow); hc.removeAttribute("aria-busy"); }
}
/* the next line's notes are fetched while this one is read, so they are there when asked for */
const ahead = (u) => { const L = units(), a = L[L.indexOf(u) + 1] && $("a[data-note]", L[L.indexOf(u) + 1]); if (a) setTimeout(() => getNote(a.href).catch(() => 0), 250); };
const step = (d) => { const L = units(), i = L.findIndex((x) => x.classList.contains("on")), n = L[Math.max(0, Math.min(L.length - 1, i + d))], a = n && $("a[data-note]", n); if (!a) return false; n.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); noteOn(a, false); return true; };
if (hsh) {
  units()[0]?.classList.add("on"); const k = kept(); if (k) pane(k, hc); named();
  const h = hsh; let y0 = null; h.addEventListener("pointerdown", (e) => { if (narrowed.matches && e.target.closest(".hsh-h")) { y0 = e.clientY; h.setPointerCapture(e.pointerId); h.style.transition = "none"; } });
  h.addEventListener("pointermove", (e) => { if (y0 !== null) h.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  for (const n of ["pointerup", "pointercancel"]) h.addEventListener(n, (e) => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; h.style.transition = ""; h.style.transform = ""; if (d > 90) shutNote(); });
}

/* ---------- lines of verse drawn to one measure with the long stroke, as a printed diwan does ---------- */
const JOIN = "بتثجحخسشصضطظعغفقكلمنهيئ", MARK = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/;
function spots(s) {
  const out = []; let i = 0;
  while (i < s.length) { if (JOIN.includes(s[i])) { let j = i + 1; while (j < s.length && MARK.test(s[j])) j++; const nx = s[j]; if (nx && /[\u0621-\u064a]/.test(nx) && nx !== "ء" && !(s[i] === "ل" && "اأإآ".includes(nx)) && !(s[i] === "ل" && s[i + 1] === "ل")) out.push(j); } i++; }
  return out;
}
const wide = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
/* The line may hold marks (a rhyme letter, an explained word), so the strokes go into its text where they fall and the marks stay as they are. */
function fitLine(el, width) {
  let gap = width - wide(el); if (gap <= 2) return;
  const N = [], walk = document.createTreeWalker(el, 4, (n) => (n.parentElement.closest("sup") ? 2 : 1)); let all = ""; while (walk.nextNode()) { N.push([walk.currentNode, all.length]); all += walk.currentNode.data; }
  const words = [...all.matchAll(/\S+/g)], can = words.map((w) => [w.index, spots(w[0]).pop()]).filter((x) => x[1]).map((x) => x[0] + x[1]); if (!words.length) return;
  if (can.length) {
    const p = document.createElement("span"); p.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap"; p.textContent = "ــــــــــ"; el.append(p); const one = p.getBoundingClientRect().width / 10; p.remove(); if (!one) return;
    const total = Math.min(Math.floor((gap * 0.8) / one), can.length * 5), add = can.map((_, k) => Math.floor(total / can.length) + (k >= can.length - (total % can.length) ? 1 : 0));
    for (let k = can.length - 1; k >= 0; k--) if (add[k]) { const [n, at] = N.findLast((x) => x[1] < can[k]); n.data = n.data.slice(0, can[k] - at) + "ـ".repeat(add[k]) + n.data.slice(can[k] - at); }
  }
  gap = width - wide(el); if (gap > 0 && words.length > 1) el.style.wordSpacing = (gap - 0.5) / (words.length - 1) + "px";
}
const asWritten = new WeakMap();
/* what is read aloud and copied is the line as written: the strokes are for the eye only */
function refit() {
  for (const pm of $$(".pm")) {
    const hs = $$(".hs", pm); if (!hs.length) continue;
    for (const h of hs) { if (!asWritten.has(h)) { asWritten.set(h, h.innerHTML); const c = h.cloneNode(true); $$("sup", c).forEach((x) => x.remove()); h.dataset.raw = c.textContent; } else if (h.dataset.fit) h.innerHTML = asWritten.get(h); h.style.wordSpacing = ""; }
    const room = (h) => { const c = getComputedStyle(h); return h.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };
    pm.style.setProperty("--shrink", 1); const tight = Math.min(...hs.map((h) => room(h) / wide(h)));
    if (tight < 1) pm.style.setProperty("--shrink", Math.max(0.62, tight * 0.985));
    // a verse of one part stands in the middle, as it is
    for (const h of hs) if (!h.closest(".by.one")) { h.dataset.fit = 1; fitLine(h, room(h)); }
  }
}
/* a verse set alone: its two halves drawn to the length of the longer */
function twin() { for (const b of $$(".bayt")) { const P = $$("p", b); if (P.length < 2) continue; for (const p of P) { if (!asWritten.has(p)) { asWritten.set(p, p.innerHTML); p.dataset.raw = p.textContent; } else p.innerHTML = asWritten.get(p); p.style.wordSpacing = ""; } b.style.fontSize = ""; const w = P.map(wide), top = Math.max(...w); if (!top) continue; const room = b.parentElement.clientWidth; if (top > room && room > 0) b.style.fontSize = (parseFloat(getComputedStyle(b).fontSize) * room / top) * 0.98 + "px"; const m = Math.max(...P.map(wide)); P.forEach((p) => fitLine(p, m)); } }
let rz; const later = (ms) => { clearTimeout(rz); rz = setTimeout(() => { refit(); twin(); }, ms); };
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
/* On a phone the keyboard takes the lower half: the field goes up under the top bar, and its suggestions are seen. */
addEventListener("focusin", (e) => { const i = e.target; if (narrowed.matches && i.matches?.(".sf input[role]") && !i.closest(".sheet")) setTimeout(() => scrollBy({ top: i.parentNode.getBoundingClientRect().top - 78, behavior: calm ? "auto" : "smooth" }), 60); });
addEventListener("focusin", (e) => { $$(".sg:not([hidden])").forEach((b) => { if (!b.parentNode.contains(e.target)) hideSg(b); }); });
addEventListener("pointerdown", (e) => $$(".sg:not([hidden])").forEach((b) => { if (!b.parentNode.contains(e.target)) hideSg(b); }));

/* ---------- a long list on the page is narrowed as you write: a name, or a number where the list is numbered ---------- */
const flat = (s) => s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s+/g, " ").trim();
function narrow(f) {
  const q = flat($("input", f).value).replace(/^سوره /, ""), L = $(f.dataset.find); if (!L) return; let n = 0;
  for (const a of $$("a", L)) { const on = !q || (/^\d+$/.test(q) ? flat($("i", a)?.textContent ?? "") === q : flat($("b", a).textContent).includes(q)); a.hidden = !on; n += on; }
  for (const s of $$("section", L)) s.hidden = !$("a:not([hidden])", s);
  for (const x of $$(".era")) x.hidden = !!q; f.nextElementSibling.hidden = n > 0;
}

/* ---------- giving: the sentence to copy ---------- */
function ask(a) { const b = $('[data-n][aria-pressed="true"]', a); $("[data-job]", a).textContent = b.dataset.j; $(".ask-h", a).textContent = b.dataset.l; }

/* the page of volunteering: how many, which door, which work; the sentence and the address follow */
function giving(x) {
  const g = $(".gv"), one = (sel, b) => $$(sel, g).forEach((y) => y.setAttribute("aria-pressed", y === b)), d = x.dataset; let door = $('[data-gd][aria-pressed="true"]', g)?.dataset.gd ?? "", kind = "", name = "";
  if ("gn" in d) { one("[data-gn]", x); $("[data-many]", g).textContent = d.t; return; }
  if ("gd" in d) { door = d.gd; name = door ? "باب " + $("span:last-child", x).textContent : ""; }
  else { door = d.door ?? x.parentNode.dataset.of; kind = d.gw ?? d.gk; name = d.t; }
  $$("[data-gd]", g).forEach((b) => b.setAttribute("aria-pressed", b.dataset.gd === door));
  for (const c of $$(".gv-k", g)) { c.hidden = c.dataset.of !== door; let on = null; $$("[data-gk]", c).forEach((b) => { if (b.dataset.gk === kind) on = b; }); if (!on && !c.hidden) { on = $("[data-gk]", c).cloneNode(); on.href = "/give?k=" + kind; on.dataset.gk = kind; on.dataset.t = on.textContent = name; c.insertBefore(on, $("[data-gk]", c).nextSibling); } $$("[data-gk]", c).forEach((b) => b.setAttribute("aria-pressed", b === on)); }
  const w = $("[data-in]", g); w.hidden = !name; $("mark", w).textContent = name; const to = kind ? "/give?k=" + kind : door ? "/give?d=" + door : "/give"; history.replaceState(history.state, "", to); const m = $(".gv-m [data-copy]", g); if (m) m.dataset.copy = location.origin + to;
  if ("gw" in d) $(".gv-s", g).scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
}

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

function tab(b) { const L = b.closest('[role="tablist"]'); $$('[role="tab"]', L).forEach((x) => { const on = x === b; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on; }); L.dispatchEvent(new CustomEvent("tabbed", { bubbles: true })); }

/* ---------- what moves, moves once, when it comes into view ---------- */
const view = "IntersectionObserver" in window && !calm ? new IntersectionObserver((L) => { for (const x of L) if (x.isIntersecting) { view.unobserve(x.target); x.target.classList.add("in"); } }, { rootMargin: "0px 0px -12% 0px" }) : null;
$$(".mv").forEach((x) => (view ? view.observe(x) : x.classList.add("in")));

/* ---------- the first page: six famous texts that take turns until one is chosen, and a dot for each piece of accepted work ---------- */
{
  const st = $("[data-stage]");
  if (st) {
    const B = $$('[role="tab"]', st), panel = (b) => document.getElementById(b.getAttribute("aria-controls")); let near = false, tm = 0;
    const run = (p) => { p.classList.remove("in"); void p.offsetWidth; p.classList.add("in"); }, stop = () => clearInterval(tm);
    st.addEventListener("tabbed", () => run(panel($('[aria-selected="true"]', st)))); for (const e of ["pointerdown", "keydown"]) st.addEventListener(e, stop);
    if ("IntersectionObserver" in window) new IntersectionObserver(([x]) => { if (x.isIntersecting && !near) run(panel($('[aria-selected="true"]', st))); near = x.isIntersecting; if (near) for (const i of $$('img[loading="lazy"]', st)) i.loading = "eager"; }, { threshold: 0.35 }).observe(st);
    if (!calm) tm = setInterval(() => { if (!near || document.hidden || st.matches(":hover,:focus-within")) return; const i = B.findIndex((b) => b.getAttribute("aria-selected") === "true"); tab(B[(i + 1) % B.length]); }, 7000);
  }
  const cv = $("canvas[data-dots]");
  if (cv) {
    const T = JSON.parse(cv.dataset.dots), all = T.reduce((a, x) => a + x[0], 0);
    /** Drawn from the real numbers: the dots fill the space there is, however many they become. */
    const draw = (who = -1) => {
      const r = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; cv.width = W * r; cv.height = H * r;
      const x = cv.getContext("2d"), n = all + 1, C = Math.ceil(W / Math.min(30, Math.sqrt((W * H) / n))), step = W / C, sy = Math.min(step * 1.02, H / Math.ceil(n / C)), d = step * 0.36; x.scale(r, r);
      const at = (k) => [W - ((k % C) + 0.5) * step, (Math.floor(k / C) + 0.5) * sy], one = ([a, b], q = d) => { x.beginPath(); x.moveTo(a - q * 0.1, b - q); x.lineTo(a + q, b - q * 0.15); x.lineTo(a + q * 0.12, b + q); x.lineTo(a - q, b + q * 0.15); x.closePath(); };
      let i = 0; T.forEach(([k, c], t) => { x.fillStyle = c; x.globalAlpha = who < 0 || who === t ? 1 : 0.16; for (let j = 0; j < k; j++) { one(at(i++)); x.fill(); } });
      x.globalAlpha = 1; x.strokeStyle = "#f6f5f1"; x.lineWidth = 1.6; one(at(i), d * 1.5); x.stroke();
    };
    new ResizeObserver(() => draw()).observe(cv);
    for (const a of $$("[data-who]")) { const w = +a.dataset.who; a.onmouseenter = a.onfocus = () => draw(w); a.onmouseleave = a.onblur = () => draw(); }
  }
}

/* ---------- the sky of the poets: a dot says whose diwan it is; on a touch screen the first tap says it and the second opens it ---------- */
{
  const sky = $("[data-sky]");
  if (sky) {
    const c = $(".sky-c", sky), show = (a) => { $$(".on", sky).forEach((x) => x.classList.remove("on")); a.classList.add("on"); const go = $("a", c); go.href = a.href; $("b", c).textContent = a.dataset.n; $("span", c).textContent = a.dataset.s; };
    let touch = false; sky.addEventListener("pointerdown", (e) => { touch = e.pointerType !== "mouse"; });
    for (const e of ["pointerover", "focusin"]) sky.addEventListener(e, (x) => { const a = x.target.closest("[data-n]"); if (a && !(x.pointerType === "touch")) { if (e === "focusin" && touch) return; show(a); } });
    sky.addEventListener("click", (e) => { const a = e.target.closest("[data-n]"); if (a && touch && !a.classList.contains("on")) { e.preventDefault(); show(a); } });
  }
  /* the metres are heard: a low long beat for the bar, a high short one for the dot */
  const bh = $("[data-beat]");
  if (bh && (window.AudioContext || window.webkitAudioContext)) {
    let ac = null, run = 0; $$("[data-play]", bh).forEach((b) => { b.hidden = false; });
    bh.addEventListener("click", (e) => {
      const b = e.target.closest("[data-play]"); if (!b) return; ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const me = ++run; let t = 0; $$(".hit", bh).forEach((x) => x.classList.remove("hit"));
      for (const x of $$(".bt i", b.closest("li"))) {
        const long = x.classList.contains("l"), at = t; t += long ? 0.36 : 0.18;
        setTimeout(() => {
          if (run !== me) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.frequency.setValueAtTime(long ? 175 : 420, n); o.frequency.exponentialRampToValueAtTime(long ? 70 : 260, n + 0.12); g.gain.setValueAtTime(long ? 0.5 : 0.28, n); g.gain.exponentialRampToValueAtTime(0.001, n + (long ? 0.3 : 0.12));
          o.connect(g).connect(ac.destination); o.start(); o.stop(n + 0.32); x.classList.add("hit"); setTimeout(() => x.classList.remove("hit"), long ? 330 : 170);
        }, at * 1000);
      }
    });
  }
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
  const pg = $(".rdr"); if (!pg || pg.dataset.lens !== "r") return;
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
  const sz = Math.min(100, (innerHeight / H) * 100); f.style.setProperty("--at", Math.min((top / H) * 100, 100 - sz).toFixed(2) + "%"); f.style.setProperty("--sz", sz.toFixed(2) + "%");
}
let mapR = 0; addEventListener("scroll", () => { if (!mapR) mapR = requestAnimationFrame(() => { mapR = 0; mapAt(); }); }, { passive: true }); addEventListener("resize", mapAt); mapAt();
let arcT; addEventListener("resize", () => { clearTimeout(arcT); arcT = setTimeout(arcs, 150); }); document.fonts?.ready.then(arcs);
/* ---------- a book read aloud: one chapter after another, and the place is kept as the place in the text is ---------- */
const mmss = (s) => { s = Math.max(0, Math.floor(s || 0)); return digits((s >= 3600 ? Math.floor(s / 3600) + ":" + String(Math.floor((s % 3600) / 60)).padStart(2, "0") : Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0")); };
const RATES = [1, 1.25, 1.5, 2, 0.8]; let word = null;
{
  const box = $(".aud");
  if (box) {
    const L = $$("[data-ai]", box), b = $("[data-ap]", box), bar = $("input", box), au = new Audio(), k = box.dataset.aud; let i = 0, from = 0, slid = false, last = 0; au.preload = "none";
    const heard = () => { try { return JSON.parse(store.get("heard", "{}")) || {}; } catch { return {}; } }, keep = () => store.set("heard", JSON.stringify({ ...heard(), [k]: [i, Math.floor(au.currentTime || from)] }));
    const show = (t) => { const n = +bar.max || 1; bar.value = t; bar.style.setProperty("--at", (t / n) * 100 + "%"); $("[data-an]", box).textContent = mmss(t); };
    const pick = (n, t = 0) => { i = n; from = t; L.forEach((a, j) => (j === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); bar.max = L[n].dataset.s; $("[data-ac]", box).textContent = $("b", L[n]).textContent; $("[data-al]", box).textContent = mmss(+L[n].dataset.s); show(t); };
    const play = () => {
      if (word) word.pause(); if (au.dataset.i !== String(i)) { au.src = L[i].href; au.dataset.i = i; au.addEventListener("loadedmetadata", () => { if (from) au.currentTime = from; }, { once: true }); }
      b.setAttribute("aria-busy", "true"); if (au.readyState < 3) $("[data-an]", box).textContent = "يُحمّل…"; au.playbackRate = +$("[data-ar]", box).dataset.ar; au.play().catch((e) => { b.removeAttribute("aria-busy"); if (e.name !== "AbortError") $("[data-an]", box).textContent = "تعذّر التشغيل الآن"; });
      if ("mediaSession" in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: $("b", L[i]).textContent, album: box.dataset.title, artist: "ضاد" }); navigator.mediaSession.setActionHandler("nexttrack", () => i + 1 < L.length && (pick(i + 1), play())); navigator.mediaSession.setActionHandler("previoustrack", () => i && (pick(i - 1), play())); }
    };
    const was = heard()[k]; if (Array.isArray(was) && L[was[0]]) pick(was[0], Math.min(was[1], +L[was[0]].dataset.s));
    au.onplaying = () => { b.removeAttribute("aria-busy"); b.setAttribute("aria-pressed", "true"); b.setAttribute("aria-label", "أوقف"); }; au.onpause = () => { b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", "شغّل"); keep(); };
    au.ontimeupdate = () => { if (!slid) show(au.currentTime); if (Date.now() - last > 5000) { last = Date.now(); keep(); } }; au.onended = () => { if (i + 1 < L.length) { pick(i + 1); play(); } };
    bar.oninput = () => { slid = true; show(+bar.value); }; bar.onchange = () => { slid = false; from = +bar.value; if (au.dataset.i === String(i)) au.currentTime = from; else keep(); };
    b.onclick = () => (au.paused ? play() : au.pause());
    $("[data-ar]", box).onclick = (e) => { const x = e.currentTarget, r = RATES[(RATES.indexOf(+x.dataset.ar) + 1) % RATES.length]; x.dataset.ar = r; $("b", x).textContent = digits(String(r).replace(".", "٫")); au.playbackRate = r; };
    for (const [n, a] of L.entries()) a.onclick = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (n === i && !au.paused) return au.pause(); if (n !== i) pick(n); play(); };
  }
}
const sayIt = (x) => { word?.pause(); $$(".sayw .on").forEach((y) => y.classList.remove("on")); word = new Audio(x.dataset.say); x.classList.add("on"); word.onended = word.onpause = () => x.classList.remove("on"); word.play().catch(() => { x.classList.remove("on"); x.title = "تعذّر التشغيل الآن"; }); };

/* ---------- every click ---------- */
const jump = (id) => { const u = document.getElementById(id); if (!u) return false; u.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); u.classList.add("fl"); setTimeout(() => u.classList.remove("fl"), 1500); return true; };
addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const t = e.target, at = (s) => t.closest?.(s); let x;
  if ((x = at("[data-aa]"))) return popComfort(x);
  if ((x = at("[data-rest]"))) { const l = x.previousElementSibling, a = l.children[6]; l.classList.remove("few"); x.remove(); (a?.matches("a") ? a : $("a", a))?.focus({ preventScroll: true }); return; }
  if ((x = at("[data-cm]"))) { const k = x.dataset.cm.slice(0, -1); cm[k] = Math.max(0, Math.min(k === "size" ? 5 : 4, cm[k] + (x.dataset.cm.endsWith("+") ? 1 : -1))); comfort(); save(); refit(); return; }
  if ((x = at("button[data-tone]"))) { cm.tone = x.dataset.tone; comfort(); save(); $$("button[data-tone]").forEach((b) => b.setAttribute("aria-pressed", b === x)); return; }
  if (!at(".cmf-w")) shutComfort();
  if (at("[data-close]")) return closeSheet();
  if (!at(".top")) menu(false);
  if ((x = at("[data-mega]")) && matchMedia("(hover:hover)").matches) { e.preventDefault(); return menu(x.getAttribute("aria-expanded") !== "true"); }
  if ((x = at("[data-tab]"))) { keepTab(x.dataset.tab); return pane(x.dataset.tab, x.closest(".hsh,.sheet,main")); }
  if (at("[data-hsh-x]")) return shutNote(); if (at("[data-hsh]")) return openNote();
  if ((x = at("a[data-note]")) && hc) { e.preventDefault(); return void noteOn(x); }
  if ((x = at("[data-case]"))) { const on = x.getAttribute("aria-pressed") !== "true", m = $(".mus"); x.setAttribute("aria-pressed", on); m.classList.toggle("cased", on); $(".key", m).hidden = !on; return; }
  if (at("[data-search]")) { e.preventDefault(); return openSearch(); }
  if (at("[data-menu]")) { e.preventDefault(); return void sheet(tpl("t-menu")); }
  if ((x = at("[data-say]"))) return sayIt(x);
  if (at("[data-mine]")) return void sheet(mine());
  if ((x = at("[data-forget]"))) { keepPlaces(places().filter((y) => y.k !== x.dataset.forget)); $(".sheet-c").innerHTML = mine(); $(".sheet-p").focus({ preventScroll: true }); return; }
  if (at("[data-toc]")) return void sheet(tpl("t-toc")); if (at("[data-filter]")) return void sheet(tpl("t-filter"));
  if ((x = at("[data-copy]"))) return copyText(x.dataset.copy, x);
  if ((x = at("[data-askcopy]"))) return copyText($("code", x.closest(".ask")).textContent, x);
  if ((x = at("[data-tryit]"))) { e.preventDefault(); const f = x.closest("form"); $("input", f).value = x.textContent; return void answer(f); }
  if ((x = at("[data-gn],[data-gd],[data-gk],[data-gw]"))) { e.preventDefault(); return giving(x); }
  if ((x = at("[data-givecopy]"))) return copyText($("p", x.parentNode).textContent.replace(/\s+/g, " ").trim(), x);
  if ((x = at("[data-tkcopy]"))) return copyText($("pre:not([hidden]) code", x.closest(".tk")).textContent, x);
  if ((x = at("[data-n]"))) { const a = x.closest(".ask"); $$("[data-n]", a).forEach((b) => b.setAttribute("aria-pressed", b === x)); ask(a); return; }
  if ((x = at("[data-way]"))) { const k = x.closest(".tk"); $$("[data-way]", k).forEach((b) => b.setAttribute("aria-pressed", b === x)); $$("pre", k).forEach((p) => { p.hidden = !p.classList.contains("w-" + x.dataset.way); }); return; }
  if (!at(".mk,.mkp,.wr-w")) unpop();
  if ((x = at("button[data-lens]"))) { const pg = x.closest(".rdr"); $$("button[data-lens]", x.parentNode).forEach((b) => b.setAttribute("aria-pressed", b === x)); if (pg) pg.dataset.lens = x.dataset.lens; unpop(); requestAnimationFrame(arcs); return; }
  if ((x = at(".mk[data-m]")) && x.closest(`[data-lens="${x.dataset.k}"]`)) return void popMark(x);
  if ((x = at(".wr-w"))) { const on = !x.classList.contains("on"); unpop(); x.classList.toggle("on", on); return; }
  if ((x = at("[data-whole]"))) { const f = x.closest(".bq"), on = f.classList.toggle("all"); x.setAttribute("aria-expanded", on); x.textContent = on ? "أقل" : "النص كاملاً"; return; }
  if ((x = at('[role="tab"]'))) return tab(x);
  if ((x = at("a.skip"))) { e.preventDefault(); $("#main").focus(); return; }
  if ((x = at("[data-jump]"))) { const id = decodeURIComponent(new URL(x.href).hash.slice(1)), here = new URL(x.href).pathname === location.pathname; if (here && document.getElementById(id)) { e.preventDefault(); back = null; closeSheet(); setTimeout(() => jump(id), 40); } return; }
  if (at("[data-print]")) return void print();
  if ((x = at("a[data-zoom]")) && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); const z = x.closest("figure"), on = z.classList.toggle("zm"), r = x.getBoundingClientRect(); if (on) { const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; x.scrollTo({ left: -(1 - px) * (x.scrollWidth - x.clientWidth), top: py * (x.scrollHeight - x.clientHeight) }); } return; }
  if ((x = at("a[data-sheet]"))) { e.preventDefault(); return void openLink(x); }
  if ((x = at("a[data-keep]"))) { try { sessionStorage.setItem("dhad-y", JSON.stringify([new URL(x.href).pathname, scrollY])); } catch { /* none */ } return; }
  if (at("a,button,input,select,summary,label")) return;
  if ((x = at(".rd [data-u]")) && !at(".un") && !String(getSelection())) { const a = $("a[data-note]", x); if (a && hc) noteOn(a); }
});
/* the doors, from the top of every page */
function menu(on) { const b = $("[data-mega]"), m = $("#mega"); if (!b || b.getAttribute("aria-expanded") === String(on)) return; b.setAttribute("aria-expanded", on); m.classList.toggle("on", on); }
$("header.top")?.addEventListener("focusout", (e) => { if (e.relatedTarget && !e.relatedTarget.closest("header.top")) menu(false); });
addEventListener("change", (e) => { const s = e.target; if (s.matches("select[data-f]")) { const f = s.form; trim(f); f.submit(); } });
addEventListener("submit", (e) => {
  const f = e.target; if (f.matches("[data-form]")) { e.preventDefault(); return void send(f); } if (f.matches("[data-try]")) { e.preventDefault(); return void answer(f); }
  const i = $("input[name=q],input[name=w]", f); if (i && f.matches(".sf,.wdf") && i.value.trim().length < 1) { e.preventDefault(); i.focus(); return; } if (f.matches("[data-trim]")) trim(f);
  if (f.matches("[data-find]")) { e.preventDefault(); const L = $$("a:not([hidden])", $(f.dataset.find)); if (L.length === 1) location.href = L[0].href; }
});
addEventListener("keydown", (e) => {
  const t = e.target, f = t.closest?.(".sf");
  if (e.key === "Escape" && $(".mkp,.wr-w.on")) { unpop(); return; }
  if (e.key === "Escape") { const b = f && $(".sg:not([hidden])", f); if (b) { hideSg(b); $("input", f).focus(); } else if (!shutComfort(true)) { if ($(".sheet")) closeSheet(); else if (root.matches(".noted")) shutNote(); else if ($("#mega.on")) { menu(false); $("[data-mega]").focus(); } } return; }
  if (f && (e.key === "ArrowDown" || e.key === "ArrowUp")) { const b = $(".sg", f); if (!b || b.hidden) return; const L = $$("a", b), i = L.indexOf(document.activeElement), j = i + (e.key === "ArrowDown" ? 1 : -1); if (!L.length) return; e.preventDefault(); j < 0 ? $("input", f).focus() : L[Math.min(L.length - 1, j)].focus(); return; }
  const r = t.closest?.('[role="tab"]'); if (r && /^Arrow/.test(e.key)) { e.preventDefault(); const L = $$('[role="tab"]', r.parentNode), n = L[(L.indexOf(r) + (/Left|Down/.test(e.key) ? 1 : -1) + L.length) % L.length]; n.focus(); if (n.dataset.tab) { keepTab(n.dataset.tab); pane(n.dataset.tab, n.closest(".hsh,.sheet,main")); } else tab(n); return; }
  if (e.key === "Tab" && $(".sheet")) { const L = $$("a[href],button:not([disabled]),input,select,textarea,summary,[tabindex='0']", $(".sheet-p")).filter((x) => x.offsetParent), a = L[0], z = L[L.length - 1]; if (!L.length) return; if (e.shiftKey && (document.activeElement === a || document.activeElement === $(".sheet-p"))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
  if (t.closest?.("input,textarea,select,pre")) return;
  if (e.key === "/" && !e.ctrlKey && !e.metaKey || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openSearch(); return; }
  if (e.altKey || e.ctrlKey || e.metaKey || $(".sheet")) return; if (hsh && /^Arrow(Up|Down)$/.test(e.key) && t.closest?.(".rd,.hsh-o") && step(e.key === "ArrowDown" ? 1 : -1)) { e.preventDefault(); return; } const g = e.key === "ArrowLeft" ? $('main a[rel="next"]') : e.key === "ArrowRight" ? $('main a[rel="prev"]') : null; if (g) location.href = g.href;
});

/* ---------- the page as it opens ---------- */
// On a phone the years of a paper are a row to slide: the chosen one is in sight.
const inRow = (w = document) => $$(".yrs [aria-current]", w).forEach((a) => { const n = a.parentNode; n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - (n.clientWidth - a.offsetWidth) / 2; });
inRow();
const prg = $(".prg"); let tick = 0;
const onScroll = () => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; root.classList.toggle("sc", scrollY > 24); if (prg) { const m = root.scrollHeight - innerHeight; prg.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; } }); };
addEventListener("scroll", onScroll, { passive: true });
addEventListener("pageshow", (e) => { if (e.persisted) { drop(); pushed = noteBack = false; root.classList.remove("noted"); $$("select[data-f],form [disabled]").forEach((x) => { x.disabled = false; }); } });
/* a picture that does not come leaves the letter or the card under it */
const lost = (i) => { const f = i.closest(".sc-i"); i.closest(".fc-i") ? i.remove() : f ? f.classList.add("gone") : i.closest(".ck.pic")?.classList.add("gone"); };
addEventListener("error", (e) => { if (e.target.tagName === "IMG") lost(e.target); }, true);
$$(".sc-i img").forEach((i) => { if (i.complete && !i.naturalWidth) lost(i); });
$$(".fc-i img").forEach((i) => { if (i.complete && !i.naturalWidth) i.remove(); });
comfort(); refit(); onScroll();
try { const y = JSON.parse(sessionStorage.getItem("dhad-y")); sessionStorage.removeItem("dhad-y"); if (y && y[0] === location.pathname) scrollTo(0, y[1]); } catch { /* none */ }
if (location.hash) { const u = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (u?.matches(".rd [data-u]")) { setTimeout(() => jump(u.id), 80); const a = $("a[data-note]", u); if (a && hc) noteOn(a, false); } }
document.fonts?.ready.then(refit);
})();
