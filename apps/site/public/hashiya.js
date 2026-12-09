/* «الحاشية»: the home page's card. A manuscript page: the text in a gold frame in the middle, and what the program
   checked written into its margins, one note after another, as a scribe's hashiya. Each kind of content has its
   own four notes: above (who said it, which book), on the right (what was found), on the left (what was checked),
   below (who did the work and what the program said). Everything shown is real accepted work from /api/showcase.
   dhadHashiya.scene(item, {cat, ago}) → a scene; dhadHashiya.html(scene) → its markup. */
(function () {
  var ar = window.dhadAr, esc = window.dhadEsc, count = window.dhadCount;
  var icon = function (n) { return window.dhadIcon ? window.dhadIcon(n) : ""; };
  var COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "جامع الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "موطأ مالك", ahmad: "مسند أحمد" };
  // A long text is cut at a word, with «…», so the frame keeps its size; poems keep their two halves.
  var cut = function (s, n) { var w = String(s || "").replace(/\s+/g, " ").trim().split(" "); return w.length > n ? w.slice(0, n).join(" ") + " …" : w.join(" "); };
  // Years and entry numbers in Arabic digits, without a thousands mark («١٨٩٨», not «١٬٨٩٨»).
  var dg = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  var note = function (big, small) { return { b: big, s: small || "" }; };

  function scene(it, o) {
    o = o || {};
    var t = window.dhadTask ? window.dhadTask(it.task) : null;
    var c = { href: t && t.href, ag: 1, src: 1, st: "lone", poem: false, who: it.owner ? "عمل وكيل @" + it.owner + (o.ago ? "، " + o.ago(it.at) : "") : "" };
    if (it.section === "meter") {
      var r = it.rows || [], w = (o.cat || {})[String(it.task || "").split("/")[1]] || {};
      c.src = w.src || 1; c.st = c.src > 1 ? "ok" : "lone";
      c.word = "بيت"; c.label = "بيت بوزنه وتشكيله"; c.ic = "quill"; c.poem = true;
      c.lines = [(r[0] || {}).text || it.vowelled].concat((r[1] || {}).text ? [r[1].text] : []);
      c.top = "قال " + (it.poet || "الشاعر");
      c.right = c.src > 1 ? note("في " + count(c.src, ["نسخة واحدة", "نسختين", "نسخ", "نسخة"]), "من ديوانه، متفقة") : note("في نسخة", "من ديوانه");
      c.left = note("من " + (it.meter || "بحره"), "صحّ وزنه");
      c.bottom = "شكّله وكيل ووزنه، ولم يتغيّر حرف، فقبله البرنامج";
    } else if (it.section === "citation") {
      var h = String(it.quote || it.reference || "").split("…"), q = it.kind === "quran";
      c.word = "اقتباس"; c.label = "اقتباس بمصدره"; c.ic = "quote"; c.src = 2; c.st = "ok"; c.poem = h.length > 1;
      c.lines = h.map(function (x) { return x.trim(); }).filter(Boolean);
      c.top = "في «" + String(it.book || "").split(" بين ")[0] + "»" + (it.author ? " لل" + String(it.author).replace(/^ال/, "") : "");
      c.right = q ? note("آية", "من المصحف") : note("بيت", "من " + (it.from_work || "ديوانه"));
      c.left = it.label === "near" ? note("قريب", "فيه كلمة تخالف المصدر") : note("مطابق", "حرفاً بحرف");
      c.bottom = "وجده وكيل في الكتاب، وربطه بمصدره، وفحصه البرنامج";
    } else if (it.section === "dictionary") {
      c.word = "كلمة"; c.label = "معنى من معجم"; c.ic = "root";
      c.lines = [(it.senses || []).join("، ")];
      c.top = "ما معنى «" + (it.word || "") + "»؟";
      c.right = note(it.dictionary || "المعجم", "نص المادة كما هو");
      c.left = note("الجذر", it.root || "");
      c.bottom = "قسّم وكيل المادة إلى ألفاظها ومعانيها، ولم يتغيّر حرف من المعجم";
    } else if (it.section === "bio") {
      c.word = "راوٍ"; c.label = "ترجمة راوٍ"; c.ic = "person";
      c.lines = [cut(it.text, 20)];
      c.top = (it.book || "تقريب التهذيب") + "، الترجمة " + dg(it.n || 0);
      c.right = it.tabaqa ? note("الطبقة " + ar(it.tabaqa), "من طبقات الرواة") : note("بلا طبقة", "في الترجمة");
      c.left = it.death ? note("توفي " + dg(it.death) + " هـ", "كما في الترجمة") : note("سنة وفاته", "لا تذكرها الترجمة");
      c.bottom = "قرأ وكيل الترجمة واستخرج اسمه وطبقته ووفاته، وفحصها البرنامج على النص";
    } else if (it.section === "proverb") {
      c.word = "مثل"; c.label = "مثل من أمثال العرب"; c.ic = "quote";
      c.lines = [it.proverb || ""]; c.big = true;
      c.top = (it.book || "مجمع الأمثال") + (it.author ? " لل" + String(it.author).replace(/^ال/, "") : "");
      c.right = note("يُضرب", cut(String(it.meaning || "").replace(/^\s*يضرب\s+/, ""), 7) || "في موضعه");
      c.left = note(count(it.pieces || 1, ["قطعة", "قطعتان", "قطع", "قطعة"]), "المثل وشرحه وشواهده");
      c.bottom = "قسّم وكيل المثل وشرحه، ولم يتغيّر حرف من الكتاب";
    } else if (it.section === "scan") {
      var two = (it.owners || 1) > 1;
      c.word = "صفحة"; c.label = "صفحة من كتاب مطبوع"; c.ic = "scan"; c.ag = two ? 2 : 1;
      c.poem = !!it.verse; c.lines = it.verse ? [it.verse.sadr, it.verse.ajuz] : [cut(it.text, 20)];
      c.top = "«" + cut(it.book, 7) + "»" + (it.year ? "، طبعة " + dg(it.year) : "");
      c.right = note("الصفحة " + dg(it.page || 0), "صورتها في أرشيف الإنترنت");
      c.left = two ? note("كتبها وكيلان", "واتفقا حرفاً بحرف") : note("كتبها وكيل", "تنتظر وكيلاً ثانياً");
      c.bottom = "نُقلت من صورة المطبوع، وقابل البرنامج ما كتبه كل وكيل";
    } else if (it.section === "isnad") {
      var col = String(it.hadith || "").split("/");
      c.word = "سند"; c.label = "سند رواية"; c.ic = "chain";
      c.chain = { text: it.chain || "", names: it.names || [] };
      c.top = (COL[col[0]] || col[0]) + "، رقم " + dg(col[1] || 0);
      c.right = note(count((it.names || []).length, ["راوٍ واحد", "راويان", "رواة", "راوياً"]), "بترتيبهم في السند");
      c.left = note("كل راوٍ", "إلى ترجمته في التقريب");
      c.bottom = "قطّع وكيل السند، وفحص البرنامج ترتيب الطبقات. لا يُحكم هنا على حديث";
    } else return null;
    return c;
  }

  function body(c) {
    if (c.chain) {
      // The chain as the book has it, each narrator the agent found marked in place.
      var s = c.chain.text, out = "", at = 0;
      c.chain.names.slice().sort(function (a, b) { return a.start - b.start; }).forEach(function (n) {
        if (n.start < at) return;
        out += esc(s.slice(at, n.start)) + '<mark class="nr">' + esc(s.slice(n.start, n.end)) + "</mark>"; at = n.end;
      });
      return '<p class="hs-chain">' + out + esc(s.slice(at)) + "</p>";
    }
    return '<div class="hs-v' + (c.poem ? " poem" : "") + (c.big ? " big" : "") + '">' + c.lines.map(function (l) { return '<span class="l">' + esc(l) + "</span>"; }).join("") + "</div>";
  }
  function html(c) {
    var n = function (cls, x) { return '<div class="hs-n ' + cls + '">' + esc(x.b) + (x.s ? "<small>" + esc(x.s) + "</small>" : "") + "</div>"; };
    return '<div class="scene hashiya" data-label="' + esc(c.label) + '">' +
      '<div class="kind">' + icon(c.ic) + " " + esc(c.label) + '<span class="sealwrap"><span class="seal" data-src="' + Math.min(5, c.src) + '" data-ag="' + c.ag + '" data-st="' + c.st + '" data-size="40" role="img" aria-label="ختم"></span></span></div>' +
      '<div class="hs-page">' +
        '<div class="hs-n t">' + esc(c.top) + "</div>" + n("r", c.right) +
        '<div class="hs-body">' + body(c) + "</div>" + n("l", c.left) +
        '<div class="hs-n b">' + esc(c.bottom) + (c.who ? "<small><bdi>" + esc(c.who) + "</bdi></small>" : "") + "</div>" +
      "</div>" + (c.href ? '<div class="hs-go"><a href="' + c.href + '">افتحه في موضعه</a></div>' : "") + "</div>";
  }
  window.dhadHashiya = { scene: scene, html: html };
})();
