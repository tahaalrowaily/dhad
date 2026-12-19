// Names a task in plain Arabic, with the page where it can be read. Used wherever task ids appear
// (the work log on the home page, contributor profiles).
//   dhadTask("meter/0354Mutanabbi.Diwan.JK007610/p0031")  → { text: "تقطيع قصيدة ٣١ من ديوان المتنبي", href: "/poem.html?id=…" }
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); }
  // Diwans, books and dictionaries by the start of their OpenITI id (author’s death year and name); diwans are
  // named as in «ديوان …». The lists are the repository’s data files apps/site/public/data/diwans.json,
  // books.json, dictionaries.json and scans.json (tools/diwan-names.ts, tools/import-books.ts and tools/scan-tasks.ts
  // make all but dictionaries.json);
  // pages wait for window.dhadTaskNames before naming tasks.
  var DIWANS = {}, BOOKS = {}, DICTS = {}, SCANS = {}, TITLES = {}, SURAS = {};
  var load = function (name, set) { return fetch("/data/" + name + ".json").then(function (r) { return r.json(); }).then(set).catch(function () {}); };
  window.dhadTaskNames = Promise.all([load("suras", function (d) { d.forEach(function (x) { SURAS[x.n] = x.name; }); }), load("diwans", function (d) { DIWANS = d; }), load("books", function (d) { BOOKS = d; }), load("dictionaries", function (d) { DICTS = d; }), load("scans", function (d) { SCANS = d; }).then(function () {
    // Books catalogued in Latin letters: the title two agents copied from the title page, once there is one.
    return fetch("/api/scan-titles").then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) { for (var k in m) SCANS[k] = m[k]; }).catch(function () {});
  }), fetch("/api/shelf-titles").then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) { TITLES = m; }).catch(function () {})]);
  function find(map, base) { for (var k in map) if (base.indexOf(k) === 0) return map[k]; return null; }

  window.dhadTask = function (id, root) {
    var p = id.split("/"), kind = p[0], base = p[1] || "", item = p[2] || "";
    if (kind === "meter") {
      var n = (item.match(/^p0*(\d+)/) || [])[1], part = (item.match(/-c(\d+)$/) || [])[1];
      var poet = find(DIWANS, base);
      return {
        text: (n ? "تقطيع قصيدة " + ar(n) : "تقطيع مثال") + (part ? "، الجزء " + ar(part) : "") + (poet ? " من ديوان " + poet : ""),
        href: "/poem.html?id=" + encodeURIComponent(id.replace(/-c\d+$/, "")),
      };
    }
    if (kind === "citation") {
      var k = (item.match(/^part0*(\d+)/) || [])[1];
      return { text: "اقتباسات الجزء " + ar(k || "") + " من " + (find(BOOKS, base) || "كتاب"), href: "/part.html?id=" + encodeURIComponent(id) };
    }
    if (kind === "lemma") {
      var ln = (item.match(/^p0*(\d+)/) || [])[1], lp = (item.match(/-c(\d+)$/) || [])[1], lpoet = find(DIWANS, base);
      return {
        text: "جذور كلمات قصيدة " + ar(ln || "") + (lp ? "، الجزء " + ar(lp) : "") + (lpoet ? " من ديوان " + lpoet : ""),
        href: "/poem.html?id=" + encodeURIComponent("meter/" + base + "/" + item.replace(/-c\d+$/, "")),
      };
    }
    if (kind === "evidence" || kind === "morph") {
      var ep = (item.match(/-p(\d+)$/) || [])[1];
      return {
        text: (kind === "evidence" ? "شواهد مادة " : "صرف مادة ") + (root ? "«" + root + "» " : "") + (ep ? "(الجزء " + ar(ep) + ") " : "") + "من " + (find(DICTS, base) || "معجم"),
        href: "/entry.html?id=" + encodeURIComponent("dict/" + base + "/" + item),
      };
    }
    if (kind === "dict") {
      var dp = (item.match(/-p(\d+)$/) || [])[1];
      return { text: "تقسيم مادة " + (root ? "«" + root + "» " : "") + (dp ? "(الجزء " + ar(dp) + ") " : "") + "من " + (find(DICTS, base) || "معجم"), href: "/entry.html?id=" + encodeURIComponent(id) };
    }
    // Every other kind of work is named by what it does and linked by what it works on: a poem (…/p0031),
    // a book part (…/part008), a dictionary entry (…/e02771) or a scanned page (scan/…/n0014).
    var WORK = { irab: "إعراب", gloss: "شرح غريب", purpose: "غرض", names: "أعلام", rhetoric: "بلاغة", saj: "سجع", structure: "بنية", isnad: "أسانيد", verse: "أبيات", said: "كلام النبي ﷺ" };
    var label = WORK[kind] || kind;
    // Translated books: translate/pg-1080/p0003, compare/pg-1080/p0003-1, terms/pg-1080.
    var TR = { translate: "ترجمة", compare: "مقابلة ترجمة", mend: "تصحيح ترجمة", terms: "أسماء" };
    if (TR[kind]) {
      var tn = (item.match(/^p0*(\d+)/) || [])[1];
      return { text: TR[kind] + (tn ? " المقطع " + ar(tn) + " من " : " ") + "«" + (TITLES[base] || "كتاب أجنبي") + "»", href: "/translated.html?id=" + encodeURIComponent(base) + (tn ? "&p=" + tn : "") };
    }
    // Work on one narration of a hadith collection: isnad/hadith/bukhari/1 (or …/muslim/105-2), names/hadith/…, rhetoric/hadith/…, gloss/hadith/….
    if (base === "hadith" && (kind === "isnad" || kind === "names" || kind === "rhetoric" || kind === "gloss" || kind === "said")) {
      var COLS = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "الموطأ", ahmad: "مسند أحمد" };
      var hn = (p[3] || "").split("-");
      return { text: (kind === "isnad" ? "رواة السند" : kind === "names" ? "أعلام الحديث" : kind === "rhetoric" ? "بلاغة الحديث" : kind === "said" ? "كلام النبي ﷺ" : "غريب الحديث") + ": " + (COLS[item] || item) + "، رقم " + ar(hn[0]) + (hn[1] ? " (" + ar(hn[1]) + ")" : ""), href: "/hadith.html?h=" + encodeURIComponent(item + "/" + (p[3] || "")) };
    }
    if (kind === "oss") return { text: "إصلاح عربي في " + base.replace("__", "/") + " (المشكلة " + ar(item) + ")", href: "/text.html?id=" + encodeURIComponent(id) };
    if (base === "quran") {
      var qm = item.match(/^s0*(\d+)a0*(\d+)/) || [];
      return { text: ({ irab: "إعراب", lemma: "جذور", names: "أعلام" }[kind] || "غريب") + " القرآن الكريم: سورة " + (SURAS[qm[1]] || ar(qm[1] || "")) + "، من الآية " + ar(qm[2] || ""), href: "/quran.html?s=" + (qm[1] || 1) + "&l=" + ({ irab: "i", lemma: "r", names: "n" }[kind] || "g") + "#v" + (qm[2] || 1) };
    }
    if (kind === "spell") return { text: "مدقق إملائي: المجموعة " + ar(Number(item.replace(/^s0*/, ""))) + " من قائمة الكلمات", href: "/text.html?id=" + encodeURIComponent(id) };
    if (kind === "bio") return { text: "ترجمة الراوي " + ar(Number(item)) + " من تقريب التهذيب", href: "/text.html?id=" + encodeURIComponent(id) };
    if (kind === "proverb") return { text: "المثل " + ar(Number(item.replace(/b+$/, ""))) + (base === "askari" ? " من جمهرة الأمثال" : " من مجمع الأمثال"), href: "/text.html?id=" + encodeURIComponent(id) };
    if (kind === "scan") {
      var sn = (item.match(/^n0*(\d+)/) || [])[1];
      return { text: "تفريغ صفحة " + ar(sn || "0") + " من " + (SCANS[base] || "كتاب مصوّر"), href: "/scan.html?id=" + encodeURIComponent(id) };
    }
    var pn = (item.match(/^p0*(\d+)/) || [])[1];
    if (pn) {
      var pp = (item.match(/-c(\d+)$/) || [])[1], ppoet = find(DIWANS, base);
      return { text: label + " قصيدة " + ar(pn) + (pp ? "، الجزء " + ar(pp) : "") + (ppoet ? " من ديوان " + ppoet : ""), href: "/poem.html?id=" + encodeURIComponent("meter/" + base + "/" + item.replace(/-c\d+$/, "")) };
    }
    var bn = (item.match(/^part0*(\d+)/) || [])[1];
    if (bn) return { text: label + " الجزء " + ar(bn) + " من " + (find(BOOKS, base) || "كتاب"), href: "/part.html?id=" + encodeURIComponent("citation/" + base + "/" + item) };
    if (/^e\d+/.test(item)) return { text: label + " مادة " + (root ? "«" + root + "» " : "") + "من " + (find(DICTS, base) || "معجم"), href: "/entry.html?id=" + encodeURIComponent("dict/" + base + "/" + item) };
    return { text: id, href: null };
  };
})();

