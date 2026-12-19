/* ---------- address, shared actions, and the bar of the prototype ---------- */
const S = { d: "a", v: "home", t: "poem" }, DIR = { a: [A, "الكلمة"], b: [B, "الممشى"], c: [C, "اللوحة"] }, AR = { a: "أ", b: "ب", c: "ج" };
/* how one verse is met outside the site: in a search page, in an assistant's answer, in a message */
const outside = () => `<main class="ou"><h1>خارج الموقع</h1><p class="ou-l">أغلب القرّاء يصلون من بحث أو مساعد ذكي أو رسالة. لكل بيت وآية وحديث وكتاب عنوان يُقرأ، ونصه فيه قبل أي برنامج.</p>
<section><h2>في محرك البحث</h2><div class="ou-c"><p class="ou-u">dhadproject.org، الشعر، المتنبي، على-قدر-أهل-العزم</p><p class="ou-t">على قدر أهل العزم تأتي العزائم، المتنبي: النص والوزن والمصدر</p><p>«على قدر أهل العزم تأتي العزائم … وتأتي على قدر الكرام المكارم». من الطويل، ديوان المتنبي، القصيدة ١٢٣. طبعتان تتفقان على نصه.</p></div></section>
<section><h2>في جواب مساعد ذكي</h2><div class="ou-c"><p class="ou-q">من قائل: على قدر أهل العزم تأتي العزائم؟</p><p>قائله المتنبي، من الطويل. ونص البيت واحد في طبعتين من ديوانه.</p><p class="ou-s">المصدر: ضاد، ديوان المتنبي، القصيدة ١٢٣، البيت ١</p></div></section>
<section><h2>في رسالة</h2><div class="ou-c ou-m"><div class="ou-im"><p>${D.poem.lines[0][0]}</p><p>${D.poem.lines[0][1]}</p><span>المتنبي</span></div><p class="ou-t">على قدر أهل العزم تأتي العزائم</p><p class="ou-u">dhadproject.org</p></div></section></main>`;
function bar() {
  const cur = S.v === "read" ? "read/" + S.t : S.v;
  $("#proto").innerHTML = `<div class="ds" role="group" aria-label="الاتجاه">${Object.entries(DIR).map(([k, v]) => `<a href="#${k}/${cur === "out" ? "home" : cur}"${S.d === k ? ' aria-current="true"' : ""} aria-label="الاتجاه ${AR[k]}، ${v[1]}">${AR[k]}<span>&nbsp;${v[1]}</span></a>`).join("")}</div><select aria-label="الشاشة">${[["home", "البداية"], ...TYPES.map(t => ["read/" + t[0], "قراءة: " + t[1]]), ["give", "المشاركة"], ["out", "خارج الموقع"]].map(o => `<option value="${o[0]}"${o[0] === cur ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`;
  $("#proto select").onchange = e => { location.hash = `#${S.d}/${e.target.value}`; };
}
function route() {
  const [d, v, t] = location.hash.slice(1).split("/"); closeSheet(true); Index.close(true); $(".cmf-w")?.remove(); DIR[S.d][0].leave?.();
  S.d = DIR[d] ? d : "a"; S.v = ["home", "read", "give", "out"].includes(v) ? v : "home"; S.t = META[t] ? t : "poem";
  const X = DIR[S.d][0], app = $("#app"); document.documentElement.classList.remove("held"); app.className = "d-" + S.d + " v-" + S.v; app.innerHTML = S.v === "out" ? outside() : X[S.v](S.t); scrollTo(0, 0); bar(); if (S.v !== "out") X.bind(); refit();
}
addEventListener("click", e => {
  const t = e.target, X = DIR[S.d][0], o = t.closest("[data-open]"), p = t.closest(".pro p[data-u]"), an = t.closest("[data-ans]");
  if (S.v !== "out" && X.click?.(t, e)) return;
  if (o) { const [k, i] = o.dataset.open.split(":"); return X.open(k, +i); } if (p && S.d !== "a" && !String(getSelection())) { const [k, i] = p.dataset.u.split(":"); return X.open(k, +i); }
  if (an) answered(an);
});
addEventListener("submit", e => { if (e.target.matches(".srcf")) { e.preventDefault(); $(".srcm", e.target).textContent = $("input", e.target).value.trim() ? "وصل. هذا نموذج، فلم يُرسل شيء." : "اكتب رابطاً أو اسماً أولاً."; } });
/* one answered line, then the next */
function answered(b) {
  const k = b.closest(".chk"), i = +k.dataset.chk, no = b.dataset.ans === "0"; if (DIR[S.d][0].lit?.(i, no, k)) return;
  const n = document.createElement("div"); n.innerHTML = checkCard(i + 1); const c = n.firstChild, m = document.createElement("p"); m.className = "chk-m"; m.setAttribute("role", "status"); m.textContent = no ? "سجّلنا ملاحظتك. وهذا سطر آخر:" : "شكراً لك. وهذا سطر آخر:"; c.prepend(m); k.replaceWith(c); $("[data-ans]", c).focus({ preventScroll: true });
}
addEventListener("hashchange", route); applyComfort(); route(); document.fonts?.ready.then(() => { refit(); if (S.d === "a" && S.v === "home" && $(".a-r2")) A.fit(); });
let rz2; addEventListener("resize", () => { clearTimeout(rz2); rz2 = setTimeout(() => { if (S.d === "a" && $("[data-fit]")) A.fit(); }, 140); });
