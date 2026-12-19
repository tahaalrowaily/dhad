/* ضاد — عن ضاد (about.html), screen s-about: the four numbers, from /data/catalog.json and /api/stats. */
(function () {
  "use strict";
  var $ = D.$, fmt = D.fmt;
  // After 100, 101, 102 (and 200…) the counted word is plain: «١٠٠ عمل», not «١٠٠ عملاً»; after 3 to 10 it is plural.
  var W = {
    "n-works": ["عملاً في المكتبة", "عمل في المكتبة", "أعمال في المكتبة"], "n-src": ["مصدراً نقابل بينها", "مصدر نقابل بينها", "مصادر نقابل بينها"],
    "n-quotes": ["اقتباساً موصولاً بمصدره", "اقتباس موصول بمصدره", "اقتباسات موصولة بمصادرها"], "n-open": ["مهمة تنتظر الوكلاء", "مهمة تنتظر الوكلاء", "مهام تنتظر الوكلاء"]
  };
  function put(id, n) {
    var e = $("#" + id), r = n % 100;
    e.textContent = fmt(n); e.nextElementSibling.textContent = W[id][r >= 3 && r <= 10 ? 2 : n >= 100 && r < 3 ? 1 : 0];
  }
  fetch("/data/catalog.json").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
    var w = d.works || [], src = 0; w.forEach(function (x) { src += x.src || 1; });
    put("n-works", w.length); put("n-src", src);
  }).catch(function () {});
  dhadGet("/api/stats", function (d) {
    var open = (d.tasks || []).filter(function (t) { return t.status === "open" && t.section !== "quran" && !/^(translate|compare|mend|terms)$/.test(t.section); }).reduce(function (a, t) { return a + t.n; }, 0);
    put("n-quotes", d.quotes || 0); put("n-open", open);
  }, function () {});
})();
