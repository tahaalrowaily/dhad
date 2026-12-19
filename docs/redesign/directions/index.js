/* ---------- الفهرس: the plain way to everything, the same in every direction ----------
   One sentence to narrow it, the centuries as bars, and a list that is drawn only where the eye is. */
const KNOWN_SETS = {};
const Index = {
  state: { k: "", h: "", c: "", q: "", y: 0 },
  sel: (id, all, o) => `<span class="x-sel"><select id="${id}" aria-label="${all}"><option value="">${all}</option>${o.map(x => `<option value="${x[0]}">${x[1]}</option>`).join("")}</select></span>`,
  open(set) {
    if (set) Object.assign(Index.state, { k: "", h: "", c: "", q: "", y: 0 }, set); Index.close(true); const back = document.activeElement, w = document.createElement("div"); w.className = "x"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "الفهرس");
    w.innerHTML = `<div class="x-in"><header class="x-h"><div class="x-q">${I.find}<input type="search" id="xq" placeholder="عنوان أو مؤلف" aria-label="ابحث في العناوين والمؤلفين" autocomplete="off"></div><button class="ib" data-xclose aria-label="أغلق الفهرس">${I.x}</button></header>
      <p class="x-sen">${Index.sel("xk", "كل الأعمال", Object.entries(KIND_MANY).map(([k, v]) => [KINDS.indexOf(k), v]).concat([[KINDS.indexOf("tr"), "كتب للترجمة"]]))} في ${Index.sel("xh", "كل العلوم", HALLS.map((h, i) => [i, h[0]]))} من ${Index.sel("xc", "كل القرون", ORD.map((o, i) => [i + 1, "القرن " + o]).concat([[15, "بلا تاريخ"]]))}</p>
      <div class="x-hist" role="group" aria-label="عدد الأعمال في كل قرن">${Array.from({ length: 15 }, (_, i) => `<button data-c="${i + 1}"><i></i><span>${i === 14 ? "؟" : num(i + 1)}</span></button>`).join("")}</div><p class="x-n" aria-live="polite"></p><div class="x-box" tabindex="-1"><div class="x-list" role="list"></div></div></div>`;
    $("#app").append(w); document.documentElement.classList.add("held"); Index.back = back; const g = Index.state, hist = $(".x-hist", w), box = $(".x-box", w);
    $("#xq").value = g.q; $("#xk").value = g.k; $("#xh").value = g.h; $("#xc").value = g.c;
    const fit = () => $$(".x-sel select", w).forEach(s => { const m = document.createElement("span"); m.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font:inherit"; m.textContent = s.options[s.selectedIndex].text; s.parentNode.append(m); s.style.width = Math.ceil(m.getBoundingClientRect().width) + 40 + "px"; m.remove(); });
    let rows = [], rh = 64, a = -1, b = -1;
    const paint = force => { const l = $(".x-list", w), t = box.scrollTop, f = Math.max(0, Math.floor(t / rh) - 6), e = Math.min(rows.length, Math.ceil((t + box.clientHeight) / rh) + 6); if (!force && f === a && e === b) return; a = f; b = e; let h = ""; for (let i = f; i < e; i++) { const r = CAT[rows[i]]; h += `<div role="listitem" class="x-r${REAL(r) ? " op" : ""}" style="top:${i * rh}px;height:${rh}px"><button data-xw="${rows[i]}"><b>${esc(r[0])}</b><span>${esc(r[1]) || "مؤلف غير معروف"}</span><i>${r[2] > 1 ? num(r[2]) + " هـ" : ""}</i><u>${KIND_AR[KINDS[r[3]]]}</u></button></div>`; } l.innerHTML = h; g.y = t; };
    const run = top => {
      const s = bare(g.q), base = []; CAT.forEach((r, i) => { if ((g.k === "" || r[3] == g.k) && (g.h === "" || r[4] == g.h) && (!s || bare(r[0] + " " + r[1]).includes(s))) base.push(i); });
      const H = Array(15).fill(0); base.forEach(i => H[cent(CAT[i]) - 1]++); const mx = Math.max(1, ...H); $$("button", hist).forEach((x, i) => { const t = centName(i + 1) + ": " + N(H[i]); x.setAttribute("aria-pressed", g.c == i + 1); x.setAttribute("aria-label", t); x.title = t; x.firstChild.style.height = H[i] ? Math.max(4, H[i] / mx * 100) + "%" : "0"; });
      rows = g.c === "" ? base : base.filter(i => cent(CAT[i]) == g.c); if (s) rows = rows.slice().sort((p, q) => bare(CAT[q][0]).startsWith(s) - bare(CAT[p][0]).startsWith(s)); $(".x-n", w).textContent = rows.length ? count(rows.length, "عمل", "عملان", "أعمال", "عملاً") : "لا شيء بهذا الوصف. غيّر كلمة في الجملة.";
      rh = innerWidth < 760 ? 72 : 54; $(".x-list", w).style.height = rows.length * rh + "px"; if (!top) box.scrollTop = 0; paint(true); fit();
    };
    box.onscroll = () => paint(); $("#xq").oninput = e => { g.q = e.target.value; run(); }; [["#xk", "k"], ["#xh", "h"], ["#xc", "c"]].forEach(([s, k]) => $(s).onchange = e => { g[k] = e.target.value; run(); });
    hist.onclick = e => { const x = e.target.closest("[data-c]"); if (!x) return; g.c = g.c == x.dataset.c ? "" : x.dataset.c; $("#xc").value = g.c; run(); };
    w.onclick = e => { if (e.target.closest("[data-xclose]")) { e.stopPropagation(); return Index.close(); } const r = e.target.closest("[data-xw]"); if (!r) return; e.stopPropagation(); const i = +r.dataset.xw; Index.close(true); DIR[S.d][0].meet(i, r); };
    const y = g.y; run(true); box.scrollTop = y; paint(true); requestAnimationFrame(() => w.classList.add("on")); if (innerWidth > 900) $("#xq").focus({ preventScroll: true }); else $("[data-xclose]", w).focus({ preventScroll: true }); document.fonts?.ready.then(fit); Index.re = () => run(true);
  },
  close(quiet) { const w = $(".x"); if (!w) return; w.remove(); document.documentElement.classList.remove("held"); if (!quiet) Index.back?.focus?.({ preventScroll: true }); },
};
addEventListener("click", e => { const b = e.target.closest("[data-index]"); if (b) Index.open(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !$(".sheet")) Index.close(); if (e.key === "Tab") { const w = $(".sheet") || $(".x"); if (!w) return; const f = $$("button,a[href],input,select", w).filter(x => x.offsetParent); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } });
addEventListener("resize", () => { if ($(".x")) Index.re?.(); });
