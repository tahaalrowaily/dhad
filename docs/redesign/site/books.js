/* ---------- what the books say about a text: one part for every quotation, and one last tab, «في الكتب», for every text ----------
   Each finding stands where a reader would ask for it: beside its word, under its verse, or here, after the text. */
const QT = Z.quotes, MORE = Z.quranMore, DM = Z.dictMore, MQ = Z.maqama, H6 = [3320, 2451, 7559, 5691, 4685, 4888];
const v2 = (a, b, hit) => { const m = s => hit ? s.split(" ").map(w => bare(w) === bare(hit) ? `<em class="df">${w}</em>` : w).join(" ") : s; return `<p class="v2"><span>${m(a)}</span><span>${m(b)}</span></p>`; };
/* an old book's words: prose as prose, verses as verses, the Quran between its brackets */
function oldWords(t, hit) {
  return t.replace(/ ?\/\/[^/]*\/\/ ?/g, " ").replace(/([ء-ي])\d+/g, "$1").replace(/ ?\.\.\. ?\)/g, ")").replace(/[{]/g, "﴿").replace(/[}]/g, "﴾").replace(/(^|[^0-9])\[|\]/g, "$1").split(/ ?# ?/).map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^\(?([^()]{8,60}?) ?(?:\.\.\.|%~%) ?([^()]{8,60}?)\)?$/); return m ? v2(esc(m[1]), esc(m[2]), hit) : `<p>${num(esc(s)).replace(/﴿[^﴾]+﴾/g, x => `<q class="qa">${x}</q>`)}</p>`; }).join("");
}
const who3 = q => `<b>${q.b}</b><span>${q.a}، ت ${num(q.d)} هـ</span>`;
const bq = (k, o = {}) => { const q = QT[k], lg = q.t.length > 460; return `<figure class="bq${lg ? " lg" : ""}"><blockquote>${oldWords(q.t, o.hit)}</blockquote>${lg ? `<button type="button" class="lkb" data-whole aria-expanded="false">النص كاملاً</button>` : ""}${o.bare ? "" : `<figcaption>${who3(q)}</figcaption>`}</figure>`; };
addEventListener("click", e => { const b = e.target.closest("[data-whole]"); if (!b) return; const f = b.closest(".lg"), on = f.classList.toggle("all"); b.textContent = on ? "أقل" : "النص كاملاً"; b.setAttribute("aria-expanded", on); });
const fold = (t, body, sub = "") => `<details class="od"><summary><b>${t}</b>${sub ? `<span>${sub}</span>` : ""}</summary><div>${body}</div></details>`;
/* one quotation, folded under the name of its book */
const foldQ = (k, say = "", hit = "") => fold(QT[k].b, bq(k, { hit, bare: 1 }), `${QT[k].a}، ت ${num(QT[k].d)} هـ${say ? `</span><span class="sy">${say}` : ""}`);
const part = (t, body, say = "") => `<section class="bs"><h2>${t}</h2>${say ? `<p class="nt">${say}</p>` : ""}${body}</section>`;
const printsOf = L => `<ul class="prn">${L.map(x => `<li><b>${x[0]}</b><span>${x[1]}</span>${x[2] ? `<i>${x[2]}</i>` : ""}</li>`).join("")}</ul>`;
const poemCites = i => { const c = Z.poem.cites.find(x => x[0] === i); return c ? fold("في الكتب", c[1].map(([k, w]) => bq(k, { hit: w })).join(""), c[1].map(x => QT[x[0]].b).join("، ")) : ""; };
const rootChips = L => `<p class="rts"><span>الجذور</span>${[...new Map(L.map(x => [x[1], x[0]]))].map(([r, w]) => r === "صبر" || r === "حبب" ? `<a href="${U("read/dict", r === "صبر" ? { w: "sabr" } : {})}" title="${w}">${r.split("").join(" ")}</a>` : `<b title="${w}">${r.split("").join(" ")}</b>`).join("")}</p>`;

