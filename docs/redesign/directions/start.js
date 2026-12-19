/* ---------- address, shared actions, and the bar of the prototype ---------- */
const DIR = { a: [A, "السطر"], b: [B, "الورشة"], c: [C, "البابان"] }, AR = { a: "أ", b: "ب", c: "ج" };
const SCREENS = () => [["home", "الرئيسية"], ["give", "تطوّع"], ["use", "استخدم"], ["lib", "الكتب والنصوص"], ["search?q=" + encodeURIComponent("العزم"), "نتائج البحث"], ["work/" + bookOf.scan(), "كتاب ينتظر"], ["work/" + at("ديوان أبي تمام"), "كتاب مفتوح"], ...TYPES.map(t => ["read/" + t[0], "قراءة: " + t[1]])];
function bar() {
  const cur = location.hash.slice(3) || "home", L = SCREENS(), sel = L.findIndex(o => o[0] === cur) >= 0 ? cur : (L.find(o => o[0].split(/[/?]/)[0] === S.v) || L[0])[0];
  $("#proto").innerHTML = `<div class="ds" role="group" aria-label="التصميم">${Object.entries(DIR).map(([k, v]) => `<a href="#${k}/${cur}"${S.d === k ? ' aria-current="true"' : ""} aria-label="التصميم ${AR[k]}، ${v[1]}">${AR[k]}<span>&nbsp;${v[1]}</span></a>`).join("")}</div><select aria-label="الشاشة">${L.map(o => `<option value="${o[0]}"${o[0] === sel ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`;
  $("#proto select").onchange = e => go(`#${S.d}/${e.target.value}`);
}
const seen = {}; let last = "";
function draw(back) {
  const X = DIR[S.d][0], app = $("#app"); closeSheet(true); $(".cmf-w")?.remove(); document.documentElement.classList.remove("held"); app.className = "d-" + S.d + " v-" + S.v;
  app.innerHTML = S.v === "work" ? X.work(+S.t) : S.v === "search" ? X.search(S.q.q || "") : X[S.v](S.t); bar(); X.bind?.(); refit(); scrollTo(0, back ? seen[location.hash] || 0 : 0); progress();
  document.title = (S.v === "read" ? META[S.t].t : S.v === "work" ? CAT[+S.t][0] : S.v === "lib" ? libTitle() : S.v === "search" ? "بحث: " + S.q.q : S.v === "give" ? "تطوّع بذكائك الاصطناعي" : S.v === "use" ? "استخدم النصوص" : OPEN) + "، ضاد";
}
function route() {
  const [p, qs] = location.hash.slice(1).split("?"), [d, v, t] = p.split("/"), back = !S.go; S.go = false;
  S.d = DIR[d] ? d : "a"; S.v = ["home", "lib", "work", "read", "search", "give", "use"].includes(v) ? v : "home"; S.q = Object.fromEntries((qs || "").split("&").filter(Boolean).map(x => { const i = x.indexOf("="); return [x.slice(0, i), decodeURIComponent(x.slice(i + 1))]; })); S.t = S.v === "read" ? (META[t] ? t : "poem") : S.v === "work" ? (CAT[+t] ? t : "0") : "";
  const c = S.cov; S.cov = null; if (document.startViewTransition && !calm && last) { if (c?.isConnected) c.style.viewTransitionName = "cover"; document.startViewTransition(() => { draw(back); if (c && S.v === "work") { const m = $(".pg-w header .ck"); if (m) m.style.viewTransitionName = "cover"; } }); } else draw(back); last = location.hash;
}
addEventListener("click", e => {
  const t = e.target, X = DIR[S.d][0]; seen[location.hash] = scrollY; if (X.click?.(t, e)) return;
  const a = t.closest("a[href^='#']"); if (a) { if (a.classList.contains("skip")) { e.preventDefault(); $("#main").focus(); return; } S.go = true; S.cov = a.dataset.work ? $(".ck", a) : null; if (a.getAttribute("href") === location.hash) { e.preventDefault(); S.go = false; scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); } return; }
  if (t.closest("[data-search]")) return openSearch(); if (t.closest("[data-menu]")) return menu();
  if (t.closest("[data-filter]")) return sheet(`<div class="flt"><h2>تصفية</h2>${facets(pick(S.q).n)}</div>`); if (t.closest("[data-toc]")) return sheet(`<h2 class="tc-h">${META[S.t].t}</h2>${toc(S.t)}`);
  const j = t.closest("[data-jump]"); if (j) { closeSheet(true); const u = $(`[data-u="${j.dataset.jump}"]`); u.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); u.classList.add("fl"); setTimeout(() => u.classList.remove("fl"), 1500); return; }
  const o = t.closest("[data-open]"), p = t.closest(".rd [data-u]"), an = t.closest("[data-ans]");
  if (o) { const [k, i] = o.dataset.open.split(":"); return X.open(k, +i); } if (p && !String(getSelection())) { const [k, i] = p.dataset.u.split(":"); return X.open(k, +i); } if (an) answered(an);
  const ln = t.closest("[data-line]"); if (ln) mark(ln.dataset.line);
});
const mark = i => $$("[data-line]").forEach(x => x.classList.toggle("on", x.dataset.line === i));
addEventListener("pointerover", e => { const l = e.target.closest?.("[data-line]"); if (l && e.pointerType === "mouse") mark(l.dataset.line); });
addEventListener("input", e => { if (e.target.matches(".wipe input")) e.target.closest(".wipe").style.setProperty("--w", e.target.value + "%"); });
addEventListener("change", e => { const f = e.target.dataset?.f; if (f) go(here({ [f]: e.target.value })); });
addEventListener("submit", e => {
  e.preventDefault(); if (e.target.matches(".sf")) { const q = $("input", e.target).value.trim(); if (bare(q).length > 1) go(U("search", { q })); else $("input", e.target).focus(); }
  if (e.target.matches(".srcf")) $(".srcm", e.target).textContent = $("input", e.target).value.trim() ? "وصل. هذا نموذج، فلم يُرسل شيء." : "اكتب رابطاً أو اسماً أولاً.";
});
/* one answered line, then the next */
function answered(b) {
  const k = b.closest(".chk"), i = +k.dataset.chk, no = b.dataset.ans === "0", n = document.createElement("div"); n.innerHTML = checkCard(i + 1); const c = n.firstChild, m = document.createElement("p"); m.className = "chk-m"; m.setAttribute("role", "status"); m.textContent = no ? "سجّلنا ملاحظتك. وهذا سطر آخر:" : "شكراً لك. وهذا سطر آخر:"; c.prepend(m); k.replaceWith(c); $("[data-ans]", c).focus({ preventScroll: true });
}
const progress = () => { const p = $(".prg"); if (p) { const m = document.documentElement.scrollHeight - innerHeight; p.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; } };
addEventListener("scroll", progress, { passive: true }); addEventListener("scroll", () => { document.documentElement.classList.toggle("sc", scrollY > 24); }, { passive: true });
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
addEventListener("hashchange", route); applyComfort(); route(); document.fonts?.ready.then(refit);
