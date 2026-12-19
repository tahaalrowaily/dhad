/* ---------- the website itself: addresses, search, library, covers. The three designs dress these same pages. ---------- */
const W = D.words, S = { v: "home", t: "", q: {}, full: true };
const U = (v, o) => { const p = o ? Object.entries(o).filter(x => x[1] !== "" && x[1] != null).map(([k, x]) => k + "=" + encodeURIComponent(x)).join("&") : ""; return `#${v}${p ? "?" + p : ""}`; };
const here = o => U(S.v, { ...S.q, ...(S.v === "lib" ? { all: 1 } : {}), p: "", ...o });
const go = h => { S.go = true; if (location.hash === h) route(); else location.hash = h; };
const READS_V = ["lib", "kind", "work", "read", "search"], ABOUT_V = ["about", "trust", "sources"];
const NAV = () => [["تطوّع", U("give"), S.v === "give", "بذكائك الاصطناعي لخدمة العربية"], ["اقرأ", U("lib"), READS_V.includes(S.v), "القرآن والحديث والشعر والكتب"], ["استخدم", U("use"), S.v === "use", "النصوص في موقعك أو بحثك أو تطبيقك"], ["المساهمون", U("people"), ["people", "person"].includes(S.v), "من كتبوا وشكّلوا وتحققوا"], ["عن ضاد", U("about"), ABOUT_V.includes(S.v), "المشروع، وكيف نتحقق، والمصادر"]];
const navLinks = () => NAV().map(([t, h, on]) => `<a href="${h}"${on ? ' aria-current="page"' : ""}>${t}</a>`).join("");
const logo = () => `<a class="logo" href="${U("home")}" aria-label="ضاد، الصفحة الرئيسية">ضاد</a>`;