/* ---------- a poem ---------- */
const occ = () => `<p class="occ">${num(QT.occ.t.replace(/^/, "وقال "))}<span>${QT.occ.a}</span></p>`;
const wahidi = i => QT["w" + i] ? fold("كما شرحه الواحدي", bq("w" + i, { bare: 1 })) : "";
DV.poem.books = () => `<div class="ibk">${part("خبر القصيدة", bq("story"))}
  ${part("من استشهد بأبياتها", Z.poem.cites.map(([i, L]) => `<div class="cv-v">${v2(D.poem.lines[i][0], D.poem.lines[i][1])}<div>${L.map(([k, w, same]) => foldQ(k, w ? `فيه «${w}»` : same ? "كما هنا" : "", w)).join("")}</div></div>`).join(""))}
  ${part("أبيات تنسبها الكتب إلى المتنبي، وليست في نسختنا من ديوانه", Z.poem.lost.map(([a, b, say, ks]) => `<div class="cv-v">${v2(a, b)}<div>${ks.map(k => foldQ(k, k === "lost1b" ? "فيه «والأنف»" : "", k === "lost1b" ? "والأنف" : "")).join("")}</div><p class="nt">${say}</p></div>`).join(""))}
  ${part("الطبعات", printsOf(Z.poem.prints))}</div>`;

/* ---------- the Quran: which tafsir, the grammarians, and who quotes the ayah ---------- */
const TFS = [["", "المختصر", "المختصر في تفسير القرآن الكريم، من موسوعة القرآن الكريم"], ["1", "الميسر", "التفسير الميسر، من موسوعة القرآن الكريم"], ["2", "السعدي", "تيسير الكريم الرحمن، عبد الرحمن بن ناصر السعدي"], ["3", "الجلالين", "تفسير الجلالين، جلال الدين المحلي وجلال الدين السيوطي"]];
const ayahQ = (a, i) => `<p class="q">${a.t} <button class="ay-n" data-open="quran:${i}" aria-label="الآية ${num(a.n)}"><span>${num(a.n)}</span></button></p>`;
DV.quran.tafsir = () => {
  const k = TFS.find(x => x[0] === (S.q.tf || "")) || TFS[0], L = k[0] && Z.tafsir[SURA][k[0] - 1];
  const rows = !L ? D.quran.map((a, i) => [[i], a.s, 0]) : D.quran.reduce((o, a, i) => { const t = L.find(x => x[0] <= a.n && a.n <= x[1]), p = o[o.length - 1]; t && p && (p[3] === t || p[1] === t[2]) ? p[0].push(i) : o.push([[i], t ? t[2] : "", t ? t[3] : 0, t]); return o; }, []);
  return `<div class="tf">${seg("tf", TFS.map(x => [x[0], x[1]]))}</div><div class="qv">${rows.map(([is, t, cut]) => `<section data-u="quran:${is[0]}">${is.map(i => ayahQ(D.quran[i], i)).join("")}<p class="st-t">${t ? tafsirText(t) + (cut ? "…" : "") : `<span class="nt">لا كلام له على هذه الآية.</span>`}</p></section>`).join("")}<p class="st-src">${k[2]}${rows.some(r => r[2]) ? "، وهنا أوله" : ""}</p></div>`;
};
const tafsirText = t => esc(t).replace(/﴿[^﴾]+﴾/g, x => `<q class="qa">${x}</q>`);
const gramOf = i => { const L = MORE.grammar[SURA]?.[D.quran[i].n]; return L ? fold("في كتب الإعراب", L.map(k => bq(k)).join(""), L.map(k => QT[k].a).join("، ")) : ""; };
DV.quran.irab = () => `<div class="qv">${D.quran.map((a, i) => `<section data-u="quran:${i}">${ayahQ(a, i)}${irabOf(a.i.map(x => { const k = x.indexOf(":"); return [x.slice(0, k), x.slice(k + 1).trim()]; }))}${gramOf(i)}</section>`).join("")}</div>`;
const quranWords = DV.quran.words; DV.quran.words = () => quranWords().replace('<p class="st-src">', `${MORE.names[SURA] ? `<section class="nms"><h3>الأعلام</h3>${pairsOf(MORE.names[SURA])}</section>` : ""}<p class="st-src">`);
DV.quran.books = () => `<div class="qv ibk">${(MORE.cites[SURA] || []).map(([n, k]) => `<section data-u="quran:${n - 1}">${ayahQ(D.quran[n - 1], n - 1)}${bq(k)}</section>`).join("")}</div>`;

