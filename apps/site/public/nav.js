// The site's one menu. Every page has an empty <header class="top"> and loads this file right after it,
// so the top menu is the same everywhere, and every library page gets the same second row of sections
// with the current one marked.
(function () {
  var path = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
  // Which library section a page belongs to (an item page counts as its section).
  var LIB = { "/library": "all", "/browse": "diwans", "/poem": "diwans", "/books": "books", "/part": "books", "/dictionaries": "dicts", "/entry": "dicts", "/slips": "slips", "/sources": "sources", "/scan": "scans" };
  // The narrators and proverbs share one page, told apart by ?s= or by the item's id.
  if (path === "/text") LIB["/text"] = /proverb/.test(location.search) ? "proverbs" : /oss/.test(location.search) ? "oss" : "narrators";
  var lib = LIB[path] || null;
  var main = lib ? "library" : path === "/community" ? "community" : path === "/quality" ? "quality" : path === "/programs" ? "programs" : path === "/" || path === "/index" ? "home" : "";
  var home = main === "home";

  var MAIN = [
    { id: "join", href: home ? "#join" : "/#join", label: "ساهم بوكيلك", cta: true },
    { id: "library", href: "/library.html", label: "المكتبة" },
    { id: "verify", href: home ? "#verify" : "/#verify", label: "تحقق من نص" },
    { id: "community", href: "/community.html", label: "المساهمون" },
    { id: "quality", href: "/quality.html", label: "الجودة" },
    { id: "programs", href: "/programs.html", label: "برامج التشكيل" },
  ];
  var LIBRARY = [
    { id: "all", href: "/library.html", label: "كل المكتبة" },
    { id: "diwans", href: "/browse.html", label: "الدواوين" },
    { id: "books", href: "/books.html", label: "الكتب" },
    { id: "dicts", href: "/dictionaries.html", label: "المعاجم" },
    { id: "narrators", href: "/text.html?s=bio", label: "الرواة" },
    { id: "proverbs", href: "/text.html?s=proverb", label: "الأمثال" },
    { id: "scans", href: "/scan.html", label: "مطبوعات مصوّرة" },
    { id: "oss", href: "/text.html?s=oss", label: "إصلاحات عربية" },
    { id: "slips", href: "/slips.html", label: "أخطاء محتملة" },
    { id: "sources", href: "/sources.html", label: "اقترح مصدراً" },
  ];
  var a = function (it, on) {
    return '<a href="' + it.href + '"' + (it.cta ? ' class="cta"' : "") + (on ? ' aria-current="page"' : "") + ">" + it.label + "</a>";
  };

  // The menu's own styles, so it looks the same whatever stylesheets a page loads.
  if (!document.getElementById("nav-css")) {
    var st = document.createElement("style");
    st.id = "nav-css";
    st.textContent = ":root{--head-h:58px}\nheader.top .bar1{flex-wrap:nowrap}\n.mainnav,.libnav nav{display:flex;gap:2px;align-items:center;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}\n.mainnav::-webkit-scrollbar,.libnav nav::-webkit-scrollbar{display:none}\n.mainnav a,.libnav a{flex:none;color:var(--ink);text-decoration:none;padding:5px 11px;border-radius:999px;font-size:.93rem;white-space:nowrap}\n.mainnav a:hover,.libnav a:hover{background:var(--paper)}\n.mainnav a[aria-current]{color:var(--lapis);background:var(--lapis-soft)}\n.mainnav a,.libnav a{font-weight:500}\nheader.top .wrap{max-width:1100px;margin-inline:auto;padding-inline:16px;box-sizing:border-box}\n.mainnav a.cta{border:1px solid var(--lapis);color:var(--lapis);font-weight:500}\n.libnav{border-top:1px solid var(--rule);background:var(--paper)}\nheader.top .libnav nav{flex-wrap:nowrap;justify-content:flex-start;padding-block:6px;gap:2px}\n.libnav a{font-size:.88rem;color:var(--ink-2)}\n.libnav a[aria-current]{color:var(--sheet);background:var(--lapis)}\n@media (max-width:640px){\n  header.top .bar1{flex-wrap:wrap;gap:6px}\n  .mainnav{width:100%;margin-inline:-6px}\n  .mainnav a{padding:5px 9px;font-size:.88rem}\n  .libnav a{padding:4px 9px;font-size:.84rem}\n}\n@media (max-width:400px){\n  .mainnav a{padding:4px 7px;font-size:.84rem}\n  .libnav a{padding:4px 7px;font-size:.8rem}\n}";
    document.head.appendChild(st);
  }

  var header = document.querySelector("header.top");
  if (!header) return;
  header.innerHTML =
    '<div class="wrap bar1">' +
      '<a class="brand" href="' + (home ? "#top" : "/") + '"><b>ضاد</b><span>تراث عربي موثّق، مفتوح للجميع</span></a>' +
      '<nav class="mainnav" aria-label="القائمة الرئيسية">' + MAIN.map(function (it) { return a(it, it.id === main); }).join("") + "</nav>" +
    "</div>" +
    (lib ? '<div class="libnav"><nav class="wrap" aria-label="أقسام المكتبة">' + LIBRARY.map(function (it) { return a(it, it.id === lib); }).join("") + "</nav></div>" : "");

  // Sticky parts of a page sit below the header, whatever its height.
  var set = function () { document.documentElement.style.setProperty("--head-h", header.offsetHeight + "px"); };
  set();
  window.addEventListener("resize", set);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);
})();
