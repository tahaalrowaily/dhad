/* ضاد — the library's nine halls as tiles: a hall's name, how many works, and a row of its own books (data/halls.json,
   tools/halls.ts). The library's front and the home page draw the same ones.
   dhadHalls(el, wide): fills el; `wide` is the line for the translated books. Returns a promise of the halls. */
window.dhadHalls = function (el, wide) {
  "use strict";
  var esc = D.esc, fmt = D.fmt;
  var LANG = { en: "الإنجليزية", fr: "الفرنسية", de: "الألمانية", it: "الإيطالية", es: "الإسبانية", pt: "البرتغالية", nl: "الهولندية", ru: "الروسية", la: "اللاتينية", el: "اليونانية", fa: "الفارسية", tr: "التركية", ur: "الأردية", zh: "الصينية", ja: "اليابانية" };
  // a hall of one shelf has said its name
  var names = function (h) { return h.shelves.length > 1 ? h.shelves.slice().sort(function (a, b) { return b.n - a.n; }).map(function (s) { return s.label; }).join("، ") : ""; };
  var tile = function (h) {
    var n = names(h);
    return '<a class="hall" style="--c:var(--' + h.col + ')" href="/library.html?h=' + h.id + '" data-h="' + h.id + '"><span class="hn"><b>' + esc(h.name) + "</b><span>" + fmt(h.n) + "</span></span>" +
      '<span class="shelfrow" aria-hidden="true">' + h.spines.map(function (s, i) { return '<i class="t' + s[2] + '" style="--w:' + s[1] + ";--h:" + (62 + (i * 37 + s[0].length * 11) % 38) + ";--i:" + i + '" data-t="' + esc(s[0]) + '"></i>'; }).join("") + "</span>" +
      '<span class="hs" data-s="' + esc(n) + '">' + (esc(n) || "&nbsp;") + "</span></a>";
  };
  // A spine under the pointer says its title in the hall's own line; nothing moves but the book.
  var say = function (t, s) { var l = t.querySelector(".hs"); l.textContent = s ? s.dataset.t : l.dataset.s || "\u00a0"; l.classList.toggle("on", !!s); };
  el.addEventListener("pointerover", function (e) { var t = e.target.closest(".hall"); if (t && t.querySelector(".hs")) say(t, e.target.closest(".shelfrow i")); });
  el.addEventListener("pointerout", function (e) { var t = e.target.closest(".hall"); if (t && !t.contains(e.relatedTarget) && t.querySelector(".hs")) say(t, null); });
  return fetch("/data/halls.json").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (H) {
    el.innerHTML = H.halls.map(tile).join("");
    // translated books: how many, by shelf, and the languages they come from
    H.foreignReady = fetch("/api/shelf").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      if (!d.shelves || !d.shelves.length) return; H.foreign = {}; var all = 0, langs = {};
      d.shelves.forEach(function (s) { H.foreign[s.subject] = (H.foreign[s.subject] || 0) + s.books; all += s.books; langs[s.lang] = (langs[s.lang] || 0) + s.books; });
      if (wide) { wide.hidden = false; wide.innerHTML = '<span class="hn"><b>كتب مترجمة إلى العربية</b><span>' + fmt(all) + '</span></span><span class="langs" aria-hidden="true">' + Object.keys(langs).sort(function (a, b) { return langs[b] - langs[a]; }).slice(0, 6).map(function (l) { return "<i>" + esc(LANG[l] || l) + "</i>"; }).join("") + "</span>"; }
    }).catch(function () {});
    return H;
  });
};
