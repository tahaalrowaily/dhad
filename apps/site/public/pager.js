// A page navigator for anything read in pages (a scanned book, a book's parts, a diwan's poems):
// first, previous, "page [n] of N" with a box to jump, next, last; a strip of nearby pages coloured by
// status when known; and the arrow keys (in Arabic, the left arrow turns to the next page).
//   dhadPager(el, { n, first, last, url(n), noun: "صفحة", statuses: { n: "done" | "worked" }, legend: [waiting, worked, done] })
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(x) { return String(x).replace(/[0-9]/g, function (d) { return AR[d]; }); }
  function toLatin(s) { return String(s).replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }); }

  // Its look is in site.css (.dpager, .dstrip).
  var keysBound = false;
  window.dhadPager = function (el, o) {
    if (!el) return;
    var link = function (n, label, cls) {
      return n < o.first || n > o.last || n === o.n ? '<span class="off' + (cls ? " " + cls : "") + '">' + label + "</span>" : '<a class="' + (cls || "") + '" href="' + o.url(n) + '">' + label + "</a>";
    };
    var html = '<nav class="dpager" aria-label="التنقل بين الصفحات">' +
      link(o.first, "الأولى", "far") + link(o.n - 1, "→ السابقة") +
      '<form><label>' + (o.noun || "صفحة") + ' <input inputmode="numeric" aria-label="رقم ' + (o.noun || "الصفحة") + '" value="' + ar(o.n) + '"></label><span class="muted">من ' + ar(o.last) + "</span></form>" +
      link(o.n + 1, "التالية ←") + link(o.last, "الأخيرة", "far") + "</nav>";
    if (o.statuses) {
      var from = Math.max(o.first, o.n - 8), to = Math.min(o.last, o.n + 8), strip = "";
      for (var k = from; k <= to; k++) strip += '<a href="' + o.url(k) + '"' + (k === o.n ? ' aria-current="page"' : "") + ' class="' + (o.statuses[k] || "") + '">' + ar(k) + "</a>";
      html += '<div class="dstrip" aria-label="الصفحات القريبة">' + strip + "</div>";
      if (o.legend) html += '<div class="legend" style="margin:-4px 0 12px"><span><i class="here"></i>هذه الصفحة</span><span><i></i>' + o.legend[0] + '</span><span><i class="worked"></i>' + o.legend[1] + '</span><span><i class="done"></i>' + o.legend[2] + "</span></div>";
    }
    el.innerHTML = html;
    el.querySelectorAll("form").forEach(function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = parseInt(toLatin(f.querySelector("input").value), 10);
        if (!isNaN(v) && v >= o.first && v <= o.last) location.href = o.url(v);
      });
    });
    // Load the next page ahead, so turning it is quick.
    if (o.prefetch && o.n < o.last) { var l = document.createElement("link"); l.rel = "prefetch"; l.href = o.prefetch(o.n + 1); document.head.appendChild(l); }
    if (!keysBound) {
      keysBound = true;
      document.addEventListener("keydown", function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
        var cur = window.__dhadPager;
        if (!cur) return;
        if (e.key === "ArrowLeft" && cur.n < cur.last) location.href = cur.url(cur.n + 1);
        if (e.key === "ArrowRight" && cur.n > cur.first) location.href = cur.url(cur.n - 1);
      });
    }
    window.__dhadPager = o;
  };
})();
