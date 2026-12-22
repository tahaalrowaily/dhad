/* The frame and the addresses: #name opens a page */
{
  const links = [["map", "أبواب العربية"], ["people", "المساهمون"], ["use", "استخدم"], ["about", "عن ضاد"]];
  $("#top").innerHTML = `<div class="wrap"><a class="logo" href="#home" aria-label="ضاد، الصفحة الأولى">${letter("dad")}<span>ضاد</span></a><nav class="nav" aria-label="الموقع"><button aria-expanded="false" aria-controls="mega" id="mg">أبواب العربية</button>${links.slice(1).map(([h, t]) => `<a href="#${h}">${t}</a>`).join("")}</nav><span class="sp"></span><a class="q" href="#search">${I.find}<span>ابحث في ضاد</span></a><button class="ib" id="tone" aria-label="الوضع الليلي">${I.moon}</button><a class="btn" href="#give">${dot()}تطوّع</a></div>
<div class="mega" id="mega"><div class="wrap"><ul>${DOORS.map(d => `<li><h3><a href="#door-${d.k}">${lt(d.k)}${d.t}</a></h3><p>${d.B.filter(b => b[1]).slice(0, 5).map(b => `<a href="#${b[1]}">${b[0]}</a>`).join("")}</p></li>`).join("")}</ul></div></div>`;
  $("#bar").innerHTML = [["home", "الرئيسية", I.home], ["map", "الأبواب", I.doors], ["search", "ابحث", I.find], ["give", "تطوّع", dot()]].map(([h, t, i]) => `<a href="#${h}">${i}<span>${t}</span></a>`).join("");
  $("#foot").innerHTML = `<div class="wrap"><div class="f-g"><div class="f-l">${letter("dad")}<p>${OPEN}</p></div><nav aria-label="الأبواب"><h2>أبواب العربية</h2>${DOORS.map(d => `<a href="#door-${d.k}">${d.t}</a>`).join("")}</nav><nav aria-label="المشاركة"><h2>شارك</h2><a href="#give">تطوّع بذكائك الاصطناعي</a><a href="#agents">دليل الذكاء الاصطناعي</a><a href="#people">المساهمون</a></nav><nav aria-label="المشروع"><h2>ضاد</h2><a href="#use">استخدم النصوص</a><a href="#about">عن المشروع وكيف نتحقق</a><a href="#sources">الشركاء والمصادر</a></nav></div><p class="f-n">نموذج للموقع الجديد. الأرقام من الموقع الحالي في ٢١ ديسمبر ٢٠٢٦، والشروح أمثلة على ما سيكتبه المتطوّعون.</p></div>`;
  const mg = $("#mg"), mega = $("#mega"), menu = on => { mega.classList.toggle("on", on); mg.setAttribute("aria-expanded", on); };
  mg.onclick = () => menu(!mega.classList.contains("on"));
  addEventListener("keydown", e => { if (e.key === "Escape") { menu(false); window.shut?.(); } if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); location.hash = "search"; } });
  document.addEventListener("click", e => { if (!e.target.closest("#mega,#mg")) menu(false); });
  $("#tone").onclick = () => { const r = document.documentElement, n = r.dataset.tone === "night" ? "day" : "night"; r.dataset.tone = n; try { localStorage.setItem("dhad-new-tone", n); } catch {} };
  document.addEventListener("submit", e => { const f = e.target.closest("[data-go]"); if (f) { e.preventDefault(); window.Q = $("input", f).value.trim(); location.hash === "#search" ? open() : location.hash = "search"; } });
  const main = $("#main");
  function open() {
    let h = decodeURIComponent(location.hash.slice(1)) || "home", a = ""; if (!P[h]) { const i = h.indexOf("-"); a = h.slice(i + 1); h = P[h.slice(0, i)] ? h.slice(0, i) : "home"; }
    const p = P[h]; window.shut?.(); window.shut = null; menu(false); main.className = "p-" + h; main.innerHTML = `<div>${p.html(a)}</div>`; const view = main.firstElementChild; /* each page gets its own root, so what it listens to goes with it */ document.title = (p.t ? (typeof p.t === "function" ? p.t(a) : p.t) + " | " : "") + "ضاد"; p.on?.(view, a); fit(view); document.fonts.ready.then(() => fit(view)); scrollTo(0, 0);
    $$("[aria-current]", $("#top")).concat($$("[aria-current]", $("#bar"))).forEach(x => x.removeAttribute("aria-current")); $$(`#top a[href="#${h}"],#bar a[href="#${h}"]`).forEach(x => x.setAttribute("aria-current", "page"));
  }
  addEventListener("hashchange", () => { open(); $("#main").focus({ preventScroll: true }); }); open();
}
