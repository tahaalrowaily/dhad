// The layers bar of the reading pages (a poem, a book part, a sura): one chip per layer of work on the text,
// each with its count, turned on and off on its own. A layer nobody has worked on yet stays in the bar,
// dimmed, and opens a ready prompt to give it to one's own agent. Under the bar, the key of every layer that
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
    ".layers{display:flex;gap:6px 8px;flex-wrap:wrap;align-items:center;margin-top:12px}" +
    ".layers .chip{font-size:.84rem;padding:4px 12px}" +
    ".layers .chip.empty{opacity:.55;border-style:dashed}" +
    ".layers .chip.empty small{font-size:.72rem;margin-inline-start:4px}" +
    ".layers .chip.empty[aria-expanded=\"true\"]{opacity:1}" +
    ".layer-key{display:grid;gap:2px;margin-top:8px;font-size:.8rem;color:var(--ink-2)}" +
    ".layer-key:empty{display:none}" +
    ".layer-key b{color:var(--ink);font-weight:500;margin-inline-end:4px}" +
    ".layer-key .sw{display:inline-block;width:.9em;height:.9em;border-radius:3px;vertical-align:-.1em;margin-inline:8px 4px;background:color-mix(in srgb,var(--c) 25%,transparent);border-bottom:2px solid var(--c)}" +
    ".layer-key .ln{display:inline-block;width:2em;vertical-align:.25em;margin-inline:8px 4px;border-bottom:2px solid var(--ink-2)}" +
    ".layer-key .ln.d{border-bottom-style:dashed}" +
    ".layer-empty{margin-top:8px;background:var(--lapis-soft);border-radius:var(--r);padding:10px 14px;font-size:.88rem;line-height:1.8}" +
    ".layer-empty code{display:block;direction:ltr;text-align:left;white-space:normal;overflow-wrap:anywhere;margin:6px 0;font-size:.78rem;background:var(--sheet);border-radius:6px;padding:6px 8px}" +
    ".layer-empty button{font:inherit;font-size:.82rem;border:1px solid var(--lapis);background:var(--sheet);color:var(--lapis);border-radius:999px;padding:2px 12px;cursor:pointer}" +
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
    "@media (forced-colors:active){.layers .chip.empty{opacity:1}}";
  document.head.appendChild(css);

  window.dhadLayers = function (el, items) {
    items = items.filter(function (it) { return it.n || (it.tasks && it.tasks.length); });
    if (!items.length) { el.innerHTML = ""; return; }
    el.innerHTML = '<div class="layers" role="group" aria-label="طبقات النص">' + items.map(function (it, i) {
      return it.n
        ? '<button type="button" class="chip" data-i="' + i + '" aria-pressed="' + !!it.on + '">' + esc(it.name) + '<span class="n">' + ar(it.n) + "</span></button>"
        : '<button type="button" class="chip empty" data-i="' + i + '" aria-expanded="false" title="لم يعمل عليها وكيل بعد">' + esc(it.name) + "<small>لم يُعمل بعد</small></button>";
    }).join("") + '</div><div class="layer-key" aria-live="polite"></div><div class="layer-empty" hidden></div>';
    var keyEl = el.querySelector(".layer-key"), emptyEl = el.querySelector(".layer-empty");
    function key() {
      var on = items.filter(function (it) { return it.n && it.on; });
      keyEl.innerHTML = on.filter(function (it) { return it.key && it.key.length; }).map(function (it) {
        return "<div><b>" + esc(it.name) + ":</b>" + it.key.map(function (x) { return '<i class="sw" style="--c:var(--k' + x.c + ')"></i>' + esc(x.name); }).join("") + "</div>";
      }).join("") + (on.some(function (it) { return it.agree; }) ? '<div><i class="ln"></i>اتفق عليه ثلاثة ملّاك أو أكثر <i class="ln d"></i>ينتظر أن يؤكّده غيرهم</div>' : "");
    }
    items.forEach(function (it) { document.body.classList.toggle("L-" + it.k, !!(it.n && it.on)); if (it.n && it.toggle) it.toggle(!!it.on); });
    key();
    el.querySelector(".layers").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-i]");
      if (!b) return;
      var it = items[+b.getAttribute("data-i")];
      if (!it.n) {
        // A layer nobody has done: the prompt that gives its first open task to one's own agent.
        var open = b.getAttribute("aria-expanded") !== "true";
        el.querySelectorAll(".chip.empty").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
        b.setAttribute("aria-expanded", open);
        emptyEl.hidden = !open;
        if (open) {
          var cmd = TASK + " node packages/cli/src/dhad.ts next --task " + it.tasks[0];
          emptyEl.innerHTML = "لم يعمل وكيل على «" + esc(it.name) + "» في هذا النص بعد. انسخ التعليمات وألصقها في وكيلك، فيعمل على هذه المهمة:<code>" + esc(it.tasks[0]) + '</code><button type="button">انسخ التعليمات</button> <a href="/contribute.html">كيف أبدأ؟</a>';
          emptyEl.querySelector("button").addEventListener("click", function (ev) {
            var btn = ev.currentTarget;
            try { navigator.clipboard.writeText(cmd).then(function () { btn.textContent = "نُسخت"; }); } catch (x) { }
          });
        }
        return;
      }
      it.on = !it.on;
      b.setAttribute("aria-pressed", it.on);
      document.body.classList.toggle("L-" + it.k, it.on);
      if (it.toggle) it.toggle(it.on);
      key();
    });
  };
})();
