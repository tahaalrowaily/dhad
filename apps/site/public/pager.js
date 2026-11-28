// A page navigator for anything read in pages (a scanned book, a book's parts, a diwan's poems):
// first, previous, "page [n] of N" with a box to jump, next, last; a strip of nearby pages coloured by
// status when known; and the arrow keys (in Arabic, the left arrow turns to the next page).
//   dhadPager(el, { n, first, last, url(n), noun: "صفحة", statuses: { n: "done" | "worked" } })
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(x) { return String(x).replace(/[0-9]/g, function (d) { return AR[d]; }); }
  function toLatin(s) { return String(s).replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }); }

  if (!document.getElementById("pager-css")) {
    var st = document.createElement("style");
    st.id = "pager-css";
    st.textContent = ".dpager{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0;font-size:.9rem}" +
      ".dpager a,.dpager span.off{padding:4px 10px;border:1px solid var(--rule);border-radius:6px;text-decoration:none;color:var(--ink)}" +
      ".dpager span.off{color:var(--ink-3,#999);opacity:.5}.dpager a:hover{background:var(--paper)}" +
      ".dpager form{display:flex;align-items:center;gap:6px;margin-inline:6px}.dpager input{width:4.2em;font:inherit;text-align:center;padding:3px;border:1px solid var(--rule);border-radius:6px;background:var(--sheet);color:var(--ink)}" +
      ".dstrip{display:flex;gap:3px;flex-wrap:wrap;margin:-4px 0 10px}.dstrip a{min-width:2.2em;text-align:center;font-size:.75rem;padding:2px 3px;border-radius:4px;border:1px solid var(--rule);text-decoration:none;color:var(--ink-2)}" +
      ".dstrip a.done{background:var(--ok-soft);color:var(--ok);border-color:transparent}.dstrip a.worked{background:var(--lapis-soft);color:var(--lapis);border-color:transparent}" +
      ".dstrip a[aria-current]{background:var(--lapis);color:var(--sheet);border-color:transparent}" +
      "@media (max-width:560px){.dpager .far{display:none}}";
    document.head.appendChild(st);
  }

  var keysBound = false;
  window.dhadPager = function (el, o) {
    if (!el) return;
    var link = function (n, label, cls) {
      return n < o.first || n > o.last || n === o.n ? '<span class="off' + (cls ? " " + cls : "") + '">' + label + "</span>" : '<a class="' + (cls || "") + '" href="' + o.url(n) + '">' + label + "</a>";
    };
    var html = '<nav class="dpager" aria-label="التنقل بين الصفحات">' +
      link(o.first, "الأولى", "far") + link(o.n - 1, "‹ السابقة") +
      '<form><label>' + (o.noun || "صفحة") + ' <input inputmode="numeric" aria-label="رقم ' + (o.noun || "الصفحة") + '" value="' + ar(o.n) + '"></label><span class="muted">من ' + ar(o.last) + "</span></form>" +
      link(o.n + 1, "التالية ›") + link(o.last, "الأخيرة", "far") + "</nav>";
    if (o.statuses) {
      var from = Math.max(o.first, o.n - 8), to = Math.min(o.last, o.n + 8), strip = "";
      for (var k = from; k <= to; k++) strip += '<a href="' + o.url(k) + '"' + (k === o.n ? ' aria-current="page"' : "") + ' class="' + (o.statuses[k] || "") + '">' + ar(k) + "</a>";
      html += '<div class="dstrip" aria-label="الصفحات القريبة">' + strip + "</div>";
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
