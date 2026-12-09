// Every part of the work on a text, the same way on every reading page (poem, sura, hadith, book part, entry, scan):
//  - a layer bar: each switch shows or hides one kind of work under every line of the text;
//  - a line's sheet: every part of the work on one line, a tab per part, opened under the line;
//  - part tabs for a whole text (the parts board);
//  - the إعراب drawn in full: each word over its role, coloured by its case, then every word's full parsing;
//  - an open part: what it will hold, and a button that copies the prompt for one's own agent.
// Their look is in c.css. Nothing here invents text: every part shows only what the data holds.
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return AR[d]; }); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // The colour of each kind of part (c.css: .L-<k> sets --c).
  var KIND = { meter: "L-meter", irab: "L-irab", gloss: "L-gloss", rhet: "L-rhet", root: "L-root", sharh: "L-sharh", names: "L-rhet", src: "L-meter", chain: "L-sharh", tafsir: "L-sharh", edition: "L-root", quote: "L-root" };
  function kc(k) { return KIND[k] || "L-meter"; }

  // The layer bar. layers: [{ k, name, n }] (n: how many lines have it). on: the keys shown at first.
  // A kind no line has yet: one line under the bar says so, instead of an empty row under every line.
  function zero(k) {
    if (document.getElementById("z-" + k)) return;
    var st = document.createElement("style"); st.id = "z-" + k;
    st.textContent = '[data-layers]:has(.lay .zero[data-l="' + k + '"]) .cv-l.none.l-' + k + "{display:none}" +
      ".show-" + k + " .lay-note{display:block}.show-" + k + ' .lay-note [data-for="' + k + '"]{display:inline-flex}';
    document.head.appendChild(st);
  }
  function bar(layers, on) {
    on = on || [];
    var notes = "";
    var html = '<details class="lay-dd fold"><summary><span class="lay-t">تحت كل سطر:</span><span class="lay-on">' + onList(layers.filter(function (l) { return on.indexOf(l.k) >= 0; })) + "</span></summary>" +
      '<div class="lay" role="group" aria-label="أجزاء العمل تحت كل سطر"><b>أظهر تحت كل سطر:</b>' +
      layers.map(function (l) {
        var o = on.indexOf(l.k) >= 0, z = l.n === 0;
        if (z) { zero(l.k); notes += '<span class="' + kc(l.k) + '" data-for="' + l.k + '"><i></i>' + esc(l.name) + "</span>"; }
        return '<button type="button" class="' + kc(l.k) + (o ? " on" : "") + (z ? " zero" : "") + '" data-l="' + l.k + '" data-name="' + esc(l.name) + '" aria-pressed="' + o + '"><i></i>' + esc(l.name) +
          (l.n != null ? ' <span class="n">' + (l.n ? ar(l.n) : "لم يبدأ") + "</span>" : "") + "</button>";
      }).join("") +
      '<button type="button" data-l="all" aria-pressed="false">كل الأجزاء</button></div></details>';
    return html + (notes ? '<p class="lay-note">لم يعمل عليها وكيل بعد في هذا النص: ' + notes + "</p>" : "");
  }
  // The folded bar's button names what is shown: each layer with its colour, or «النص وحده».
  function onList(ls) {
    return ls.length ? ls.map(function (l) { return '<span class="' + kc(l.k) + '"><i></i>' + esc(l.name) + "</span>"; }).join("") : '<span class="none">النص وحده</span>';
  }
  function syncBar(box) {
    $$(".lay-dd", box).forEach(function (d) {
      var s = d.querySelector(".lay-on"); if (!s) return;
      s.innerHTML = onList($$(".lay [data-l].on", d).filter(function (c) { return c.dataset.l !== "all"; }).map(function (c) { return { k: c.dataset.l, name: c.getAttribute("data-name") || c.textContent }; }));
    });
  }
  // One part under one line. html empty: the part is still open on this line.
  function under(k, name, html, give) {
    if (html) return '<div class="cv-l l-' + k + " " + kc(k) + '"><div class="lh"><i></i>' + esc(name) + "</div>" + html + "</div>";
    return '<div class="cv-l none l-' + k + " " + kc(k) + '">لم يعمل وكيل على ' + esc(name) + " هنا بعد." + (give ? giveBtn(give, true) : "") + "</div>";
  }
  function giveBtn(cmd, small) {
    return '<button type="button" class="give' + (small ? " small" : "") + '" data-cmd="' + esc(cmd) + '">أعطها وكيلك</button>';
  }
  // A sheet: parts [{ k, name, html, state }] — state "done" (or html given), "busy", "open", "soon".
  function sheet(id, title, parts, opts) {
    opts = opts || {};
    var first = parts[0] ? parts[0].k : "";
    return '<div class="vsheet" id="' + id + '" hidden data-ptabs><div class="sh-h girih"><b>' + title + '</b><button type="button" class="x" data-sheet="' + id + '">أغلق</button></div>' +
      tabs(parts, first) + panes(parts, first) + "</div>";
  }
  var ST = { done: "تمّ", busy: "يعمل عليه وكيل", open: "مفتوح", soon: "قريباً" };
  function tabs(parts, first) {
    return '<div class="ptabs" role="tablist">' + parts.map(function (p) {
      var st = p.state || (p.html ? "done" : "open");
      return '<button type="button" role="tab" class="' + kc(p.k) + (p.k === first ? " on" : "") + '" data-p="' + p.k + '" aria-selected="' + (p.k === first) + '"><i></i>' + esc(p.name) +
        ' <span class="s">' + (p.tag != null ? esc(p.tag) : p.count != null ? ar(p.count) : ST[st]) + "</span></button>";
    }).join("") + "</div>";
  }
  function panes(parts, first) {
    return parts.map(function (p) {
      return '<div class="ppane ' + kc(p.k) + '" data-p="' + p.k + '"' + (p.k === first ? "" : " hidden") + ">" +
        (p.html || ghost(p.empty || "لم يعمل وكيل على هذا الجزء بعد.", p.give, p.ex)) + "</div>";
    }).join("");
  }
  // A whole text's parts as tabs: the same tabs and panes, without a sheet's head.
  function board(parts) { var first = parts[0] ? parts[0].k : ""; return '<div class="pboard" data-ptabs>' + tabs(parts, first) + panes(parts, first) + "</div>"; }
  function ghost(text, give, ex) {
    return '<div class="pghost"><span class="lbl">مفتوح</span><p style="margin:8px 0 0">' + esc(text) + "</p>" + (give ? '<p style="margin:10px 0 0">' + giveBtn(give) + "</p>" : "") +
      (ex ? '<div class="ex" aria-hidden="true">' + ex + "</div>" : "") + "</div>";
  }

  // The إعراب: the data is a list of "word: parsing؛ word: parsing". Drawn twice: the words over their roles,
  // coloured by case, and every word's full parsing as a list.
  function caseOf(d) {
    if (/مرفوع|في محل رفع/.test(d)) return "raf";
    if (/منصوب|في محل نصب/.test(d)) return "nasb";
    if (/مجرور|مخفوض|في محل جر|في محل خفض/.test(d)) return "jarr";
    if (/مجزوم|في محل جزم/.test(d)) return "jazm";
    return "mabni";
  }
  function irabWords(list) {
    var words = [];
    (list || []).forEach(function (s) {
      String(s).split(/\s*؛\s*/).forEach(function (p) {
        var i = p.indexOf(":");
        if (i < 0) { if (words.length) words[words.length - 1].d += "؛ " + p; return; }
        words.push({ w: p.slice(0, i).trim(), d: p.slice(i + 1).trim() });
      });
    });
    return words;
  }
  var KEY = [["raf", "مرفوع"], ["nasb", "منصوب"], ["jarr", "مجرور"], ["jazm", "مجزوم"], ["mabni", "مبني أو حرف"]];
  function irab(list, opts) {
    opts = opts || {};
    var ws = irabWords(list);
    if (!ws.length) return "";
    var seen = {};
    var top = '<div class="irw">' + ws.map(function (x) {
      var c = caseOf(x.d), k = x.d.indexOf("،"), role = k > 0 ? x.d.slice(0, k) : x.d;
      seen[c] = 1;
      return '<span class="w k-' + c + '" title="' + esc(x.d) + '"><span>' + esc(x.w) + "</span><small>" + esc(role) + "</small></span>";
    }).join("") + "</div>";
    var key = '<div class="irkey">' + KEY.filter(function (k) { return seen[k[0]]; }).map(function (k) { return '<span class="k-' + k[0] + '"><i></i>' + k[1] + "</span>"; }).join("") + "</div>";
    if (opts.short) return top + key;
    var full = '<ul class="irlist">' + ws.map(function (x) { return '<li class="k-' + caseOf(x.d) + '"><b>' + esc(x.w) + "</b><span>" + esc(x.d) + "</span></li>"; }).join("") + "</ul>";
    return top + key + full;
  }

  // Behaviour: layer switches, sheets, part tabs, and the give buttons.
  document.addEventListener("click", function (e) {
    // A folded menu (the layers, the tafsir chooser) closes when one clicks elsewhere.
    $$("details.fold[open]").forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
    var b = e.target.closest(".lay [data-l]");
    if (b) {
      var box = b.closest("[data-layers]") || document.body, l = b.dataset.l;
      if (l === "all") {
        var on = b.getAttribute("aria-pressed") !== "true";
        $$(".lay [data-l]", box).forEach(function (c) { c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); if (c.dataset.l !== "all") box.classList.toggle("show-" + c.dataset.l, on); });
      } else {
        var now = !b.classList.contains("on");
        b.classList.toggle("on", now); b.setAttribute("aria-pressed", now); box.classList.toggle("show-" + l, now);
      }
      try { var keep = $$(".lay [data-l].on", box).map(function (c) { return c.dataset.l; }).filter(function (k) { return k !== "all"; }); localStorage.setItem("dhad-layers", JSON.stringify(keep)); } catch (x) {}
      syncBar(box);
      return;
    }
    b = e.target.closest("[data-sheet]");
    if (b) {
      var id = b.dataset.sheet, sh = document.getElementById(id);
      if (!sh) return;
      var open = sh.hidden;
      $$(".vsheet").forEach(function (s) { s.hidden = true; });
      $$("[data-sheet]").forEach(function (x) { x.setAttribute("aria-expanded", "false"); var cv = x.closest(".cv"); if (cv) cv.classList.remove("open"); });
      sh.hidden = !open;
      if (open) {
        b.setAttribute("aria-expanded", "true");
        var cv2 = b.closest(".cv"); if (cv2) cv2.classList.add("open");
        if (window.dhadLook) window.dhadLook(sh);
        if (!e.target.closest(".vsheet")) sh.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return;
    }
    b = e.target.closest(".ptabs [data-p]");
    if (b) {
      var g = b.closest("[data-ptabs]");
      $$(".ptabs [data-p]", g).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
      $$(".ppane", g).forEach(function (p) { p.hidden = p.dataset.p !== b.dataset.p; });
      return;
    }
    b = e.target.closest(".give[data-cmd]");
    if (b && !b.closest(".ev")) {
      var cmd = b.getAttribute("data-cmd");
      if (window.dhadCopy) window.dhadCopy(cmd, "نُسخت التعليمات لوكيلك");
      else if (navigator.clipboard) navigator.clipboard.writeText(cmd);
    }
  });
  // The layers turned on last time stay on (one choice for every reading page).
  function restore(box) {
    var keep = [];
    try { keep = JSON.parse(localStorage.getItem("dhad-layers") || "[]") || []; } catch (e) {}
    $$(".lay [data-l]", box).forEach(function (c) {
      if (keep.indexOf(c.dataset.l) >= 0) { c.classList.add("on"); c.setAttribute("aria-pressed", "true"); box.classList.add("show-" + c.dataset.l); }
    });
    syncBar(box);
  }

  // Words explained where they stand: markHtml wraps each listed word or phrase (its first place in the text) in a
  // span that opens a small card on hover or tap. items: [{ p: the word as the work gives it, k: kind for colour
  // ("gloss", "names", "rhet"), h: its card's HTML }]. Only text between tags is touched; the text is not changed.
  var MW = [];
  function fold(s) { return String(s || "").replace(/[ً-ٰٟـۖ-ۭ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^ء-ي0-9]/g, ""); }
  function markHtml(html, items) {
    var P = (items || []).map(function (it) { return { it: it, f: String(it.p || "").split(/\s+/).map(fold).filter(Boolean) }; })
      .filter(function (x) { return x.f.length && x.f.length <= 6; }).sort(function (a, b) { return b.f.length - a.f.length; });
    if (!P.length) return html;
    var done = {}, segs = String(html).split(/(<[^>]*>)/), depth = 0;
    var same = function (tok, f, first) { var t = fold(tok); return t === f || (first && t.length === f.length + 1 && /^[وفبلك]/.test(t) && t.slice(1) === f) || (first && t === "ال" + f) || (t.length > 3 && (t === "و" + "ال" + f || t === "ف" + "ال" + f || t === "ب" + "ال" + f)); };
    return segs.map(function (seg, si) {
      if (si % 2) { if (/^<span\b[^>]*class="[^"]*\bw\b/.test(seg)) depth++; else if (depth && /^<\/span>/.test(seg)) depth--; return seg; }
      if (depth || !seg.trim()) return seg;
      var tk = seg.split(/(\s+)/), out = [];
      for (var i = 0; i < tk.length; i += 2) {
        var hit = null;
        for (var q = 0; q < P.length && !hit; q++) {
          var x = P[q], key = x.f.join(" ");
          if (done[key] || i + 2 * (x.f.length - 1) >= tk.length) continue;
          var ok = true;
          for (var j = 0; j < x.f.length && ok; j++) ok = same(tk[i + 2 * j], x.f[j], j === 0) || (j > 0 && fold(tk[i + 2 * j]) === x.f[j]);
          if (ok) { hit = x; done[key] = 1; }
        }
        if (hit) {
          MW.push(hit.it);
          out.push('<span class="w mw k-' + (hit.it.k || "gloss") + '" data-pop="pop-mw" data-mi="' + (MW.length - 1) + '" tabindex="0">' + tk.slice(i, i + 2 * hit.f.length - 1).join("") + "</span>");
          if (i + 2 * hit.f.length - 1 < tk.length) out.push(tk[i + 2 * hit.f.length - 1]);
          i += 2 * (hit.f.length - 1);
        } else { out.push(tk[i]); if (i + 1 < tk.length) out.push(tk[i + 1]); }
      }
      return out.join("");
    }).join("");
  }
  function mwPop() {
    if (!window.dhadL) return;
    var p = window.dhadL.pop("pop-mw");
    p._fill = function (t) { var x = MW[+t.dataset.mi]; if (x) p.innerHTML = '<p class="w-h">' + esc(x.p) + "</p>" + x.h; };
  }
  document.addEventListener("DOMContentLoaded", mwPop);
  if (document.readyState !== "loading") setTimeout(mwPop, 0);

  window.dhadParts = { bar: bar, under: under, sheet: sheet, board: board, ghost: ghost, give: giveBtn, irab: irab, irabWords: irabWords, caseOf: caseOf, restore: restore, kc: kc, ar: ar, esc: esc, fold: fold, markHtml: markHtml };
})();
