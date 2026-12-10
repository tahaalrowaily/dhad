/* The home page's card: real accepted work (/api/showcase), each kind of content in a layout of its own.
     poem        a diwan line: the two halves, each with its feet as the program scanned them
     quotation   a thread from the book's sentence down to the poem it quotes, and the word that differs
     dictionary  the root's letters as tiles, the headword in red ink, the entry's own words with its meanings lit
     narrator    a narrator's card: name, kunya and nisbas, a line of years with his death, the books that cite him
     proverb     the saying large, word by word, then what it means and when it is said
     scanned     the printed page's picture beside what the agent typed from it
     chain       a narration's chain, narrator by narrator, with the words that join them, as the book has it
   Every text is shown exactly as its source has it; nothing here grades a hadith.
   dhadHashiya.scene(item, {cat, ago}) → a scene, or null; dhadHashiya.html(scene) → its markup. */
(function () {
  var esc = window.dhadEsc, count = window.dhadCount;
  var icon = function (n) { return window.dhadIcon ? window.dhadIcon(n) : ""; };
  // Years and entry numbers in Arabic digits without a thousands mark («١٨٩٨», not «١٬٨٩٨»).
  var dg = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  var cut = function (s, n) { var w = String(s || "").replace(/\s+/g, " ").trim().split(" "); return w.length > n ? w.slice(0, n).join(" ") + " …" : w.join(" "); };
  var i = function (k) { return ' style="--i:' + k + '"'; };
  var COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "جامع الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "موطأ مالك", ahmad: "مسند أحمد" };
  var BOOK = { "خ": "البخاري", "م": "مسلم", "د": "أبو داود", "ت": "الترمذي", "س": "النسائي", "ق": "ابن ماجه" };
  var NTH = ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  // «part» lit inside a text where it first occurs; the rest escaped as is.
  function lit(text, part, cls) {
    var t = String(text || ""), p = String(part || "").trim(), k = p ? t.indexOf(p) : -1;
    return k < 0 ? esc(t) : esc(t.slice(0, k)) + '<b class="' + cls + '">' + esc(p) + "</b>" + esc(t.slice(k + p.length));
  }

  function poem(it, c, o) {
    var r = it.rows || [], w = (o.cat || {})[String(it.task || "").split("/")[1]] || {};
    c.src = it.example ? 2 : (w.src || 1); c.st = c.src > 1 ? "ok" : "lone";
    c.word = "بيت"; c.label = it.example ? "مثال توضيحي" : "بيت بوزنه وتشكيله"; c.ic = "quill";
    var half = function (x, k) {
      return '<p class="pm-l">' + esc(x.text) + '</p><div class="pm-ft" aria-label="تقطيعه">' +
        (x.chips || []).map(function (f, j) { return "<span" + i(k * 5 + j) + ">" + esc(f) + "</span>"; }).join("") + "</div>";
    };
    c.body = '<div class="pm"><div class="pm-h"><b>' + esc(it.poet || "الشاعر") + "</b>" + (it.meter ? '<span class="pm-m">البحر ' + esc(it.meter) + "</span>" : "") + "</div>" +
      '<div class="pm-v">' + r.filter(function (x) { return x && x.text; }).map(half).join("") + "</div></div>";
    c.note = it.example ? "مثال: يشكّل وكيلٌ البيت ويزنه، ويقبله البرنامج إذا بقيت الحروف كما في الديوان" :
      "شكّله وكيل ووزنه، ولم يتغيّر حرف" + (c.src > 1 ? "، وهو في " + count(c.src, ["نسخة", "نسختين", "نسخ", "نسخة"]) + " من ديوانه" : "");
  }
  function quotation(it, c) {
    var q = it.kind === "quran", near = it.label === "near", slip = (it.outs || []).filter(function (x) { return x.label === "خطأ محتمل"; })[0];
    var m = slip && /«([^»]*)»[^«]*«([^»]*)»/.exec(slip.text);
    c.word = "اقتباس"; c.label = "اقتباس بمصدره"; c.ic = "quote"; c.src = 2; c.st = "ok";
    var ctx = ((it.rows || [])[0] || {}).text || it.quote, ref = String(it.reference || "").split("…").map(function (x) { return x.trim(); }).filter(Boolean);
    c.body = '<div class="qt">' +
      '<div class="qt-a"><small>في «' + esc(String(it.book || "").split(" بين ")[0]) + "»" + (it.author ? " لل" + esc(String(it.author).replace(/^ال/, "")) : "") + "</small><p>" + lit(ctx, it.quote, "qt-q") + "</p></div>" +
      '<div class="qt-th" aria-hidden="true"><i></i></div>' +
      '<div class="qt-b"><small>' + (q ? "في المصحف" : "في " + esc(it.from_work || "ديوانه")) + "</small><p>" + ref.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</p></div>" +
      (near && m ? '<div class="qt-d"><span><small>في الكتاب</small><b>' + esc(m[1]) + '</b></span><em aria-label="تخالف">≠</em><span><small>في المصدر</small><b>' + esc(m[2]) + "</b></span></div>" : "") +
      "</div>";
    c.note = near ? "وجده وكيل وربطه بمصدره، وفيه كلمة تخالف المصدر" : "وجده وكيل وربطه بمصدره، وهو مطابق حرفاً بحرف";
  }
  function dictionary(it, c) {
    var root = String(it.root || "").replace(/\s/g, "").split(""), entry = ((it.rows || [])[0] || {}).text || "", senses = it.senses || [];
    c.word = "كلمة"; c.label = "معنى من معجم"; c.ic = "root";
    // The entry's own words, each meaning the agent marked lit where it stands.
    var h = esc(entry);
    senses.forEach(function (s) { var e = esc(s); if (e && h.indexOf(e) >= 0) h = h.replace(e, '<b class="dc-s">' + e + "</b>"); });
    c.body = '<div class="dc"><div class="dc-r" aria-label="الجذر">' + root.map(function (l, k) { return "<span" + i(k) + ">" + esc(l) + "</span>"; }).join("") + "</div>" +
      '<div class="dc-m"><b class="dc-w">' + esc(it.word || it.root) + "</b><p>" + h + "</p>" +
      '<div class="dc-mn"><small>معناها</small>' + senses.map(function (s, k) { return "<span" + i(k) + ">" + esc(s) + "</span>"; }).join("") + "</div>" +
      "<small>من «" + esc(it.dictionary || "المعجم") + "»</small></div></div>";
    c.note = "قسّم وكيل المادة إلى ألفاظها ومعانيها، ولم يتغيّر حرف من المعجم";
  }
  function narrator(it, c) {
    var max = Math.max(400, Math.ceil(((it.death || 0) + 60) / 100) * 100), at = it.death ? Math.min(100, it.death / max * 100) : null;
    var books = (it.books || []).filter(function (b) { return BOOK[b]; });
    c.word = "راوٍ"; c.label = "ترجمة راوٍ"; c.ic = "person";
    var ticks = ""; for (var y = 0; y <= max; y += 100) ticks += '<span style="inset-inline-start:' + (y / max * 100) + '%">' + dg(y) + "</span>";
    c.body = '<div class="nr"><div class="nr-n"><b>' + esc(it.name || "") + "</b>" +
      "<p>" + [it.kunya].concat(it.nisbas || []).filter(Boolean).map(function (x, k) { return "<span" + i(k) + ">" + esc(x) + "</span>"; }).join("") + "</p></div>" +
      (at != null ? '<div class="nr-t" role="img" aria-label="توفي سنة ' + dg(it.death) + ' هـ"><div class="ax"><i class="mk" style="--at:' + at + '%"><b>توفي ' + dg(it.death) + ' هـ</b></i></div><div class="yr">' + ticks + "</div></div>" : "") +
      '<div class="nr-f">' + (it.tabaqa ? '<span class="tb">من الطبقة ' + (NTH[it.tabaqa] || dg(it.tabaqa)) + "</span>" : "") +
      (books.length ? '<span class="bk">روى له ' + books.map(function (b, k) { return "<i" + i(k) + ">" + BOOK[b] + "</i>"; }).join("") + "</span>" : "") + "</div>" +
      '<small class="nr-s">' + esc(it.book || "تقريب التهذيب") + "، الترجمة " + dg(it.n || 0) + "</small></div>";
    c.note = "استخرج وكيل اسمه وطبقته ووفاته من الترجمة، وفحصها البرنامج على النص";
  }
  function proverb(it, c) {
    var mean = String(it.meaning || "").trim();
    c.word = "مثل"; c.label = "مثل من أمثال العرب"; c.ic = "quote";
    c.body = '<div class="pvb"><p class="pv-s">' + String(it.proverb || "").split(/\s+/).map(function (w, k) { return "<span" + i(k) + ">" + esc(w) + "</span>"; }).join(" ") + "</p>" +
      (it.gloss ? '<p class="pv-g">' + esc(it.gloss) + "</p>" : "") +
      (mean ? '<p class="pv-m">' + esc(mean) + "</p>" : "") +
      "<small>من «" + esc(it.book || "مجمع الأمثال") + "»" + (it.author ? " لل" + esc(String(it.author).replace(/^ال/, "")) : "") + "</small></div>";
    c.note = "قسّم وكيل المثل وشرحه وشواهده، ولم يتغيّر حرف من الكتاب";
  }
  function scanned(it, c) {
    var two = (it.owners || 1) > 1, img = String(it.image || "").replace(/_w\d+\.jpg$/, "_w500.jpg");
    c.word = "صفحة"; c.label = "صفحة من كتاب مطبوع"; c.ic = "scan"; c.ag = two ? 2 : 1;
    var typed = it.verse ? '<p class="sc-v"><span>' + esc(it.verse.sadr) + "</span><span>" + esc(it.verse.ajuz) + "</span></p>" : "<p>" + esc(cut(it.text, 34)) + "</p>";
    c.body = '<div class="sc">' + (img ? '<figure class="sc-i"><img src="' + esc(img) + '" alt="صورة الصفحة ' + dg(it.page || 0) + '" loading="lazy" decoding="async" onerror="this.parentNode.remove()"><i aria-hidden="true"></i></figure>' : "") +
      '<div class="sc-t"><small>«' + esc(cut(it.book, 6)) + "»" + (it.year ? "، طبعة " + dg(it.year) : "") + "، الصفحة " + dg(it.page || 0) + "</small>" + typed + "</div></div>";
    c.note = two ? "كتبها وكيلان من صورة المطبوع، واتفقا حرفاً بحرف" : "كتبها وكيل من صورة المطبوع، وتنتظر وكيلاً ثانياً يقابلها";
  }
  function chain(it, c) {
    var s = String(it.chain || ""), ns = (it.names || []).slice().sort(function (a, b) { return a.start - b.start; }), col = String(it.hadith || "").split("/");
    c.word = "سند"; c.label = "سند رواية"; c.ic = "chain";
    var li = [], at = 0;
    ns.forEach(function (n, k) {
      if (n.start < at) return;
      var next = ns[k + 1], join = next ? s.slice(n.end, next.start).trim() : "";
      li.push("<li" + i(li.length) + "><b>" + esc(s.slice(n.start, n.end)) + "</b>" + (join ? " <small>" + esc(join) + "</small>" : "") + "</li>"); at = n.end;
    });
    // The chain's end as the book words it, when the text names the Prophet ﷺ after the last narrator.
    var tail = s.slice(at), e = /(رسول الله|النبي) صلى الله عليه وسلم/.exec(tail);
    if (e) li.push('<li class="end"' + i(li.length) + "><small>" + esc(tail.slice(0, e.index).trim()) + "</small> <b>" + esc(e[0]) + "</b></li>");
    c.body = '<div class="ch"><small class="ch-h">' + esc(COL[col[0]] || col[0]) + "، رقم " + dg(col[1] || 0) + "</small><ol>" + li.join("") + "</ol></div>";
    c.note = "قطّع وكيل السند إلى " + count(ns.length, ["راوٍ واحد", "راويين", "رواة", "راوياً"]) + "، كلٌّ مربوط بترجمته. لا يُحكم هنا على حديث";
  }
  var KIND = { meter: poem, citation: quotation, dictionary: dictionary, bio: narrator, proverb: proverb, scan: scanned, isnad: chain };

  function scene(it, o) {
    o = o || {};
    var f = KIND[it && it.section]; if (!f) return null;
    var t = !it.example && window.dhadTask ? window.dhadTask(it.task) : null;
    var c = { kind: it.section, href: t && t.href, ag: 1, src: 1, st: "lone", who: it.owner ? "عمل وكيل @" + it.owner + (o.ago ? "، " + o.ago(it.at) : "") : "" };
    f(it, c, o);
    return c;
  }
  function html(c) {
    return '<div class="scene hc k-' + c.kind + '" data-label="' + esc(c.label) + '">' +
      '<div class="kind">' + icon(c.ic) + " " + esc(c.label) + '<span class="sealwrap"><span class="seal" data-src="' + Math.min(5, c.src) + '" data-ag="' + c.ag + '" data-st="' + c.st + '" data-size="40" role="img" aria-label="ختم"></span></span></div>' +
      '<div class="hc-b">' + c.body + "</div>" +
      '<div class="hc-f"><p>' + icon("check") + " " + esc(window.dhadArText(c.note)) + "</p>" +
      (c.who || c.href ? "<small>" + (c.who ? "<bdi>" + esc(c.who) + "</bdi>" : "") + (c.href ? '<a href="' + c.href + '">افتحه في موضعه</a>' : "") + "</small>" : "") + "</div></div>";
  }
  window.dhadHashiya = { scene: scene, html: html };
})();