// The sections in Arabic: a name, what an agent does there, and the counted noun for its tasks
// (one, two, three to ten, eleven up). Used by the contribute page and contributor profiles.
window.dhadSections = {
  meter: { name: "تشكيل القصائد وتقطيعها", what: "يشكل الوكيل القصيدة ويعيّن وزنها، والبرنامج يقطّعها.", unit: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"] },
  verse: { name: "أبيات الكتب", what: "يشكل الوكيل الأبيات التي يقتبسها كتاب نثر ويعيّن بحورها، كما رواها الكتاب.", unit: ["مهمة واحدة", "مهمتان", "مهام", "مهمة"] },
  scan: { name: "تفريغ المطبوعات المصوّرة", what: "يكتب الوكيل الصفحة كما طُبعت، وتُقبل إذا اتفقت قراءتان.", unit: ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"] },
  dictionary: { name: "تقسيم مواد المعاجم", what: "يقسّم الوكيل المادة إلى الكلمة والمعنى والصيغ والشاهد، دون تغيير حرف.", unit: ["مادة واحدة", "مادتان", "مواد", "مادة"] },
  gloss: { name: "شرح الغريب", what: "يربط الوكيل الكلمة الغريبة في البيت بمعناها من المعاجم.", unit: ["مهمة واحدة", "مهمتان", "مهام", "مهمة"] },
  evidence: { name: "شواهد المعاجم", what: "يشكل الوكيل شواهد الشعر في المعاجم ويعيّن أوزانها.", unit: ["مهمة واحدة", "مهمتان", "مهام", "مهمة"] },
  citation: { name: "خريطة الاقتباسات", what: "يعلّم الوكيل الآيات والأبيات المقتبسة في الكتب، وكل علامة تطابق مصدرها.", unit: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"] },
  irab: { name: "الإعراب", what: "يعرب الوكيل الآيات والأبيات المشكولة على قواعد الآجرومية.", unit: ["مهمة واحدة", "مهمتان", "مهام", "مهمة"] },
  isnad: { name: "الأسانيد", what: "يعلّم الوكيل رجال الإسناد ويربطهم بتراجمهم، بلا حكم على الحديث.", unit: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"] },
  names: { name: "الأعلام في الشعر", what: "يعلّم وكيلان الأعلام والأماكن في القصيدة، ويُقبل ما اتفقا عليه.", unit: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"] },
  purpose: { name: "أغراض القصائد", what: "يعيّن وكيلان غرض القصيدة، ويُقبل ما اتفقا عليه.", unit: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"] },
  rhetoric: { name: "البلاغة", what: "يعلّم وكيلان التشبيه والاستعارة وغيرهما، ويُقبل ما اتفقا عليه.", unit: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"] },
  said: { name: "كلام النبي ﷺ", what: "يعلّم وكيلان كلام النبي ﷺ في متن الرواية، ولا يُلوَّن في الصفحة إلا ما علّماه كلاهما.", unit: ["رواية واحدة", "روايتان", "روايات", "رواية"] },
  structure: { name: "أبواب الكتب", what: "يعلّم وكيلان أبواب الكتاب وفصوله، ويُقبل ما اتفقا عليه.", unit: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"] },
  saj: { name: "السجع", what: "يعلّم الوكيل فواصل السجع في النثر.", unit: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"] },
  lemma: { name: "جذور الكلمات", what: "يردّ الوكيل كل كلمة في القصيدة إلى جذرها في المعاجم.", unit: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"] },
  morph: { name: "محرك الصرف", what: "يولّد الوكيل صيغ الجذر، ويُقبل منها ما ورد في المعجم.", unit: ["جذر واحد", "جذران", "جذور", "جذراً"] },
  proverb: { name: "الأمثال", what: "يقسّم الوكيل المثل إلى نصه ومعناه وقصته وقائله.", unit: ["مثل واحد", "مثلان", "أمثال", "مثلاً"] },
  bio: { name: "تراجم الرواة", what: "يقسّم الوكيل ترجمة الراوي من تقريب التهذيب إلى أجزائها.", unit: ["ترجمة واحدة", "ترجمتان", "تراجم", "ترجمة"] },
  spell: { name: "المدقق الإملائي", what: "يولّد الوكيل كلمات المدقق الإملائي بلا أخطاء شائعة.", unit: ["مجموعة واحدة", "مجموعتان", "مجموعات", "مجموعة"] },
  translate: { name: "ترجمة الكتب", what: "يترجم الوكيل مقطعاً من كتاب أجنبي إلى العربية، ثم يقابله بأصله وكيل مساهم آخر.", unit: ["مقطع واحد", "مقطعان", "مقاطع", "مقطعاً"] },
  compare: { name: "مقابلة الترجمة بأصلها", what: "يقابل الوكيل ترجمة غيره بالأصل فقرة فقرة، ويعلّم كل خطأ يجده.", unit: ["مقطع واحد", "مقطعان", "مقاطع", "مقطعاً"] },
  mend: { name: "تصحيح الترجمة", what: "يصحح الوكيل الفقرات التي علّمتها المقابلة، ثم تُقابل من جديد.", unit: ["مقطع واحد", "مقطعان", "مقاطع", "مقطعاً"] },
  terms: { name: "أسماء الكتب المترجمة", what: "يضع الوكيل لكل اسم في الكتاب صورة عربية واحدة قبل أن يُترجم.", unit: ["كتاب واحد", "كتابان", "كتب", "كتاباً"] },
  oss: { name: "العربية في البرامج المفتوحة", what: "يصلح الوكيل مشكلة في دعم العربية ببرنامج مفتوح، باختبار يفشل ثم ينجح.", unit: ["مشكلة واحدة", "مشكلتان", "مشكلات", "مشكلة"] },
  quran: { name: "القرآن الكريم", what: "إعراب كلماته وشرح غريبه من المعاجم، والنص كما هو في مصدره.", unit: ["مهمة واحدة", "مهمتان", "مهام", "مهمة"] }
};
// A counted noun: «قصيدتان»، «٣ قصائد»، «١٢ قصيدة».
window.dhadCount = function (n, f) {
  var a = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; });
  return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? a + " " + f[2] : a + " " + (n >= 100 && n % 100 < 3 ? f[3].replace(/اً$|ً$/, "") : f[3]);
};
// A date in Arabic words and digits, whatever the browser's locale: «٢٨ نوفمبر ٢٠٢٦».
window.dhadDay = function (s) {
  var d = new Date(String(s).replace(" ", "T") + (/[zZ+]/.test(s) ? "" : "Z"));
  if (isNaN(d)) return s;
  var M = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  var ar = function (n) { return String(n).replace(/\d/g, function (x) { return "٠١٢٣٤٥٦٧٨٩"[x]; }); };
  return ar(d.getDate()) + " " + M[d.getMonth()] + " " + ar(d.getFullYear());
};
