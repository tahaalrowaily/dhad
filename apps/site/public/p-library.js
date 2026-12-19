/* ضاد — the library (docs/redesign, screen s-library).
   The shelves are the type chips, the ages the century map (and its eras), the works a table, a few per age or shelf
   until something is chosen. URL: ?q= search, k= shelf, e= era, c= century, g= a print's section (prints and books),
   sort= time|name|size|src|done, v= shelf|cards (how the first view groups), s= works with 1..4 sources. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, fmt = D.fmt, ar = D.ar, fold0 = D.fold;
  function digits(s) { return D.ar(s); }
  // Counted nouns: 1 and 2 have their own forms, 3 to 10 the plural, 11 up the singular (100, 200… without tanwin).
  function count(n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? fmt(n) + " " + f[2] : fmt(n) + " " + (n >= 100 && n % 100 < 3 ? f[3].replace(/اً$|ً$/, "") : f[3]); }
  var UNITS = { poem: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], narration: ["رواية واحدة", "روايتان", "روايات", "رواية"], part: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"], entry: ["مادة واحدة", "مادتان", "مواد", "مادة"],
    proverb: ["مثل واحد", "مثلان", "أمثال", "مثلاً"], narrator: ["ترجمة واحدة", "ترجمتان", "تراجم", "ترجمة"], page: ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"], sura: ["سورة واحدة", "سورتان", "سور", "سورة"],
    work: ["عمل واحد", "عملان", "أعمال", "عملاً"] };
  var SRC = ["مصدر واحد", "مصدران", "مصادر", "مصدراً"];
  // The shelves, each with its colour on the century map.
  var KINDS = [{ id: "", label: "الكل" }, { id: "diwan", label: "الدواوين", one: "ديوان", col: "var(--rubric)" }, { id: "quran", label: "القرآن الكريم", one: "القرآن الكريم", col: "var(--lapis)" },
    { id: "hadith", label: "الحديث", one: "حديث", col: "var(--verd)" }, { id: "book", label: "الكتب", one: "كتاب", col: "var(--lapis)" }, { id: "dictionary", label: "المعاجم", one: "معجم", col: "var(--ochre)" },
    { id: "proverbs", label: "الأمثال", one: "أمثال", col: "var(--ink-2)" }, { id: "narrators", label: "الرواة", one: "رواة", col: "var(--ink-2)" }, { id: "scan", label: "المطبوعات المصوّرة", one: "مطبوع مصوّر", col: "var(--ink-3)" }];
  var KIND = {}; KINDS.forEach(function (k) { KIND[k.id] = k; });
  var MAPK = ["diwan", "book", "hadith", "dictionary", "scan", "other"], MAPC = { diwan: "var(--rubric)", book: "var(--lapis)", hadith: "var(--verd)", dictionary: "var(--ochre)", scan: "var(--ink-3)", other: "var(--ink-2)" };
  var MAPN = { diwan: "الدواوين", book: "الكتب", hadith: "الحديث", dictionary: "المعاجم", scan: "المطبوعات", other: "الرواة والأمثال" };
  // The ages of Arabic letters by the author's death (AH). OpenITI writes «0001» for a poet of the Jahiliyya.
  var ERAS = [{ id: "j", label: "الجاهلية وصدر الإسلام", to: 40, span: "إلى ٤٠ هـ" }, { id: "u", label: "العصر الأموي", to: 132, span: "٤١ إلى ١٣٢ هـ" },
    { id: "a1", label: "العصر العباسي الأول", to: 334, span: "١٣٢ إلى ٣٣٤ هـ" }, { id: "a2", label: "العصر العباسي الثاني", to: 656, span: "٣٣٤ إلى ٦٥٦ هـ" },
    { id: "m", label: "المماليك والعثمانيون", to: 1213, span: "٦٥٦ إلى ١٢١٣ هـ" }, { id: "n", label: "عصر النهضة", to: 99999, span: "بعد ١٢١٣ هـ" }];
  var ERA = {}; ERAS.forEach(function (e) { ERA[e.id] = e; });
  // The scanned prints' shelves (tools/scan-genre.ts). A print also shows, as a printed copy, under the text
  // library's shelf of its kind: poetry under the diwans, tafsir under the Quran, and so on.
  var GENRES = [{ id: "poetry", label: "الشعر والدواوين", shelf: "diwan" }, { id: "quran", label: "التفسير وعلوم القرآن", shelf: "quran" }, { id: "hadith", label: "الحديث وعلومه", shelf: "hadith" },
    { id: "fiqh", label: "الفقه وأصوله" }, { id: "creed", label: "العقيدة والتصوف" }, { id: "language", label: "اللغة والنحو والبلاغة", shelf: "book" }, { id: "dictionary", label: "المعاجم", shelf: "dictionary" },
    { id: "history", label: "التاريخ", shelf: "book" }, { id: "biography", label: "السيرة والتراجم", shelf: "book" }, { id: "travel", label: "الرحلات والجغرافيا", shelf: "book" }, { id: "adab", label: "الأدب والقصص", shelf: "book" }, { id: "encyclopedia", label: "الموسوعات والمقالات", shelf: "book" },
    { id: "philosophy", label: "الفلسفة والمنطق" }, { id: "society", label: "التربية والمجتمع والاقتصاد" }, { id: "law", label: "القانون والإدارة" }, { id: "medicine", label: "الطب والصيدلة" }, { id: "math", label: "الرياضيات والفلك" }, { id: "science", label: "العلوم والزراعة" }, { id: "periodical", label: "المجلات" }, { id: "other", label: "أخرى" }];
  function shelfOf(g) { for (var i = 0; i < GENRES.length; i++) if (GENRES[i].id === g) return GENRES[i].shelf || ""; return ""; }
  var SORTS = [{ id: "time", label: "بالزمن" }, { id: "name", label: "بالاسم" }, { id: "size", label: "بالحجم" }, { id: "src", label: "الأحوج إلى مصدر" }, { id: "done", label: "بالتقدم", only: "diwan" }];
  function bucket(w) { return w.src ? Math.min(4, w.src) : 0; }
  function eraOf(w) { if (w.kind === "quran") return "q"; if (w.died == null) return null; for (var i = 0; i < ERAS.length; i++) if (w.died <= ERAS[i].to) return ERAS[i].id; return null; }
  function centOf(w) { return w.died == null || w.kind === "quran" ? 0 : Math.min(14, Math.max(1, Math.ceil(w.died / 100))); }
  function died(w) { return w.kind === "quran" ? "" : w.died == null ? (w.printed ? "طُبع " + digits(w.printed) + " م" : "") : w.died <= 1 ? "جاهلي" : "ت " + digits(w.died) + " هـ"; }
  // Search ignores vowel marks, hamza seats, ta marbuta and alif maqsura, and «ال».
  function fold(s) { return fold0(s).toLowerCase(); }
  function words(q) { return fold(q).split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^(وال|بال|فال|ال)/, "") || w; }); }

  var works = [], poems = {}, scansBy = {}, state = {}, shown = 150, STEP = 150;
  var qs = new URLSearchParams(location.search);
  state.q = qs.get("q") || ""; state.k = qs.get("k") || ""; state.e = qs.get("e") || ""; state.c = +qs.get("c") || 0; state.g = qs.get("g") || "";
  state.sort = qs.get("sort") || "time"; state.view = qs.get("v") === "cards" ? "cards" : "shelf"; state.s = +qs.get("s") || 0;
  if (ERA[state.e] == null) state.e = ""; if (state.c < 0 || state.c > 14) state.c = 0;
  var input = $("#q"); input.value = state.q;

  function save() {
    var p = new URLSearchParams();
    if (state.q) p.set("q", state.q); if (state.k) p.set("k", state.k); if (state.e) p.set("e", state.e); if (state.c) p.set("c", state.c);
    if (state.g && (state.k === "scan" || state.k === "book")) p.set("g", state.g); if (state.sort !== "time") p.set("sort", state.sort);
    if (state.view !== "shelf") p.set("v", state.view); if (state.s) p.set("s", state.s);
    try { history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "")); } catch (e) {}
  }
  function matches(w, ws) { if (!ws.length) return true; var hay = fold(w.title + " " + w.author + (w.catalog_title ? " " + w.catalog_title : "")); return ws.every(function (x) { return hay.indexOf(x) >= 0; }); }
  function mark(s, ws) {
    var t = esc(s); if (!ws.length) return t;
    // Highlight on the folded text, mapped back letter by letter.
    var f = fold(s); if (f.length !== s.length) return t; var on = new Array(s.length).fill(false);
    ws.forEach(function (x) { var i = f.indexOf(x); while (i >= 0) { for (var k = i; k < i + x.length; k++) on[k] = true; i = f.indexOf(x, i + 1); } });
    var out = "", open = false; for (var i = 0; i < s.length; i++) { if (on[i] && !open) { out += "<mark>"; open = true; } if (!on[i] && open) { out += "</mark>"; open = false; } out += esc(s[i]); } return out + (open ? "</mark>" : "");
  }
  function inShelf(w, k) { return (k ? w.kind === k : true) && (!state.s || bucket(w) === state.s) && ((k !== "scan" && k !== "book") || !state.g || w.genre === state.g); }
  function inTime(w) { return (!state.e || eraOf(w) === state.e) && (!state.c || centOf(w) === state.c); }
  function pct(w) { var p = poems[w.id]; return p && p.poems ? p.done / p.poems : -1; }
  function specOf(w) { if (w.kind === "quran") return "0,0,0,0,q"; var n = w.src || 0, p = poems[w.id], g = p ? (p.done ? 2 : p.started ? 1 : 0) : 0; return n + "," + n + "," + (p ? 2 : 0) + "," + g + "," + (n === 1 ? "r" : g === 2 ? "v" : "w"); }

  /* ---------------- a row of the table ---------------- */
  function row(w, ws) {
    var k = KIND[w.kind] || {};
    var size = (w.volumes > 1 ? (w.volumes === 2 ? "مجلدان، " : fmt(w.volumes) + (w.volumes <= 10 ? " مجلدات، " : " مجلداً، ")) : "") + count(w.size, UNITS[w.unit] || UNITS.work) + (w.lines ? "، " + fmt(w.lines) + " بيتاً" : w.words ? "، " + fmt(Math.round(w.words / 1000)) + " ألف كلمة" : "");
    var who = [w.author ? mark(w.author, ws) : "", died(w) ? "<span>" + died(w) + "</span>" : ""].filter(Boolean).join("، ");
    var notes = [];
    if (w.src) notes.push(w.src === 1 ? '<span class="one">له مصدر واحد، ينتظر من يجد له ثانياً</span>' : count(w.src, SRC) + (w.src === 2 ? " وجدناهما له" : " وجدناها له"));
    // A work the library holds as text that has a scanned print (tools/scan-works.ts); a diwan counts its poet's prints.
    var np = Math.max(w.prints || 0, w.kind === "diwan" ? scansBy[w.author] || 0 : 0);
    if (np) notes.push("وله " + (np === 1 ? "مطبوع مصوّر" : np === 2 ? "مطبوعان مصوّران" : fmt(np) + (np <= 10 ? " مطبوعات مصوّرة" : " مطبوعاً مصوّراً")) + " في المكتبة");
    var prog = "", p = poems[w.id];
    if (w.kind === "diwan" && p) {
      var d = p.done || 0, pc = p.poems ? Math.round(100 * d / p.poems) : 0;
      prog = '<div class="bar" role="img" aria-label="تمّ ' + fmt(d) + " من " + fmt(p.poems) + '"><i class="d" style="width:' + pc + '%"></i></div><small>' + (d ? (pc === 100 ? "اكتمل" : "تمّت " + fmt(d) + " من " + fmt(p.poems)) : p.started ? "بدأ العمل عليه" : "لم يبدأ") + "</small>";
    }
    return '<tr data-href="' + esc(w.href) + '"><td class="s">' + D.seal(specOf(w), 40) + '</td><td><div class="ti"><a href="' + esc(w.href) + '">' + mark(w.title, ws) + "</a></div>" +
      (who ? '<div class="au">' + who + "</div>" : "") + (notes.length ? '<div class="nt">' + notes.join("، ") + "</div>" : "") + "</td>" +
      '<td class="hide-s">' + (k.one ? '<span class="tag"><span class="dot" style="color:' + (k.col || "var(--ink-3)") + '"></span>' + esc(k.one) + "</span>" : "") + '</td><td class="c-num hide-s">' + size + '</td><td class="mini hide-s">' + prog + "</td></tr>";
  }
  function rows(list, ws) { return list.map(function (w) { return row(w, ws); }).join(""); }
  function grp(title, n, btn) { return '<tr class="grp"><td colspan="5"><div><h3>' + title + "</h3>" + (n != null ? '<span class="meta">' + fmt(n) + "</span>" : "") + (btn || "") + "</div></td></tr>"; }

  /* ---------------- drawing ---------------- */
  function render() {
    save();
    var ws = words(state.q);
    var found = works.filter(function (w) { return matches(w, ws); });
    // Each shelf counts what the time and the search leave; each age counts what the shelf and the search leave.
    var kc = { "": 0 }, ec = {}, cc = {};
    found.forEach(function (w) {
      if (inTime(w)) { kc[w.kind] = (kc[w.kind] || 0) + 1; if (inShelf(w, "")) kc[""]++; }
      if (inShelf(w, state.k)) {
        var e = eraOf(w), c = centOf(w); if (e) ec[e] = (ec[e] || 0) + 1;
        if (c) { var t = MAPC[w.kind] ? w.kind : "other"; cc[c] = cc[c] || {}; cc[c][t] = (cc[c][t] || 0) + 1; }
      }
    });
    // shelves
    var chips = $("#typechips");
    chips.innerHTML = KINDS.map(function (t) {
      var n = kc[t.id] || 0;
      return '<button type="button" class="chip" data-v="' + t.id + '" aria-pressed="' + (state.k === t.id) + '"' + (t.id && !n && state.k !== t.id ? " disabled" : "") + ">" + esc(t.label) + " <b>" + (t.id === "quran" ? "١١٤" : fmt(n)) + "</b></button>";
    }).join("");
    // the century map: each century's works stacked by shelf
    var max = 1; for (var c = 1; c <= 14; c++) { var s = 0; for (var t in cc[c] || {}) s += cc[c][t]; if (s > max) max = s; }
    var used = {};
    $("#cgrid").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(function (c) {
      var m = cc[c] || {}, s = 0; MAPK.forEach(function (t) { s += m[t] || 0; if (m[t]) used[t] = 1; });
      var on = state.c ? state.c === c : state.e ? eraHas(state.e, c) : true;
      return '<button type="button" data-c="' + c + '" aria-pressed="' + on + '" title="القرن ' + ar(c) + " الهجري: " + count(s, UNITS.work) + '" aria-label="القرن ' + ar(c) + " الهجري: " + count(s, UNITS.work) + '">' +
        MAPK.map(function (t) { return m[t] ? '<i style="height:' + (m[t] / max * 100).toFixed(2) + "%;background:" + MAPC[t] + '"></i>' : ""; }).join("") + "</button>";
    }).join("");
    $("#caxis").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(function (c) { return "<span>" + ar(c) + "</span>"; }).join("");
    $("#types-key").innerHTML = MAPK.filter(function (t) { return used[t]; }).map(function (t) { return '<span><i style="background:' + MAPC[t] + '"></i>' + MAPN[t] + "</span>"; }).join("");
    $("#eras").innerHTML = ERAS.map(function (e) { return '<button type="button" data-e="' + e.id + '" aria-pressed="' + (state.e === e.id) + '" title="' + e.span + "، " + count(ec[e.id] || 0, UNITS.work) + '"' + (!ec[e.id] && state.e !== e.id ? " disabled" : "") + ">" + e.label + "</button>"; }).join("");
    $("#cent-sel").textContent = state.c ? "القرن " + ar(state.c) + " الهجري" : state.e ? ERA[state.e].label + "، " + ERA[state.e].span : "كل القرون";
    // the prints' sections, on the prints' shelf and the books'
    var gEl = $("#genres"); gEl.hidden = state.k !== "scan" && state.k !== "book";
    if (!gEl.hidden) {
      var gc = { "": 0 };
      found.forEach(function (w) { if (w.kind !== state.k || !inTime(w)) return; gc[""]++; gc[w.genre || "other"] = (gc[w.genre || "other"] || 0) + 1; });
      gEl.innerHTML = '<span class="meta">الباب</span>' + [{ id: "", label: "كل الأبواب" }].concat(GENRES).map(function (t) {
        var n = gc[t.id] || 0; if (t.id && !n && state.g !== t.id) return "";
        return '<button type="button" class="chip" data-g="' + t.id + '" aria-pressed="' + (state.g === t.id) + '">' + esc(t.label) + " <b>" + fmt(n) + "</b></button>";
      }).join("");
    }
    // sorts
    $("#sorts").innerHTML = SORTS.filter(function (s) { return !s.only || s.only === state.k; }).map(function (s) { return '<button type="button" data-own data-v="' + s.id + '" aria-pressed="' + (state.sort === s.id) + '">' + s.label + "</button>"; }).join("");

    var list = found.filter(function (w) { return inShelf(w, state.k) && inTime(w); });
    if (state.sort === "name") list.sort(function (a, b) { return a.title.localeCompare(b.title, "ar"); });
    else if (state.sort === "size") list.sort(function (a, b) { return (b.lines || b.words / 20 || b.size * 10) - (a.lines || a.words / 20 || a.size * 10); });
    else if (state.sort === "src") list.sort(function (a, b) { return (a.src || 99) - (b.src || 99) || (a.died || 9999) - (b.died || 9999); });
    else if (state.sort === "done") list.sort(function (a, b) { return pct(b) - pct(a) || (b.lines || 0) - (a.lines || 0); });
    else list.sort(function (a, b) { return (a.kind === "quran" ? -1 : 0) - (b.kind === "quran" ? -1 : 0) || (a.died == null ? 99999 : a.died) - (b.died == null ? 99999 : b.died); });
    $("#lib-count").textContent = list.length ? count(list.length, UNITS.work) + (ws.length ? " بهذا الاسم" : "") : "";
    // With nothing chosen, each shelf (or age) shows its first works and a way to the rest: a page to browse, not a list of ten thousand.
    var preview = state.sort === "time" && !state.e && !state.c && !ws.length && !state.s;
    var byShelf = preview && !state.k && state.view === "shelf";
    $("#views").hidden = !(preview && !state.k);
    $$("#views [data-view]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === state.view)); });
    extras(ws);
    var html = "", more = "";
    if (!list.length) html = '<tr><td colspan="5"><div class="empty"><b>لا شيء بهذا الاسم في المكتبة</b><p>جرّب كلمة أقصر، أو <a href="/sources.html">اقترح مصدراً</a>.</p></div></td></tr>';
    else if (byShelf) {
      ["hadith", "diwan", "book", "dictionary", "proverbs", "narrators", "scan"].forEach(function (k) {
        var g = list.filter(function (w) { return w.kind === k; }); if (!g.length) return;
        g.sort(function (a, b) { return (b.src || 0) - (a.src || 0) || (a.died || 9999) - (b.died || 9999); });
        html += grp(esc(KIND[k].label), g.length, '<button type="button" class="btn quiet sm" data-kind="' + k + '">' + (g.length > 8 ? "كلها" : "افتح الرف") + "</button>") + rows(g.slice(0, 8), ws);
      });
    } else if (state.sort === "time") {
      var groups = [], by = {};
      list.forEach(function (w) { var e = eraOf(w) || "x"; if (!by[e]) { by[e] = []; groups.push(e); } by[e].push(w); });
      var left = preview ? Infinity : shown, PV = 8;
      groups.forEach(function (e) {
        if (left <= 0) return; var g = by[e], era = ERA[e], part = preview ? g.slice(0, PV) : g.slice(0, left); left -= part.length;
        html += grp(e === "q" ? "القرآن الكريم" : era ? esc(era.label) + " <small>" + era.span + "</small>" : "مطبوعات بلا تاريخ", g.length) + rows(part, ws);
        if (preview && g.length > PV && era) html += '<tr class="rest"><td colspan="5">و' + count(g.length - PV, UNITS.work) + ' أخرى في هذا العصر. <button type="button" class="btn quiet sm" data-era="' + e + '">اعرضها كلها</button></td></tr>';
      });
    } else html = rows(list.slice(0, shown), ws);
    if (!preview && list.length > shown) more = '<button type="button" class="btn showmore" id="more">أظهر ' + count(Math.min(STEP, list.length - shown), UNITS.work) + " أخرى</button>";
    $("#lib-rows").innerHTML = html;
    $("#list-more").innerHTML = more;
    $("#prints").innerHTML = printedCopies(found, ws);
    // A search can also be a word to look up, or a line to check.
    var q = state.q.trim();
    $("#also").innerHTML = q ? '<a href="/search.html?q=' + encodeURIComponent(q) + '">' + (q.split(/\s+/).length < 3 ? "ابحث عن «" + esc(q) + "» في المعاجم والنصوص" : "ابحث عن مصدر «" + esc(q.length > 30 ? q.slice(0, 30) + "…" : q) + "» في القرآن والشعر") + "</a>" : "";
  }
  function eraHas(e, c) { var i = ERAS.indexOf(ERA[e]), lo = i ? ERAS[i - 1].to : 0, hi = ERA[e].to; return c * 100 > lo && (c - 1) * 100 < hi; }

  // Under a shelf of texts, the scanned prints of its kind, as printed copies, with a way to their own shelf.
  function printedCopies(found, ws) {
    if (!state.k || state.k === "scan" || state.s) return "";
    var g = found.filter(function (w) { return w.kind === "scan" && w.genre && shelfOf(w.genre) === state.k && inTime(w); });
    if (!g.length) return "";
    var chips = GENRES.filter(function (x) { return x.shelf === state.k; }).map(function (x) {
      var n = g.filter(function (w) { return w.genre === x.id; }).length;
      return n ? '<button type="button" class="chip" data-pg="' + x.id + '">' + esc(x.label) + " <b>" + fmt(n) + "</b></button>" : "";
    }).join("");
    g.sort(function (a, b) { return (a.died || 9999) - (b.died || 9999) || (a.printed || 9999) - (b.printed || 9999); });
    return '<div class="sh"><svg class="star"><use href="#star"/></svg><h2>مطبوعات مصوّرة من هذا الباب</h2><span class="line"></span><span class="aside">' + fmt(g.length) + "</span></div>" +
      '<p class="hint">طبعات قديمة حتى ١٩٥٥، يكتبها الوكلاء صفحةً صفحة فتصير نسخاً أخرى من نصوص التراث.</p>' +
      '<table class="thebt"><tbody>' + rows(g.slice(0, 12), ws) + "</tbody></table>" + (chips ? '<div class="pchips"><span class="meta">كلها على رف المطبوعات:</span>' + chips + "</div>" : "");
  }

  // Above the list, with nothing searched: the Quran's strip, and the works by how many sources were found.
  var surasDone = false;
  function extras(ws) {
    var plain = !ws.length && !state.e && !state.c;
    $("#mushaf").hidden = !(plain && (state.k === "" || state.k === "quran"));
    if (!surasDone && !$("#mushaf").hidden) {
      surasDone = true;
      fetch("/data/suras.json").then(function (r) { return r.json(); }).then(function (su) {
        var mx = Math.max.apply(null, su.map(function (x) { return x.verses; })), all = 0;
        $("#sbars").innerHTML = su.map(function (x) { all += x.verses; return '<a href="/quran.html?s=' + x.n + '" style="height:' + (Math.sqrt(x.verses / mx) * 100).toFixed(0) + '%" title="سورة ' + esc(x.name) + ": " + count(x.verses, ["آية واحدة", "آيتان", "آيات", "آية"]) + '" aria-label="سورة ' + esc(x.name) + '"></a>'; }).join("");
        $("#mushaf-v").textContent = fmt(all) + " آية";
      }).catch(function () {});
    }
    var withSrc = works.filter(function (w) { return w.src && (!state.k || w.kind === state.k); }), box = $("#srcs");
    box.hidden = !(plain || state.s) || !withSrc.length || state.k === "quran" || state.k === "scan";
    if (box.hidden) return;
    var b = { 1: 0, 2: 0, 3: 0, 4: 0 }; withSrc.forEach(function (w) { b[bucket(w)]++; });
    var NAMES = { 1: "مصدر واحد", 2: "مصدران", 3: "ثلاثة مصادر", 4: "أربعة مصادر فأكثر" };
    $("#sbar").innerHTML = [1, 2, 3, 4].filter(function (k) { return b[k]; }).map(function (k) { return '<button type="button" class="s' + k + '" style="flex:' + b[k] + '" data-s="' + k + '" aria-pressed="' + (state.s === k) + '" title="' + NAMES[k] + ": " + count(b[k], UNITS.work) + '" aria-label="' + NAMES[k] + ": " + count(b[k], UNITS.work) + '">' + fmt(b[k]) + "</button>"; }).join("");
    var one = withSrc.filter(function (w) { return w.src === 1; });
    $("#lone").innerHTML = one.length ? "<p><b>" + count(one.length, UNITS.work) + " " + (one.length === 1 ? "ينتظر" : "تنتظر") + " من يجد لها مصدراً ثانياً.</b> " + (state.s === 1 ? '<button type="button" class="btn quiet sm" data-s0>اعرض الكل</button>' : '<a href="/sources.html">كيف تقترح مصدراً</a>') + "</p>" +
      '<div class="lone-list">' + one.slice(0, 12).map(function (w) { return '<a class="chip" href="' + esc(w.href) + '">' + esc(w.title) + "</a>"; }).join("") + (one.length > 12 && state.s !== 1 ? '<button type="button" class="chip" data-s1>و' + count(one.length - 12, UNITS.work) + " أخرى</button>" : "") + "</div>" : "";
  }

  /* ---------------- what the reader presses ---------------- */
  var toTools = function () { $(".toolbar").scrollIntoView({ behavior: "smooth", block: "start" }); };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button,tr[data-href]"); if (!b || !b.closest(".pg-library")) return;
    if (b.matches("#typechips [data-v]")) { state.k = b.dataset.v; if (state.sort === "done" && state.k !== "diwan") state.sort = "time"; if (state.k !== "scan" && state.k !== "book") state.g = ""; shown = STEP; render(); return; }
    if (b.matches("#cgrid [data-c]")) { var c = +b.dataset.c; state.c = state.c === c ? 0 : c; state.e = ""; shown = STEP; render(); return; }
    if (b.matches("#eras [data-e]")) { state.e = state.e === b.dataset.e ? "" : b.dataset.e; state.c = 0; shown = STEP; render(); return; }
    if (b.matches("#genres [data-g]")) { state.g = b.dataset.g; shown = STEP; render(); return; }
    if (b.matches("#sorts [data-v]")) { state.sort = b.dataset.v; shown = STEP; render(); return; }
    if (b.matches("#views [data-view]")) { state.view = b.dataset.view; render(); return; }
    if (b.matches("#sbar [data-s]")) { var k = +b.dataset.s; state.s = state.s === k ? 0 : k; shown = STEP; render(); return; }
    if (b.matches("[data-s0]")) { state.s = 0; render(); return; }
    if (b.matches("[data-s1]")) { state.s = 1; state.sort = "time"; render(); toTools(); return; }
    if (b.matches("[data-kind]")) { state.k = b.dataset.kind; render(); toTools(); return; }
    if (b.matches("[data-era]")) { state.e = b.dataset.era; render(); toTools(); return; }
    if (b.matches("[data-pg]")) { state.k = "scan"; state.g = b.dataset.pg; shown = STEP; render(); toTools(); return; }
    if (b.id === "more") { shown += STEP; render(); return; }
    // a row opens its work, unless a link or the seal inside it was pressed
    if (b.matches("tr[data-href]") && !e.target.closest("a,.seal,button")) location.href = b.dataset.href;
  });
  var t = null;
  input.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { state.q = input.value; shown = STEP; render(); }, 120); });
  // «/» goes to the library's own search box (before the site's search opens).
  addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey) return;
    var a = document.activeElement || {}; if (/INPUT|TEXTAREA|SELECT/.test(a.tagName || "") || a.isContentEditable) return;
    e.preventDefault(); e.stopPropagation(); input.focus();
  }, true);

  /* ---------------- the data ---------------- */
  function load() {
    Promise.all([fetch("/data/catalog.json").then(function (r) { if (!r.ok) throw r.status; return r.json(); }), LK.load()]).then(function (res) {
      var d = res[0], sj = res[1]; works = d.works || [];
      // Works the catalog gives no count of sources for (the hadith collections): the copy shown and the others found.
      works.forEach(function (w) { if (w.src || w.kind === "scan" || w.kind === "quran") return; var e = sj[String(w.id).replace("citation/", "")]; if (e) w.src = 1 + (e.o || []).length + (e.s || []).length; });
      works.forEach(function (w) { if (w.kind === "scan" && w.author) scansBy[w.author] = (scansBy[w.author] || 0) + 1; });
      printedTitles(); render();
    }).catch(function (e) { var tb = $("#lib-rows"); tb.innerHTML = '<tr><td colspan="5"></td></tr>'; dhadError(tb.querySelector("td"), "تعذّر تحميل الفهرس", load, e); });
  }
  // what stands behind a row's seal: the sources found, by name, and what the agents did
  D.sealInfo = function (spec, b) {
    var t = b.closest("tr[data-href]"), w = t && works.filter(function (x) { return x.href === t.dataset.href; })[0]; if (!w || w.kind === "quran") return null;
    if (!w.src) return LK.info(spec, { title: w.title, sub: w.kind === "scan" ? "مطبوع مصوّر" : "", checks: [[0, w.kind === "scan" ? "يقرأ الوكلاء صفحاته من الصورة ويكتبونها كما طُبعت" : "لم نبحث له عن مصادر أخرى بعد"]] });
    var p = poems[w.id];
    return LK.info(spec, { title: w.title, list: LK.sources(w.id, w.title), checks: p ? [[p.done > 0, p.done ? "تمّ " + fmt(p.done) + " من " + count(p.poems, UNITS.poem) + " باتفاق وكيلين" : "لم تتمّ قصيدة بعد"]] : null });
  };
  D.drawSeals($("#mushaf"));
  load();
  // Books catalogued in Latin letters take the title two agents copied from the title page («سجل الطبعة»).
  var printed = null;
  function printedTitles() { if (!printed || !works.length) return false; var n = 0; works.forEach(function (w) { var t = w.kind === "scan" && printed[w.id]; if (t && w.title !== t) { w.catalog_title = w.title; w.title = t; n++; } }); return n > 0; }
  fetch("/api/scan-titles").then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) { printed = m || {}; if (printedTitles()) render(); }).catch(function () {});
  // How far the agents have come in each diwan: the rows fill in when it arrives.
  fetch("/api/poems").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) { (d.collections || []).forEach(function (c) { poems[c.id] = c; }); if (works.length) render(); }).catch(function () {});
  fetch("/api/library").then(function (r) { return r.json(); }).then(function (d) {
    var all = 0, done = 0; (d.sections || []).forEach(function (x) { all += x.tasks; done += x.done || 0; });
    if (all) $("#total").textContent = "نصوص التراث كما هي في مصادرها، من الجاهلية إلى عصر النهضة. فيها " + fmt(all) + " مهمة للوكلاء، تمّ منها " + fmt(done) + ". اضغط قرناً ليظهر ما كُتب فيه.";
  }).catch(function () {});
})();
