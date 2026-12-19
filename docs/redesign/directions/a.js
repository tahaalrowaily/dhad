/* ---------- أ  الكلمة: there is no menu. One line fills the screen and every word is a door. ----------
   Touch a word and it goes to the axis; the lines that hold it, from every century, slide until the same word stands under itself. */
const W = D.words;
const plain = s => s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[^\u0621-\u064a ]/g, "");
const core = w => { const x = plain(w); for (const p of ["وال", "فال", "بال", "كال", "ولل", "فلل", "ال", "لل"]) if (x.startsWith(p) && x.length - p.length >= 2) return x.slice(p.length); return x; };
const hasWord = (s, c) => s.split(/\s+/).some(w => core(w) === c);
const verses = n => count(n, "بيت واحد", "بيتان", "أبيات", "بيتاً");
/* words of a line as doors; the word w is the one on the axis */
const doors = (s, on) => s.split(/\s+/).map(w => { const c = core(w); return c.length < 2 ? `<span>${w}</span>` : `<button class="w${c === on ? " ax" : ""}" data-w="${c}">${w}</button>`; }).join(" ");
const A = {
  trail: [],
  chrome: () => `<div class="a-bar"><form class="a-type" role="search"><input id="aw" type="text" autocomplete="off" enterkeyhint="search" placeholder="ابحث عن كلمة أو بيت" aria-label="اكتب كلمة، أو ألصق بيتاً للتحقق منه"><div class="a-sug" role="listbox" hidden></div></form><button data-index>الفهرس</button><button data-onecheck>شارك</button><button data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button></div>`,
  home() {
    const l = D.poem.lines[0];
    return `<main class="a-st"><h1 class="vh">ضاد، ابدأ من أي كلمة</h1><div class="a-open"><p class="a-big">${[...l[0].split(" "), ...l[1].split(" ")].map((w, i) => `<button class="w" data-w="${core(w)}" style="--i:${i}">${w}</button>`).join(" ")}</p><p class="a-hint"><b>المس أي كلمة</b></p></div></main>${A.chrome()}`;
  },
  /* the axis of one word */
  axis(c, shown) {
    const n = W.cnt[c], narrow = innerWidth < 700, rows = [];
    W.lines.forEach((l, i) => { for (const h of [3, 4]) if (hasWord(l[h], c)) { rows.push([i, h]); break; } });
    let use = rows.map(([i, h]) => { const l = W.lines[i], ws = l[h].split(/\s+/), k = ws.findIndex(w => core(w) === c), a = ws.slice(0, k).join(" ").length, b = ws.slice(k + 1).join(" ").length; return { i, h, far: Math.max(a, b) }; });
    if (narrow && use.filter(r => r.far <= 19).length >= 6) use = use.filter(r => r.far <= 19); use = use.slice(0, 40);
    const q = W.Q.filter(x => x[0] === c), h = W.H.filter(x => x[0] === c), word = shown || c, cents = [...new Set(use.map(r => cent([, , W.poets[W.lines[r.i][0]][1]])))];
    return `<header class="a-w"><h1><span class="ax">${word}</span></h1>${n ? `<p>${verses(n)}</p>` : ""}</header>
    ${q.map(x => `<figure class="a-wh q" data-c="0"><blockquote>﴿${x[3].split(" ").map(w => core(w) === c ? `<mark>${w}</mark>` : w).join(" ")}﴾</blockquote><figcaption>${x[1]}، ${num(x[2])}</figcaption></figure>`).join("")}
    ${h.map(x => `<figure class="a-wh" data-c="1"><blockquote>${x[3].split(" ").map(w => core(w) === c ? `<mark>${w}</mark>` : w).join(" ")}</blockquote><figcaption>${x[1]}، ${num(x[2])}</figcaption></figure>`).join("")}
    <ol class="a-rows2">${use.map((r, j) => { const l = W.lines[r.i], p = W.poets[l[0]], ce = cent([, , p[1]]); return `<li class="a-r2" data-c="${ce}" style="--j:${j}"><div class="a-ln" data-fit>${doors(l[r.h], c)}</div><div class="a-ot">${doors(l[r.h === 3 ? 4 : 3], c)}</div><button class="a-by2" data-poet="${l[0]}">${p[0]}</button></li>`; }).join("")}</ol>
    ${use.length ? (n > use.length ? `<p class="a-end">هذه ${N(use.length)} من ${verses(n)} في الدواوين.</p>` : "") : `<p class="a-end">لا أبيات لهذه الكلمة في النموذج. المس كلمة غيرها أو اكتبها.</p>`}
    <nav class="a-ct" aria-label="القرون">${cents.map(x => `<button data-tocent="${x}" aria-label="${centName(x)}">${x === 15 ? "؟" : num(x)}</button>`).join("")}</nav>`;
  },
  stage(html, key) { const m = $("main"); m.className = "a-st " + (key || ""); m.innerHTML = A.crumbs() + html; scrollTo(0, 0); A.fit(); A.watch(); },
  crumbs: () => A.trail.length > 1 ? `<nav class="a-tr" aria-label="طريقك"><button class="a-bk" data-back aria-label="ارجع">${I.back}</button><div>${A.trail.slice(0, -1).slice(-6).map((t, i, a) => `<button data-trail="${A.trail.length - 1 - a.length + i}">${t.label}</button>`).join("")}</div></nav>` : "",
  step(t, from) {
    const r0 = from?.getBoundingClientRect(), txt = from?.textContent, fs = from && getComputedStyle(from).fontSize; A.trail.push(t); A.show(t);
    const to = $(".a-w .ax"); if (!r0 || calm || !to) return; const r1 = to.getBoundingClientRect(), g = document.createElement("span"); g.className = "a-gh"; g.textContent = txt; g.style.cssText = `left:${r0.left}px;top:${r0.top}px;font-size:${fs}`; $("#app").append(g); to.style.opacity = 0;
    const f = g.getBoundingClientRect(), k = r1.height / f.height; g.animate([{ transform: "none" }, { transform: `translate(${r1.left + r1.width / 2 - f.left - f.width / 2}px,${r1.top + r1.height / 2 - f.top - f.height / 2}px) scale(${k})` }], { duration: 460, easing: "cubic-bezier(.3,.7,.2,1)", fill: "forwards" }).finished.then(() => { to.style.opacity = ""; g.remove(); });
  },
  show(t) {
    if (t.k === "word") return A.stage(A.axis(t.c, t.label), "ax-on");
    if (t.k === "poet") { const p = W.poets[t.i], L = W.lines.filter(l => l[0] === t.i).slice(0, 30); return A.stage(`<header class="a-w po"><h1>${p[0]}</h1><p>${p[1] > 1 ? `ت ${num(p[1])} هـ` : "قبل الهجرة"}</p>${p[0] === "المتنبي" ? `<a class="btn pri" href="#a/read/poem">اقرأ قصيدته</a>` : ""}</header><ol class="a-pl">${L.map(l => `<li><div>${doors(l[3])}</div><div>${doors(l[4])}</div></li>`).join("")}</ol>`, "po-on"); }
    if (t.k === "proof") return A.stage(A.proof(t.v), "pf-on");
    if (t.k === "works") return A.stage(`<header class="a-w po"><h1>${esc(t.label)}</h1><p>${count(t.hits.length, "كتاب", "كتابان", "كتب", "كتاباً")}</p></header><ul class="a-wk">${t.hits.slice(0, 80).map(i => { const r = CAT[i], re = REAL(r), b = `<b>${esc(r[0])}</b><span>${esc(r[1])}${r[2] > 1 ? `، ${num(r[2])} هـ` : ""}</span>`; return `<li>${re ? `<a class="op" href="#a/read/${re}">${b}</a>` : `<div>${b}</div>`}</li>`; }).join("")}</ul>${t.hits.length > 80 ? `<p class="a-end">هذه أول ثمانين.</p>` : ""}`, "po-on");
    if (t.k === "none") return A.stage(`<header class="a-w po"><h1>${esc(t.label)}</h1><p>ليس في هذا النموذج. جرّب كلمة واحدة، أو اسم مؤلف.</p></header><p class="a-try">${["البحر", "الليل", "الصبر", "العلم", "الصديق", "الوداع"].map(w => `<button class="w" data-w="${core(w)}">${w}</button>`).join(" ")}</p>`, "po-on");
  },
  /* a pasted line against the books that carry it, one word under its like */
  proof(v) {
    const l = D.poem.lines[v], rows = v === 4 ? [["متن الديوان", "نسور افلا أحداثها والقشاعم"], ["شرح الواحدي", "نسور الملا أحداثها والقشاعم"], ["شرح ابن الإفليلي", "نسور الملا أحداثها والقشاعم"]] : [["ديوان المتنبي", bareLine(l[1])], ["نسخة الشاملة", bareLine(l[1])]], ax = core(v === 4 ? "أحداثها" : l[1].split(" ")[Math.floor(l[1].split(" ").length / 2)]);
    return `<header class="a-w po"><p>هذا البيت</p><h1>للمتنبي</h1></header><div class="a-pv"><p>${l[0]}</p><p>${l[1]}</p></div><ol class="a-rows2 pf">${rows.map((r, j) => `<li class="a-r2 now" style="--j:${j}"><div class="a-ln" data-fit>${doors(r[1], ax).replace(">افلا<", ' aria-label="افلا، مخالف"><s>افلا</s><')}</div><span class="a-by2">${r[0]}</span></li>`).join("")}</ol><p class="a-end">${v === 4 ? "اختلفت الطبعات في كلمة. «الملا» أصح، وبها يستقيم الوزن." : "طبعتان تتفقان على كل كلمة."}</p><div class="a-pa"><a class="btn pri" href="#a/read/poem">اقرأ القصيدة</a><button class="btn" data-copy="${esc(CITE.poem(v))}">${I.copy}<span class="lb">انسخ مع المصدر</span></button></div>`;
  },
  /* each line sized so that its longer side fits between the axis and the edge: nothing is cut */
  fit() {
    const main = $("main"), vw = document.documentElement.clientWidth, half = vw / 2 - (vw < 700 ? 12 : 64), base = vw < 700 ? 27 : 38, k = +getComputedStyle(document.documentElement).getPropertyValue("--rs") || 1; let wide = 0; main.classList.add("meas");
    $$("[data-fit]").forEach(el => { const x = $(".ax", el), side = () => { const r = el.getBoundingClientRect(), b = x.getBoundingClientRect(), m = b.left + b.width / 2; return [Math.max(r.right - m, m - r.left), m, b.width]; }; el.style.fontSize = base * k + "px"; const s = base * k * Math.min(1, half / side()[0]); el.style.fontSize = s + "px"; const z = side(); el.style.setProperty("--x", (vw / 2 - z[1]).toFixed(1) + "px"); wide = Math.max(wide, z[2]); });
    main.style.setProperty("--band", Math.ceil(wide + 22) + "px"); main.classList.remove("meas");
  },
  watch() {
    const rows = $$(".a-r2:not(.now), .a-wh"), ct = $(".a-ct"); if (!rows.length || S.v !== "home") return; let busy = 0;
    const f = () => { busy = 0; if (!rows[0].isConnected) return removeEventListener("scroll", on); const m = innerHeight * .46; let b = rows[0], d = 1e9; for (const r of rows) { const x = r.getBoundingClientRect(), y = Math.abs(x.top + x.height / 2 - m); if (y < d) { d = y; b = r; } } if (!b.classList.contains("now")) { rows.forEach(r => r.classList.toggle("now", r === b)); $$("button", ct).forEach(x => x.setAttribute("aria-current", x.dataset.tocent === b.dataset.c)); } };
    const on = () => { if (!busy) busy = requestAnimationFrame(f); }; addEventListener("scroll", on, { passive: true }); f();
  },
  go(q) {
    q = q.trim(); if (!q) return; const b = plain(q).replace(/\s+/g, " ").trim(), c = core(q);
    if (!b.includes(" ") && W.cnt[c]) return A.step({ k: "word", c, label: q });
    if (b.includes(" ") || b.length > 12) { const i = /افلا احداثها/.test(b) ? 4 : D.poem.lines.findIndex(l => plain(l[0] + " " + l[1]).replace(/\s+/g, " ").includes(b)); if (i >= 0) return A.step({ k: "proof", v: i, label: "بيت" }); }
    const p = W.poets.findIndex(x => plain(x[0]) === b || plain(x[0]) === "ال" + b); if (p >= 0 && W.lines.some(l => l[0] === p)) return A.step({ k: "poet", i: p, label: W.poets[p][0] });
    const hits = []; CAT.forEach((r, i) => { if (bare(r[0] + " " + r[1]).includes(bare(q))) hits.push(i); }); A.step(hits.length ? { k: "works", hits, label: q } : { k: "none", label: q });
  },
  read(t) {
    const m = META[t];
    return `<main class="a-st rd-on"><article class="a-rd2 t-${t}"><header><button class="a-bk" data-back aria-label="ارجع إلى الكلمات">${I.back}</button><h1>${m.t}</h1><p>${[m.by, m.in].filter(Boolean).join("، ")}</p></header><div class="rd">${t === "scan" ? T.scan("lines") : T[t]()}</div><footer><dl>${m.facts.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join("")}</dl><button class="btn" data-copy="${esc(m.cite)}">${I.copy}<span class="lb">انسخ المصدر</span></button></footer></article></main><div class="a-peek" aria-live="polite"></div>${A.chrome()}`;
  },
  /* in a text a touched word only shows its door; a second touch goes through it */
  bindRead(t) {
    const sel = { poem: ".hs", prose: ".pro p", hadith: ".matn", dict: ".dc p" }[t], peek = $(".a-peek");
    if (sel) $("main").addEventListener("click", e => { const h = e.target.closest(sel); if (!h || e.target.closest("button,a") || String(getSelection())) return; const r = document.caretPositionFromPoint?.(e.clientX, e.clientY) || document.caretRangeFromPoint?.(e.clientX, e.clientY), n = r?.offsetNode || r?.startContainer; if (!n || n.nodeType !== 3) return; const o = r.offset ?? r.startOffset, s = n.data, a = s.lastIndexOf(" ", o - 1) + 1, z = s.indexOf(" ", o), w = bareLine(s.slice(a, z < 0 ? s.length : z)).replace(/[^\u0621-\u064a]/g, ""), c = core(w); e.stopPropagation(); if (c.length < 2) return peek.replaceChildren(); CSS.highlights?.set("tap", new Highlight(Object.assign(new Range(), {}))); if (CSS.highlights) { const g = new Range(); g.setStart(n, a); g.setEnd(n, z < 0 ? s.length : z); CSS.highlights.set("tap", new Highlight(g)); } peek.innerHTML = `<button data-w="${c}" data-sh="${w}"><b>${w}</b><span>${W.cnt[c] ? verses(W.cnt[c]) : "ابحث عنها"}</span>${I.go}</button>`; });
  },
  open(kind, i) { $$(".on[data-u]").forEach(x => x.classList.remove("on")); $(`[data-u="${kind}:${i}"]`)?.classList.add("on"); sheet(study(kind, i)); },
  give: () => `<main class="a-st gv-on"><section class="a-gv"><button class="a-bk" data-back aria-label="ارجع إلى الكلمات">${I.back}</button>${checkCard(1)}</section><section class="a-gm"><h2>عندك وكيل ذكاء اصطناعي؟</h2>${agentBox()}</section><section class="a-gm"><h2>تعرف كتاباً ليس هنا؟</h2>${srcBox()}</section></main>${A.chrome()}`,
  bind() {
    CSS.highlights?.delete("tap"); const inp = $("#aw"), sug = $(".a-sug");
    if (S.v === "home") { if (A.trail.length) A.show(A.trail[A.trail.length - 1]); else A.fit(); } if (S.v === "read") A.bindRead(S.t);
    inp.oninput = () => { const b = core(inp.value.trim()); if (b.length < 2 || inp.value.trim().includes(" ")) { sug.hidden = true; return; } A.keys ||= Object.keys(W.cnt); const s = A.keys.filter(k => k.startsWith(b)).sort((x, y) => W.cnt[y] - W.cnt[x]).slice(0, 4), p = W.poets.map((x, i) => [x[0], i]).filter(x => plain(x[0]).includes(b)).slice(0, 2); sug.hidden = !s.length && !p.length; sug.innerHTML = s.map(k => `<button type="button" role="option" data-w="${k}"><b>${k}</b><span>${verses(W.cnt[k])}</span></button>`).join("") + p.map(x => `<button type="button" role="option" data-poet="${x[1]}"><b>${x[0]}</b><span>شاعر</span></button>`).join(""); };
    $(".a-type").onsubmit = e => { e.preventDefault(); const q = inp.value; inp.value = ""; sug.hidden = true; inp.blur(); A.out(() => A.go(q)); };
  },
  /* words are walked on the stage; from a text we first go back to it */
  out(f) { if (S.v === "home") return f(); const n = A.trail.length; location.hash = "#a/home"; addEventListener("hashchange", () => { f(); }, { once: true }); },
  /* a book chosen in the index */
  meet(i) { const r = CAT[i], re = REAL(r), p = W.poets.findIndex(x => x[2] === r[0] && x[0] === r[1]); if (re) location.hash = "#a/read/" + re; else if (p >= 0 && W.lines.some(l => l[0] === p)) A.out(() => { if (!A.trail.length) A.trail.push({ k: "start", label: "البداية" }); A.step({ k: "poet", i: p, label: r[1] }); }); else sheet(workCard(r)); },
  click(t) {
    const w = t.closest("[data-w]"), p = t.closest("[data-poet]"), tr = t.closest("[data-trail]"), tc = t.closest("[data-tocent]"), sug = $(".a-sug");
    if (sug && !t.closest(".a-type")) sug.hidden = true; if (!A.trail.length) A.trail.push({ k: "start", label: "البداية" });
    if (w) { if (w.classList.contains("ax") && !t.closest(".a-open")) return true; const lab = w.dataset.sh || (w.closest(".a-sug") ? w.dataset.w : bareLine(w.textContent).replace(/[^\u0621-\u064a]/g, "")), st = { k: "word", c: w.dataset.w, label: lab }; $("#aw").value = ""; if (sug) sug.hidden = true; A.out(() => A.step(st, S.v === "home" && w.isConnected ? w : null)); return true; }
    if (p) { const i = +p.dataset.poet; $("#aw").value = ""; A.out(() => A.step({ k: "poet", i, label: W.poets[i][0] })); return true; }
    if (tr) { A.trail.length = +tr.dataset.trail + 1; A.back0(); return true; } if (t.closest("[data-back]")) { if (S.v !== "home") location.hash = "#a/home"; else { A.trail.pop(); A.back0(); } return true; }
    if (tc) { $(`.a-r2[data-c="${tc.dataset.tocent}"]`)?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); return true; } if (t.closest("[data-onecheck]")) { location.hash = "#a/give"; return true; }
  },
  back0() { const t = A.trail[A.trail.length - 1]; if (!t || t.k === "start") { A.trail = []; route(); } else A.show(t); },
};
const bareLine = s => s.replace(/[\u064b-\u065f\u0670\u06e5]/g, "");
const agentBox = () => `<div class="agent"><code dir="rtl">${CMD}</code><button class="btn pri" data-copy="${esc(CMD)}">${I.copy}<span class="lb">انسخ الأمر</span></button></div>`;
const srcBox = () => `<form class="srcf"><label class="vh" for="su">رابط الكتاب أو اسمه</label><input id="su" type="text" autocomplete="off" placeholder="رابطه أو اسمه"><button class="btn pri" type="submit">أرسل</button><p class="srcm" aria-live="polite"></p></form>`;
