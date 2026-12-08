// Direction C behaviours: the menu, light/dark, the layer switches over a text, and opening one line's sheet.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  try { var t = localStorage.getItem("c-theme"); if (t) root.dataset.theme = t; } catch (e) {}
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-c-menu]");
    if (b) { var top = b.closest(".c-top"); top.classList.toggle("open"); b.setAttribute("aria-expanded", top.classList.contains("open")); return; }
    b = e.target.closest("[data-c-theme]");
    if (b) { root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark"; try { localStorage.setItem("c-theme", root.dataset.theme); } catch (x) {} return; }
    // Layer switches: each chip shows or hides one kind of work under every line of the text.
    b = e.target.closest(".lay [data-l]");
    if (b) {
      var box = b.closest("[data-layers]"), l = b.dataset.l;
      if (l === "all") { var on = !b.classList.contains("on"); $$(".lay [data-l]", box).forEach(function (c) { c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); box.classList.toggle("show-" + c.dataset.l, on && c.dataset.l !== "all"); }); return; }
      b.classList.toggle("on"); b.setAttribute("aria-pressed", b.classList.contains("on")); box.classList.toggle("show-" + l, b.classList.contains("on"));
      return;
    }
    // A line's sheet: every part of the work on that one line, opened under it.
    b = e.target.closest("[data-sheet]");
    if (b) {
      var id = b.dataset.sheet, sh = document.getElementById(id); if (!sh) return;
      var open = sh.hidden; $$(".vsheet").forEach(function (s) { s.hidden = true; }); $$("[data-sheet]").forEach(function (x) { x.setAttribute("aria-expanded", "false"); x.closest(".cv") && x.closest(".cv").classList.remove("open"); });
      sh.hidden = !open; b.setAttribute("aria-expanded", open); if (open && b.closest(".cv")) b.closest(".cv").classList.add("open");
      if (open) { $$(".beats,.bar,.seal,.rv", sh).forEach(function (x) { x.classList.add("in"); }); if (!e.target.closest(".vsheet")) sh.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      return;
    }
    // Part tabs inside a sheet.
    b = e.target.closest(".ptabs [data-p]");
    if (b) {
      var g = b.closest(".vsheet,.pcard-group,[data-ptabs]");
      $$(".ptabs [data-p]", g).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
      $$(".ppane", g).forEach(function (p) { p.hidden = p.dataset.p !== b.dataset.p; if (!p.hidden) $$(".beats,.bar,.rv", p).forEach(function (x) { x.classList.add("in"); }); });
    }
  });
})();
