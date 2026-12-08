// The layers bar of the book part page, in the same look as the parts bar (parts.js): one button per layer of
// work on the text, each with its count, turned on and off on its own. The layers nobody has worked on yet are
// one line under the bar; a name there opens a ready prompt to give it to one's own agent. Under the bar, the key of every layer that
// is on: its colours, and for the layers that rest on agreement, what a solid and a dashed line mean.
//
//   dhadLayers(el, [{ k, name, n, on, tasks, agree, key: [{ name, c }], toggle(on) }])
//
// k names the layer: while it is on, <body> has the class "L-<k>". c is a colour number, 1 to 6 (var(--k1)…).
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return AR[d]; }); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  var TASK = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على هذه المهمة:";

  var css = document.createElement("style");
  css.textContent =
    ":root{--k1:var(--lapis);--k2:var(--ok);--k3:var(--warn);--k4:var(--bad);--k5:var(--gold);--k6:color-mix(in srgb,var(--lapis) 55%,var(--bad))}" +
    ".layers-bar .lay{position:static;margin-top:12px}" +
    ".lay-zero{margin:8px 0 0;padding:6px 14px;border-radius:12px;border:2px dashed var(--rule);color:var(--ink-2);font-size:.86rem;line-height:2.1}" +
    ".lay-zero button{font:inherit;font-weight:700;color:var(--ink);background:none;border:0;border-radius:8px;padding:2px 6px;margin-inline-start:4px;cursor:pointer;display:inline-flex;gap:6px;align-items:center}" +
    ".lay-zero button:hover,.lay-zero button[aria-expanded=\"true\"]{background:var(--rule-2)}" +
    ".lay-zero button i{width:8px;height:8px;border-radius:2px;transform:rotate(45deg);background:var(--c)}" +
    ".layer-key{display:grid;gap:2px;margin-top:8px;font-size:.84rem;color:var(--ink-2)}" +
    ".layer-key:empty{display:none}" +
    ".layer-key b{color:var(--ink);font-weight:700;margin-inline-end:4px}" +
    ".layer-key .sw{display:inline-block;width:.9em;height:.9em;border-radius:3px;vertical-align:-.1em;margin-inline:8px 4px;background:color-mix(in srgb,var(--c) 25%,transparent);border-bottom:2px solid var(--c)}" +
    ".layer-key .ln{display:inline-block;width:2em;vertical-align:.25em;margin-inline:8px 4px;border-bottom:2px solid var(--ink-2)}" +
    ".layer-key .ln.d{border-bottom-style:dashed}" +
    ".layer-empty{margin-top:10px;background:var(--sheet);border:2px solid var(--rule);border-inline-start:4px solid var(--c,var(--teal));border-radius:16px;padding:12px 16px;font-size:.92rem;line-height:1.9}" +
    ".layer-empty code{display:block;direction:ltr;text-align:left;white-space:normal;overflow-wrap:anywhere;margin:8px 0;font-size:.8rem;background:var(--paper);border-radius:10px;padding:8px 10px}" +
    ".layer-empty .acts{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}" +
    ".layer-empty .give{background:var(--fill-terra);border-color:var(--fill-terra);color:#FFF8EE}" +
    ".layer-empty a{color:var(--teal);font-weight:700}" +
    // Marked words (.w) on the poem page and marked stretches on the book page: a tint and a line in the
    // label's colour, solid once three owners agree and dashed while fewer have.
    "body.L-names .w[data-nm]{background:color-mix(in srgb,var(--cn) 16%,transparent);border-bottom:2px solid var(--cn);border-radius:2px}" +
    "body.L-names .w[data-nm].np{border-bottom-style:dashed}" +
    "body.L-rhetoric .w[data-rh]{text-decoration:underline 2px var(--cr);text-underline-offset:.5em;text-decoration-skip-ink:none}" +
    "body.L-rhetoric .w[data-rh].rp{text-decoration-style:dashed}" +
    "body.L-lemma .half{line-height:2.7}" +
    "body.L-lemma .w[data-root]{position:relative}" +
    "body.L-lemma .w[data-root]::after{content:attr(data-root);position:absolute;top:100%;inset-inline:-1em;margin-top:-.15em;text-align:center;font-family:var(--f-body);font-size:.5em;line-height:1;color:var(--lapis);white-space:nowrap;pointer-events:none}" +
    "body.L-lemma .w[data-root].lp::after{opacity:.6}" +
    ".mk{border-radius:2px}" +
    "body.L-structure .mk.structure,body.L-isnad .mk.isnad{background:color-mix(in srgb,var(--c) 14%,transparent);border-bottom:2px solid var(--c)}" +
    "body.L-structure .mk.structure.pend,body.L-isnad .mk.isnad.pend{border-bottom-style:dashed}" +
    "@media (forced-colors:active){.lay-zero button i{forced-color-adjust:none}}";
  document.head.appendChild(css);

  window.dhadLayers = function (el, items) {
    items = items.filter(function (it) { return it.n || (it.tasks && it.tasks.length); });
    if (!items.length) { el.innerHTML = ""; return; }
    var C = { quotes: "#0F4C5C", slips: "#A3362A", editions: "#8A5200", verse: "#7A4E9C", saj: "#2F6B47", structure: "#1F5F8B", isnad: "#B24A27" };
    var zero = items.filter(function (it) { return !it.n; });
    el.className = "layers-bar";
    el.innerHTML = '<div class="lay" role="group" aria-label="طبقات النص"><b>أظهر في النص:</b>' + items.map(function (it, i) {
      return it.n ? '<button type="button" data-i="' + i + '" aria-pressed="' + !!it.on + '"' + (it.on ? ' class="on"' : "") + ' style="--c:' + (C[it.k] || "#0F4C5C") + '"><i aria-hidden="true"></i>' + esc(it.name) + '<span class="n">' + ar(it.n) + "</span></button>" : "";
    }).join("") + "</div>" +
      (zero.length ? '<p class="lay-zero">لم يعمل عليها وكيل بعد في هذا النص:' + items.map(function (it, i) { return it.n ? "" : '<button type="button" data-i="' + i + '" aria-expanded="false" style="--c:' + (C[it.k] || "#0F4C5C") + '"><i aria-hidden="true"></i>' + esc(it.name) + "</button>"; }).join("") + "</p>" : "") +
      '<div class="layer-key" aria-live="polite"></div><div class="layer-empty" hidden></div>';
    var keyEl = el.querySelector(".layer-key"), emptyEl = el.querySelector(".layer-empty");
    function key() {
      var on = items.filter(function (it) { return it.n && it.on; });
      keyEl.innerHTML = on.filter(function (it) { return it.key && it.key.length; }).map(function (it) {
        return "<div><b>" + esc(it.name) + ":</b>" + it.key.map(function (x) { return '<i class="sw" style="--c:var(--k' + x.c + ')"></i>' + esc(x.name); }).join("") + "</div>";
      }).join("") + (on.some(function (it) { return it.agree; }) ? '<div><i class="ln"></i>اتفق عليه ثلاثة مساهمين أو أكثر <i class="ln d"></i>ينتظر أن يؤكّده غيرهم</div>' : "");
    }
    items.forEach(function (it) { document.body.classList.toggle("L-" + it.k, !!(it.n && it.on)); if (it.n && it.toggle) it.toggle(!!it.on); });
    key();
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-i]");
      if (!b) return;
      var it = items[+b.getAttribute("data-i")];
      if (!it.n) {
        // A layer nobody has done: the prompt that gives its first open task to one's own agent.
        var open = b.getAttribute("aria-expanded") !== "true";
        el.querySelectorAll(".lay-zero button").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
        b.setAttribute("aria-expanded", open);
        emptyEl.hidden = !open; emptyEl.style.setProperty("--c", b.style.getPropertyValue("--c"));
        if (open) {
          var cmd = TASK + " node packages/cli/src/dhad.ts next --task " + it.tasks[0];
          emptyEl.innerHTML = "لم يعمل وكيل على «" + esc(it.name) + "» في هذا النص بعد. انسخ التعليمات وألصقها في وكيلك، فيعمل على هذه المهمة:<code>" + esc(it.tasks[0]) + '</code><div class="acts"><button type="button" class="give">انسخ التعليمات</button><a href="/contribute.html">كيف أبدأ؟</a></div>';
          emptyEl.querySelector("button").addEventListener("click", function (ev) {
            var btn = ev.currentTarget;
            try { navigator.clipboard.writeText(cmd).then(function () { btn.textContent = "نُسخت"; }); } catch (x) { }
          });
        }
        return;
      }
      it.on = !it.on;
      b.setAttribute("aria-pressed", it.on); b.classList.toggle("on", it.on);
      document.body.classList.toggle("L-" + it.k, it.on);
      if (it.toggle) it.toggle(it.on);
      key();
    });
  };
})();
