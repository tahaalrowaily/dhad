(function () {
"use strict";
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
var AR = "٠١٢٣٤٥٦٧٨٩";
var ar = function (n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); };
var fmt = function (n) { return ar(Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "٬")); };
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
var css = function (v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); };

/* ---------------- the seal ----------------
   sources found, sources agreeing, agents needed, agents agreed, status (v verified, o differs, r single, w waiting, q Quran) */
function seal(spec, size, big) {
  var p = spec.split(","), S = +p[0], A = +p[1], N = +p[2], G = +p[3], st = p[4];
  var r1 = 44, r2 = 33, c = 50, svg = "";
  var arc = function (r, a0, a1) {
    var x0 = c + r * Math.sin(a0), y0 = c - r * Math.cos(a0), x1 = c + r * Math.sin(a1), y1 = c - r * Math.cos(a1);
    return "M" + x0.toFixed(2) + " " + y0.toFixed(2) + "A" + r + " " + r + " 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 1 " + x1.toFixed(2) + " " + y1.toFixed(2);
  };
  var ring = function (r, n, filled, colFill, colOther, w, dashedEmpty) {
    if (!n) return '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="var(--hair)" stroke-width="1.4" stroke-dasharray="2.5 3.2"/>';
    var gap = n > 1 ? 0.16 : 0, out = "", step = 2 * Math.PI / n;
    for (var i = 0; i < n; i++) {
      var a0 = i * step + gap / 2, a1 = (i + 1) * step - gap / 2;
      if (n === 1) { out += '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + colFill + '" stroke-width="' + w + '"/>'; break; }
      var col = i < filled ? colFill : colOther;
      out += '<path d="' + arc(r, a0, a1) + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"' + (i >= filled && dashedEmpty ? ' stroke-dasharray="1.5 3"' : "") + "/>";
    }
    return out;
  };
  if (st === "q") {
    svg += '<circle cx="50" cy="50" r="44" fill="none" stroke="var(--lapis)" stroke-width="5"/><circle cx="50" cy="50" r="35" fill="none" stroke="var(--lapis)" stroke-width="1.2"/>';
    svg += '<use href="#star" x="31" y="31" width="38" height="38" style="color:var(--lapis)"/><circle cx="50" cy="50" r="7" fill="var(--leaf)"/>';
  } else {
    var outerFill = st === "r" ? "var(--rubric)" : "var(--verd)";
    svg += ring(r1, S, A, outerFill, "var(--ochre)", big ? 4.2 : 6, false);
    svg += ring(r2, N, G, "var(--ink)", "var(--hair)", big ? 2.4 : 3.6, true);
    var col = st === "r" ? "var(--rubric)" : st === "o" ? "var(--ochre)" : st === "w" ? "var(--ink-3)" : "var(--ink)";
    svg += '<text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-size="' + (S > 9 ? 22 : 28) + '" fill="' + col + '">' + ar(S || "—") + "</text>";
  }
  var label = st === "q" ? "النص المعتمد" : (S ? ar(S) + " مصادر، " : "لا مصدر بعد، ") + (N ? ar(G) + " من " + ar(N) + " وكلاء اتفقوا" : "لم يعمل عليه وكيل");
  return '<button type="button" class="seal" data-spec="' + spec + '" aria-label="الختم: ' + label + '" title="' + label + '"><svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100">' + svg + "</svg></button>";
}
function drawSeals(root) { $$("[data-seal]", root).forEach(function (el) { el.outerHTML = seal(el.dataset.seal, +el.dataset.sealSize || 48, el.hasAttribute("data-seal-big")); }); }

/* ---------------- drawer: the evidence behind a seal ---------------- */
var drawer = $("#drawer"), scrim = $("#scrim");
function openDrawer(spec) {
  var p = spec.split(","), S = +p[0], A = +p[1], N = +p[2], G = +p[3], st = p[4];
  $("#dr-seal").innerHTML = seal(spec, 54);
  var title = { v: "موثّق", o: "تختلف المصادر", r: "مصدر واحد", w: "لم يُفحص بعد", q: "النص المعتمد" }[st];
  $("#dr-t").textContent = title;
  $("#dr-s").textContent = st === "q" ? "القرآن الكريم من مشروع تنزيل" : ar(S) + " مصادر، و" + (N ? ar(G) + " من " + ar(N) + " وكلاء" : "لا وكيل بعد");
  var eds = ["شرح الواحدي، برلين ١٨٦١", "العرف الطيب، بيروت ١٨٨٢", "التبيان، القاهرة ١٨٧١", "دار صادر، بيروت ١٩٥٨", "موسوعة الشعر", "OpenITI، النسخة أ", "OpenITI، النسخة ب"];
  var h = "";
  if (st === "q") {
    h += '<p style="color:var(--ink-2)">نص القرآن الكريم من مشروع تنزيل، منقول كما هو حرفاً بحرف. لا يعمل وكيل على حرف منه ولا يُقارَن بغيره، فليس له حلقات.</p>';
  } else {
    h += '<b style="display:block;font-weight:600;margin-bottom:8px">المصادر</b>';
    for (var i = 0; i < S; i++) h += '<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--rule-2);font-size:14px"><span>' + eds[i % eds.length] + '</span>' + (i < A ? '<span class="tag v"><span class="dot"></span>يتفق</span>' : '<span class="tag o"><span class="dot"></span>يخالف في كلمة</span>') + "</div>";
    if (!S) h += '<p class="hint">لم نجد له مصدراً ثانياً بعد. <a href="#workshop">اقترح مصدراً</a></p>';
    h += '<b style="display:block;font-weight:600;margin:20px 0 8px">الوكلاء</b>';
    var who = ["@tahaalrowaily", "@root-secyrity", "@jadmadi"];
    for (var j = 0; j < N; j++) h += '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--rule-2);font-size:14px"><span>' + (j < G ? who[j] : "ينتظر وكيلاً") + "</span>" + (j < G ? '<span class="meta">قُبل قبل ' + ar(j + 1) + " يوم</span>" : '<a href="#workshop">أعطه وكيلك</a>') + "</div>";
    h += '<b style="display:block;font-weight:600;margin:20px 0 8px">الفحوص التي مرّ بها</b>';
    ["الحروف تطابق المصدر", "الوزن يستقيم على بحره", "القافية واحدة", "وكيلان لا يرى أحدهما الآخر"].forEach(function (t, k) {
      var ok = k < 3 || G >= 2;
      h += '<div style="display:flex;gap:10px;align-items:center;padding:6px 0;font-size:14px"><svg width="16" height="16" style="color:' + (ok ? "var(--verd)" : "var(--hair)") + '"><use href="#' + (ok ? "i-check" : "i-x") + '"/></svg>' + t + "</div>";
    });
  }
  h += '<p class="hint" style="margin-top:18px"><a href="#method">ما معنى الختم؟</a></p>';
  $("#dr-b").innerHTML = h;
  drawer.classList.add("on"); scrim.classList.add("on"); drawer.setAttribute("aria-hidden", "false");
  $(".x", drawer).focus();
}
function closeAll() { drawer.classList.remove("on"); scrim.classList.remove("on"); drawer.setAttribute("aria-hidden", "true"); $("#palette").classList.remove("on"); }
document.addEventListener("click", function (e) {
  var s = e.target.closest(".seal"); if (s) { e.preventDefault(); openDrawer(s.dataset.spec); return; }
  if (e.target.closest("[data-close]") || e.target === scrim) closeAll();
});

/* ---------------- toast and copy ---------------- */
var tt;
function toast(msg) { var t = $("#toast"); $("span", t).textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 1900); }
document.addEventListener("click", function (e) {
  var c = e.target.closest("[data-copy]"); if (c) { try { navigator.clipboard.writeText(c.dataset.copy).catch(function () {}); } catch (x) {} toast("نُسخ"); return; }
  var t = e.target.closest("[data-toast]"); if (t) { e.preventDefault(); toast(t.dataset.toast); }
});

/* ---------------- segmented controls ---------------- */
document.addEventListener("click", function (e) {
  var b = e.target.closest(".seg button, .chip[aria-pressed]"); if (!b) return;
  var g = b.closest(".seg") || b.parentElement;
  if (b.classList.contains("chip") && !g.querySelector(".chip")) return;
  $$("button", g).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
  if (b.dataset.jump) { var t = document.getElementById(b.dataset.jump); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }
});

/* ---------------- router ---------------- */
var screens = $$(".screen"), sel = $("#p-screen");
screens.forEach(function (s) { var o = document.createElement("option"); o.value = s.id.slice(2); o.textContent = s.dataset.title; sel.appendChild(o); });
function go() {
  var id = (location.hash || "#home").slice(1), s = document.getElementById("s-" + id);
  if (!s) { s = document.getElementById("s-home"); id = "home"; }
  screens.forEach(function (x) { x.classList.toggle("on", x === s); });
  sel.value = id;
  var door = s.dataset.door;
  $$("[data-door]").forEach(function (a) { if (a.tagName === "A") { if (a.dataset.door === door) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); } });
  document.title = s.dataset.title.replace(/^[٠-٩]+ /, "") + " | ضاد (نموذج)";
  var app = $("#app");
  if (document.body.classList.contains("phone")) app.scrollTop = 0; else window.scrollTo(0, 0);
  if (id === "home") startTyping(); else stopTyping();
}
window.addEventListener("hashchange", go);
sel.addEventListener("change", function () { location.hash = sel.value; });
var step = function (d) { var i = sel.selectedIndex + d; if (i < 0 || i >= sel.options.length) return; location.hash = sel.options[i].value; };
$("#p-prev").onclick = function () { step(-1); };
$("#p-next").onclick = function () { step(1); };
document.addEventListener("keydown", function (e) {
  var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === "Escape") { closeAll(); return; }
  if (!typing && (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey)))) { e.preventDefault(); openPalette(); return; }
  if (typing) return;
  if (e.key === "[") step(-1);
  if (e.key === "]") step(1);
  if (location.hash === "#review" && /^[123١٢٣]$/.test(e.key)) { var k = "١٢٣".indexOf(e.key) >= 0 ? "١٢٣".indexOf(e.key) : +e.key - 1; var b = $$("#s-review .answer button")[k]; if (b) b.click(); }
});

/* ---------------- theme and phone ---------------- */
var setTheme = function (t) {
  var real = t === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t;
  document.documentElement.dataset.theme = real;
  $$("[data-theme-set]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.themeSet === t ? "true" : "false"); });
  $("#p-dark").setAttribute("aria-pressed", real === "dark" ? "true" : "false");
  redrawDynamic();
};
$$("[data-theme-set]").forEach(function (b) { b.onclick = function () { setTheme(b.dataset.themeSet); }; });
$("#p-dark").onclick = function () { setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); };
$("#p-phone").onclick = function () {
  var on = document.body.classList.toggle("phone");
  this.setAttribute("aria-pressed", on ? "true" : "false");
  setTimeout(function () { drawMosaic(); drawChain(); }, 60);
};

