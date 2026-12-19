/* ضاد — البيانات (data.html), screen s-data: the data version of today, and the vowelling programs' ranking in short
   (the whole table is on programs.html). Copy buttons are the shell's [data-copy]. */
(function () {
  "use strict";
  var $ = D.$, fmt = D.fmt, ar = D.ar, esc = D.esc;
  fetch("/data/version.json").then(function (r) { return r.json(); }).then(function (v) {
    var e = $("#dver"); if (e) e.textContent = "اليوم: " + ar(v.version.split(".").join("/"));
  }).catch(function () {});

  // the programs, ranked as on programs.html: after 50 lines they had not seen, the fewest wrong letters first
  var RANK_MIN = 50;
  function pct(x) { return x == null ? "—" : ar((Math.round(x * 1000) / 10).toFixed(1).replace(".", "٫")) + "٪"; }
  var scores = fetch("https://raw.githubusercontent.com/tahaalrowaily/dhad/main/data/programs/scores.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { programs: [] }; }).catch(function () { return { programs: [] }; });
  var reg = fetch("/api/programs").then(function (r) { if (!r.ok) throw r.status; return r.json(); });
  Promise.all([scores, reg]).then(function (v) {
    var byId = {};
    ((v[0] || {}).programs || []).forEach(function (p) { byId[p.id] = p; });
    var list = (v[1].programs || []).map(function (p) { return Object.assign({}, p, byId[p.id] || {}); });
    var ranked = list.filter(function (p) { return p.hidden && p.hidden_lines >= RANK_MIN; }).sort(function (a, b) { return a.hidden.der - b.hidden.der; });
    var rest = list.filter(function (p) { return ranked.indexOf(p) < 0; });
    var rows = ranked.concat(rest).slice(0, 5).map(function (p, i) {
      var h = p.hidden && p.hidden_lines >= RANK_MIN, der = h ? p.hidden.der : p.practice && p.practice.der;
      return "<tr" + (h ? "" : ' class="unranked"') + '><td class="rk' + (h ? "" : " un") + '">' + (h ? fmt(i + 1) : "") + "</td><td><b>" + esc(p.name) + "</b><small>" + esc(p.owner) + "</small></td>" +
        '<td><div class="bar"><i class="d" style="width:' + (der == null ? 0 : Math.max(2, Math.round(der * 100))) + '%;background:var(--rubric)"></i></div><small class="num">' + (der == null ? "" : "خطأ " + pct(der) + "، ") + (der == null ? (p.error ? "تعذّر تشغيله" : "لم يُقَس بعد") : h ? "على أشطر لم يرها" : "على أبيات التدريب") + "</small></td>" +
        '<td class="num"><small class="only-s">أشطر لم يرها</small>' + fmt(p.hidden_lines || 0) + "</td></tr>";
    });
    rows.push('<tr><td class="rk un">' + fmt(rows.length + 1) + '</td><td><b>برنامجك؟</b><small>سجّله، ويُقاس كل أسبوع</small></td><td colspan="2"><a href="/programs.html#enter">القواعد وطريقة الإدخال</a></td></tr>');
    $("#prog").innerHTML = rows.join("");
  }).catch(function (e) {
    var td = document.createElement("td"); td.colSpan = 4; $("#prog").innerHTML = ""; $("#prog").appendChild(document.createElement("tr")).appendChild(td);
    dhadError(td, "تعذّر تحميل البرامج", function () { location.reload(); }, e);
  });
})();
