(function () {
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ar = function (n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  function arc(r, a0, a1) {
    var p = function (a) { return (50 + r * Math.sin(a)).toFixed(2) + " " + (50 - r * Math.cos(a)).toFixed(2); };
    return "M" + p(a0) + " A" + r + " " + r + " 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 1 " + p(a1);
  }
  // the seal: outer ring = sources (green agree, ochre differ), inner = agents (dashed waits), number in the middle
  function seal(P) {
    var o = "", n = P.s[0], g = n > 1 ? 0.18 : 0, k, d = 0;
    for (k = 0; k < n; k++) o += '<path class="o ' + (k < P.s[1] ? "ok" : "df") + '" style="--d:' + (d++ * 90) + 'ms" d="' + (n === 1 ? arc(44, 0, 6.2831) : arc(44, k / n * 6.2831 + g / 2, (k + 1) / n * 6.2831 - g / 2)) + '"/>';
    for (k = 0; k < P.a[0]; k++) o += '<path class="i ' + (k < P.a[1] ? "ok" : "w") + '" style="--d:' + (d++ * 90 + 150) + 'ms" d="' + arc(32, k / P.a[0] * 6.2831 + 0.2, (k + 1) / P.a[0] * 6.2831 - 0.2) + '"/>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="44"/><circle class="bg" cx="50" cy="50" r="32"/>' + o +
      (P.q ? '<path class="star" d="M50 36l3.6 7.4 8.2 1.2-5.9 5.8 1.4 8.1L50 54.6l-7.3 3.9 1.4-8.1-5.9-5.8 8.2-1.2z"/>' : '<text x="50" y="51" text-anchor="middle" dominant-baseline="central">' + ar(n) + "</text>") + "</svg>";
  }
  document.querySelectorAll(".opt").forEach(function (opt) {
    var card = opt.querySelector(".card"), sc = [].slice.call(opt.querySelectorAll(".sc")), tabs = [].slice.call(opt.querySelectorAll(".tb button"));
    var T = [], cur = 0, hold = false;
    card.addEventListener("mouseenter", function () { hold = true; }); card.addEventListener("mouseleave", function () { hold = false; });
    tabs.forEach(function (b, k) { b.addEventListener("click", function () { play(k); }); });
    function at(ms, f) { T.push(setTimeout(f, ms)); }
    function play(k) {
      T.forEach(clearTimeout); T = []; cur = k;
      var s = sc[k], P = PROOF[k], steps = [].slice.call(s.querySelectorAll("[data-st]"));
      var n = steps.reduce(function (m, x) { return Math.max(m, +x.dataset.st + 1); }, 0), ws = +s.dataset.ws || 450;
      sc.forEach(function (x, j) { x.classList.toggle("show", j === k); });
      tabs.forEach(function (b, j) { b.setAttribute("aria-pressed", String(j === k)); b.style.setProperty("--t", "0"); });
      steps.forEach(function (x) { x.classList.remove("on"); }); s.removeAttribute("data-at");
      card.classList.remove("done");
      opt.querySelector(".src").textContent = P.src;
      opt.querySelector(".seal").innerHTML = seal(P);
      opt.querySelector(".cap").textContent = P.cap;
      if (still) { steps.forEach(function (x) { x.classList.add("on"); }); s.dataset.at = n - 1; card.classList.add("done"); return; }
      var end = 500 + n * ws + 300, total = end + 3800;
      tabs[k].style.setProperty("--dur", total + "ms"); void tabs[k].offsetWidth; tabs[k].style.setProperty("--t", "1");
      for (var q = 0; q < n; q++) (function (q) { at(500 + q * ws, function () { steps.forEach(function (x) { if (+x.dataset.st === q) x.classList.add("on"); }); s.dataset.at = q; }); })(q);
      at(end, function () { card.classList.add("done"); });
      at(total, function next() { if (hold) { at(1200, next); return; } play((cur + 1) % sc.length); });
    }
    play(0);
  });
})();