/* ---------------- command palette ---------------- */
var PAL = [
  { g: "أبيات وآيات", t: "عَلى قَدْرِ أَهْلِ العَزْمِ تَأْتي العَزائِمُ", s: "المتنبي", h: "#poem", seal: "7,7,2,2,v" },
  { g: "أبيات وآيات", t: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", s: "الفاتحة ٢", h: "#sura", seal: "0,0,0,0,q" },
  { g: "أبيات وآيات", t: "لا تَحسَبَنَّ المَوتَ مَوتَ البِلى", s: "في الحيوان للجاحظ", h: "#part", seal: "5,5,0,0,v" },
  { g: "الحديث", t: "إنما الأعمال بالنيات", s: "صحيح البخاري ١", h: "#hadith", seal: "2,2,1,0,w" },
  { g: "في المعاجم", t: "صبر", s: "٨ معاجم", h: "#root" },
  { g: "في المكتبة", t: "ديوان المتنبي", s: "ت ٣٥٤ هـ", h: "#work" },
  { g: "في المكتبة", t: "الحيوان", s: "الجاحظ، ت ٢٥٥ هـ", h: "#part" },
  { g: "الرواة", t: "يحيى بن سعيد الأنصاري", s: "الطبقة ٥، ت ١٤٤", h: "#narrator" },
  { g: "صفحات", t: "الورشة: ساهم بوكيلك", s: "", h: "#workshop" },
  { g: "صفحات", t: "المنهج: كيف نتحقق", s: "", h: "#method" }
];
var fold = function (s) { return String(s).replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"); };
var palSel = 0;
function drawPal() {
  var q = fold($("#pal-q").value.trim()), items = PAL.filter(function (x) { return !q || fold(x.t + " " + x.s).indexOf(q) >= 0; });
  var html = "", g = "";
  items.forEach(function (x, i) {
    if (x.g !== g) { g = x.g; html += '<div class="grp">' + g + "</div>"; }
    html += '<a class="it" role="option" href="' + x.h + '" aria-selected="' + (i === palSel) + '">' + (x.seal ? seal(x.seal, 26) : '<span style="width:26px"></span>') + '<span class="t">' + esc(x.t) + "</span><small>" + esc(x.s) + "</small></a>";
  });
  if (!items.length) html = '<div class="empty"><b>لا شيء بهذه الحروف</b><p>جرّب كلمة أقصر.</p></div>';
  $("#pal-r").innerHTML = html;
}
function openPalette(q) { var p = $("#palette"); p.classList.add("on"); $("#pal-q").value = q || ""; palSel = 0; drawPal(); setTimeout(function () { $("#pal-q").focus(); }, 10); }
$("#pal-q").addEventListener("input", function () { palSel = 0; drawPal(); });
$("#pal-q").addEventListener("keydown", function (e) {
  var its = $$("#pal-r .it");
  if (e.key === "ArrowDown") { palSel = Math.min(its.length - 1, palSel + 1); e.preventDefault(); drawPal(); }
  if (e.key === "ArrowUp") { palSel = Math.max(0, palSel - 1); e.preventDefault(); drawPal(); }
  if (e.key === "Enter" && its[palSel]) { location.hash = its[palSel].getAttribute("href"); closeAll(); }
});
$("#palette").addEventListener("click", function (e) { if (e.target.id === "palette") closeAll(); if (e.target.closest(".it")) closeAll(); });
document.addEventListener("click", function (e) {
  var p = e.target.closest("[data-palette]"); if (p) { e.preventDefault(); openPalette(); return; }
  var q = e.target.closest("[data-q]"); if (q) openPalette(q.dataset.q);
});

/* ---------------- home ---------------- */
var words = ["بيت", "صفحة", "اقتباس", "كلمة", "راوٍ", "سند"], wi = 0;
function rotTo(i) {
  var r = $("#rot"); if (!r) return; var s = $$("span", r);
  s.forEach(function (x, k) { var was = x.classList.contains("on"); x.classList.remove("out"); x.classList.toggle("on", k === i); if (was && k !== i) x.classList.add("out"); });
}
var typer = null, PH = ["الخيل والليل والبيداء تعرفني", "صبر", "إنما الأعمال بالنيات", "ابن منظور"];
function startTyping() {
  stopTyping(); var el = $("#typed"); if (!el) return; var k = 0, i = 0, del = false;
  typer = setInterval(function () {
    var w = PH[k];
    if (!del) { i++; if (i > w.length + 14) del = true; } else { i -= 2; if (i <= 0) { del = false; i = 0; k = (k + 1) % PH.length; } }
    el.textContent = w.slice(0, Math.min(i, w.length));
  }, 70);
}
function stopTyping() { clearInterval(typer); }

var GOALS = [
  { t: "وزن ديوان أبي طالب وتشكيله", d: "أقرب ديوان إلى أن يكتمل", n: 91, done: 0, wait: 76, ppl: ["T", "R"] },
  { t: "وزن ديوان المتنبي وتشكيله", d: "كل بيت بوزنه وتشكيله، يفحصه برنامج العروض", n: 153, done: 0, wait: 111, ppl: ["T"] },
  { t: "تقطيع أسانيد صحيح البخاري", d: "الرواة بترتيبهم وصيغ الأداء، دون حكم على حديث", n: 7133, done: 0, wait: 28, ppl: ["R", "J"] },
  { t: "إعراب القرآن الكريم", d: "إعراب كل كلمة على تشكيل المصحف، ولا يمسّ النص", n: 2409, done: 2, wait: 2117, ppl: ["J", "T", "A"] }
];
var AV = { J: "#1F3D6E", T: "#A3301C", R: "#2B6852", A: "#8A580C", O: "#574F45" };
$$("[data-goals]").forEach(function (el) {
  el.innerHTML = GOALS.map(function (g) {
    var d = g.done / g.n * 100, w = g.wait / g.n * 100;
    return '<div class="goal"><div><h3>' + g.t + "</h3><p>" + g.d + '</p></div><div class="gb"><div class="bar"><i class="d" style="width:' + Math.max(d, g.done ? .8 : 0) + '%"></i><i class="w" style="width:' + w + '%"></i></div><div class="meta"><span>' + (g.done ? fmt(g.done) + " من " + fmt(g.n) + " تمّت" : "لم يتم شيء من " + fmt(g.n) + " بعد") + "</span><span>" + fmt(g.wait) + ' تنتظر التأكيد</span></div></div><div style="display:flex;align-items:center;gap:14px"><span class="people">' + g.ppl.map(function (p) { return '<i style="background:' + AV[p] + '">' + p + "</i>"; }).join("") + '</span><a class="btn solid sm" href="#workshop">أعطه وكيلك</a></div></div>';
  }).join("");
});
var FEED = [
  { a: "J", w: "@jadmadi", t: "أعرب ٢٠ آية في ٨ سور", m: "الإعراب، قبل ١١ ساعة", n: 20 },
  { a: "T", w: "@tahaalrowaily", t: "شكّل قصيدة من ديوان أبي طالب ووزنها", m: "الوزن، قبل ١٢ ساعة", n: 1 },
  { a: "R", w: "@root-secyrity", t: "قسّم ١٤ مادة من «المحكم»", m: "المعاجم، قبل يوم", n: 14 },
  { a: "J", w: "@jolieojoli-sys", t: "قطّع ٣ أسانيد من صحيح البخاري", m: "الأسانيد، أمس", n: 3 },
  { a: "R", w: "@root-secyrity", t: "كتب صفحتين من «المختار من رسائل أبي إسحق»", m: "الصفحات، قبل ٦ أيام", n: 2 },
  { a: "A", w: "@AhmadXDev", t: "ربط ٥ كلمات غريبة بمعانيها", m: "الغريب، قبل ٦ أيام", n: 5 },
  { a: "T", w: "@tahaalrowaily", t: "وجد اقتباساً في «الموازنة» وربطه بديوان أبي تمام", m: "الاقتباسات، قبل ٢١ يوماً", n: 1 }
];
$$("[data-feed]").forEach(function (el) {
  el.innerHTML = FEED.slice(0, +el.dataset.feed).map(function (f) {
    return '<a class="fe" href="#profile" style="color:var(--ink)"><span class="av" style="background:' + AV[f.a] + '">' + f.w[1].toUpperCase() + '</span><span class="t"><b>' + f.w + "</b> " + f.t + '<span class="meta">' + f.m + '</span></span><span class="stack" aria-label="' + ar(f.n) + ' عملاً">' + new Array(Math.min(f.n, 20) + 1).join("<i></i>") + "</span></a>";
  }).join("");
});

/* ---------------- library ---------------- */
var TYPES = [
  { k: "diwan", n: "الدواوين", one: "ديوان", c: 178, col: "var(--rubric)" },
  { k: "book", n: "الكتب", one: "كتاب", c: 4718, col: "var(--lapis)" },
  { k: "hadith", n: "الحديث", one: "حديث", c: 8, col: "var(--verd)" },
  { k: "dict", n: "المعاجم", one: "معجم", c: 11, col: "var(--ochre)" },
  { k: "scan", n: "المطبوعات المصوّرة", one: "مطبوع مصوّر", c: 5237, col: "var(--ink-3)" }
];
var CENT = [ // works per Hijri century by type (illustrative shape)
  [18, 2, 0, 0, 0], [22, 30, 1, 1, 0], [30, 210, 6, 2, 40], [24, 420, 1, 3, 120], [16, 520, 0, 1, 180], [12, 610, 0, 1, 260], [10, 560, 0, 1, 300], [8, 640, 0, 1, 410],
  [6, 480, 0, 1, 520], [5, 330, 0, 0, 560], [4, 260, 0, 0, 610], [5, 210, 0, 0, 640], [8, 330, 0, 1, 820], [10, 116, 0, 0, 771]
];
var centOn = null;
function drawLib() {
  var chips = $("#typechips"); if (!chips) return;
  chips.innerHTML = '<button class="chip" aria-pressed="true">الكل <b>١٠٬١٥٦</b></button>' + TYPES.map(function (t) { return '<button class="chip" aria-pressed="false">' + t.n + " <b>" + fmt(t.c) + "</b></button>"; }).join("") + '<button class="chip" aria-pressed="false">الرواة والأمثال <b>٣</b></button>';
  $("#types-key").innerHTML = TYPES.map(function (t) { return '<span><i style="background:' + t.col + '"></i>' + t.n + "</span>"; }).join("");
  var max = 0; CENT.forEach(function (c) { var s = c.reduce(function (a, b) { return a + b; }, 0); if (s > max) max = s; });
  $("#cgrid").innerHTML = CENT.map(function (c, i) {
    var s = c.reduce(function (a, b) { return a + b; }, 0);
    return '<button type="button" data-c="' + i + '" aria-pressed="' + (centOn === null || centOn === i) + '" title="القرن ' + ar(i + 1) + ": " + fmt(s) + ' عملاً">' + c.map(function (v, j) { return v ? '<i style="height:' + (v / max * 100) + "%;background:" + TYPES[j].col + '"></i>' : ""; }).join("") + "</button>";
  }).join("");
  $("#caxis").innerHTML = CENT.map(function (c, i) { return "<span>" + ar(i + 1) + "</span>"; }).join("");
  $$("#cgrid button").forEach(function (b) { b.onclick = function () { var i = +b.dataset.c; centOn = centOn === i ? null : i; $("#cent-sel").textContent = centOn === null ? "كل القرون" : "القرن " + ar(i + 1) + " الهجري"; drawLib(); drawRows(); }; });
}
var WORKS = [
  { t: "ديوان امرئ القيس", a: "امرؤ القيس", d: "نحو ٨٠ ق هـ", c: 0, ty: "diwan", sz: "١٠١ قصيدة", s: "6,6,2,2,v", p: 100, h: "#work" },
  { t: "الموطأ", a: "مالك بن أنس", d: "١٧٩", c: 1, ty: "hadith", sz: "١٬٨٢٢ رواية", s: "12,11,2,0,o", p: 4, h: "#hadith" },
  { t: "كتاب العين", a: "الخليل بن أحمد", d: "١٧٠", c: 1, ty: "dict", sz: "٤٬١١٢ مادة", s: "2,2,2,0,w", p: 0, h: "#root" },
  { t: "صحيح البخاري", a: "البخاري", d: "٢٥٦", c: 2, ty: "hadith", sz: "٧٬١٣٥ رواية", s: "2,2,1,0,w", p: 1, h: "#hadith" },
  { t: "الحيوان", a: "الجاحظ", d: "٢٥٥", c: 2, ty: "book", sz: "٤٢٠ موضعاً", s: "3,3,1,0,v", p: 22, h: "#part" },
  { t: "ديوان أبي تمام", a: "أبو تمام", d: "٢٣١", c: 2, ty: "diwan", sz: "٤٥٠ قصيدة", s: "7,6,2,1,o", p: 31, h: "#work" },
  { t: "مقاييس اللغة", a: "ابن فارس", d: "٣٩٥", c: 3, ty: "dict", sz: "٤٬٨١٩ مادة", s: "1,1,2,0,r", p: 3, h: "#root" },
  { t: "ديوان المتنبي", a: "المتنبي", d: "٣٥٤", c: 3, ty: "diwan", sz: "٢٨٩ قصيدة", s: "7,6,2,1,o", p: 38, h: "#work" },
  { t: "ديوان السليك بن السلكة", a: "السليك بن السلكة", d: "نحو ١٧ ق هـ", c: 0, ty: "diwan", sz: "١٩ مقطوعة", s: "1,1,2,0,r", p: 0, h: "#work" },
  { t: "لسان العرب", a: "ابن منظور", d: "٧١١", c: 7, ty: "dict", sz: "٩٬٢٧٣ مادة", s: "2,2,2,0,w", p: 1, h: "#root" },
  { t: "المختار من رسائل أبي إسحق", a: "أبو إسحق الصابي", d: "٣٨٤", c: 13, ty: "scan", sz: "٣٧٢ صفحة", s: "1,1,2,1,r", p: 9, h: "#scan" },
  { t: "تاريخ ابن خلدون", a: "ابن خلدون", d: "٨٠٨", c: 8, ty: "book", sz: "٢٬٩٤٠ موضعاً", s: "6,5,1,0,o", p: 0, h: "#part" }
];
function drawRows() {
  var tb = $("#lib-rows"); if (!tb) return;
  var rows = WORKS.filter(function (w) { return centOn === null || w.c === centOn; });
  var T = {}; TYPES.forEach(function (t) { T[t.k] = t; });
  tb.innerHTML = rows.map(function (w) {
    return '<tr onclick="location.hash=\'' + w.h + '\'"><td class="s">' + seal(w.s, 40) + '</td><td><div class="ti">' + w.t + '</div><div class="au">' + w.a + "، <span>ت " + w.d + '</span></div></td><td class="hide-s"><span class="tag"><span class="dot" style="color:' + T[w.ty].col + '"></span>' + T[w.ty].one + '</span></td><td class="c-num hide-s">' + w.sz + '</td><td class="mini hide-s"><div class="bar"><i class="d" style="width:' + w.p + '%"></i></div><small>' + (w.p === 100 ? "اكتمل" : w.p ? ar(w.p) + "٪ مقبول" : "لم يبدأ") + "</small></td></tr>";
  }).join("") || '<tr><td colspan="5"><div class="empty"><b>لا أعمال من هذا القرن في هذه العينة</b><p>اضغط القرن مرة أخرى لترى الكل.</p></div></td></tr>';
  $("#lib-count").textContent = (centOn === null ? "١٠٬١٥٦ عملاً" : "أعمال القرن " + ar(centOn + 1)) + "، يُعرض منها " + ar(rows.length);
}

/* ---------------- work page ---------------- */
var METERS = [["الطويل", 31, "var(--ink)"], ["الكامل", 19, "var(--rubric)"], ["البسيط", 15, "var(--lapis)"], ["الوافر", 11, "var(--verd)"], ["الخفيف", 8, "var(--ochre)"], ["المنسرح", 5, "var(--ink-2)"], ["غيرها", 11, "var(--ink-3)"]];
function drawWork() {
  var m = $("#meters"); if (!m) return;
  m.innerHTML = METERS.map(function (x) { return '<i style="flex:' + x[1] + ";background:" + x[2] + '" title="' + x[0] + '">' + (x[1] > 9 ? x[0] : "") + "</i>"; }).join("");
  $("#mkeys").innerHTML = METERS.map(function (x) { return '<span><i style="background:' + x[2] + '"></i>' + x[0] + " " + ar(x[1]) + "٪</span>"; }).join("");
  var L = "ء ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي".split(" "), C = [3, 42, 9, 0, 2, 6, 1, 31, 1, 38, 2, 11, 2, 3, 1, 3, 0, 9, 1, 7, 18, 9, 34, 41, 22, 7, 2, 6];
  $("#rawi").innerHTML = L.map(function (l, i) { return '<button type="button" class="' + (C[i] ? "" : "z") + '">' + l + "<small>" + (C[i] ? ar(C[i]) : "") + "</small></button>"; }).join("");
  var P = [["عَلى قَدْرِ أَهْلِ العَزْمِ تَأْتي العَزائِمُ", "الطويل", 46, "7,6,2,2,o"], ["لِهَوى النُفوسِ سَريرَةٌ لا تُعلَمُ", "الكامل", 38, "6,6,2,2,v"], ["أَلا ما لِسَيفِ الدَولَةِ اليَومَ عاتِبا", "الطويل", 41, "5,5,2,0,w"], ["لِكُلِّ امرِئٍ مِن دَهرِهِ ما تَعَوَّدا", "الطويل", 44, "7,7,2,2,v"], ["واحَرَّ قَلباهُ مِمَّن قَلبُهُ شَبِمُ", "البسيط", 38, "7,5,2,2,o"], ["عيدٌ بِأَيَّةِ حالٍ عُدتَ يا عيدُ", "البسيط", 26, "6,6,2,1,v"]];
  $("#poems").innerHTML = P.map(function (p, i) { return '<a class="pr" href="#poem"><span class="no">' + ar(271 + i) + '</span><span class="fl">' + p[0] + '</span><span class="m">' + p[1] + '</span><span class="c-num">' + ar(p[2]) + " بيتاً</span>" + seal(p[3], 34) + "</a>"; }).join("");
}

/* ---------------- poem ---------------- */
var ABYAT = [
  ["عَلى قَدْرِ أَهْلِ العَزْمِ تَأْتي العَزائِمُ", "وَتَأْتي عَلى قَدْرِ الكِرامِ المَكارِمُ", "العزائم: جمع عزيمة، وهي ما عقد عليه القلب من أمر.", [1, 1, 1, 1, 1, 1, 1]],
  ["وَتَعْظُمُ في عَيْنِ الصَّغيرِ صِغارُها", "وَتَصْغُرُ في عَيْنِ العَظيمِ العَظائِمُ", "", [1, 1, 1, 1, 1, 1, 1]],
  ["يُكَلِّفُ سَيْفُ الدَّوْلَةِ الجَيْشَ هَمَّهُ", "وَقَدْ عَجَزَتْ عَنْهُ الجُيوشُ الخَضارِمُ", "الخضارم: الكثيرة العدد، واحدها خِضرِم.", [1, 1, 2, 1, 1, 1, 1]],
  ["وَيَطْلُبُ عِنْدَ النّاسِ ما عِنْدَ نَفْسِهِ", "وَذَلِكَ ما لا تَدَّعيهِ الضَّراغِمُ", "الضراغم: الأسود، واحدها ضِرغام.", [1, 1, 1, 1, 0, 1, 1]],
  ["يُفَدّي أَتَمُّ الطَّيْرِ عُمْراً سِلاحَهُ", "نُسورُ المَلا أَحْداثُها وَالقَشاعِمُ", "القشاعم: المسنّة من النسور. والملا: الفلاة.", [1, 2, 2, 1, 1, 1, 1]],
  ["وَما ضَرَّها خَلْقٌ بِغَيْرِ مَخالِبٍ", "وَقَدْ خُلِقَتْ أَسْيافُهُ وَالقَوائِمُ", "", [1, 1, 1, 1, 1, 1, 0]],
  ["هَلِ الحَدَثُ الحَمْراءُ تَعْرِفُ لَوْنَها", "وَتَعْلَمُ أَيُّ السّاقِيَيْنِ الغَمائِمُ", "الحدث الحمراء: قلعة الحدث، وحمرتها من الدم.", [1, 1, 1, 1, 1, 2, 1]]
];
var EDS = [["الواحدي", "١٨٦١"], ["اليازجي", "١٨٨٢"], ["التبيان", "١٨٧١"], ["صادر", "١٩٥٨"], ["الموسوعة", "رقمية"], ["OpenITI أ", ""], ["OpenITI ب", ""]];
var TAF = ["فعولن", "مفاعيلن", "فعولن", "مفاعلن"];
var VAR = { "2,2": "الجيوشُ الخَضارِمُ ← «الجيوشُ الخَضارِمُ» بلا خلاف، و«عنه» في التبيان «عنها»", "4,1": "«يَفدي» بفتح الياء", "4,2": "«يُفَدّي أتمُّ الطيرِ عمراً سلاحَه» وفي الحاشية: «أَعَزُّ الطير»", "6,5": "«الساقيين» بلا تشكيل" };
var IRAB = {
  0: [[["عَلى", "حرف جر"], ["قَدْرِ", "اسم مجرور، وهو مضاف"], ["أَهْلِ", "مضاف إليه مجرور، وهو مضاف"], ["العَزْمِ", "مضاف إليه مجرور"], ["تَأْتي", "فعل مضارع مرفوع بضمة مقدّرة"], ["العَزائِمُ", "فاعل مرفوع"]], [["وَتَأْتي", "الواو عاطفة، وتأتي فعل مضارع مرفوع"], ["عَلى", "حرف جر"], ["قَدْرِ", "اسم مجرور، وهو مضاف"], ["الكِرامِ", "مضاف إليه مجرور"], ["المَكارِمُ", "فاعل مرفوع"]], 2],
  1: [[["وَتَعْظُمُ", "الواو عاطفة، وتعظم فعل مضارع مرفوع"], ["في", "حرف جر"], ["عَيْنِ", "اسم مجرور، وهو مضاف"], ["الصَّغيرِ", "مضاف إليه مجرور"], ["صِغارُها", "فاعل مرفوع، والهاء مضاف إليه"]], [["وَتَصْغُرُ", "الواو عاطفة، وتصغر فعل مضارع مرفوع"], ["في", "حرف جر"], ["عَيْنِ", "اسم مجرور، وهو مضاف"], ["العَظيمِ", "مضاف إليه مجرور"], ["العَظائِمُ", "فاعل مرفوع"]], 1]
};
var ROOTS = {
  0: [["", "ق د ر", "أ ه ل", "ع ز م", "أ ت ي", "ع ز م"], ["أ ت ي", "", "ق د ر", "ك ر م", "ك ر م"]],
  1: [["ع ظ م", "", "ع ي ن", "ص غ ر", "ص غ ر"], ["ص غ ر", "", "ع ي ن", "ع ظ م", "ع ظ م"]],
  2: [["ك ل ف", "س ي ف", "د و ل", "ج ي ش", "ه م م"], ["", "ع ج ز", "", "ج ي ش", "خ ض ر م"]]
};
// marks in the text: v verse, h hemistich, w word indexes (or [from,to] when span)
var PMK = [
  { v: 1, h: 0, w: [0, 3], k: "rh", id: "muqabala" }, { v: 1, h: 1, w: [0, 3], k: "rh", id: "muqabala" },
  { v: 2, h: 0, w: [1, 2], k: "nm", id: "saif", span: 1 },
  { v: 6, h: 0, w: [1, 2], k: "nm", id: "hadath", span: 1 },
  { v: 6, h: 0, w: [3, 4], k: "rh", id: "istiara", span: 1, p: 1 }
];
function hemi(v, h, text, lens) {
  var words = text.split(" "), roots = lens === "root" && ROOTS[v] ? ROOTS[v][h] : null, rp = {};
  if (roots) { var cnt = {}, k = 0; ROOTS[v][0].concat(ROOTS[v][1]).forEach(function (r) { if (r) cnt[r] = (cnt[r] || 0) + 1; }); Object.keys(cnt).forEach(function (r) { if (cnt[r] > 1) rp[r] = ++k; }); }
  return words.map(function (w, i) {
    var r = roots ? roots[i] : "";
    var s = '<span class="w' + (r && rp[r] ? " rp" + Math.min(rp[r], 3) : "") + '"' + (r ? ' data-root="' + r + '"' : "") + ">" + w + "</span>";
    PMK.forEach(function (m) {
      if (m.v !== v || m.h !== h) return;
      var cls = "mk " + m.k + (m.p ? " p" : "");
      if (!m.span && m.w.indexOf(i) >= 0) s = '<span class="' + cls + '" data-info="' + m.id + '">' + s + "</span>";
      if (m.span && m.w[0] === i) s = '<span class="' + cls + '" data-info="' + m.id + '">' + s;
      if (m.span && m.w[1] === i) s = s + "</span>";
    });
    return s;
  }).join(" ");
}
function drawPoem(lens) {
  var box = $("#abyat"); if (!box) return;
  lens = lens || "none";
  var sheet = box.parentElement;
  sheet.className = sheet.className.replace(/ ?lens-[a-z]+/g, "") + " lens-" + lens + (lens !== "none" ? " lens-on" : "");
  var miss = 0, todo = function (what) { if (miss++) return ""; return '<p class="gl"><span class="meta">' + what + ' والأبيات بعده كذلك.</span> <a href="#workshop">أعطه وكيلك</a></p>'; };
  box.innerHTML = ABYAT.map(function (b, i) {
    var under = "";
    if (lens === "meter") under = '<div class="feet">' + [0, 1].map(function () { return '<div class="f">' + TAF.map(function (t, k) { return "<span" + (i === 0 && k === 1 ? ' class="hit"' : "") + ">" + t + "</span>"; }).join("") + "</div>"; }).join("") + "</div>";
    if (lens === "irab") under = IRAB[i] ? '<div class="ir' + (IRAB[i][2] < 2 ? " p" : "") + '">' + IRAB[i][0].map(function (w) { return "<span><b>" + w[0] + "</b><small>" + w[1] + "</small></span>"; }).join("") + '<i class="sep"></i>' + IRAB[i][1].map(function (w) { return "<span><b>" + w[0] + "</b><small>" + w[1] + "</small></span>"; }).join("") + '</div><p class="ir-st">' + (IRAB[i][2] < 2 ? "أعربه وكيل واحد، وينتظر ثانياً يؤكده. <a href=\"#workshop\">أكّده بوكيلك</a>" : "اتفق عليه وكيلان") + "</p>" : todo("لم يُعرب هذا البيت بعد.");
    if (lens === "gloss") under = '<p class="gl">' + (b[2] ? b[2].replace(/^([^:]+):/, "<b>$1</b>:") : '<span class="meta">لا غريب في هذا البيت</span>') + "</p>";
    if (lens === "root") {
      if (ROOTS[i]) { var cnt = {}; ROOTS[i][0].concat(ROOTS[i][1]).forEach(function (r) { if (r) cnt[r] = (cnt[r] || 0) + 1; }); var reps = Object.keys(cnt).filter(function (r) { return cnt[r] > 1; }); under = '<p class="gl rts">' + (reps.length ? "يتكرر في البيت: " + reps.map(function (r, k) { return '<b class="rp' + Math.min(k + 1, 3) + '">' + r + "</b>"; }).join("، ") : '<span class="meta">لا جذر يتكرر في هذا البيت</span>') + "</p>"; }
      else under = todo("لم تُستخرج جذور هذا البيت بعد.");
    }
    if (lens === "col") under = '<div class="col">' + b[3].map(function (v, k) { return '<span class="cell ' + (v === 1 ? "a" : v === 2 ? "d" : "n") + '" title="' + EDS[k][0] + '"></span>'; }).join("") + '<span style="margin-inline-start:6px">' + (b[3].indexOf(2) >= 0 ? "يخالف في " + ar(b[3].filter(function (v) { return v === 2; }).length) + " نسخة" : "تتفق النسخ") + (b[3].indexOf(0) >= 0 ? "، وليس في نسخة" : "") + "</span></div>";
    var row = '<div class="bayt' + (b[3].indexOf(2) >= 0 && lens === "col" ? " flag" : "") + '" id="b' + (i + 1) + '"><span class="bn">' + ar(i + 1) + '</span><div class="hs"><span>' + hemi(i, 0, b[0], lens) + "</span><span>" + hemi(i, 1, b[1], lens) + '</span></div><div class="under">' + under + "</div></div>";
    if (i === 2) row += '<div class="pgbrk"><a href="#scan">ص ٣٨٥ في طبعة الواحدي</a></div>';
    if (i === 3 && lens === "col") row += '<div class="bayt lost"><span class="bn">[ ]</span><div class="hs"><span>بيت زائد في «التبيان» وحده بين البيتين ٤ و٥، يُعرض نصه هنا بين معقوفين كما تفعل الطبعات المحقَّقة</span></div></div>';
    return row;
  }).join("");
  setTimeout(kashidaFit, 0);
  var mx = $("#mx");
  mx.innerHTML = "<tr><th></th>" + EDS.map(function (e) { return "<th>" + e[0] + "<small>" + ar(e[1]) + "</small></th>"; }).join("") + "</tr>" + ABYAT.map(function (b, i) {
    return '<tr><td class="v"><b>' + ar(i + 1) + "</b>" + b[0] + "</td>" + b[3].map(function (v, k) { return '<td><span class="cell ' + (v === 1 ? "a" : v === 2 ? "d" : "n") + '" data-r="' + i + "," + k + '" tabindex="0"></span></td>'; }).join("") + "</tr>";
  }).join("");
  $$("#mx .cell").forEach(function (c) {
    var show = function () {
      var p = c.dataset.r.split(","), b = ABYAT[+p[0]], v = b[3][+p[1]], e = EDS[+p[1]];
      $("#mx-read").innerHTML = "<b>البيت " + ar(+p[0] + 1) + "، في " + e[0] + (e[1] ? " (" + ar(e[1]) + ")" : "") + ":</b> " + (v === 0 ? "ليس في هذه النسخة." : v === 2 ? '<span class="crop"><span class="crop-l">' + b[0].split(" ").slice(0, 3).join(" ").replace(/^(\S+)/, "<mark>$1</mark>") + '…</span><small>صورة السطر، ' + e[0] + "، دليل الاختلاف</small></span><mark>يخالف</mark>: " + (VAR[p.join(",")] || "كلمة واحدة بخلاف النص المعتمد") : "<q>" + b[0] + " ... " + b[1] + "</q>");
      $$("#abyat .bayt").forEach(function (x, j) { x.classList.toggle("sel", j === +p[0]); });
    };
    c.addEventListener("mouseenter", show); c.addEventListener("focus", show); c.addEventListener("click", show);
  });
}
document.addEventListener("click", function (e) {
  var b = e.target.closest("#poem-lens [data-lens]"); if (b) drawPoem(b.dataset.lens);
  var g = e.target.closest("[data-lens-go]"); if (g) { e.preventDefault(); var t = $('#poem-lens [data-lens="' + g.dataset.lensGo + '"]'); t.click(); }
});

/* ---------------- sura ---------------- */
var AYAT = [
  ["بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ", [["بِسْمِ", "جار ومجرور متعلقان بمحذوف تقديره أبدأ"], ["اللَّهِ", "لفظ الجلالة مضاف إليه مجرور"], ["الرَّحْمَـٰنِ", "نعت أول مجرور"], ["الرَّحِيمِ", "نعت ثانٍ مجرور"]]],
  ["الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", [["الْحَمْدُ", "مبتدأ مرفوع بالضمة"], ["لِلَّهِ", "جار ومجرور متعلقان بمحذوف خبر"], ["رَبِّ", "نعت لله مجرور"], ["الْعَالَمِينَ", "مضاف إليه مجرور بالياء، ملحق بجمع المذكر السالم"]]],
  ["الرَّحْمَـٰنِ الرَّحِيمِ", [["الرَّحْمَـٰنِ", "نعت مجرور"], ["الرَّحِيمِ", "نعت ثانٍ مجرور"]]],
  ["مَالِكِ يَوْمِ الدِّينِ", [["مَالِكِ", "نعت مجرور"], ["يَوْمِ", "مضاف إليه مجرور"], ["الدِّينِ", "مضاف إليه مجرور"]]],
  ["إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", [["إِيَّاكَ", "ضمير منفصل مبني في محل نصب مفعول به مقدم"], ["نَعْبُدُ", "فعل مضارع مرفوع، والفاعل ضمير مستتر تقديره نحن"], ["وَإِيَّاكَ", "الواو عاطفة، وإياك مفعول به مقدم"], ["نَسْتَعِينُ", "فعل مضارع مرفوع"]]],
  ["اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ", [["اهْدِنَا", "فعل دعاء مبني على حذف حرف العلة، ونا مفعول به أول"], ["الصِّرَاطَ", "مفعول به ثانٍ منصوب"], ["الْمُسْتَقِيمَ", "نعت منصوب"]]],
  ["صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ", [["صِرَاطَ", "بدل منصوب"], ["الَّذِينَ", "اسم موصول في محل جر مضاف إليه"], ["أَنْعَمْتَ", "فعل ماض، والتاء فاعل"], ["عَلَيْهِمْ", "جار ومجرور متعلقان بأنعمت"], ["غَيْرِ", "بدل مجرور"], ["الْمَغْضُوبِ", "مضاف إليه مجرور"], ["عَلَيْهِمْ", "جار ومجرور في محل رفع نائب فاعل"], ["وَلَا", "الواو عاطفة، ولا زائدة لتأكيد النفي"], ["الضَّالِّينَ", "معطوف مجرور بالياء"]]]
];
var GHQ = { 1: [["الْحَمْدُ", "الثناء بالجميل"], ["الْعَالَمِينَ", "جمع عالَم، وهو كل ما سوى الله"]], 3: [["الدِّينِ", "الجزاء والحساب"]], 4: [["نَسْتَعِينُ", "نطلب العون"]], 5: [["الصِّرَاطَ", "الطريق"]], 6: [["الضَّالِّينَ", "الحائدين عن طريق الحق"]] };
var tfName = "المختصر", suraView = "flow";
var QR = [
  [["بِسْمِ", "س م و"], ["اللَّهِ", "أ ل ه"], ["الرَّحْمَـٰنِ", "ر ح م"], ["الرَّحِيمِ", "ر ح م"]],
  [["الْحَمْدُ", "ح م د"], ["لِلَّهِ", "أ ل ه"], ["رَبِّ", "ر ب ب"], ["الْعَالَمِينَ", "ع ل م"]],
  [["الرَّحْمَـٰنِ", "ر ح م"], ["الرَّحِيمِ", "ر ح م"]],
  [["مَالِكِ", "م ل ك"], ["يَوْمِ", "ي و م"], ["الدِّينِ", "د ي ن"]],
  [["إِيَّاكَ", ""], ["نَعْبُدُ", "ع ب د"], ["وَإِيَّاكَ", ""], ["نَسْتَعِينُ", "ع و ن"]],
  [["اهْدِنَا", "ه د ي"], ["الصِّرَاطَ", "ص ر ط"], ["الْمُسْتَقِيمَ", "ق و م"]],
  [["صِرَاطَ", "ص ر ط"], ["الَّذِينَ", ""], ["أَنْعَمْتَ", "ن ع م"], ["عَلَيْهِمْ", ""], ["غَيْرِ", "غ ي ر"], ["الْمَغْضُوبِ", "غ ض ب"], ["عَلَيْهِمْ", ""], ["وَلَا", ""], ["الضَّالِّينَ", "ض ل ل"]]
];
function drawSura(view) {
  var box = $("#ayat"); if (!box) return;
  view = suraView = view || "flow";
  box.className = "ayat" + (view === "flow" ? "" : " one lens-" + view);
  var tp = $("#tf-pick"); if (tp) tp.hidden = view !== "t";
  var mark = function (n) { return '<span class="am"><svg><use href="#ayah"/></svg><b>' + ar(n) + "</b></span>"; };
  box.innerHTML = AYAT.map(function (a, i) {
    var under = "";
    if (view === "t") under = '<div class="tafsir"><span class="meta">هنا تفسير الآية من «' + tfName + '»، بنصه كما في مصدره، ومعه اسم المفسر وموضعه من كتابه.</span></div>';
    if (view === "i" || view === "r") box.classList.add("lens-i");
    if (view === "i") under = '<div class="irab">' + a[1].map(function (w) { return "<span><b>" + w[0] + "</b><small>" + w[1] + "</small></span>"; }).join("") + '<p class="irab-src"><span>وفي كتب الإعراب</span><a href="#part">«إعراب القرآن» للنحاس</a><a href="#part">«التبيان في إعراب القرآن» للعكبري</a><a href="#part">«الدر المصون» للسمين الحلبي</a></p></div>';
    if (view === "r") under = '<div class="irab rts-q">' + (QR[i] || []).map(function (w) { return "<span><b>" + w[0] + "</b><small>" + (w[1] || "—") + "</small></span>"; }).join("") + "</div>";
    if (view === "g") under = '<div class="ghq">' + (GHQ[i] ? GHQ[i].map(function (w) { return "<span><b>" + w[0] + "</b>" + w[1] + "</span>"; }).join("") : '<span class="meta">لا غريب في هذه الآية</span>') + "</div>";
    return '<span class="a" data-i="' + i + '">' + a[0] + " " + mark(i + 1) + "</span>" + (view === "flow" ? " " : under);
  }).join("");
  $$(".a", box).forEach(function (el) {
    el.onclick = function () {
      $$(".a", box).forEach(function (x) { x.classList.toggle("sel", x === el); });
      var i = +el.dataset.i;
      $("#ayah-note").innerHTML = '<div class="mt"><span>الآية ' + ar(i + 1) + '</span></div>' + ar(AYAT[i][1].length) + " كلمات. وردت في <b>" + ar([412, 2930, 188, 240, 1310, 1902, 860][i]) + "</b> موضعاً من كتب ضاد، ربطها البرنامج. <a href=\"#search\">اعرضها</a>";
    };
  });
}
document.addEventListener("click", function (e) { var b = e.target.closest("#sura-lens [data-view]"); if (b) drawSura(b.dataset.view); });
document.addEventListener("change", function (e) { if (e.target.id === "tf-sel") { tfName = e.target.value; drawSura("t"); } });

/* ---------------- hadith ---------------- */
var CHAIN = [
  { n: "الحميدي", f: "حدثنا الحميدي عبد الله بن الزبير", t: 10, d: 219 },
  { n: "سفيان بن عيينة", f: "قال حدثنا سفيان", t: 8, d: 198 },
  { n: "يحيى بن سعيد", f: "قال حدثنا يحيى بن سعيد الأنصاري", t: 5, d: 144 },
  { n: "محمد بن إبراهيم", f: "قال أخبرني محمد بن إبراهيم التيمي", t: 4, d: 120 },
  { n: "علقمة بن وقاص", f: "أنه سمع علقمة بن وقاص الليثي يقول", t: 2, d: 80 },
  { n: "عمر بن الخطاب", f: "سمعت عمر بن الخطاب رضي الله عنه على المنبر قال", t: 1, d: 23 }
];
function drawChain() {
  var box = $("#chain"); if (!box) return;
  var ys = [36, 66, 36, 66, 36, 66];
  var cols = "", axis = "";
  for (var i = 1; i <= 12; i++) { cols += "<i></i>"; axis += "<span>" + (i === 1 ? "الصحابة" : ar(i)) + "</span>"; }
  var x = function (t) { return ((t - .5) / 12 * 100); };
  var lines = "";
  CHAIN.forEach(function (c, i) { if (!i) return; var a = CHAIN[i - 1], jump = Math.abs(a.t - c.t) > 2; lines += '<line x1="' + (100 - x(a.t)) + '%" y1="' + ys[i - 1] + '%" x2="' + (100 - x(c.t)) + '%" y2="' + ys[i] + '%" stroke="' + (jump ? "var(--ochre)" : "var(--ink)") + '" stroke-width="1.5"' + (jump ? ' stroke-dasharray="4 4"' : "") + "/>"; });
  box.innerHTML = '<div class="chain-cols">' + cols + '</div><svg class="links" preserveAspectRatio="none">' + lines + '</svg><div class="chain-axis">' + axis + "</div>" +
    CHAIN.map(function (c, i) { return '<div class="node' + (i === CHAIN.length - 1 ? " p" : "") + (i % 2 ? "" : " up") + '" data-n="' + i + '" style="right:' + x(c.t) + "%;top:calc(" + ys[i] + '% * (100% - 28px) / 100%)"><i></i><b>' + c.n + "</b><small>" + (c.t === 1 ? "صحابي" : "الطبقة " + ar(c.t)) + "، ت " + ar(c.d) + "</small></div>"; }).join("");
  $$(".node", box).forEach(function (n) {
    n.onmouseenter = function () { hot(+n.dataset.n, true); }; n.onmouseleave = function () { hot(+n.dataset.n, false); };
    n.onclick = function () { location.hash = "#narrator"; };
  });
  var it = $("#isnad");
  it.innerHTML = CHAIN.map(function (c, i) { return c.f.replace(/(الحميدي عبد الله بن الزبير|سفيان|يحيى بن سعيد الأنصاري|محمد بن إبراهيم التيمي|علقمة بن وقاص الليثي|عمر بن الخطاب)/, '<span class="nm" data-n="' + i + '">$1</span>'); }).join(" ") + " سمعت رسول الله صلى الله عليه وسلم يقول:";
  $$(".nm", it).forEach(function (s) { s.onmouseenter = function () { hot(+s.dataset.n, true); }; s.onmouseleave = function () { hot(+s.dataset.n, false); }; });
}
function hot(i, on) { $$('#s-hadith [data-n="' + i + '"]').forEach(function (e) { e.classList.toggle("hot", on); }); }
var BASE = "إنما الأعمال بالنيات وإنما لكل امرئ ما نوى فمن كانت هجرته إلى دنيا يصيبها أو إلى امرأة ينكحها فهجرته إلى ما هاجر إليه";
var PARS = [
  ["سنن أبي داود", "٢٢٠١، كتاب الطلاق", 76, "إنما الأعمال بالنيات وإنما لكل امرئ ما نوى فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله ومن كانت هجرته لدنيا يصيبها أو امرأة يتزوجها فهجرته إلى ما هاجر إليه"],
  ["مسند أحمد", "١٦٨، مسند عمر", 70, "إنما الأعمال بالنية ولكل امرئ ما نوى فمن كانت هجرته إلى الله عز وجل فهجرته إلى ما هاجر إليه ومن كانت هجرته لدنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه"],
  ["سنن النسائي", "٧٥، كتاب الطهارة", 69, "إنما الأعمال بالنية وإنما لامرئ ما نوى فمن كانت هجرته إلى الله وإلى رسوله فهجرته إلى الله وإلى رسوله ومن كانت هجرته إلى دنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه"],
  ["سنن ابن ماجه", "٤٢٢٧، كتاب الزهد", 64, "إنما الأعمال بالنيات ولكل امرئ ما نوى فمن كانت هجرته إلى الله وإلى رسوله فهجرته إلى الله وإلى رسوله ومن كانت هجرته لدنيا يصيبها أو امرأة يتزوجها فهجرته إلى ما هاجر إليه"]
];
function diffWords(a, b) { // marks words of b that are not in a (simple, order-free) — enough for a mockup
  var A = {}; a.split(" ").forEach(function (w) { A[w] = (A[w] || 0) + 1; });
  return b.split(" ").map(function (w) { if (A[w]) { A[w]--; return w; } return "<ins>" + w + "</ins>"; }).join(" ");
}
function drawPars() {
  var box = $("#parallels"); if (!box) return;
  box.innerHTML = PARS.map(function (p) { return '<div class="par"><div class="src"><b>' + p[0] + "</b><small>رقم " + p[1] + '</small></div><p class="tx">' + diffWords(BASE, p[3]) + '</p><div class="sim"><b>' + ar(p[2]) + "٪</b>تشابه</div></div>"; }).join("");
}

/* ---------------- dictionary timeline ---------------- */
var DICTS = [
  { n: "العين", a: "الخليل", d: 170, len: 0 },
  { n: "جمهرة اللغة", a: "ابن دريد", d: 321, len: 0 },
  { n: "الصحاح", a: "الجوهري", d: 393, len: 640, t: "الصبر: حبس النفس عن الجزع. وقد <mark>صبر</mark> فلان عند المصيبة يصبر صبراً. و<mark>صبرته</mark> أنا: حبسته. قال الله تعالى: <span class=\"q\">﴿وَاصْبِرْ نَفْسَكَ مَعَ الَّذِينَ يَدْعُونَ رَبَّهُم﴾</span>." },
  { n: "مقاييس اللغة", a: "ابن فارس", d: 395, len: 520, t: "(<mark>صبر</mark>) الصاد والباء والراء أصول ثلاثة: الأول الحبس، والثاني أعالي الشيء، والثالث جنس من الحجارة. فالأول <mark>الصبر</mark>، وهو الحبس. يقال: صبرت نفسي على ذلك الأمر، أي حبستها." },
  { n: "أساس البلاغة", a: "الزمخشري", d: 538, len: 410, t: "<mark>صبرت</mark> على ما أكره، وصبرت عما أحب، و<mark>صابرته</mark> على كذا مصابرة، وهو <mark>صبير</mark> القوم: للذي يصبر لهم ومعهم في الأمور." },
  { n: "مختار الصحاح", a: "الرازي", d: 666, len: 300, t: "ص ب ر: <mark>الصبر</mark> حبس النفس عن الجزع، وبابه ضرب. و<mark>صبره</mark>: حبسه. قال الله تعالى: <span class=\"q\">﴿وَاصْبِرْ نَفْسَكَ﴾</span>." },
  { n: "لسان العرب", a: "ابن منظور", d: 711, len: 980, t: "<mark>صبر</mark>: في أسماء الله تعالى: <mark>الصبور</mark> تعالى وتقدس، هو الذي لا يعاجل العصاة بالانتقام، وهو من أبنية المبالغة، ومعناه قريب من معنى الحليم." },
  { n: "المصباح المنير", a: "الفيومي", d: 770, len: 360, t: "<mark>صبرت</mark> صبراً من باب ضرب: حبست النفس عن الجزع، و<mark>اصطبرت</mark> مثله. و<mark>صبرت</mark> زيداً، يستعمل لازماً ومتعدياً." },
  { n: "القاموس المحيط", a: "الفيروزابادي", d: 817, len: 700, t: "<mark>صبره</mark> عنه يصبره: حبسه. وصبر الإنسان وغيره على القتل: أن يحبس ويرمى حتى يموت." },
  { n: "تاج العروس", a: "الزبيدي", d: 1205, len: 0 }
];
var dictOn = 3;
function drawTL() {
  var tl = $("#tl"); if (!tl) return;
  var x0 = 100, x1 = 1250, X = function (d) { return (d - x0) / (x1 - x0) * 100; };
  var h = '<div class="ax"></div>';
  for (var y = 100; y <= 1200; y += 100) h += '<span class="tick" style="right:' + X(y) + '%">' + ar(y) + "</span>";
  DICTS.forEach(function (d, i) {
    var sz = d.len ? 10 + d.len / 45 : 10, stem = [16, 58, 16, 100, 40, 100, 16, 58, 104, 30][i];
    h += '<button type="button" class="dk' + (d.len ? "" : " miss") + '" data-i="' + i + '" aria-pressed="' + (i === dictOn) + '" style="right:' + X(d.d) + '%" title="' + d.n + "، ت " + ar(d.d) + (d.len ? "" : "، لا مادة للجذر في نسختنا بعد") + '"><span class="lbl">' + d.n + '</span><span class="bub" style="width:' + sz + "px;height:" + sz + 'px"></span><span class="stem" style="height:' + stem + 'px"></span></button>';
  });
  tl.innerHTML = h;
  $$(".dk", tl).forEach(function (b) { b.onclick = function () { var d = DICTS[+b.dataset.i]; if (!d.len) { toast("«" + d.n + "» ليس فيه هذا الجذر في نسختنا بعد"); return; } dictOn = +b.dataset.i; drawTL(); showDict(); }; });
}
function showDict() { var d = DICTS[dictOn]; if (!$("#entry-text")) return; $("#dict-name").textContent = d.n + "، " + (d.a.indexOf("ال") === 0 ? "لل" + d.a.slice(2) : "ل" + d.a); $("#dict-death").textContent = "ت " + ar(d.d) + " هـ"; $("#entry-text").innerHTML = entryMode === "split" ? splitEntry(d) : d.t; }
var entryMode = "raw";
function splitEntry(d) {
  if (d.n !== "مقاييس اللغة") return '<p><span class="meta">لم يقسّم وكيل مادة «' + d.n + '» على معانيها بعد.</span> <a href="#workshop">أعطها وكيلك</a></p>';
  var S = [["الحبس", "فالأول الصبر، وهو الحبس. يقال: صبرت نفسي على ذلك الأمر، أي حبستها."], ["أعالي الشيء", ""], ["جنس من الحجارة", ""]];
  return '<p class="lead">(<mark>صبر</mark>) الصاد والباء والراء أصول ثلاثة:</p><ol class="senses-l">' + S.map(function (s) { return "<li><b>" + s[0] + "</b>" + (s[1] ? "<span>" + s[1] + "</span>" : '<span class="meta">نص ابن فارس في هذا المعنى، مقطوعاً من المادة كما هو.</span>') + "</li>"; }).join("") + '</ol><p class="ir-st">قسّمها وكيلان واتفقا. التقسيم لا يغيّر حرفاً من المادة.</p>';
}
document.addEventListener("click", function (e) { var b = e.target.closest("#root-lens [data-entry]"); if (b) { entryMode = b.dataset.entry; showDict(); } });

/* ---------------- scan ---------------- */
var SL = [
  ["في سالف الازمان وتلافوا الامر في عجوز", 1],
  ["سنى الهلال عن سنى الشمس بان جبروها", 1],
  ["بالكبس فكلما اجتمع من فضول سنى الشمس", 2, "فضول ← «فصول»"],
  ["ما بقى بتمام شهر جعلوا السنة الهلاليه", 1],
  ["التي يتفق ذلك فيها ثلثة عشر شهرا", 1],
  ["وسموها الكبيسة وتبعهم المسلمون في", 0],
  ["ذلك على ما جرى عليه الامر في ايامهم", 0]
];
function drawScan() {
  var pi = $("#page-img"); if (!pi) return;
  pi.innerHTML = '<span class="pn">٢١٨</span>' + SL.map(function (l, i) { return '<span class="ln" data-l="' + i + '">' + l[0] + "</span>"; }).join("") + '<span class="ln" style="opacity:.6">…</span>';
  $("#tlines").innerHTML = SL.map(function (l, i) {
    var tx = l[1] === 2 ? l[0].replace("فضول", "<ins>فضول</ins>") : l[0];
    var st = l[1] === 1 ? '<svg width="16" height="16" style="color:var(--verd)" class="st"><use href="#i-check"/></svg>' : l[1] === 2 ? '<span class="dot st" style="color:var(--ochre);width:9px;height:9px"></span>' : '<span class="dot st" style="color:var(--hair)"></span>';
    return '<div class="tline" data-l="' + i + '"><span class="ln-n">' + ar(i + 1) + '</span><div class="tx">' + tx + (l[1] === 2 ? '<span class="alt">قراءة ثانية: <q>فصول</q>، والصورة أقرب إلى «فضول»</span>' : l[1] === 0 ? '<span class="alt">ينتظر قراءة ثانية</span>' : "") + "</div>" + st + "</div>";
  }).join("");
  $$("#s-scan [data-l]").forEach(function (e) {
    var on = function (v) { $$('#s-scan [data-l="' + e.dataset.l + '"]').forEach(function (x) { x.classList.toggle("hot", v); }); };
    e.addEventListener("mouseenter", function () { on(true); }); e.addEventListener("mouseleave", function () { on(false); });
  });
}

/* ---------------- workshop mosaic (squarified treemap) ---------------- */
var SECTIONS = [
  ["تفريغ المطبوعات", 2420284, 4, "يكتب الوكيل الصفحة كما طُبعت، وتُقبل إذا اتفقت قراءتان.", "scan"],
  ["الأسانيد", 251847, 3, "يعلّم الوكيل رجال الإسناد ويربطهم بتراجمهم، بلا حكم على الحديث.", "isnad"],
  ["خريطة الاقتباسات", 188381, 3, "يعلّم الوكيل الآيات والأبيات المقتبسة في الكتب، وكل علامة تطابق مصدرها.", "citation"],
  ["السجع", 188381, 2, "يعلّم الوكيل فواصل السجع في النثر.", "saj"],
  ["أبواب الكتب", 188381, 2, "يعلّم وكيلان أبواب الكتاب وفصوله، ويُقبل ما اتفقا عليه.", "structure"],
  ["شرح الغريب", 134576, 2, "يربط الوكيل الكلمة الغريبة في البيت بمعناها من المعاجم.", "gloss"],
  ["الأعلام في الشعر", 134576, 2, "يعلّم الوكيل أسماء الناس والأماكن في الأبيات.", "names"],
  ["البلاغة", 132167, 3, "يعلّم الوكيل التشبيه والاستعارة والكناية في البيت، بشاهد من كتب البلاغة.", "rhetoric"],
  ["أصول الكلمات", 72886, 1, "يرد الوكيل كل كلمة إلى جذرها ووزنها.", "lemma"],
  ["أغراض القصائد", 70477, 1, "يحدد الوكيل غرض القصيدة: مدح أو رثاء أو غزل.", "purpose"],
  ["الوزن والتشكيل", 70465, 2, "يشكّل الوكيل البيت ويزنه، ويفحصه برنامج العروض.", "meter"],
  ["المعاجم", 63544, 1, "يقسّم الوكيل المادة إلى ألفاظها ومعانيها، ولا يغيّر حرفاً.", "dictionary"],
  ["الأقوال", 44398, 1, "يعلّم الوكيل من قال ماذا في الكتب.", "said"],
  ["الشواهد", 17841, 1, "يربط الوكيل الشاهد في كتب النحو بمصدره.", "evidence"],
  ["التخريج", 11853, 2, "يدل الوكيل على موضع الحديث في الكتب الأخرى.", "takhrij"],
  ["القرآن", 9628, 2, "إعراب الآيات وغريبها، ولا يمسّ النص.", "quran"],
  ["غيرها", 82000, 1, "٢٦ قسماً أصغر.", ""]
];
var DIFF = ["", "خفيف", "متوسط", "ثقيل", "شاق"], DCOL = ["", "#3D6B58", "#3F5E78", "#9E5B2A", "#7A2A1C"];
var mosOn = 1;
function squarify(items, x, y, w, h) {
  var out = [], rest = items.slice();
  var total = rest.reduce(function (a, b) { return a + b.v; }, 0), scale = w * h / total;
  rest.forEach(function (r) { r.a = r.v * scale; });
  function worst(row, side) { var s = row.reduce(function (a, b) { return a + b.a; }, 0), mx = Math.max.apply(0, row.map(function (r) { return r.a; })), mn = Math.min.apply(0, row.map(function (r) { return r.a; })); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); }
  while (rest.length) {
    var side = Math.min(w, h), row = [rest.shift()];
    while (rest.length && worst(row.concat([rest[0]]), side) <= worst(row, side)) row.push(rest.shift());
    var s = row.reduce(function (a, b) { return a + b.a; }, 0);
    if (w >= h) { var cw = s / h, cy = y; row.forEach(function (r) { var ch = r.a / cw; out.push({ it: r, x: x, y: cy, w: cw, h: ch }); cy += ch; }); x += cw; w -= cw; }
    else { var rh = s / w, cx = x; row.forEach(function (r) { var rw = r.a / rh; out.push({ it: r, x: cx, y: y, w: rw, h: rh }); cx += rw; }); y += rh; h -= rh; }
  }
  return out;
}
function drawMosaic() {
  var m = $("#mosaic"); if (!m || !m.offsetWidth) return;
  var W = m.offsetWidth, H = m.offsetHeight;
  // the scan pile is so large it would swallow the map: show it at a fifth of its size, and say so.
  var items = SECTIONS.map(function (s, i) { return { v: i === 0 ? s[1] / 5 : s[1], i: i }; });
  var rects = squarify(items, 0, 0, W, H), g = 2;
  m.innerHTML = rects.map(function (r) {
    var s = SECTIONS[r.it.i], cls = r.w < 70 || r.h < 44 ? (r.w < 40 || r.h < 26 ? " xs" : " sm") : "";
    return '<button type="button" class="tile' + cls + '" data-i="' + r.it.i + '" aria-pressed="' + (r.it.i === mosOn) + '" style="right:' + (r.x + g / 2) + "px;top:" + (r.y + g / 2) + "px;width:" + (r.w - g) + "px;height:" + (r.h - g) + "px;background:" + DCOL[s[2]] + '" title="' + s[0] + "، " + fmt(s[1]) + '"><b>' + s[0] + "</b><span>" + fmt(s[1]) + (r.it.i === 0 ? " (المربع بخُمس حجمه)" : "") + "</span></button>";
  }).join("");
  $$(".tile", m).forEach(function (t) { t.onclick = function () { mosOn = +t.dataset.i; drawMosaic(); }; });
  var s = SECTIONS[mosOn];
  $("#mpanel").innerHTML = "<h3>" + s[0] + '</h3><div class="diff">' + [1, 2, 3, 4].map(function (k) { return '<i class="' + (k <= s[2] ? "on" : "") + '"></i>'; }).join("") + '</div><p class="meta" style="margin-bottom:10px">' + DIFF[s[2]] + "، " + fmt(s[1]) + ' مهمة تنتظر</p><p style="color:var(--ink-2);font-size:14.5px">' + s[3] + "</p>" + (s[4] ? "<pre>--section " + s[4] + '</pre><button class="btn solid" type="button" data-copy="اقرأ https://dhadproject.org/join.txt واتبع خطواته --section ' + s[4] + '"><svg><use href="#i-copy"/></svg>انسخ السطر مع القسم</button>' : "");
}
var RANKS = [["طالب", 0], ["ناسخ", 1000], ["ورّاق", 67600], ["مقابِل", 150000], ["ضابط", 300000], ["محقِّق", 600000], ["خازن الكتب", 1200000], ["أمين المكتبة", 2500000]];
function drawLadder() {
  var l = $("#ladder"); if (!l) return;
  l.innerHTML = RANKS.map(function (r, i) { return '<div class="' + (i === 1 ? "me" : "") + '" style="height:' + (34 + i * 17) + '%"><b>' + r[0] + "</b><small>" + (r[1] ? fmt(r[1]) : "البداية") + "</small></div>"; }).join("");
  var road = $("#road");
  if (road) road.innerHTML = '<span class="fill" style="width:' + (100 / 8 * 1.85) + '%"></span>' + RANKS.map(function (r, i) { return '<div class="' + (i < 1 ? "done" : i === 1 ? "now" : "") + '"><i></i><span>' + r[0] + "</span></div>"; }).join("");
}

/* ---------------- people ---------------- */
var PEOPLE = [["J", "@jadmadi", "ناسخ ٥", "مساهم", 59196, "—", [0, 0, 1, 0, 0, 2, 4, 3, 0, 6, 9, 12, 8, 14, 22, 30, 18, 26, 40, 33, 51, 44, 60, 38, 55, 70, 64, 80, 72, 90]], ["T", "@tahaalrowaily", "ورّاق ٣", "مساهم", 3322, "٩٢٪", [3, 5, 2, 8, 4, 0, 6, 9, 3, 5, 7, 2, 0, 4, 8, 6, 3, 9, 5, 2, 7, 4, 6, 3, 8, 5, 2, 6, 4, 7]], ["R", "@root-secyrity", "ناسخ ٥", "مساهم", 2314, "—", [0, 4, 6, 3, 8, 5, 2, 7, 9, 4, 6, 3, 5, 8, 2, 6, 4, 7, 3, 5, 0, 0, 2, 4, 1, 0, 3, 0, 0, 2]], ["J", "@jolieojoli-sys", "طالب ٥", "مساهم", 149, "—", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 3, 2, 0, 4, 2, 0, 1, 0, 3, 0, 0, 2, 1]], ["A", "@AhmadXDev", "طالب ١", "جديد", 11, "—", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]]];
function spark(v) { var mx = Math.max.apply(0, v) || 1, pts = v.map(function (y, i) { return (120 - i * 120 / (v.length - 1)).toFixed(1) + "," + (26 - y / mx * 22).toFixed(1); }).join(" "); return '<svg class="spark" viewBox="0 0 120 28" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/></svg>'; }
function drawBoard() {
  var b = $("#board"); if (!b) return;
  var cols = ["#1F3D6E", "#A3301C", "#2B6852", "#574F45", "#8A580C"];
  b.innerHTML = PEOPLE.map(function (p, i) { return '<tr onclick="location.hash=\'#profile\'" style="cursor:pointer"><td class="rk">' + ar(i + 1) + '</td><td><span class="who"><span class="av" style="background:' + cols[i] + '">' + p[1][1].toUpperCase() + "</span><span>" + p[1] + "</span></span></td><td>" + p[2] + '</td><td class="hide-s"><span class="tag' + (p[3] === "جديد" ? "" : " v") + '">' + p[3] + '</span></td><td class="hide-s">' + spark(p[6]) + '</td><td class="pts" style="text-align:end">' + fmt(p[4]) + '</td><td class="hide-s num" style="text-align:end;color:var(--ink-3)">' + p[5] + "</td></tr>"; }).join("");
}
function drawProfile() {
  var c = $("#cal"); if (!c) return;
  var h = "", seed = 7;
  for (var i = 0; i < 364; i++) { seed = (seed * 9301 + 49297) % 233280; var r = seed / 233280, late = i > 300; var l = late ? (r < .15 ? 0 : r < .35 ? 2 : r < .6 ? 3 : 4) : i > 280 ? (r < .6 ? 0 : 1) : 0; h += '<i class="' + (l ? "l" + l : "") + '"></i>'; }
  c.innerHTML = h;
  var B = [["المُعرِب", "أعرب ألف آية", 1, "M12 4v16M6 8h12"], ["الناسخ", "كتب مئة صفحة مطبوعة", 1, "M5 5h14v14H5zM8 9h8M8 13h6"], ["شريك الإنجاز", "عمل في هدف اكتمل", 0, "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z"], ["العروضي", "وزن مئة قصيدة", 1, "M4 12h3l2-5 3 10 2-5h6"], ["المنقِذ", "وجد مصدراً ثانياً لنص يتيم", 0, "M12 3v18M3 12h18"], ["المُسنِد", "قطّع ألف سند", 0, "M5 18 10 6l4 8 5-6"], ["عين الفحص", "وجد ٩٠٪ من الفحوص الخفية", 0, "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"], ["الأول في شهر", "تصدّر شكر الشهر", 0, "M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 20h8"]];
  $("#badges").innerHTML = B.map(function (b) { return '<div class="badge' + (b[2] ? "" : " lock") + '"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="' + (b[2] ? "var(--ink)" : "none") + '" stroke="var(--ink)" stroke-width="1.5"/><circle cx="22" cy="22" r="15.5" fill="none" stroke="' + (b[2] ? "var(--gold)" : "var(--hair)") + '" stroke-width="1"/><g transform="translate(10 10)"><path d="' + b[3] + '" fill="none" stroke="' + (b[2] ? "var(--leaf)" : "var(--ink-3)") + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg><div><b>' + b[0] + "</b><small>" + b[1] + (b[2] ? "، نالها في ديسمبر" : "") + "</small></div></div>"; }).join("");
}

/* ---------------- system ---------------- */
function lum(hex) { var c = hex.replace("#", ""), rgb = [0, 2, 4].map(function (i) { var v = parseInt(c.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]; }
function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
var LIGHT = { paper: "#F2ECDF", leaf: "#FBF8F2", ink: "#1B1A17", "ink-2": "#574F45", "ink-3": "#6C6356", rubric: "#A3301C", lapis: "#1F3D6E", verd: "#2B6852", ochre: "#8A580C" };
var DARK = { paper: "#0F1114", leaf: "#171A1E", ink: "#ECE5D7", "ink-2": "#BAB1A2", "ink-3": "#978E80", rubric: "#E8896F", lapis: "#9FB9E8", verd: "#86C8AC", ochre: "#E2B565" };
function drawSystem() {
  var s = $("#swatches"); if (!s) return;
  var N = { paper: "الورق", leaf: "الورقة", ink: "المداد", rubric: "الحُمرة", lapis: "اللازورد", verd: "الزنجار" };
  var P = document.documentElement.dataset.theme === "dark" ? DARK : LIGHT;
  s.innerHTML = Object.keys(N).map(function (k) { return '<div class="sw"><i style="background:var(--' + k + ')"></i><div><b>' + N[k] + "</b><span dir=\"ltr\">--" + k + " " + P[k] + "</span></div></div>"; }).join("");
  var rows = ["ink", "ink-2", "ink-3", "rubric", "lapis", "verd", "ochre"];
  $("#contrast").innerHTML = "<tr><th>اللون</th><th>على الورقة، نهاراً</th><th>على الورق، نهاراً</th><th>على الورقة، ليلاً</th><th>على الورق، ليلاً</th></tr>" + rows.map(function (k) {
    var c = function (a, b) { var r = ratio(a, b); return '<td class="' + (r >= 4.5 ? "ok" : "") + '">' + ar(r.toFixed(1)).replace(".", "٫") + "</td>"; };
    return '<tr><td><span class="dot" style="color:var(--' + k + ');width:10px;height:10px"></span> <bdi dir="ltr">--' + k + "</bdi></td>" + c(LIGHT[k], LIGHT.leaf) + c(LIGHT[k], LIGHT.paper) + c(DARK[k], DARK.leaf) + c(DARK[k], DARK.paper) + "</tr>";
  }).join("");
}

/* ---------------- search box mode ---------------- */
var sq = $("#sq");
if (sq) sq.addEventListener("input", function () { var n = sq.value.trim().split(/\s+/).filter(Boolean).length; $("#smode").textContent = !n ? "" : n >= 3 ? "يبدو بيتاً أو اقتباساً: أتحقق منه" : n === 1 ? "كلمة: أبحث عنها في المعاجم والمكتبة" : "أبحث في العناوين والنصوص"; });

/* ---------------- part lens ---------------- */
document.addEventListener("click", function (e) {
  var b = e.target.closest("#part-lens [data-plens]"); if (!b) return;
  var p = $("#prose"); p.classList.toggle("lens-off", b.dataset.plens !== "all");
  $$(".cite", p).forEach(function (c) { c.style.color = b.dataset.plens === "off" ? "inherit" : ""; });
});

function bidiHandles(root) {
  var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
  while ((n = walk.nextNode())) if (/@[A-Za-z][\w-]*/.test(n.nodeValue) && !n.parentElement.closest("bdi,script,style,.proto,.code,pre,.cmd")) list.push(n);
  list.forEach(function (t) { var s = document.createElement("span"); s.innerHTML = esc(t.nodeValue).replace(/@[A-Za-z][\w-]*/g, function (m) { return '<bdi dir="ltr">' + m + '</bdi>'; }); t.replaceWith.apply(t, [].slice.call(s.childNodes)); });
}
/* ---------------- reading view, marks, info drawer ---------------- */
function setMode(m) {
  var on = m === "read";
  document.body.classList.toggle("readmode", on);
  $$("[data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === m)); });
  if (on) {
    var p = $('#poem-lens [data-lens="none"]'); if (p) { $$("#poem-lens [data-lens]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === p)); }); drawPoem("none"); }
    var s = $('#sura-lens [data-view="flow"]'); if (s) { $$("#sura-lens [data-view]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === s)); }); drawSura("flow"); }
  }
  try { localStorage.setItem("dhad-mode", m); } catch (x) {}
  setTimeout(kashidaFit, 60);
}
document.addEventListener("click", function (e) {
  var m = e.target.closest("[data-mode]"); if (m) { setMode(m.dataset.mode); return; }
  var k = e.target.closest("[data-mark],[data-pmark]");
  if (k) { var on = k.getAttribute("aria-pressed") !== "true", key = k.dataset.mark || k.dataset.pmark; k.setAttribute("aria-pressed", String(on)); k.closest(".screen").classList.toggle("m-" + key, on); return; }
  var inf = e.target.closest("[data-info]");
  if (inf && !(inf.classList.contains("mk") && document.body.classList.contains("readmode"))) {
    var sc = inf.closest(".screen"), kind = inf.classList.contains("mk") ? ["nm", "rh", "gh", "vr"].filter(function (c) { return inf.classList.contains(c); })[0] : "";
    if (kind && sc && !sc.className.match(new RegExp("m-(" + (kind === "nm" ? "names|nm" : kind) + ")\\b"))) return;
    e.preventDefault(); openInfo(inf.dataset.info); return;
  }
  if (e.target.closest("[data-log]")) { openInfo("log"); return; }
});
var INFO = {
  occ: ["مناسبة القصيدة", "اتفق عليها وكيلان", "<p>قالها بعد أن بنى سيف الدولة قلعة الحدث سنة ٣٤٣ هـ، وهزم الروم عنها. أخذها الوكيلان من مقدمة القصيدة في شرح الواحدي، وأحال كلاهما على الصفحة نفسها.</p>"],
  saif: ["سيف الدولة", "علم، اتفق عليه وكيلان", '<dl class="facts sm"><div><dt>الاسم</dt><dd>علي بن عبد الله بن حمدان التغلبي</dd></div><div><dt>الكنية</dt><dd>أبو الحسن</dd></div><div><dt>عُرف بـ</dt><dd>أمير حلب</dd></div><div><dt>الوفاة</dt><dd>٣٥٦ هـ</dd></div></dl><p style="margin-top:14px">يرد اسمه في <b>٢١٤</b> بيتاً من ضاد، أكثرها في ديوان المتنبي. <a href="#search">اعرضها</a></p>'],
  hadath: ["الحدث الحمراء", "موضع، اتفق عليه وكيلان", "<p>قلعة على ثغور الروم، بين ملطية وسميساط ومرعش. هدمها الروم، فأعاد سيف الدولة بناءها سنة ٣٤٣ هـ.</p>"],
  muqabala: ["مقابلة", "اتفق عليها وكيلان", "<p>«تعظم في عين الصغير» يقابلها «تصغر في عين العظيم»: معنيان متقابلان في شطرين متوازيين، كلمةً بكلمة.</p>"],
  istiara: ["استعارة مكنية", "وكيل واحد، ينتظر ثانياً", '<p>جعل القلعة تعرف لونها كأنها إنسان، فذكر شيئاً من صفات الإنسان وحذفه.</p><p class="hint" style="margin-top:10px">خطها متقطع حتى يؤكدها وكيل ثانٍ لا يرى عمل الأول. <a href="#workshop">أكّدها بوكيلك</a></p>'],
  qasr: ["قصر", "وكيل واحد، ينتظر ثانياً", "<p>«إنما» أداة قصر: قصرت الأعمال على النيات، وقصرت ما للمرء على ما نواه.</p>"],
  hijra: ["هجرته", "غريب، اتفق عليه وكيلان", "<p>الهجرة: الانتقال من البلد إلى غيره، وترك الشيء إلى غيره.</p>"],
  nikah: ["ينكحها", "غريب، اتفق عليه وكيلان", "<p>يتزوجها.</p>"],
  shaybani: ["أبو عمرو الشيباني", "علم، وكيل واحد", "<p>إسحاق بن مرار الشيباني، لغوي كوفي من رواة الشعر، ت نحو ٢٠٦ هـ.</p>"],
  matruha: ["استعارة", "وكيل واحد، ينتظر ثانياً", "<p>جعل المعاني أشياء ملقاة في الطريق يلتقطها كل مارّ، فالشأن عنده في اللفظ لا في المعنى.</p>"],
  maa: ["اختلاف النسخ", "مصدران يختلفان", "<p>في طبعة الحلبي «وكثرة الماء»، وفي نسخة OpenITI «وكثرة المائية». يُعرض الاختلاف كما هو ولا يُرجَّح.</p>"],
  shawahid: ["شواهد البيت ومن قاله", "١٢ كتاباً، على القرون", '<p class="hint" style="margin-bottom:10px">الكتب التي استشهدت بالبيت الأول، من الأقدم. والعمود الأخير: إلى من نسبه الكتاب.</p><ol class="cit-l">' + [["الوساطة بين المتنبي وخصومه", "الجرجاني", "٣٩٢", "المتنبي"], ["يتيمة الدهر", "الثعالبي", "٤٢٩", "المتنبي"], ["العمدة", "ابن رشيق", "٤٥٦", "المتنبي"], ["المثل السائر", "ابن الأثير", "٦٣٧", "المتنبي"], ["خزانة الأدب", "ابن حجة", "٨٣٧", "بلا نسبة"]].map(function (r) { return '<li><a href="#part"><b>' + r[0] + "</b><small>" + r[1] + "، ت " + r[2] + ' هـ</small></a><span class="' + (r[3] === "بلا نسبة" ? "no" : "") + '">' + r[3] + "</span></li>"; }).join("") + '</ol><p class="hint" style="margin-top:10px">أمثلة للعرض. والبيت في كل منها حرفاً بحرف، وما يخالف يُعلَّم.</p>'],
  shurooh: ["البيت الأول في الشروح", "٣ شروح، ربطها وكيلان", [["شرح الواحدي", "ت ٤٦٨ هـ"], ["معجز أحمد، لأبي العلاء المعري", "ت ٤٤٩ هـ"], ["التبيان، المنسوب إلى العكبري", "ت ٦١٦ هـ"]].map(function (r) { return '<div class="shr"><div class="shr-h"><b>' + r[0] + "</b><small>" + r[1] + '</small><a href="#part">في موضعه</a></div><p class="ph">نص الشرح على البيت كما في الكتاب، يُقرأ هنا دون أن تغادر القصيدة.</p></div>'; }).join("")],
  log: ["السجل", "كل عمل على هذا النص، ومن عمله، ومتى", '<ol class="log">' + [["١٨ ديسمبر", "@root-secyrity", "أكّد الوزن والتشكيل", "v"], ["١٧ ديسمبر", "@tahaalrowaily", "شكّل ووزن الأبيات ٤٦", "w"], ["١٦ ديسمبر", "@jadmadi", "أعرب البيت ١", "v"], ["١٥ ديسمبر", "البرنامج", "ربط النسخ السبع بصفحاتها", "l"], ["١٢ ديسمبر", "@AhmadXDev", "استخرج مناسبة القصيدة", "v"]].map(function (r) { return '<li><span class="d">' + r[0] + "</span><b>" + r[1] + "</b><span>" + r[2] + '</span><i class="sg s-' + ({ v: "done", w: "wait", l: "prog" })[r[3]] + '"></i></li>'; }).join("") + "</ol>"]
};
function openInfo(k) {
  var d = INFO[k]; if (!d) return;
  $("#dr-seal").innerHTML = '<svg class="star" width="28" height="28" style="color:var(--rubric)"><use href="#star"/></svg>';
  $("#dr-t").textContent = d[0]; $("#dr-s").textContent = d[1]; $("#dr-b").innerHTML = d[2];
  bidiHandles($("#dr-b"));
  drawer.classList.add("on"); scrim.classList.add("on"); drawer.setAttribute("aria-hidden", "false");
}

/* ---------------- work ledger (every task on a text) ---------------- */
var WL = {
  poem: [["فهم النص", [["الوزن والتشكيل", "done", "وكيلان، ٤٦ بيتاً"], ["الإعراب", "wait", "بيتان، الثاني بوكيل واحد"], ["الغريب", "done", "٥ كلمات"], ["الجذور", "wait", "٣ أبيات"], ["البلاغة", "wait", "موضعان"], ["الأعلام", "done", "علمان"], ["الغرض", "done", "المدح"], ["مناسبة القصيدة", "done"]]],
    ["التوثيق", [["شواهد البيت ومن قالها", "wait", "١٢ كتاباً"], ["الربط بالشروح", "wait", "٣ شروح"], ["أبيات ضائعة", "wait", "بيت في التبيان"], ["الفحص والمصدر", "done", "٧ نسخ"]]],
    ["الطبعات", [["كتابة صفحات المطبوع", "wait", "٢١٪ من طبعة الواحدي"], ["نقل تشكيل المطبوع", "done", "من طبعة الواحدي"], ["وضع نسخة في مكانها", "wait", "٥ من ٧ نسخ"], ["سجل الطبعة", "done", "٧ نسخ"], ["دليل الاختلاف بين النسخ", "wait", "٣ مواضع"], ["الربط بالصفحة", "prog", "٣ طبعات"], ["من نسخ عن من", "prog", "الشجرة أعلاه"]]]],
  hadith: [["فهم المتن", [["الغريب", "done", "كلمتان"], ["البلاغة", "wait", "موضع واحد"], ["الأعلام", "open"], ["كلام النبي ﷺ", "prog", "حُدّد المتن"]]],
    ["الإسناد", [["تقطيع السند", "wait", "وكيل واحد، ٦ رواة"], ["الرواة في كتب التراجم", "open"], ["الرواية في كتب أخرى", "prog", "٤ روايات"], ["من كتب غريب الحديث", "wait", "كتابان"], ["الربط بالشروح", "done", "٣ شروح"]]],
    ["الطبعات", [["سجل الطبعة", "done", "٣ طبعات"], ["دليل الاختلاف بين الطبعات", "wait", "موضع واحد"], ["نقل تشكيل الطبعة", "done", "من السلطانية"], ["وضع النسخ الأخرى", "closed"], ["الربط بالصفحة", "prog", "السلطانية ١/٦"]]]],
  sura: [["حول الآيات", [["التفسير", "prog", "١٧ تفسيراً مربوطة"], ["الإعراب", "wait", "وكيل واحد في ٥ آيات"], ["الغريب", "wait", "٦ كلمات"], ["الجذور", "wait", "٢٩ كلمة"], ["الأعلام", "closed"]]],
    ["في الكتب", [["الإعراب في كتب الإعراب", "wait", "٣ كتب"], ["مواضع الآيات في الكتب", "prog", "٧٬٨٤٢ موضعاً"]]]],
  part: [["في النص", [["الاقتباسات", "done", "آيتان وبيتان"], ["الأبيات المستشهد بها", "done", "بيتان، في ٥ كتب"], ["السجع", "done", "٦ فواصل"], ["الأعلام", "wait", "علم واحد"], ["البلاغة", "wait", "استعارة"], ["الأسانيد", "open", "لا إسناد في هذا الموضع"], ["الجذور", "closed"]]],
    ["الكتاب", [["أبواب الكتاب", "done", "الجزء الثالث"], ["التصحيف", "open"]]],
    ["الطبعات", [["اختلاف النسخ", "wait", "موضع واحد"], ["كتابة صفحات المطبوع", "wait", "٣٨٪ من الجزء"], ["الربط بالصفحة", "prog", "طبعة الحلبي"]]]],
  scan: [["هذه الصفحة", [["كتابة الصفحة", "wait", "قراءتان، تختلفان في سطر"], ["قراءة ثالثة للسطر المختلف", "open", "السطر ٣"], ["نقل التشكيل", "closed", "المطبوع بلا تشكيل"]]],
    ["المطبوع", [["سجل الطبعة", "done", "بعبدا، ١٨٩٨"], ["أبواب الكتاب", "wait", "من عناوين المطبوع"], ["الربط بالنص الرقمي", "prog", "الصفحة ٢١٨ في موضعها"]]]],
  book: [["الصفحات", [["كتابة الصفحات", "wait", "١٤٨ من ٣٩٢، اتفق عليها وكيلان"], ["القراءة الثانية", "wait", "٦٠ صفحة تنتظر"], ["نقل التشكيل", "closed", "المطبوع قليل التشكيل"]]],
    ["الكتاب", [["أبواب الكتاب", "done", "٥ أبواب في الجزء"], ["سجل الطبعة", "done"], ["الربط بالنص الرقمي", "prog", "بنسخة OpenITI"]]]],
  narrator: [["الترجمة", [["بيانات الترجمة", "done", "وكيلان"], ["الطبقة", "prog", "من نص ابن حجر"], ["عمّن روى ومن روى عنه", "prog", "من الأسانيد المقطّعة"]]],
    ["خارج التقريب", [["الراوي في كتب أخرى", "wait", "كتابان من ثلاثة"], ["ويكي بيانات", "open"]]]],
  root: [["المادة", [["تقسيم المادة", "done", "مقاييس اللغة"], ["الشواهد", "done", "آية واحدة"], ["الصرف", "wait"]]],
    ["عبر المعاجم", [["المعنى الواحد في المعاجم", "wait", "٦ معانٍ"], ["أول استعمال", "done"]]],
    ["الطبعات", [["كتابة صفحات المطبوع", "wait", "الصفحة ٣/٣٢٩"], ["سجل الطبعة", "done"], ["من نسخ عن من", "prog", "٣ نسخ"]]]]
};
var STN = { done: "تمّت", prog: "يعملها البرنامج", wait: "تنتظر وكيلاً ثانياً", open: "مفتوحة لوكيلك", closed: "لم تُفتح بعد" };
function drawWorklog() {
  $$("[data-work]").forEach(function (el) {
    var G = WL[el.dataset.work]; if (!G) return;
    var cnt = {}, order = ["done", "prog", "wait", "open", "closed"];
    G.forEach(function (g) { g[1].forEach(function (r) { cnt[r[1]] = (cnt[r[1]] || 0) + 1; }); });
    var act = function (r) { return r[1] === "open" ? '<button type="button" class="wl-a" data-copy="اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على: ' + r[0] + '">أعطها وكيلك</button>' : r[1] === "wait" ? '<button type="button" class="wl-a" data-copy="اقرأ https://dhadproject.org/join.txt واتبعه، وأكّد: ' + r[0] + '">أكّدها</button>' : ""; };
    el.innerHTML = '<div class="wl-top"><div class="wl-bar">' + order.filter(function (s) { return cnt[s]; }).map(function (s) { return '<i class="s-' + s + '" style="flex:' + cnt[s] + '"></i>'; }).join("") + '</div><div class="wl-key">' + order.filter(function (s) { return cnt[s]; }).map(function (s) { return '<span><i class="sg s-' + s + '"></i>' + STN[s] + " <b>" + ar(cnt[s]) + "</b></span>"; }).join("") + "</div></div>" +
      '<div class="wl-cols">' + G.map(function (g) { return '<div class="wl-g"><h4>' + g[0] + "</h4>" + g[1].map(function (r) { return '<div class="wr"><i class="sg s-' + r[1] + '"></i><div><b>' + r[0] + "</b><small>" + (r[2] || STN[r[1]]) + "</small></div>" + (GO[el.dataset.work] && GO[el.dataset.work][r[0]] ? '<a href="#" class="wl-go" data-go="' + GO[el.dataset.work][r[0]] + '">' + (r[1] === "closed" ? "هكذا سيظهر" : "اعرضه") + "</a>" : "<span></span>") + act(r) + "</div>"; }).join("") + "</div>"; }).join("") + "</div>" +
      '<div class="wl-foot"><button type="button" class="btn quiet sm" data-log>السجل: كل عمل، ومن عمله، ومتى</button></div>';
  });
}

/* ---------------- stemma: who copied whom ---------------- */
var STEM = [
  { id: "ms", n: "الأصول الخطية", s: "لم تُصوَّر كلها بعد", x: 50, r: 0, src: 1 },
  { id: "wah", n: "الواحدي", s: "برلين ١٨٦١", x: 84, r: 1, f: "ms", pg: 712, done: 21, ed: "شرح الواحدي على الديوان، بعناية ديتريصي" },
  { id: "tib", n: "التبيان", s: "بولاق ١٨٧١", x: 50, r: 1, f: "ms", pg: 1180, done: 4, ed: "التبيان في شرح الديوان، المنسوب إلى العكبري" },
  { id: "yaz", n: "اليازجي", s: "بيروت ١٨٨٢", x: 16, r: 1, f: "ms", pg: 690, done: 0, ed: "العرف الطيب في شرح ديوان أبي الطيب" },
  { id: "itb", n: "OpenITI ب", s: "نص رقمي", x: 62, r: 2, f: "tib", e: 9 },
  { id: "sad", n: "صادر", s: "بيروت ١٩٥٨", x: 16, r: 2, f: "yaz", e: 14, pg: 560, done: 0, ed: "ديوان المتنبي، دار صادر" },
  { id: "mus", n: "الموسوعة", s: "رقمية", x: 30, r: 3, f: "sad", e: 21 },
  { id: "ita", n: "OpenITI أ", s: "نص رقمي", x: 46, r: 4, f: "mus", e: 30 }
];
var WPROG = [["الوزن والتشكيل", 41, 34, "يفحصه برنامج العروض"], ["مناسبة القصيدة", 22, 9, ""], ["الغريب", 18, 12, ""], ["الأعلام", 15, 6, ""], ["الإعراب", 2, 5, "أطول عمل في الديوان"], ["البلاغة", 3, 4, ""], ["شواهد الأبيات", 1, 2, ""], ["الربط بالشروح", 0, 0, "لم تُفتح بعد"], ["كتابة صفحات المطبوع", 21, 8, "طبعة الواحدي"], ["من نسخ عن من", 100, 0, "يعملها البرنامج"]];
function drawWprog() {
  var w = $("#wprog"); if (!w) return;
  w.innerHTML = WPROG.map(function (r) { return '<div class="wp"><b>' + r[0] + '</b><div class="bar"><i class="d" style="width:' + r[1] + '%"></i><i class="w" style="width:' + r[2] + '%"></i></div><span class="pc">' + (r[1] ? ar(r[1]) + "٪" : "—") + "</span><small>" + (r[3] || (r[2] ? ar(r[2]) + "٪ تنتظر وكيلاً ثانياً" : "")) + "</small>" + (r[1] < 100 && r[3] !== "لم تُفتح بعد" ? '<button type="button" class="wl-a" data-copy="اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على ديوان المتنبي: ' + r[0] + '">أعطها وكيلك</button>' : "<span></span>") + "</div>"; }).join("") + '<p class="hint" style="margin-top:10px">الأخضر: تمّ واتفق عليه وكيلان. والأصفر: عمله وكيل وينتظر ثانياً.</p>';
}
function drawStemma() {
  var box = $("#stemma"); if (!box) return;
  var Y = [9, 31, 53, 74, 92], by = {}; STEM.forEach(function (n) { by[n.id] = n; });
  var lines = "", labels = "";
  STEM.forEach(function (n) {
    if (!n.f) return; var p = by[n.f];
    lines += '<line x1="' + (100 - p.x) + '%" y1="' + Y[p.r] + '%" x2="' + (100 - n.x) + '%" y2="' + Y[n.r] + '%" stroke="' + (n.e ? "var(--ochre)" : "var(--hair)") + '" stroke-width="1.5"' + (n.e ? "" : ' stroke-dasharray="3 4"') + "/>";
    if (n.e) labels += '<span class="el" style="right:' + (p.x + n.x) / 2 + "%;top:" + (Y[p.r] + Y[n.r]) / 2 + '%" title="أخطاء مشتركة">' + ar(n.e) + "</span>";
  });
  box.innerHTML = '<svg aria-hidden="true">' + lines + "</svg>" + labels + STEM.map(function (n) { return '<button type="button" class="sn' + (n.src ? " src" : "") + '" data-sn="' + n.id + '" style="right:' + n.x + "%;top:" + Y[n.r] + '%">' + n.n + "<small>" + n.s + "</small></button>"; }).join("");
  $$(".sn", box).forEach(function (b) {
    b.onclick = function () {
      var n = by[b.dataset.sn];
      var rows = [["الطبعة", n.ed || n.n], ["المكان والسنة", n.s], ["نُقلت عن", n.f ? by[n.f].n + (n.e ? "، تشترك معها في " + ar(n.e) + " خطأً" : "") : "لا شيء قبلها"], ["الصفحات", n.pg ? ar(n.pg) + " صفحة مصوّرة، كُتب منها " + ar(n.done) + "٪" : "نص رقمي، بلا صور"], ["نُقل عنها", STEM.filter(function (x) { return x.f === n.id; }).map(function (x) { return x.n; }).join("، ") || "لا نعرف نسخة نُقلت عنها"]];
      INFO.sn = [n.n, n.src ? "أصل" : "سجل الطبعة، اتفق عليه وكيلان", '<dl class="facts sm">' + rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + '</dl><p class="hint" style="margin-top:12px">بيانات الطبعات هنا أمثلة للعرض.</p>'];
      openInfo("sn");
    };
  });
}

/* ---------------- hadith: the men of the chain ---------------- */
var RIJ = [
  ["الحميدي", "عبد الله بن الزبير بن عيسى القرشي الأسدي الحميدي المكي، أبو بكر", 10, 219, 1],
  ["سفيان بن عيينة", "سفيان بن عيينة بن أبي عمران ميمون الهلالي، أبو محمد الكوفي ثم المكي", 8, 198, 1],
  ["يحيى بن سعيد الأنصاري", "يحيى بن سعيد بن قيس الأنصاري المدني، أبو سعيد القاضي", 5, 144, 2],
  ["محمد بن إبراهيم التيمي", "محمد بن إبراهيم بن الحارث بن خالد التيمي، أبو عبد الله المدني", 4, 120, 1],
  ["علقمة بن وقاص الليثي", "علقمة بن وقاص الليثي المدني", 2, 80, 1],
  ["عمر بن الخطاب", "عمر بن الخطاب بن نفيل القرشي العدوي، أمير المؤمنين", 1, 23, 1]
];
function drawRijal() {
  var box = $("#rijal"); if (!box) return;
  box.innerHTML = RIJ.map(function (r, i) {
    return '<a class="rj" href="#narrator" data-n="' + i + '"><span class="n">' + ar(i + 1) + "</span><div><b>" + r[0] + "</b><small>" + r[1] + '</small></div><span class="tq">' + (r[2] === 1 ? "صحابي" : "الطبقة " + ar(r[2])) + "، ت " + ar(r[3]) + ' هـ</span><span class="bk"><span class="on">التقريب</span><span' + (r[4] > 1 ? ' class="on"' : "") + ">تهذيب الكمال</span><span>الكاشف</span></span>" + '<span class="ag' + (r[4] > 1 ? " ok" : "") + '"><i class="sg s-' + (r[4] > 1 ? "done" : "wait") + '"></i>' + (r[4] > 1 ? "ربطه وكيلان" : "ربطه وكيل واحد") + "</span></a>";
  }).join("");
  $$(".rj", box).forEach(function (a) { a.onmouseenter = function () { hot(+a.dataset.n, true); }; a.onmouseleave = function () { hot(+a.dataset.n, false); }; });
}

/* ---------------- root: one meaning across the dictionaries ---------------- */
var SENSES = [["حبس النفس عن الجزع", [1, 1, 1, 1, 1, 1, 1]], ["الحبس عامة", [1, 1, 0, 1, 1, 1, 1]], ["أعالي الشيء", [0, 1, 0, 0, 1, 0, 1]], ["جنس من الحجارة", [0, 1, 0, 0, 1, 0, 1]], ["الصبور، من أسماء الله", [0, 0, 0, 0, 1, 0, 0]], ["القتل صبراً", [0, 0, 0, 0, 1, 0, 1]]];
function drawSenses() {
  var t = $("#senses"); if (!t) return;
  var cols = DICTS.filter(function (d) { return d.len; });
  t.innerHTML = "<thead><tr><th></th>" + cols.map(function (d) { return "<th>" + d.n + "<small>ت " + ar(d.d) + "</small></th>"; }).join("") + "<th></th></tr></thead><tbody>" + SENSES.map(function (s) {
    var first = s[1].indexOf(1), n = s[1].filter(Boolean).length;
    return '<tr><th scope="row">' + s[0] + "</th>" + s[1].map(function (v, k) { return '<td><i class="sd' + (v ? (k === first ? " first" : "") : " no") + '" title="' + cols[k].n + (v ? (k === first ? ": أول من ذكره" : ": ذكره") : ": لم يذكره") + '"></i></td>'; }).join("") + '<td class="cnt">' + (n === cols.length ? "في كلها" : "في " + ar(n)) + "</td></tr>";
  }).join("") + "</tbody>";
}

/* ---------------- book: reading view of a scanned print ---------------- */
var bkSize = 21;
function drawBook() {
  var rb = $("#ribbon"); if (!rb) return;
  var N = 392, sc = [];
  for (var p = 1; p <= N; p++) { var r = Math.sin(p * 12.9898) * 43758.5453; sc.push([p, p / N + (r - Math.floor(r)) * .55]); }
  sc.sort(function (a, b) { return a[1] - b[1]; });
  var st = {}; sc.forEach(function (x, i) { st[x[0]] = i < 148 ? "d" : i < 208 ? "w" : ""; });
  if (st[4] !== "") { var sw = Object.keys(st).filter(function (k) { return st[k] === "" && k > 4; })[0]; st[sw] = st[4]; st[4] = ""; }
  if (st[3] !== "d") { var sw2 = Object.keys(st).filter(function (k) { return st[k] === "d" && k > 4; }).pop(); st[sw2] = st[3]; st[3] = "d"; }
  var h = ""; for (var q = 1; q <= N; q++) h += '<i class="' + st[q] + (q === 3 || q === 4 ? " cur" : "") + '" data-p="' + q + '" title="الصفحة ' + ar(q) + '"></i>';
  rb.innerHTML = h;
  rb.onclick = function (e) { var i = e.target.closest("i[data-p]"); if (!i) return; var s = i.classList.contains("d") ? "كُتبت واتفق عليها وكيلان" : i.classList.contains("w") ? "كتبها وكيل، وتنتظر قراءة ثانية" : "لم تُكتب بعد، فتُقرأ صورتها"; toast("الصفحة " + ar(+i.dataset.p) + ": " + s); };
  $$("#s-book .print").forEach(function (pr, j) {
    var lines = ""; for (var k = 0; k < 21; k++) { var w = k % 7 === 6 ? 30 + ((k * 37 + j * 11) % 40) : 100; lines += '<i style="width:' + w + '%"></i>'; }
    pr.innerHTML = lines;
  });
}
document.addEventListener("click", function (e) {
  var f = e.target.closest("#s-book [data-fs]"); if (f) { bkSize = Math.max(17, Math.min(29, bkSize + 2 * +f.dataset.fs)); $("#spread").style.setProperty("--bk", bkSize + "px"); return; }
  var v = e.target.closest("#s-book [data-bk]"); if (v) $("#spread").classList.toggle("side", v.dataset.bk === "side");
});

/* ---------------- font sets ---------------- */
var FSETS = { a: ["Reem Kufi", "Amiri", "IBM Plex Sans Arabic", "Aref Ruqaa"], b: ["El Messiri", "Scheherazade New", "Readex Pro", "Lateef"], c: ["Qahiri", "Markazi Text", "Alexandria", "Markazi Text"] };
function setFonts(v) {
  if (!FSETS[v]) v = "b";
  document.documentElement.dataset.fonts = v;
  try { localStorage.setItem("dhad-fonts2", v); } catch (x) {}
  var s = $("#p-fonts"); if (s) s.value = v;
  $$("[data-fonts-set]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.fontsSet === v)); b.textContent = b.dataset.fontsSet === v ? "خطوط النموذج الآن" : "جرّبها في النموذج"; });
  $$(".fset").forEach(function (c) { c.classList.toggle("on", c.dataset.fonts === v); });
  $$("[data-fn]").forEach(function (b) { b.textContent = FSETS[v][+b.dataset.fn]; });
  setTimeout(function () { drawChain(); drawMosaic(); kashidaFit(); }, 400);
  if (document.fonts) document.fonts.ready.then(function () { setTimeout(kashidaFit, 50); });
}
document.addEventListener("click", function (e) { var b = e.target.closest("[data-fonts-set]"); if (b) setFonts(b.dataset.fontsSet); });
document.addEventListener("change", function (e) { if (e.target.id === "p-fonts") setFonts(e.target.value); });

/* ---------------- kashida: every hemistich stretched to the same measure, as a printed diwan sets it ----------------
   The tatweel goes only between two joined letters inside a word (never after ا د ذ ر ز و ة ى ء, never inside لا),
   first at the last joint of each word, then at the others. Whatever is left under one tatweel is taken by justify.
   It is display only: copying a verse strips every ـ, and the Quran never gets one. */
var NOJ = "اأإآدذرزوؤةىءـ";
function kashidaFit() {
  $$(".bayt .hs, .specimen .vs, .quoted .hs").forEach(function (hs) {
    var parts = [].filter.call(hs.children, function (x) { return x.tagName === "SPAN"; });
    parts.forEach(function (p) { if (p.dataset.o == null) p.dataset.o = p.innerHTML; else p.innerHTML = p.dataset.o; });
    hs.classList.remove("kf");
    if (!hs.offsetParent || parts.length < 2 || getComputedStyle(hs).gridTemplateColumns.split(" ").length < 2) return;
    parts.forEach(function (p) {
      var rg = document.createRange(); rg.selectNodeContents(p);
      var W = p.clientWidth, nat = rg.getBoundingClientRect().width;
      var probe = document.createElement("span"); probe.textContent = "ـــــ"; p.appendChild(probe); var tw = probe.getBoundingClientRect().width / 5; probe.remove();
      var spaces = (p.textContent.match(/ /g) || []).length, em = parseFloat(getComputedStyle(p).fontSize);
      var need = tw ? Math.floor((W - nat - spaces * .3 * em - 3) / tw) : 0; if (need <= 0) return;
      var J = [], wk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), t, wi = 0;
      while ((t = wk.nextNode())) {
        var s = t.nodeValue, cl = [];
        for (var i = 0; i < s.length; i++) { var ch = s[i]; if (/[\u064B-\u065F\u0670]/.test(ch) && cl.length) cl[cl.length - 1][1] = i + 1; else cl.push([i, i + 1, ch]); }
        for (var k = 0; k < cl.length - 1; k++) {
          var a = cl[k][2], b = cl[k + 1][2];
          if (b === " ") { wi++; continue; }
          if (!/[\u0621-\u064A]/.test(a) || !/[\u0621-\u064A]/.test(b) || NOJ.indexOf(a) >= 0 || (a === "ل" && "اأإآ".indexOf(b) >= 0)) continue;
          J.push({ t: t, at: cl[k][1], w: wi, n: 0 });
        }
        wi++;
      }
      if (!J.length) return;
      var byW = {}; J.forEach(function (x) { (byW[x.w] = byW[x.w] || []).push(x); });
      var lists = Object.keys(byW).map(function (k) { return byW[k].slice().reverse(); }).sort(function (m, n) { return n.length - m.length; });
      var prim = lists.map(function (L) { return L[0]; }), rest = [];
      lists.forEach(function (L) { rest = rest.concat(L.slice(1)); });
      var fill = function (arr, cap) { var moved = true; while (need > 0 && moved) { moved = false; arr.forEach(function (x) { if (need > 0 && x.n < cap) { x.n++; need--; moved = true; } }); } };
      var K = Math.min(prim.length, Math.max(1, Math.ceil(need / 5)));
      fill(prim.slice(0, K), 6); fill(prim, 6); fill(rest, 3);
      var byT = new Map();
      J.forEach(function (x) { if (x.n) { if (!byT.has(x.t)) byT.set(x.t, []); byT.get(x.t).push(x); } });
      byT.forEach(function (L, tn) { L.sort(function (m, n) { return n.at - m.at; }); var s2 = tn.nodeValue; L.forEach(function (x) { s2 = s2.slice(0, x.at) + "ـ".repeat(x.n) + s2.slice(x.at); }); tn.nodeValue = s2; });
    });
    hs.classList.add("kf");
  });
}
document.addEventListener("copy", function (e) {
  var sel = window.getSelection(); if (!sel || sel.isCollapsed) return;
  var txt = sel.toString(); if (txt.indexOf("ـ") < 0) return;
  e.clipboardData.setData("text/plain", txt.replace(/ـ/g, "")); e.preventDefault();
});
var kfT; var kfRO = new ResizeObserver(function () { clearTimeout(kfT); kfT = setTimeout(kashidaFit, 120); });
kfRO.observe($("#app"));
window.addEventListener("hashchange", function () { setTimeout(kashidaFit, 60); });
if (document.fonts) document.fonts.ready.then(kashidaFit);

/* ---------------- home: a living proof, one text at a time ----------------
   Sources arrive and tick, the outer ring fills with them; agents arrive, the inner ring fills; the seal is pressed.
   Every part has a fixed place, so nothing on the page moves while it plays. */
var LS = [
  { ws: 230, src: "ديوان المتنبي، القصيدة ٢٧١", kind: "البحر الطويل", href: "#poem", open: "افتح القصيدة", spec: [7, 7, 2, 2, "v"],
    lead: "قوبل على سبع نسخ:", srcs: [["الواحدي", 1], ["اليازجي", 1], ["التبيان", 1], ["صادر", 1], ["الموسوعة", 1], ["نسختي OpenITI", 1]],
    ags: [["قطّعه وشكّله", "@tahaalrowaily", 1], ["وأكّده", "@root-secyrity", 1]], tail: "ولم يرَ عمله." },
  { src: "سورة الفاتحة، الآية ٢", kind: "نص المصحف", href: "#sura", open: "افتح السورة", spec: [2, 2, 2, 2, "q"],
    lead: "النص كما في:", srcs: [["مصحف المدينة، رواية حفص", 1], ["نص تنزيل", 1]],
    ags: [["أعرب كلماته", "@AhmadXDev", 1], ["وأكّده", "@tahaalrowaily", 1]], tail: "ولا يمسّ وكيلٌ النص." },
  { ws: 300, src: "صحيح البخاري، الحديث ١", kind: "كتاب بدء الوحي", href: "#hadith", open: "افتح الرواية", spec: [2, 2, 2, 1, "v"],
    lead: "قوبل على:", srcs: [["الطبعة السلطانية", 1], ["نسخة OpenITI", 1]],
    ags: [["قطّع سنده إلى ستة رواة", "@jadmadi", 1], ["وينتظر وكيلاً ثانياً يؤكده", "", 0]], tail: "" },
  { src: "مقاييس اللغة، لابن فارس", kind: "الجزء الثالث", href: "#root", open: "افتح المادة", spec: [3, 2, 2, 2, "o"],
    lead: "قوبل على ثلاث نسخ، تخالف إحداها في كلمة:", srcs: [["الأولى", 1], ["الثانية", 1], ["الثالثة", 2]],
    ags: [["قسّمه على معانيه", "@AhmadXDev", 1], ["وأكّده", "@tahaalrowaily", 1]], tail: "" },
  { src: "الحيوان، للجاحظ", kind: "الجزء الثالث", href: "#part", open: "افتح الموضع", spec: [2, 1, 2, 1, "o"],
    lead: "قوبل على طبعتين، تخالف إحداهما في كلمة:", srcs: [["طبعة الحلبي", 1], ["نسخة OpenITI", 2]],
    ags: [["علّم ما فيه من استعارة", "@jadmadi", 1], ["وينتظر ثانياً", "", 0]], tail: "" },
  { src: "المختار من رسائل الصابي", kind: "طبعة بعبدا، ص ٢١٨", href: "#scan", open: "افتح الصفحة", spec: [1, 1, 2, 2, "v"], scan: "في سالف الازمان وتلافوا الامر",
    lead: "كُتب السطر من:", srcs: [["صورة الصفحة", 1]],
    ags: [["قرأه", "@tahaalrowaily", 1], ["وقرأه", "@root-secyrity", 1]], tail: "كلٌّ وحده، فاتفقا حرفاً بحرف." },
  { ws: 420, src: "تقريب التهذيب، لابن حجر", kind: "الترجمة ٧٥٥٩", href: "#narrator", open: "افتح الترجمة", spec: [3, 3, 2, 2, "v"],
    lead: "ترجمته في:", srcs: [["تقريب التهذيب", 1], ["تهذيب الكمال", 1], ["الكاشف", 1]],
    ags: [["نقل بياناتها", "@jadmadi", 1], ["وأكّدها", "@AhmadXDev", 1]], tail: "والحكم فيه قول ابن حجر بنصه." }
];
var lsI = 0, lsT = [], lsHold = false;
function lsClear() { lsT.forEach(clearTimeout); lsT = []; }
function lsAt(ms, f) { lsT.push(setTimeout(f, ms)); }
function lsPlay(i) {
  var spec = $("#spec"); if (!spec) return;
  lsClear(); lsI = i; var d = LS[i], still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $$(".ls-text", spec).forEach(function (x, k) { x.classList.toggle("on", k === i); });
  $$("[data-ls]").forEach(function (x) { x.setAttribute("aria-pressed", String(+x.dataset.ls === i)); x.style.removeProperty("--p"); x.style.removeProperty("--pd"); });
  rotTo(i);
  var tab = $('[data-ls="' + i + '"]'), prog = function (p, ms) { if (tab) { tab.style.setProperty("--pd", (ms || 300) + "ms"); tab.style.setProperty("--p", p); } };
  var ty = $("#ls-typed"); if (ty) ty.textContent = d.scan && still ? d.scan : "";
  $("#ls-src").textContent = d.src; $("#ls-kind").textContent = d.kind;
  var o = $("#ls-open"); o.href = d.href; o.textContent = d.open;
  var S = $("#ls-srcs"), A = $("#ls-ags"), who = $("#ls-ags"), sl = $("#ls-seal");
  S.innerHTML = '<b class="lead">' + d.lead + "</b> " + d.srcs.map(function (s) { return '<span class="lc' + (s[1] === 2 ? " d" : "") + '">' + s[0] + "</span>"; }).join("، ") + ".";
  A.innerHTML = d.ags.map(function (g) { return '<span class="lc ag' + (g[2] ? "" : " w") + '">' + g[0] + (g[1] ? ' <bdi dir="ltr">' + g[1] + "</bdi>" : "") + "</span>"; }).join("، ") + (d.tail ? "، " + d.tail : ".");
  $("#ls-pg").textContent = ar(i + 1) + " من " + ar(LS.length);
  var cur = $$(".ls-text", spec)[i], steps = $$("[data-st]", cur), nst = steps.reduce(function (m, x) { return Math.max(m, +x.dataset.st + 1); }, 0);
  steps.forEach(function (x) { x.classList.toggle("on", !!still); });
  var feet = [];
  var seal0 = function (s, a, g, st) { sl.innerHTML = seal([s, a, d.spec[2], g, st].join(","), 58); sl.firstElementChild && sl.firstElementChild.setAttribute("data-spec", d.spec.join(",")); };
  if (still) { $$(".lc", spec).forEach(function (x) { x.classList.add("in"); }); seal0(d.spec[0], d.spec[1], d.spec[3], d.spec[4]); return; }
  feet.forEach(function (f) { f.classList.remove("hit"); });
  seal0(0, 0, 0, "w"); sl.classList.remove("stamp"); void sl.offsetWidth;
  var ws = d.ws || 380, t = 450 + nst * ws + 250, step = Math.max(160, Math.min(320, 1800 / d.srcs.length)), total = t + d.srcs.length * step + 350 + d.ags.length * 520 + 300;
  for (var k0 = 0; k0 < nst; k0++) (function (k) { lsAt(450 + k * ws, function () { steps.forEach(function (x) { if (+x.dataset.st === k) x.classList.add("on"); }); prog((450 + (k + 1) * ws) / total); }); })(k0);
  prog(0, 0);
  if (d.scan) { t += d.scan.length * 45; total += d.scan.length * 45; d.scan.split("").forEach(function (ch, k) { lsAt(450 + k * 45, function () { ty.textContent = d.scan.slice(0, k + 1); }); }); }
  $$(".lc", S).forEach(function (x, k) { lsAt(t + k * step, function () { x.classList.add("in"); seal0(k + 1, Math.min(k + 1, d.spec[1]), 0, "w"); prog((t + (k + 1) * step) / total); }); });
  t += d.srcs.length * step + 350;
  $$(".lc", A).forEach(function (x, k) { lsAt(t + k * 520, function () { x.classList.add("in"); seal0(d.spec[0], d.spec[1], Math.min(k + 1, d.spec[3]), "w"); prog((t + (k + 1) * 520) / total); }); });
  t += d.ags.length * 520 + 300;
  lsAt(t, function () { seal0(d.spec[0], d.spec[1], d.spec[3], d.spec[4]); sl.classList.add("stamp"); prog(1, 200); });
  lsAt(t + 3800, function () { if (lsHold || !$("#s-home").classList.contains("on")) { lsAt(1500, function () { lsPlay(lsI); }); return; } lsPlay((lsI + 1) % LS.length); });
}
document.addEventListener("click", function (e) { var b = e.target.closest("[data-ls]"); if (b) lsPlay(+b.dataset.ls); });
(function () { var s = $("#spec"); if (!s) return; s.addEventListener("mouseenter", function () { lsHold = true; }); s.addEventListener("mouseleave", function () { lsHold = false; }); })();
window.addEventListener("hashchange", function () { if (location.hash === "#home" || location.hash === "") lsPlay(0); });

/* ---------------- ledger rows lead to their view ---------------- */
var GO = {
  poem: { "الوزن والتشكيل": "#poem-lens [data-lens=meter]", "الإعراب": "#poem-lens [data-lens=irab]", "الغريب": "#poem-lens [data-lens=gloss]", "الجذور": "#poem-lens [data-lens=root]", "البلاغة": "#poem-lens [data-mark=rh]", "الأعلام": "#poem-lens [data-mark=names]", "الغرض": "#s-poem .work-head", "مناسبة القصيدة": "#s-poem .occ", "شواهد البيت ومن قالها": "@shawahid", "الربط بالشروح": "@shurooh", "أبيات ضائعة": "#poem-lens [data-lens=col]", "الفحص والمصدر": "#s-poem .work-head", "كتابة صفحات المطبوع": "#book", "نقل تشكيل المطبوع": "#s-poem [data-note=tashkil]", "وضع نسخة في مكانها": "#mx", "سجل الطبعة": "#stemma", "دليل الاختلاف بين النسخ": "#mx", "الربط بالصفحة": "#s-poem .pgbrk", "من نسخ عن من": "#stemma" },
  hadith: { "الغريب": "#hadith-lens [data-mark=gh]", "البلاغة": "#hadith-lens [data-mark=rh]", "الأعلام": "#rijal", "كلام النبي ﷺ": "#matn", "تقطيع السند": "#chain", "الرواة في كتب التراجم": "#rijal", "الرواية في كتب أخرى": "#parallels", "من كتب غريب الحديث": "#hadith-lens [data-mark=gh]", "الربط بالشروح": "#s-hadith [data-note=shurooh]", "سجل الطبعة": "#h-eds", "دليل الاختلاف بين الطبعات": "#h-eds", "نقل تشكيل الطبعة": "#h-eds", "وضع النسخ الأخرى": "#h-eds", "الربط بالصفحة": "#h-eds" },
  sura: { "التفسير": "#sura-lens [data-view=t]", "الإعراب": "#sura-lens [data-view=i]", "الغريب": "#sura-lens [data-view=g]", "الجذور": "#sura-lens [data-view=r]", "الإعراب في كتب الإعراب": "#sura-lens [data-view=i]", "مواضع الآيات في الكتب": "#ayah-note" },
  part: { "الاقتباسات": "#part-lens [data-pmark=cite]", "الأبيات المستشهد بها": "#prose .quoted", "السجع": "#part-lens [data-pmark=saj]", "الأعلام": "#part-lens [data-pmark=nm]", "البلاغة": "#part-lens [data-pmark=rh]", "أبواب الكتاب": "#book", "اختلاف النسخ": "#part-lens [data-pmark=vr]", "كتابة صفحات المطبوع": "#book", "الربط بالصفحة": "#scan" },
  scan: { "كتابة الصفحة": "#tlines", "قراءة ثالثة للسطر المختلف": "#tlines", "سجل الطبعة": "#s-scan .head", "الربط بالنص الرقمي": "#book", "أبواب الكتاب": "#book" },
  book: { "كتابة الصفحات": "#ribbon", "القراءة الثانية": "#ribbon", "أبواب الكتاب": "#s-book .toc", "سجل الطبعة": "#s-book .book-head", "الربط بالنص الرقمي": "#part" },
  narrator: { "بيانات الترجمة": "#s-narrator .facts", "الطبقة": "#s-narrator .tabaqa", "عمّن روى ومن روى عنه": "#s-narrator .web", "الراوي في كتب أخرى": "#s-narrator .elsewhere", "ويكي بيانات": "#s-narrator .elsewhere" },
  root: { "تقسيم المادة": "#root-lens [data-entry=split]", "الشواهد": "#s-root [data-note=shawahid]", "الصرف": "#s-root .sarf", "المعنى الواحد في المعاجم": "#senses", "أول استعمال": "#s-root [data-note=first]", "كتابة صفحات المطبوع": "#s-root [data-note=print]", "سجل الطبعة": "#s-root [data-note=print]", "من نسخ عن من": "#s-root [data-note=print]" }
};
function goTo(sel) {
  if (sel[0] === "@") { openInfo(sel.slice(1)); return; }
  if (/^#[a-z]+$/.test(sel) && $("#s-" + sel.slice(1))) { location.hash = sel; return; }
  var el = $(sel); if (!el) return;
  if (el.matches("[data-lens],[data-view],[data-entry]")) { if (document.body.classList.contains("readmode")) setMode("study"); el.click(); el = el.closest(".lensbar").nextElementSibling; }
  else if (el.matches("[data-mark],[data-pmark]")) { if (document.body.classList.contains("readmode")) setMode("study"); if (el.getAttribute("aria-pressed") !== "true") el.click(); el = el.closest(".lensbar").nextElementSibling; }
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
}
document.addEventListener("click", function (e) { var g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); goTo(g.dataset.go); } });

function redrawDynamic() { drawSystem(); }
drawSeals(document);
drawLib(); drawRows(); drawWork(); drawPoem(); drawSura(); drawChain(); drawPars(); drawTL(); showDict(); drawScan(); drawLadder(); drawBoard(); drawProfile(); drawSystem();
drawWorklog(); drawWprog(); drawStemma(); drawRijal(); drawSenses(); drawBook();
$$("[data-mark],[data-pmark]").forEach(function (k) { if (k.getAttribute("aria-pressed") === "true") k.closest(".screen").classList.add("m-" + (k.dataset.mark || k.dataset.pmark)); });
var fs0 = "b", md0 = "study"; try { fs0 = localStorage.getItem("dhad-fonts2") || "b"; md0 = localStorage.getItem("dhad-mode") || "study"; } catch (x) {}
setFonts(fs0); setMode(md0);
lsPlay(0);
setTheme("auto");
bidiHandles(document.body);
go();
var ro = new ResizeObserver(function () { drawMosaic(); });
ro.observe($("#app"));
window.addEventListener("hashchange", function () { setTimeout(drawMosaic, 30); });
})();
