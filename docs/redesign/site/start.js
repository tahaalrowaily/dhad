/* ---------- address, shared actions, and the bar of the prototype ---------- */
const VS = ["home", "lib", "kind", "work", "read", "search", "give", "hand", "use", "people", "person", "about", "trust", "sources"];
const SCREENS = () => [["home", "الرئيسية"], ["give", "تطوّع"], ["hand", "ساعد بنفسك"], ["lib", "اقرأ"], ...KIND_PAGES.map(k => ["kind/" + k[0], "اقرأ: " + k[1]]), ["lib?all=1", "كل الكتب"], ["search?q=" + encodeURIComponent("العزم"), "نتائج البحث"], ["work/" + bookOf.scan(), "كتاب ينتظر"], ["work/" + at("ديوان أبي تمام"), "كتاب مفتوح"], ...TYPES.map(t => ["read/" + t[0], "قراءة: " + t[1]]), ["use", "استخدم"], ["people", "المساهمون"], ["person/jadmadi", "صفحة مساهم"], ["about", "عن ضاد"], ["trust", "كيف نتحقق؟"], ["sources", "الشركاء والمصادر"]];
function bar() {
  const cur = location.hash.slice(1) || "home", L = SCREENS(), sel = L.some(o => o[0] === cur) ? cur : (L.find(o => o[0].split("?")[0] === cur.split("?")[0]) || L.find(o => o[0].split(/[/?]/)[0] === S.v) || L[0])[0];
  $("#proto").innerHTML = `<span>نموذج موقع ضاد</span><select aria-label="الشاشة">${L.map(o => `<option value="${o[0]}"${o[0] === sel ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`;
  $("#proto select").onchange = e => go("#" + e.target.value);
}
const seen = {}; let last = "";
const TITLE = { home: () => OPEN, read: () => META[S.t].t, work: () => CAT[+S.t][0], lib: () => libTitle(), kind: () => KN[S.t], search: () => "بحث: " + (S.q.q || ""), give: () => "تطوّع بذكائك الاصطناعي", hand: () => "ساعد بنفسك", use: () => "استخدم النصوص", people: () => "المساهمون", person: () => S.t, about: () => "عن المشروع", trust: () => "كيف نتحقق؟", sources: () => "الشركاء والمصادر" };
function draw(back) {
  const app = $("#app"), old = S.same; S.same = false; closeSheet(true); $(".cmf-w")?.remove(); document.documentElement.classList.remove("held"); app.className = "d-a v-" + S.v; stT.forEach(clearTimeout);
  app.innerHTML = frame(S.v === "home" ? home() : P[S.v](S.t)); bar(); if (S.v === "home") steps($("[data-steps]"), [500, 2600, 2400, 2000]); refit();
  if (S.q.at && !back) { const t = $("#" + CSS.escape(S.q.at)); t ? t.scrollIntoView({ block: "start" }) : scrollTo(0, 0); } else if (!old) scrollTo(0, back ? seen[location.hash] || 0 : 0); progress();
  document.title = TITLE[S.v]() + "، ضاد";
}
function route() {
  const [p, qs] = location.hash.slice(1).split("?"), [v, t] = p.split("/"), back = !S.go; S.go = false;
  S.v = VS.includes(v) ? v : "home"; S.q = Object.fromEntries((qs || "").split("&").filter(Boolean).map(x => { const i = x.indexOf("="); return [x.slice(0, i), decodeURIComponent(x.slice(i + 1))]; }));
  S.t = S.v === "read" ? (META[t] ? t : "poem") : S.v === "work" ? (CAT[+t] ? t : "0") : S.v === "kind" ? (KN[t] ? t : "quran") : S.v === "person" ? (who(t) ? t : X.people[0].h) : "";
  SURA = S.v === "read" && S.t === "quran" && D.suras[S.q.s] ? +S.q.s : 1; want.kind = S.v === "give" && WK[S.q.k] ? S.q.k : "";
  const c = S.cov; S.cov = null; if (document.startViewTransition && !calm && last && !S.same) { if (c?.isConnected) c.style.viewTransitionName = "cover"; document.startViewTransition(() => { draw(back); if (c && S.v === "work") { const m = $(".pg-w header .ck"); if (m) m.style.viewTransitionName = "cover"; } }); } else draw(back); last = location.hash;
}
const openText = (k, i) => { on(k, i); sheet(STUDY(k, i)); };
addEventListener("click", e => {
  const t = e.target; seen[location.hash] = scrollY;
  const a = t.closest("a[href^='#']"); if (a) { if (a.classList.contains("skip")) { e.preventDefault(); $("#main").focus(); return; } S.go = true; S.same = a.hasAttribute("data-keep") || !!a.closest(".seg") && S.v !== "about" && S.v !== "trust" && S.v !== "sources"; S.cov = a.dataset.work ? $(".ck", a) : null; if (a.getAttribute("href") === location.hash) { e.preventDefault(); S.go = S.same = false; scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); } return; }
  if (t.closest("[data-search]")) return openSearch(); if (t.closest("[data-menu]")) return menu();
  if (t.closest("[data-filter]")) return sheet(`<div class="flt"><h2>تصفية</h2>${facets(pick(S.q).n)}</div>`); if (t.closest("[data-toc]")) return sheet(`<h2 class="tc-h">${META[S.t].t}</h2>${toc(S.t)}`);
  const j = t.closest("[data-jump]"); if (j) { closeSheet(true); const u = $(`[data-u="${j.dataset.jump}"]`); u.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); u.classList.add("fl"); setTimeout(() => u.classList.remove("fl"), 1500); return; }
  const o = t.closest("[data-open]"), p = t.closest(".rd [data-u]"), an = t.closest("[data-ans]");
  if (o) { const [k, i] = o.dataset.open.split(":"); return openText(k, +i); } if (p && !String(getSelection())) { const [k, i] = p.dataset.u.split(":"); return openText(k, +i); } if (an) answered(an);
});
const on = (k, i) => $$(".rd [data-u]").forEach(x => x.classList.toggle("on", x.dataset.u === k + ":" + i));
addEventListener("sheetclose", () => $$(".rd .on").forEach(x => x.classList.remove("on")));
addEventListener("input", e => { if (e.target.matches(".wipe input")) e.target.closest(".wipe").style.setProperty("--w", e.target.value + "%"); });
addEventListener("change", e => { const f = e.target.dataset?.f; if (f) go(here({ [f]: e.target.value })); });
addEventListener("submit", e => { e.preventDefault(); if (e.target.matches(".sf")) { const q = $("input", e.target).value.trim(); if (bare(q).length > 1) go(U("search", { q })); else $("input", e.target).focus(); } });
/* one answered line, then the next */
function answered(b) {
  const k = b.closest(".chk"), i = +k.dataset.chk, no = b.dataset.ans === "0", n = document.createElement("div"); n.innerHTML = checkCard(i + 1); const c = n.firstChild, m = document.createElement("p"); m.className = "chk-m"; m.setAttribute("role", "status"); m.textContent = no ? "سجّلنا ملاحظتك. وهذا سطر آخر:" : "شكراً لك. وهذا سطر آخر:"; c.prepend(m); k.replaceWith(c); $("[data-ans]", c).focus({ preventScroll: true });
}
const progress = () => { const p = $(".prg"); if (p) { const m = document.documentElement.scrollHeight - innerHeight; p.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; } };
addEventListener("scroll", progress, { passive: true }); addEventListener("scroll", () => { document.documentElement.classList.toggle("sc", scrollY > 24); }, { passive: true });
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
addEventListener("hashchange", route); applyComfort(); route(); document.fonts?.ready.then(refit);