/* ---------- covers: printed page for a scan, a set binding for a typed text, by hall and kind ---------- */
const DYE = [[["#0d5945", "#e6c15c"], ["#124a5c", "#f0d79a"]], [["#1d3d78", "#9fc2f2"], ["#27306b", "#f2b65d"]], [["#4c2a63", "#dcaeea"], ["#5f2136", "#f3bda2"]], [["#b4271f", "#ffcfae"], ["#8a1b45", "#f9b6bf"], ["#c5480f", "#ffe09c"]], [["#f0b21b", "#7a3a00"], ["#e9752b", "#4e1500"]], [["#0c6c7c", "#b4ecf2"], ["#0f5560", "#ffcd70"]], [["#6a4120", "#f0cb94"], ["#403a2b", "#dcc37f"]], [["#36414f", "#c5d5e8"], ["#54333a", "#eec1b4"]], [["#1b6a3c", "#c5f0a7"], ["#23584f", "#f2d06b"]], [["#4a4f57", "#d5d9df"]]];
const seed = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const star = (x, y, r, n, k) => { let p = ""; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * k : r; p += (i ? "L" : "M") + (x + Math.sin(a) * q).toFixed(1) + " " + (y - Math.cos(a) * q).toFixed(1); } return p + "Z"; };
const MOTIF = [
  c => [60, 60, `<path fill="${c}" d="${star(30, 30, 27, 8, .765)}"/><path fill="${c}" d="${star(0, 0, 11, 4, .5)}${star(60, 0, 11, 4, .5)}${star(0, 60, 11, 4, .5)}${star(60, 60, 11, 4, .5)}"/>`],
  c => [56, 96.99, `<path fill="${c}" d="${star(28, 24.25, 25, 6, .577)}${star(0, 72.75, 25, 6, .577)}${star(56, 72.75, 25, 6, .577)}"/>`],
  c => [56, 56, `<g fill="none" stroke="${c}" stroke-width="7"><circle cx="0" cy="56" r="14"/><circle cx="0" cy="56" r="32"/><circle cx="0" cy="56" r="50"/><circle cx="56" cy="56" r="14"/><circle cx="56" cy="56" r="32"/><circle cx="56" cy="56" r="50"/></g>`],
  c => [48, 64, `<path fill="${c}" d="M24 4C34 14 42 22 42 36v24H30V40c0-6-2-10-6-14-4 4-6 8-6 14v20H6V36C6 22 14 14 24 4Z"/>`],
  c => [50, 50, `<path fill="${c}" d="M25 0 50 25 25 50 0 25Z"/><path fill="${c}" fill-opacity=".45" d="M0 0h13L0 13ZM50 0v13L37 0ZM0 50V37l13 13ZM50 50H37l13-13Z"/>`],
  c => [72, 72, `<path fill="none" stroke="${c}" stroke-width="5" d="${star(36, 36, 33, 8, .765)}${star(36, 36, 17, 8, .765)}M36 0v8M36 72v-8M0 36h8M72 36h-8"/>`],
];
const motif = (n, c) => { const [w, h, s] = MOTIF[n](c); return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${w}' height='${h}'>${s}</svg>`)}")`; };
const PIC = r => D.pics.covers.find(c => c[0] === r[0] || c[0].length > 14 && r[0].startsWith(c[0]));
const first = a => { const s = String(a).split("،"); return s.length === 2 && s[1].trim().length < 24 ? (s[1].trim() + " " + s[0]).trim() : s[0]; };
function cover(r) {
  const p = PIC(r), k = KINDS[r[3]], s = seed(r[0] + r[1]), au = String(r[1]).split("،")[0].slice(0, 26), long = r[0].length > 40, t = esc(long ? r[0].slice(0, 40).replace(/\s\S*$/, "") + "…" : r[0]);
  if (p && !isText(r)) return `<span class="ck pic"><img src="${p[2]}" alt=""></span>`;
  if (!isText(r)) return `<span class="ck pr" style="--fs:${t.length > 28 ? 9.6 : 12}cqw" aria-hidden="true"><span class="ck-f"><b>${t}</b><u></u><i>${esc(au)}</i><em>${r[6] ? num(r[6]) : ""}</em></span></span>`;
  const fs = `--fs:${t.length > 28 ? 10.2 : t.length > 16 ? 12 : 14.5}cqw`, set = DYE[r[4] < 0 ? 9 : r[4]], [c, l] = set[s % set.length], m = k === "diwan" ? 5 : k === "dictionary" ? 4 : k === "hadith" ? 3 : s % 5, dark = r[4] === 4;
  return `<span class="ck bk k-${k}" style="${fs};--c:${c};--l:${l}${dark ? ";--t:" + l : ""};--m:${motif(m, l).replace(/"/g, "&quot;")};--ms:${[34, 30, 34, 26, 26, 46][m]}cqw" aria-hidden="true"><span class="ck-m"></span><b>${t}</b><i>${esc(au)}</i></span>`;
}
/* one work wherever it is shown */
const died = r => r[2] > 1 ? `ت ${num(r[2])} هـ` : "";
/* the Quran has no author line; other works with no name say so */
const by = r => KINDS[r[3]] === "quran" ? "" : esc(first(r[1])) || "مؤلف غير معروف";
const at = (t, a) => CAT.findIndex(r => r[0] === t && (!a || String(r[1]).includes(a)) && KINDS[r[3]] !== "scan");
const shelf = list => list.map(x => typeof x === "number" ? x : at(...x)).filter(i => i >= 0);

/* ---------- library: choose, count, sort, turn the page ---------- */
const FAMOUS = /^(المتنبي|الجاحظ|سيبويه|البخاري|الشافعي|الطبري|ابن قتيبة|أبو تمام|البحتري|المعري|ابن سينا|ابن حزم|الغزالي|ابن بطوطة|ابن خلدون|ابن منظور|امرؤ القيس|عنترة|زهير|جرير|الفرزدق|ابن جني|الثعالبي|ياقوت|القزويني|أحمد شوقي)/;
const weight = CAT.map(r => (REAL(r) ? 8 : 0) + (PIC(r) ? 4 : 0) + (FAMOUS.test(r[1]) ? 3 : 0) + (isText(r) ? 1 : 0) + (r[0].length < 26 ? .5 : 0));
/* copies of one book: the best of them leads, the others come after the rest */
const KEY = CAT.map(r => bare(r[0]) + "|" + cent(r)), COPY = new Map(); KEY.forEach((k, i) => { const l = COPY.get(k); l ? l.push(i) : COPY.set(k, [i]); });
COPY.forEach(l => { if (l.length > 1) { l.sort((a, b) => weight[b] - weight[a]); l.slice(1).forEach((i, n) => { weight[i] -= 30 + n; }); } });
const waiting = n => CAT.map((r, i) => i).filter(i => stateOf(CAT[i]) < 2 && CAT[i][0].length < 34 && (PIC(CAT[i]) || FAMOUS.test(CAT[i][1])) && COPY.get(KEY[i])[0] === i).sort((a, b) => weight[b] - weight[a]).slice(0, n);
const copies = i => COPY.get(KEY[i]).filter(j => j !== i);
const FIELD = { k: r => KINDS[r[3]], h: r => String(r[4]), c: r => String(cent(r)) };
const LABEL = { k: v => KIND_MANY[v] || ({ tr: "كتب تنتظر الترجمة", quran: "القرآن الكريم", proverbs: "الأمثال", narrators: "رواة الحديث" })[v], h: v => v === "-1" ? "بلا تصنيف" : HALLS[v][0], c: v => centName(+v) };
const ASK = { k: "النوع", h: "العلم", c: "القرن" }, SORT = { "": "المقترح", old: "الأقدم", new: "الأحدث", az: "العنوان" };
function pick(q) {
  const s = bare(q.q || ""), on = ["k", "h", "c"].filter(f => q[f]), n = { k: {}, h: {}, c: {} }, rows = [], st = [0, 0, 0];
  CAT.forEach((r, i) => {
    if (q.a && r[1] !== q.a || s && !bare(r[0] + " " + r[1]).includes(s)) return; const miss = on.filter(f => FIELD[f](r) !== q[f]), s0 = stateOf(r); if (!miss.length) st[s0]++; if (q.w && (q.w === "2") !== (s0 === 2)) return;
    if (!miss.length) { rows.push(i); for (const f in n) n[f][FIELD[f](r)] = (n[f][FIELD[f](r)] || 0) + 1; } else if (miss.length === 1) { const f = miss[0], v = FIELD[f](r); n[f][v] = (n[f][v] || 0) + 1; }
  });
  const d = i => CAT[i][2] || 9999; rows.sort({ old: (a, b) => d(a) - d(b), new: (a, b) => (d(b) % 9999) - (d(a) % 9999), az: (a, b) => CAT[a][0].localeCompare(CAT[b][0], "ar"), "": (a, b) => weight[b] - weight[a] || d(a) - d(b) }[q.s || ""]);
  return { rows, n, st };
}
const optsOf = (f, n) => Object.entries(n[f]).sort((a, b) => f === "c" ? a[0] - b[0] : b[1] - a[1]);
const facet = (f, n) => `<details class="fc" ${f !== "c" || S.q.c ? "open" : ""}><summary>${ASK[f]}<i></i></summary><ul>${optsOf(f, n).map(([v, c]) => `<li><a href="${here({ [f]: S.q[f] === v ? "" : v })}"${S.q[f] === v ? ' aria-current="true"' : ""}><span>${LABEL[f](v)}</span><u>${N(c)}</u></a></li>`).join("")}</ul></details>`;
const facets = n => ["k", "h", "c"].map(f => facet(f, n)).join("");
const selectOf = (f, n) => `<label class="sl${S.q[f] ? " set" : ""}"><span class="vh">${ASK[f]}</span><select data-f="${f}"><option value="">${ASK[f]}</option>${optsOf(f, n).map(([v, c]) => `<option value="${v}"${S.q[f] === v ? " selected" : ""}>${LABEL[f](v)} (${N(c)})</option>`).join("")}</select></label>`;
const sortSel = () => `<label class="sl so"><span>الترتيب</span><select data-f="s">${Object.entries(SORT).map(([v, t]) => `<option value="${v}"${(S.q.s || "") === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
const chips = () => { const on = ["q", "a", "k", "h", "c"].filter(f => S.q[f]); return on.length ? `<div class="cps">${on.map(f => `<a href="${here({ [f]: "" })}" aria-label="أزل: ${esc(LABEL[f] ? LABEL[f](S.q[f]) : S.q[f])}">${esc(LABEL[f] ? LABEL[f](S.q[f]) : f === "a" ? first(S.q[f]) : S.q[f])}${I.x}</a>`).join("")}${on.length > 1 ? `<a class="clr" href="${U("lib", { all: 1, s: S.q.s })}">امسح الكل</a>` : ""}</div>` : ""; };
function pager(total, per) {
  const last = Math.ceil(total / per), p = Math.min(last, +S.q.p || 1); if (last < 2) return ""; const set = [...new Set([1, p - 1, p, p + 1, last])].filter(x => x >= 1 && x <= last).sort((a, b) => a - b); let h = "", b = 0;
  for (const x of set) { if (x - b > 1) h += `<span>…</span>`; h += `<a href="${U(S.v, { ...S.q, p: x > 1 ? x : "" })}"${x === p ? ' aria-current="page"' : ""} aria-label="الصفحة ${num(x)}">${N(x)}</a>`; b = x; }
  return `<nav class="pgr" aria-label="صفحات النتائج">${p > 1 ? `<a class="nx" rel="prev" href="${U(S.v, { ...S.q, p: p > 2 ? p - 1 : "" })}">${I.back}<span>السابق</span></a>` : ""}${h}${p < last ? `<a class="nx" rel="next" href="${U(S.v, { ...S.q, p: p + 1 })}"><span>التالي</span>${I.go}</a>` : ""}</nav>`;
}
const slice = (rows, per) => { const p = Math.min(Math.ceil(rows.length / per) || 1, +S.q.p || 1); return rows.slice((p - 1) * per, p * per); };
const libTitle = () => isList() ? "كل الكتب" : "اقرأ من تراث العربية";
const works = n => count(n, "عمل واحد", "عملان", "أعمال", "عملاً").replace(/^([٠-٩٬]+) عمل واحد$/, "$1 عمل");
const none = () => `<div class="none"><h2>لا شيء بهذا الوصف</h2><p>خفّف التصفية، أو ابحث بكلمة أقصر.</p><a class="btn" href="${U("lib", { all: 1 })}">كل الكتب</a></div>`;

/* ---------- search: one question, five kinds of answer ---------- */
const CL = "(?:و|ف)?(?:ال|بال|كال|لل|ب|ك|ل)?";
const stem = w => { const b = bare(w); return b.length > 4 && b.startsWith("ال") ? b.slice(2) : b; };
const finder = q => { const w = bare(q).split(" ").filter(Boolean); return w.length === 1 ? new RegExp(`(^| )${CL}${stem(w[0])}(?= |$)`) : new RegExp(w.join(" ")); };
let LB; const lineBare = () => LB || (LB = W.lines.map(l => bare(l[3] + " " + l[4])));
function find(q, lim = 1e9) {
  const s = bare(q); if (s.length < 2) return null; const re = finder(q), books = [], au = new Map();
  CAT.forEach((r, i) => { const t = bare(r[0]), a = bare(r[1]); if (a.includes(s) && r[1]) { const o = au.get(r[1]) || [r[1], r[2], 0]; o[2]++; if ((o[3] ?? -99) < weight[i]) { o[3] = weight[i]; o[1] = r[2]; } au.set(r[1], o); } if (t.includes(s) || (a.includes(s) && s.length > 2)) books.push([i, weight[i] + (t === s ? 40 : t.startsWith(s) ? 12 : t.includes(s) ? 6 : 0)]); });
  books.sort((x, y) => y[1] - x[1]); const L = lineBare(), verses = []; for (let i = 0; i < L.length && verses.length < lim; i++) if (re.test(L[i])) verses.push(i);
  const one = !s.includes(" "), ay = W.Q.filter(x => re.test(bare(x[3]))), seen = new Set();
  return { q, s, re, books: books.map(x => x[0]), authors: [...au.values()].sort((x, y) => y[2] - x[2]), verses, nv: one ? Math.max(verses.length, W.cnt[stem(s)] || 0) : verses.length, ayat: ay.filter(x => !seen.has(x[3]) && seen.add(x[3])), had: W.H.filter(x => re.test(bare(x[3])) && !seen.has(x[3]) && seen.add(x[3])) };
}
/* the found word is marked; the text itself is never touched */
const hl = (t, f) => { const ws = String(t).split(" "), q = f.s.split(" "); if (q.length === 1) return ws.map(w => new RegExp(`^${CL}${stem(q[0])}$`).test(bare(w)) ? `<mark>${esc(w)}</mark>` : esc(w)).join(" "); const b = ws.map(bare); for (let i = 0; i + q.length <= ws.length; i++) if (q.every((x, j) => b[i + j] === x)) return esc(ws.slice(0, i).join(" ")) + ` <mark>${esc(ws.slice(i, i + q.length).join(" "))}</mark> ` + esc(ws.slice(i + q.length).join(" ")); return esc(t); };
const verseRow = (i, f) => { const l = W.lines[i], p = W.poets[l[0]], w = at(p[2]); return `<a class="r-v" href="${w >= 0 ? U("work/" + w) : U("lib", { q: p[0] })}"><span class="r-2"><span>${hl(l[3], f)}</span><span>${hl(l[4], f)}</span></span><i>${esc(p[0])}</i></a>`; };
const ayahRow = (x, f) => `<div class="r-q"><p>﴿${hl(x[3], f)}﴾</p><i>${esc(x[1])}، الآية ${num(x[2])}</i></div>`;
const hadRow = (x, f) => `<div class="r-h"><p>${hl(x[3], f)}</p><i>${esc(x[1])}، ${num(x[2])}</i></div>`;
const bookRow = i => { const r = CAT[i]; return `<a class="r-b" href="${U("work/" + i)}" data-work="${i}">${cover(r)}<span><b>${esc(r[0])}</b><i>${[esc(first(r[1])), died(r)].filter(Boolean).join("، ")}</i><u>${[KIND_AR[KINDS[r[3]]], size(r)].filter(Boolean).join("، ")}</u></span></a>`; };
const authorRow = a => `<a class="r-a" href="${U("lib", { a: a[0] })}"><b>${esc(first(a[0]))}</b><i>${[a[1] > 1 ? `ت ${num(a[1])} هـ` : "", works(a[2])].filter(Boolean).join("، ")}</i></a>`;
const TABS = [["", "الكل"], ["books", "الكتب"], ["authors", "المؤلفون"], ["verses", "الأبيات"], ["ayat", "الآيات"], ["had", "الأحاديث"]];
function results(q) {
  const f = find(q); if (!f) return `<div class="none"><h2>اكتب كلمة أو اسماً</h2></div>`; const len = { books: f.books.length, authors: f.authors.length, verses: f.nv, ayat: f.ayat.length, had: f.had.length }, tab = S.q.tab || "";
  if (!Object.values(len).some(Boolean)) return `<div class="none"><h2>لم نجد «${esc(q)}»</h2><p>جرّب كلمة واحدة، أو اسم المؤلف وحده.</p><a class="btn" href="${U("lib")}">تصفّح الكتب</a></div>`;
  const draw = { books: n => f.books.slice(0, n).map(bookRow), authors: n => f.authors.slice(0, n).map(authorRow), verses: n => f.verses.slice(0, n).map(i => verseRow(i, f)), ayat: n => f.ayat.slice(0, n).map(x => ayahRow(x, f)), had: n => f.had.slice(0, n).map(x => hadRow(x, f)) };
  const order = f.books.length && CAT[f.books[0]] && (bare(CAT[f.books[0]][0]) === f.s || f.authors.length) ? ["authors", "books", "verses", "ayat", "had"] : ["ayat", "had", "verses", "books", "authors"], few = { books: 6, authors: 4, verses: 6, ayat: 3, had: 2 }, name = Object.fromEntries(TABS);
  return `<nav class="tabs" aria-label="نوع النتيجة">${TABS.filter(t => !t[0] || len[t[0]]).map(t => `<a href="${U("search", { q, tab: t[0] })}"${tab === t[0] ? ' aria-current="page"' : ""}>${t[1]}${t[0] ? `<i>${N(len[t[0]])}</i>` : ""}</a>`).join("")}</nav>
  <div class="res">${(tab ? [tab] : order).filter(k => len[k]).map(k => `<section class="rs rs-${k}"><h2>${name[k]}</h2><div>${draw[k](tab ? 60 : few[k]).join("")}</div>${!tab && len[k] > few[k] ? `<a class="more" href="${U("search", { q, tab: k })}">كل ${name[k]}، ${N(len[k])}${I.go}</a>` : tab && len[k] > 60 ? `<p class="lim">أول ٦٠ نتيجة من ${N(len[k])}</p>` : ""}</section>`).join("")}</div>`;
}
/* the search field: answers while you write; Enter opens the full page */
const field = (id, ph = "ابحث عن كتاب أو مؤلف أو بيت") => `<form class="sf" role="search"><button class="sf-g" aria-label="ابحث">${I.find}</button><input id="${id}" type="search" enterkeyhint="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="${id}-l" aria-label="${ph}" placeholder="${ph}" value="${S.v === "search" ? esc(S.q.q || "") : ""}"><div class="sg" id="${id}-l" role="listbox" hidden></div></form>`;
function suggest(inp) {
  const box = inp.parentNode.querySelector(".sg"); if (!box) return; const f = find(inp.value, 3), hide = () => { box.hidden = true; inp.setAttribute("aria-expanded", "false"); }; if (!f) return hide();
  const row = (h, a, b, c) => `<a role="option" href="${h}"><b>${a}</b><i>${b}</i><u>${c}</u></a>`, out = [...f.authors.slice(0, 2).map(a => row(U("lib", { a: a[0] }), esc(first(a[0])), works(a[2]), "مؤلف")), ...f.books.slice(0, 4).map(i => row(U("work/" + i), esc(CAT[i][0]), esc(first(CAT[i][1])), KIND_AR[KINDS[CAT[i][3]]])), ...f.verses.slice(0, 2).map(i => row(U("search", { q: inp.value, tab: "verses" }), hl(W.lines[i][3], f), esc(W.poets[W.lines[i][0]][0]), "بيت"))];
  box.innerHTML = out.length ? out.join("") + `<a role="option" class="all" href="${U("search", { q: inp.value.trim() })}"><b>كل نتائج «${esc(inp.value.trim())}»</b>${I.go}</a>` : `<p>لا شيء بهذا الاسم. اضغط ابحث للبحث في النصوص.</p>`; box.hidden = false; inp.setAttribute("aria-expanded", "true");
}
let sgT; addEventListener("input", e => { if (e.target.matches(".sf input")) { clearTimeout(sgT); sgT = setTimeout(() => suggest(e.target), 90); } });
addEventListener("focusin", e => { $$(".sg:not([hidden])").forEach(b => { if (!b.parentNode.contains(e.target)) { b.hidden = true; $("input", b.parentNode).setAttribute("aria-expanded", "false"); } }); if (e.target.matches(".sf input") && e.target.value && S.v !== "search") suggest(e.target); });
addEventListener("pointerdown", e => $$(".sg:not([hidden])").forEach(b => { if (!b.parentNode.contains(e.target)) b.hidden = true; }));
addEventListener("keydown", e => {
  const f = e.target.closest?.(".sf"); if (f && ["ArrowDown", "ArrowUp", "Escape"].includes(e.key)) { const b = $(".sg", f), L = $$("a", b), i = L.indexOf(document.activeElement); if (e.key === "Escape") { b.hidden = true; $("input", f).focus(); return; } if (b.hidden || !L.length) return; e.preventDefault(); const j = i + (e.key === "ArrowDown" ? 1 : -1); j < 0 ? $("input", f).focus() : L[Math.min(L.length - 1, j)].focus(); return; }
  if ((e.key === "/" || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) && !e.target.closest?.("input,textarea,select")) { e.preventDefault(); openSearch(); }
});
const openSearch = () => { const i = $$(".sf input").find(x => x.offsetParent); if (i) { i.focus(); i.select(); i.scrollIntoView({ block: "nearest" }); } else { const w = sheet(`<div class="ss"><h2>البحث</h2>${field("qs")}</div>`, "s-top"); $("input", w).focus(); } };

/* ---------- one work ---------- */
function kin(i) { const r = CAT[i], same = []; CAT.forEach((x, j) => { if (j !== i && x[1] === r[1] && r[1] && KEY[j] !== KEY[i] && (COPY.get(KEY[j])[0] === j || CAT[COPY.get(KEY[j])[0]][1] !== r[1])) same.push(j); }); same.sort((a, b) => weight[b] - weight[a]); const near = CAT.map((x, j) => j).filter(j => j !== i && CAT[j][4] === r[4] && CAT[j][1] !== r[1] && CAT[j][2] && isText(CAT[j]) && CAT[j][0].length < 34).sort((a, b) => Math.abs(CAT[a][2] - r[2]) - Math.abs(CAT[b][2] - r[2]) || weight[b] - weight[a]).slice(0, 14); return { same, near, all: CAT.filter(x => x[1] === r[1]).length }; }
const factsOf = r => [KINDS[r[3]] === "quran" ? 0 : ["المؤلف", r[1] ? `<a href="${U("lib", { a: r[1] })}">${esc(first(r[1]))}</a>` : "غير معروف"], r[2] > 1 ? ["وفاته", num(r[2]) + " هـ"] : 0, r[4] >= 0 ? ["العلم", `<a href="${U("lib", { h: r[4] })}">${HALLS[r[4]][0]}</a>`] : 0, ["النوع", KIND_AR[KINDS[r[3]]]], r[5] ? ["الحجم", size(r)] : 0, r[6] ? ["سنة الطبع", num(r[6])] : 0].filter(Boolean);
const copyList = i => { const L = copies(i); return L.length ? `<div class="cpy"><h2>نسخ أخرى منه</h2>${L.slice(0, 8).map(j => `<a href="${U("work/" + j)}">${[KIND_AR[KINDS[CAT[j][3]]], CAT[j][6] ? num(CAT[j][6]) : "", size(CAT[j])].filter(Boolean).join("، ")}</a>`).join("")}</div>` : ""; };
const factList = r => `<dl class="fx">${factsOf(r).map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join("")}</dl>`;
/* verses of this diwan, from the index of words */
const someLines = r => { const p = W.poets.findIndex(x => x[2] === r[0]); return p < 0 ? [] : W.lines.filter(l => l[0] === p).slice(0, 5); };
const linesOf = r => { const L = someLines(r); return L.length ? `<div class="lns">${L.map(l => `<p><span>${esc(l[3])}</span><span>${esc(l[4])}</span></p>`).join("")}</div>` : ""; };
const bookOf = { proverb: () => CAT.findIndex(r => /^مجمع الأمثال/.test(r[0])), poem: () => at("ديوان المتنبي"), prose: () => at("البخلاء", "الجاحظ"), dict: () => CAT.findIndex(r => r[0] === "لسان العرب" && KINDS[r[3]] === "dictionary"), hadith: () => CAT.findIndex(r => r[0] === "صحيح البخاري" && KINDS[r[3]] === "hadith"), quran: () => CAT.findIndex(r => KINDS[r[3]] === "quran"), scan: () => CAT.findIndex(r => REAL(r) === "scan"), tr: () => at("مغامرات أليس في بلاد العجائب") };
const crumbs = L => `<nav class="crm" aria-label="مكانك">${L.map(([t, h]) => h ? `<a href="${h}">${t}</a>` : `<span aria-current="page">${t}</span>`).join("")}</nav>`;
const readCrumbs = t => { const i = bookOf[t](), r = CAT[i], k = t === "proverb" ? t : t === "man" ? "hadith" : kindOf(r); return crumbs([["اقرأ", U("lib")], [KN[k], U("kind/" + k)], t === "quran" || t === "dict" ? 0 : [esc(r[0].length > 30 ? r[0].slice(0, 28).replace(/\s\S*$/, "") + "…" : r[0]), U("work/" + i)]].filter(Boolean)); };
const tocItems = t => t === "quran" ? D.quran.map((v, i) => ["quran:" + i, num(v.n), "الآية " + num(v.n)]) : t === "poem" ? D.poem.lines.map((l, i) => ["poem:" + i, num(i + 1), bareLine(l[0])]) : t === "prose" ? D.prose.paras.map((p, i) => ["prose:" + i, num(i + 1), S.full && Z.prose.heads[i] || esc(String(p.find(x => typeof x === "string")).slice(0, 38).replace(/\s\S*$/, "")) + "…"]) : [];
const bareLine = s => s.replace(/[\u064b-\u0652\u0670\u0640]/g, "");
const toc = t => `<ol class="toc">${tocItems(t).map(x => `<li><button data-jump="${x[0]}"><i>${x[1]}</i><span>${x[2]}</span></button></li>`).join("")}</ol>`;
const metaLine = t => [META[t].by, META[t].in].filter(Boolean).join("، ");
const metaFacts = t => `<dl class="fx">${META[t].facts.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join("")}</dl>`;
const copyBtn = t => `<button class="btn" data-copy="${esc(META[t].cite)}">${I.copy}<span class="lb">انسخ المصدر</span></button>`;

const srcBox = () => `<form class="srcf"><input aria-label="رابط الكتاب أو اسمه" placeholder="رابط الكتاب أو اسمه"><button class="btn">أرسل</button><p class="srcm" role="status"></p></form>`;
const OPEN = "مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها";
/* the whole site in one place, under the same verbs as the menu */
const MAP = () => [["اقرأ", KIND_PAGES.map(k => [k[1], U("kind/" + k[0])]).concat([["كل الكتب", U("lib", { all: 1 })]])], ["تطوّع", [["بذكائك الاصطناعي", U("give")], ["أهداف نبلغها معاً", U("give", { at: "goals" })], ["المساهمون", U("people")]]], ["استخدم", [["في موقعك", U("use")], ["للمبرمجين", U("use", { at: "api" })], ["تنزيل البيانات", U("use", { at: "data" })], ["في البرامج", U("use", { at: "apps" })], ["برامج التشكيل", U("use", { at: "vowels" })]]], ["عن ضاد", [["المشروع", U("about")], ["كيف نتحقق؟", U("trust")], ["الشركاء والمصادر", U("sources")], ["تواصل معنا", U("about", { at: "contact" })]]]];
const foot = () => `<footer class="ft"><div class="ft-i"><div class="ft-l">${logo()}<p>${OPEN}</p></div>${MAP().map(([t, L]) => `<nav aria-label="${t}"><h2>${t}</h2>${L.map(x => `<a href="${x[1]}">${x[0]}</a>`).join("")}</nav>`).join("")}</div></footer>`;