/* ---------- a hadith: its words, the way it reached us, and the books that have it ---------- */
const VERB = /(حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|سمعت|سمع|عن)(?!.*(?:حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|سمعت|سمع|عن) )/;
const tookBy = j => { const t = D.hadith.isnad, a = D.hadith.at; return (t.slice(j ? a[j - 1][1] : 0, a[j][0]).match(VERB) || [""])[0]; };
/* the whole narration as it stands in the book: the narrators open, and the Prophet's words ﷺ stand apart from theirs */
const narration = () => { const t = D.hadith.isnad, a = D.hadith.at; let at = 0, h = ""; a.forEach(([s, e, n]) => { h += esc(t.slice(at, s)) + `<a href="${U("read/man", { n })}">${esc(t.slice(s, e))}</a>`; at = e; }); return `<p class="nar">${h}${esc(t.slice(at))} <strong>«${D.hadith.matn}»</strong></p>`; };
const tree = () => { const nd = (x, c = "") => `<b class="${c}">${x}</b>`, isBook = x => /[٠-٩]/.test(x); return `<div class="tre"><div class="tk-u">${Z.hadith.trunk.map((x, i) => nd(x, i === 3 ? "kn" : "")).join("")}</div><div class="arms">${Z.hadith.arms.map(a => `<div>${a.map((g, i) => i ? `<p>${g.map(x => isBook(x) ? `<i>${x}</i>` : nd(x)).join("")}</p>` : `<p>${nd(g[0])}</p>`).join("")}</div>`).join("")}</div></div>`; };
/* two wordings side by side: what is not in ours is set in a soft box */
function differing(a, b) {
  const x = a.split(" "), y = b.split(" "), n = x.length, m = y.length, t = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = bare(x[i]) === bare(y[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = []; let i = 0, j = 0; while (j < m) { if (i < n && bare(x[i]) === bare(y[j])) { out.push([y[j], 0]); i++; j++; } else if (i < n && t[i + 1][j] >= t[i][j + 1]) i++; else out.push([y[j++], 1]); }
  return out.reduce((h, [w, d], k) => { const p = k && out[k - 1][1], nx = out[k + 1]?.[1]; return h + (k ? " " : "") + (d && !p ? '<em class="df">' : "") + esc(w) + (d && !nx ? "</em>" : ""); }, "");
}
const BOOKS4 = { abudawud: "سنن أبي داود", ahmad: "مسند أحمد", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه" };
const askAgain = T.hadith; T.hadith = d => { if (!S.full) return askAgain(d); const h = D.hadith; return `<div class="hd"><p class="said">قال رسول الله صلى الله عليه وسلم</p><blockquote class="matn">${h.matn}</blockquote><div class="hd-x"><h3>شرحه</h3>${h.ex.t.map(p => `<p>${esc(p)}</p>`).join("")}<ul>${h.ex.hints.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="st-src">${h.ex.by}</p></div></div>`; };
DV.hadith = {
  words: () => `<div class="hd ibk"><blockquote class="matn sm">${D.hadith.matn}</blockquote>${hadithWords()}${part("أصل كلمة «الهجرة»", Z.hadith.gharib.map(k => bq(k)).join(""))}</div>`,
  sanad: () => { const men = D.hadith.men, N6 = men.length - 1; return `<div class="hd ibk">${narration()}<div class="hd-2 sn"><section><h2>رواته</h2><ol class="isn op">${men.map((m, r) => { const i = N6 - r, mm = men[i]; return `<li>${manOf(mm, i).replace("</summary>", `</summary>`).replace("</div></details>", `<a class="more" href="${U("read/man", { n: H6[i] })}">ما قالته الكتب عنه${I.go}</a></div></details>`)}${i ? `<em>قال ${bare(men[i - 1][0]).split(" ")[0] === "الحميدي" ? "الحميدي" : men[i - 1][0].replace(" رضي الله عنه", "").split(" ").slice(0, 3).join(" ").replace(/ بن$/, "")}: «${tookBy(i)}»</em>` : `<em>قال البخاري: «${tookBy(0)}»</em>`}</li>`; }).join("")}<li class="imam"><b>البخاري</b><span>ت ٢٥٦ هـ، في صحيحه</span></li></ol></section><section><h2>أين تلتقي أسانيده</h2><p class="nt">أخذه عن يحيى بن سعيد أكثر من راوٍ، ومنهم وصل إلى كتب الحديث.</p>${tree()}</section></div></div>`; },
  books: () => `<div class="hd ibk">${part("لفظه في كل كتاب", `<div class="wrd"><div><p>${D.hadith.matn}</p><span><b>صحيح البخاري</b>${num(1)}</span></div>${D.hadith.links.map(l => `<div><p>${differing(D.hadith.matn, l[2])}</p><span><b>${BOOKS4[l[0].split("/")[0]]}</b>${num(l[0].split("/")[1])}</span></div>`).join("")}</div>`, "ما اختلف عن لفظ البخاري <em class=\"df\">مميَّز هكذا</em>")}${part("في شرح صحيح البخاري", Z.hadith.sharh.map(k => bq(k)).join(""))}${part("الطبعات", printsOf(Z.hadith.prints))}</div>`,
};
/* ---------- a narrator: his facts, then each book in its own words ---------- */
const MAN = () => Math.max(0, H6.indexOf(+S.q.n || 2451));
T.man = () => { const i = MAN(), n = H6[i], b = Z.hadith.men[i], men = D.hadith.men, l = (j, w, c) => men[j] ? `<a class="${c}" href="${U("read/man", { n: H6[j] })}"><i>${w}</i><b>${men[j][0].replace(" رضي الله عنه", "")}</b></a>` : `<a class="${c}" href="${U("read/hadith", { v: "sanad" })}"><i>${w}</i><b>البخاري</b></a>`;
  return `<div class="mn-p ibk">${pairsOf([["الكنية", b[0]], ["النسب", b[1]], ["الطبقة", b[2]], ["الوفاة", b[3]], ["قال ابن حجر", b[4]], ["روى له", b[5]]].filter(x => x[1]))}<p class="st-src">تقريب التهذيب، ابن حجر العسقلاني</p>${Z.hadith.quotes[n].length ? part("في كتب التراجم", Z.hadith.quotes[n].map(k => bq(k)).join("")) : ""}${part("في سند «إنما الأعمال بالنيات»", `<nav class="nx-s" aria-label="السند">${i < 5 ? l(i + 1, "روى عن", "") : `<span class="me"><i>روى عن</i><b>رسول الله صلى الله عليه وسلم</b></span>`}${l(i - 1, "وروى عنه", "to")}</nav>`)}</div>`; };
META.man = { get t() { const m = D.hadith.men[MAN()]; return m[0].replace(" رضي الله عنه", "").replace(/^سفيان$/, "سفيان بن عيينة").replace(/^الحميدي عبد الله بن الزبير$/, "الحميدي"); }, by: "", in: "من رواة الحديث", hall: "الحديث وعلومه", get facts() { const w = Z.hadith.wiki[H6[MAN()]]; return [["الكتاب", "تقريب التهذيب، ورقمه فيه " + num(H6[MAN()])], ...(w ? [["ويكي بيانات", out("https://www.wikidata.org/wiki/" + w, w)]] : [])]; }, get cite() { return `${this.t}، تقريب التهذيب، ابن حجر العسقلاني، رقم ${num(H6[MAN()])}`; } };

/* ---------- a book of prose ---------- */
DV.prose.books = () => { const d = Z.prose.differ, two = (x, L) => `<div><p>«${x}»</p><span>${L.join("، ")}</span></div>`; return `<div class="ibk">${part("من نقل عنه", `<div class="sbs">${Z.prose.quoted.map(k => bq(k)).join("")}</div>`, "الخبر نفسه في البخلاء، ثم في كتاب أُلِّف بعده")}${part("كلمة تختلف فيها الطبعات", `<div class="dfv">${two(...d.a)}${two(...d.b)}</div>${fold("الموضع في كل كتاب", d.quotes.map(k => bq(k)).join(""), "البخلاء، والعقد الفريد")}`)}${part("الطبعات", printsOf(Z.prose.prints))}</div>`; };
/* the book's own parts, and the ayat and verses inside it tied to where they come from */
const proseText = i => { const r = Z.prose.refs[i], t = paraText(D.prose.paras[i]); if (!r) return t; const a = t.indexOf(r[0]), z = t.indexOf(r[1], a); return a < 0 || z < 0 ? t : `${t.slice(0, a)}<q class="qa">﴿${t.slice(a, z + r[1].length)}﴾</q> <span class="rf">${r[2]}</span>${t.slice(z + r[1].length)}`; };
const proseHead = i => Z.prose.heads[i] && S.full ? `<h3 class="ph">${Z.prose.heads[i]}</h3>` : "";
T.prose = () => `<div class="pro"><h2>${D.prose.head}</h2>${D.prose.paras.map((p, i) => `${proseHead(i)}<p data-u="prose:${i}">${S.full ? proseText(i) : paraText(p)}</p>`).join("")}</div>`;

/* ---------- a maqama: prose that rhymes, with verses inside it ---------- */
const mqVerses = i => { const [m, L] = MQ.verses[i]; return `<figure class="mqv"><ol class="pm">${L.map(l => `<li class="by${l[1] ? "" : " one"}"><div class="hs s">${l[0]}</div>${l[1] ? `<div class="hs j">${l[1]}</div>` : ""}</li>`).join("")}</ol><figcaption>من ${m}</figcaption></figure>`; };
const mqPage = first => `<div class="pro mq">${MQ.prose.map((p, i) => `${i ? `<p>${esc(p)}</p>` : first(p)}${mqVerses(i)}`).join("")}</div>`;
T.maqama = () => mqPage(p => `<p>${esc(p)}</p>`);
DV.maqama = {
  saj: () => mqPage(p => { let h = "", at = 0; for (const [r, L] of MQ.saj) { const a = p.indexOf(L[0], at), z = p.indexOf(L[1], a) + L[1].length, k = r.replace(/،.*/, "").replace("ـ", ""); h += `<p>${esc(p.slice(at, a).replace(/^[،\s]+/, ""))}</p><div class="sj">${L.map(c => `<span>${esc(c.slice(0, -k.length))}<b>${c.slice(-k.length)}</b></span>`).join("")}</div>`; at = z; } return (h + `<p>${esc(p.slice(at).replace(/^[،\s]+/, ""))}</p>`).replace(/<p><\/p>/g, ""); }),
  notes: () => `<div class="pro mq">${MQ.prose.map((p, i) => `<p>${esc(p)}</p>${mqVerses(i)}`).join("")}</div><div class="hd-w mqn"><section><h3>كلماتها</h3>${pairsOf(MQ.notes)}</section><section><h3>أعلامها</h3>${pairsOf(MQ.names)}</section></div>`,
};
META.maqama = { t: "المقامة الأزاذية", by: "بديع الزمان الهمذاني", in: "مقامات بديع الزمان", hall: "الأدب", died: 398, facts: [["المؤلف", "بديع الزمان الهمذاني، ت ٣٩٨ هـ"], ["النوع", "مقامة، وهي حكاية قصيرة بنثر مسجوع"]], cite: "بديع الزمان الهمذاني، المقامات، المقامة الأزاذية" };

/* ---------- a word: its meanings, its evidence, and each dictionary whole ---------- */
const dictKey = () => S.q.w === "sabr" ? "sabr" : "hbb", rawDict = T.dict;
const dictTop = () => `<form class="wdf" data-word><input aria-label="كلمة" placeholder="كلمة أخرى، مثل: صبر"><button class="btn">ابحث</button></form><div class="root" aria-label="الجذر">${META.dict.t.split("").map(c => `<span>${c}</span>`).join("")}</div>`;
T.dict = () => { if (!S.full) return rawDict(); const e = Z.dict[dictKey()], m = DM[dictKey()]; return `<div class="dc">${dictTop()}<section class="de"><h2>معانيه</h2><ol class="sns">${e.senses.map(([t, d], i) => `<li><details><summary><p>${t}</p><span>${d.join("، ")}</span></summary>${pairsOf(m.words[i])}</details></li>`).join("")}</ol><h2>من هذا الجذر</h2><table class="fmt"><thead><tr><th>الكلمة</th><th>وزنها</th><th>نوعها</th></tr></thead><tbody>${m.forms.map(f => `<tr><td>${f[0]}</td><td>${f[1]}</td><td>${f[2]}</td></tr>`).join("")}</tbody></table></section></div>`; };
DV.dict = {
  ev: () => { const e = Z.dict[dictKey()], a = e.ayah, m = DM[dictKey()]; return `<div class="dc">${dictTop()}<section class="de">${m.first.length ? `<h2>أقدم استعمال وجدناه</h2><ol class="fst">${m.first.map(([y, k]) => `<li><time>${y}</time>${bq(k)}</li>`).join("")}</ol>` : ""}<h2>شواهده في المعاجم</h2>${a ? `<div class="shw"><p class="q">﴿${D.suras[a[0]][a[1] - 1].t}﴾</p><span>سورة ${suraName(a[0])}، ${num(a[1])}</span></div>` : ""}${e.said.map(x => `<div class="shw"><p class="v"><span>${x[0]}</span><span>${x[1]}</span></p><span>${x[2]}</span></div>`).join("")}</section></div>`; },
  all: () => { const was = S.full; S.full = false; const h = rawDict(); S.full = was; return h; },
};

/* ---------- a printed book: the print itself ---------- */
DV.scan = { print: () => `<div class="ttl ibk"><figure><img src="${D.pics.title}" width="900" height="1209" alt="صفحة العنوان من طبعة برلين ١٨٦١"><figcaption>صفحة العنوان</figcaption></figure><div><h2>كما كُتب عليها</h2>${pairsOf(Z.title)}${part("نسخ أخرى من هذا الشرح", printsOf([["نسخة المكتبة الشاملة", "نص رقمي", ""], ["نسخة جامع الكتب الإسلامية", "نص رقمي", ""]]))}</div></div>` };
/* ---------- a translated book: how its names were carried over, and what the second reader changed ---------- */
DV.tr.names = () => `<div class="ibk"><table class="fmt nmt"><thead><tr><th>في الأصل</th><th>في الترجمة</th><th></th></tr></thead><tbody>${Z.tr.names.map(x => `<tr><td lang="en" dir="ltr">${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`).join("")}</tbody></table><p class="nt">كل اسم يُكتب بصورة واحدة في فصول الكتاب كلها.</p></div>`;
const trOrig = DV.tr.orig; DV.tr.orig = () => { let h = trOrig(); for (const i in Z.tr.mended) h = h.replace(`<p class="ar">${Z.alice[i]}</p>`, `<div class="ar">${Z.alice[i]}${fold("قبل المراجعة", `<p>${Z.tr.mended[i]}</p>`)}</div>`); return h; };
/* ---------- a proverb in the second book of proverbs ---------- */
const pvWas = T.proverb; T.proverb = () => { const i = PV(), a = QT.askari[i]; let h = pvWas(); if (!S.full) return h; if (Z.said[i]) h = h.replace("</p><h3>قصته", `</p><p class="pv-u fs"><b>أول من قاله</b> ${Z.said[i]}</p><h3>قصته`); return a ? h.replace(/<\/div>$/, `<details><summary>وفي جمهرة الأمثال، للعسكري</summary>${oldWords(a.replace(/\(([^()]*?)(\.\.\.)([^()]*)\)/g, " # ($1...$3) # "))}</details></div>`) : h; };

/* the tabs: the text first, then what explains it, and the books last */
const viewsWas = viewsOf;
const VW = t => !S.full ? viewsWas(t) : ({
  poem: [["", "النص"], ["sharh", "الشرح"], ["wazn", "الوزن"], ["irab", "الإعراب"], ["books", "في الكتب"]],
  quran: [["", "المصحف"], ["tafsir", "المعنى"], ["words", "الكلمات"], ["irab", "الإعراب"], ...(MORE.cites[SURA] ? [["books", "في الكتب"]] : [])],
  hadith: [["", "الحديث"], ["words", "الكلمات"], ["sanad", "السند"], ["books", "في الكتب"]], prose: [["", "النص"], ["notes", "مع الحواشي"], ["books", "في الكتب"]], maqama: [["", "النص"], ["saj", "السجع"], ["notes", "مع الحواشي"]],
  dict: [["", "المعاني"], ["ev", "الشواهد"], ["all", "في كل معجم"]], scan: [["", "الصفحة"], ["print", "الطبعة"]], tr: [["", "بالعربية"], ["orig", "مع الأصل"], ["names", "الأسماء"]],
})[t];

/* ---------- every kind of work there is, by the text it serves, and where its result can be seen ---------- */
Object.assign(WK, { across: "الرواة في كتب التراجم", books: "الآيات في كتب الإعراب", difev: "ما تختلف فيه الطبعات", first: "أقدم استعمال للكلمة", lost: "أبيات ليست في الدواوين", nihaya: "كلمات الحديث في كتب الغريب", occasion: "مناسبات القصائد", oss: "العربية في البرامج المفتوحة", pacross: "الأمثال في كتاب ثانٍ", place: "مقابلة الطبعات", quotedby: "من نقل عن الكتاب", record: "بيانات الطبعات", said: "كلام النبي ﷺ في الرواية", sense: "المعنى في كل معجم", sharh: "ربط النص بشرحه", structure: "أبواب الكتب وأخبارها", takhrij: "الحديث في الكتب الأخرى", terms: "الأسماء في الترجمة", titlepage: "صفحات العناوين", wd: "ربط الأعلام بويكي بيانات", wit: "من استشهد بالبيت", harakat: "نقل تشكيل المطبوع", compare: "مراجعة الترجمة" });
const R_ = (t, v, o = {}) => U("read/" + t, { ...o, ...(v ? { v } : {}) });
const JOBS = () => [
  ["القرآن الكريم", [["irab", R_("quran", "irab")], ["books", R_("quran", "irab", { s: 112 })]]],
  ["الحديث", [["isnad", R_("hadith", "sanad")], ["said", R_("hadith", "sanad")], ["takhrij", R_("hadith", "books")], ["nihaya", R_("hadith", "words")], ["bio", R_("man", "", { n: 2451 })], ["across", R_("man", "", { n: 4888 })]]],
  ["الشعر", [["meter", R_("poem", "wazn")], ["purpose", R_("poem")], ["occasion", R_("poem")], ["sharh", R_("poem", "sharh")], ["wit", R_("poem", "books")], ["lost", R_("poem", "books")]]],
  ["كل النصوص", [["gloss", R_("poem", "sharh")], ["rhetoric", R_("hadith", "words")], ["names", R_("quran", "words", { s: 106 })], ["lemma", R_("quran", "words")]]],
  ["الكتب", [["citation", R_("prose")], ["structure", R_("prose")], ["verse", R_("maqama")], ["saj", R_("maqama", "saj")], ["quotedby", R_("prose", "books")], ["wd", R_("prose", "notes")]]],
  ["المعاجم", [["dictionary", R_("dict", "", { w: "sabr" })], ["sense", R_("dict", "", { w: "sabr" })], ["morph", R_("dict", "", { w: "sabr" })], ["evidence", R_("dict", "ev", { w: "sabr" })], ["first", R_("dict", "ev", { w: "sabr" })]]],
  ["الأمثال", [["proverb", R_("proverb")], ["pacross", R_("proverb", "", { n: 5 })]]],
  ["الطبعات والكتب المصوّرة", [["scan", R_("scan")], ["harakat", R_("scan")], ["titlepage", R_("scan", "print")], ["record", R_("poem", "books")], ["place", R_("poem", "books")], ["difev", R_("prose", "books")]]],
  ["الترجمة", [["translate", R_("tr")], ["compare", R_("tr", "orig")], ["terms", R_("tr", "names")]]],
  ["البرامج", [["spell", U("use", { at: "apps" })], ["oss", U("use", { at: "apps" })]]],
];
const jobAt = k => { for (const [, L] of JOBS()) for (const x of L) if (x[0] === k) return x[1]; return ""; };
const kindBtn = ([k]) => `<button type="button" data-kind="${k}" aria-pressed="${want.kind === k}"><b>${WK[k]}</b>${D.site.open[k] ? `<i>${N(D.site.open[k])}</i>` : ""}</button>`;
const seeJob = () => want.kind ? `<a class="more" href="${jobAt(want.kind)}">شاهد مثالاً: ${WK[want.kind]}${I.go}</a>` : "";
const allJobs = () => { const J = JOBS(), n = J.reduce((a, x) => a + x[1].length, 0), top = LIVE.kinds.some(k => k[0] === want.kind); return `<details class="jbs"${want.kind && !top ? " open" : ""}><summary>كل أنواع العمل، ${num(n)}</summary>${J.map(([t, L]) => `<div><h3>${t}</h3><p>${L.map(kindBtn).join("")}</p></div>`).join("")}</details><p class="kx" aria-live="polite">${seeJob()}</p>`; };
addEventListener("click", e => { if (e.target.closest("[data-kind]")) { const x = $(".kx"); if (x) x.innerHTML = seeJob(); } });
const programsBox = () => `<section id="apps"><h2>العربية في البرامج</h2><p>ومن عمل المتطوّعين ما يصل إليك في برامج تستخدمها كل يوم.</p><div class="u-4 in"><div><h3>المدقق الإملائي</h3><ul class="spl">${Z.programs.spell.map(x => `<li><s>${x[0]}</s>${I.go}<b>${x[1]}</b></li>`).join("")}</ul></div><div><h3>أخطاء العربية في البرامج المفتوحة</h3><ul class="oss">${Z.programs.oss.map(x => `<li>${out(x[2], x[0])}<span dir="ltr">${x[1]}</span></li>`).join("")}</ul></div></div></section>`;

Object.assign(TYPE_OF, { narrators: "man" }); Object.assign(TSTATE, { man: 2, maqama: 2 }); Object.assign(WHY, { man: "النص من كتب التراجم كما هو", maqama: "نص رقمي كامل" });
TYPES.push(["maqama", "مقامة"], ["man", "راوٍ"]); bookOf.maqama = () => CAT.findIndex(r => /^مقامات بديع الزمان/.test(r[0])); bookOf.man = () => CAT.findIndex(r => r[0] === "تقريب التهذيب" && KINDS[r[3]] === "narrators");
Object.assign(DONE_BY, { poem: ["الشرح والبلاغة", "الإعراب والجذور", "الخبر والشواهد", "مقابلة الطبعات"], quran: ["جذور الكلمات", "الأعلام", "النقل من كتب الإعراب"], hadith: ["تقطيع السند والمتن", "شرح الكلمات والبلاغة", "جمع الأسانيد", "النقل من الشروح"], prose: ["الحواشي والأعلام", "أبواب الكتاب", "مصادر الآيات", "مقابلة الطبعات"], dict: ["تقسيم المادة", "أوزان الكلمات", "الشواهد وأقدم استعمال"], scan: ["القراءة الأولى", "القراءة الثانية", "نقل التشكيل", "صفحة العنوان"], tr: ["الترجمة", "المراجعة", "الأسماء"], proverb: ["المعنى والقصة", "المثل في جمهرة الأمثال"], maqama: ["ضبط الأبيات ووزنها", "السجع", "الحواشي"], man: ["الترجمة", "النقل من كتب التراجم", "الربط بويكي بيانات"] });
