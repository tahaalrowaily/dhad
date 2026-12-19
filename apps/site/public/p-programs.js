/* ضاد — برامج التشكيل (programs.html): the ranking of the vowelling programs. The registered programs come from
   /api/programs and their weekly scores from data/programs/scores.json on GitHub. A program is ranked after 50 lines
   it had not seen, the fewest wrong letters first; the rest follow unranked, with their practice score marked as such. */
(function () {
  "use strict";
  var $ = D.$, fmt = D.fmt, ar = D.ar, esc = D.esc;
  var RANK_MIN = 50;
  function pct(x) { return x == null ? "—" : ar((Math.round(x * 1000) / 10).toFixed(1).replace(".", "٫")) + "٪"; }
  function load() {
    var scores = fetch("https://raw.githubusercontent.com/tahaalrowaily/dhad/main/data/programs/scores.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { programs: [] }; }).catch(function () { return { programs: [] }; });
    var reg = fetch("/api/programs").then(function (r) { if (!r.ok) throw r.status; return r.json(); });
    Promise.all([scores, reg]).then(function (v) {
      var s = v[0] || { programs: [] }, byId = {};
      (s.programs || []).forEach(function (p) { byId[p.id] = p; });
      var list = (v[1].programs || []).map(function (p) { return Object.assign({}, p, byId[p.id] || {}); });
      if (s.updated) $("#updated").textContent = "آخر قياس: " + new Date(s.updated + "T12:00:00Z").toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
      var ranked = list.filter(function (p) { return p.hidden && p.hidden_lines >= RANK_MIN; }).sort(function (a, b) { return a.hidden.der - b.hidden.der; });
      var rest = list.filter(function (p) { return ranked.indexOf(p) < 0; });
      function row(p, i) {
        var h = p.hidden || {}, isH = p.hidden && p.hidden_lines >= RANK_MIN;
        // the bar: the hidden score when there is one, else the practice score marked as such; it is the share of wrong letters
        var der = isH ? h.der : p.practice && p.practice.der, on = isH ? "على أشطر لم يرها" : "على أبيات التدريب";
        var src = '<a href="https://github.com/' + esc(p.repo) + "/tree/" + esc(p.commit) + (p.dir ? "/" + esc(p.dir) : "") + '" rel="noopener"><code>' + esc(p.repo) + "@" + esc(String(p.commit).slice(0, 7)) + "</code></a>";
        var note = p.error ? '<small class="e">' + esc(p.error) + "</small>" : !p.scored_at ? "<small>لم يُقَس بعد</small>" : p.hidden_lines < RANK_MIN ? "<small>يُرتَّب بعد " + fmt(RANK_MIN) + " شطراً</small>" : "";
        return "<tr" + (i == null ? ' class="unranked"' : "") + '><td class="rk' + (i == null ? " un" : "") + '">' + (i == null ? "" : fmt(i + 1)) + "</td><td><b>" + esc(p.name) + "</b><small>" + esc(p.owner) + "، " + src + "</small>" + note +
            '<small class="only-s">دون أواخر الكلم ' + pct(h.der_no_end) + "، كلمات فيها خطأ " + pct(h.wer) + "، على أبيات التدريب " + pct(p.practice && p.practice.der) + "</small></td>" +
          '<td class="num">' + fmt(p.hidden_lines || 0) + "</td>" +
          '<td><span class="num">' + pct(der) + '</span><div class="bar"><i style="width:' + (der == null ? 0 : Math.max(2, Math.round(der * 100))) + '%;background:var(--rubric)"></i></div><small>' + (der == null ? (p.error ? "تعذّر تشغيله" : "لم يُقَس بعد") : on) + "</small></td>" +
          '<td class="hide-s num">' + pct(h.der_no_end) + '</td><td class="hide-s num">' + pct(h.wer) + '</td><td class="hide-s num">' + pct(p.practice && p.practice.der) + "</td></tr>";
      }
      var rows = ranked.map(row).join("") + rest.map(function (p) { return row(p, null); }).join("");
      $("#board").innerHTML = (rows || '<tr><td colspan="7"><div class="empty"><b>لا برامج مسجّلة بعد.</b></div></td></tr>') +
        '<tr><td class="rk un"></td><td><b><a href="#enter">برنامجك هنا</a></b><small>سجّله، ويُقاس كل أسبوع</small></td><td class="num">—</td><td><div class="bar dash"></div></td><td class="hide-s"></td><td class="hide-s"></td><td class="hide-s"></td></tr>';
    }).catch(function (e) {
      $("#board").innerHTML = '<tr><td colspan="7"></td></tr>';
      dhadError($("#board td"), "تعذّر تحميل البرامج", load, e);
    });
  }
  load();
})();
