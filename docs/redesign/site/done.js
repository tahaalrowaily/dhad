/* ---------- a text with all its work done: each kind shows it where a reader of that kind looks for it ----------
   S.full is the prototype's own switch: finished content, or the site as it stands today */
const Z = D.done, pairsOf = L => `<dl class="wd">${L.map(([w, m, id]) => `<div><dt>${w}</dt><dd>${m}${id ? ` ${out("https://www.wikidata.org/wiki/" + id, "ويكي بيانات")}` : ""}</dd></div>`).join("")}</dl>`;
const irabOf = L => `<dl class="irb">${L.map(([w, m]) => `<div><dt>${w}</dt><dd>${m}</dd></div>`).join("")}</dl>`;
const lineIrab = i => { const l = D.poem.lines[i], a = l[0].split(" "), b = l[1].split(" "), p = Z.poem.lines[i].i; return `<div class="ir2">${irabOf(a.map((x, k) => [x, p[k]]))}${irabOf(b.map((x, k) => [x, p[a.length + k]]))}</div>`; };
const serajOf = i => (Z.seraj[SURA][i] || "").split("\n").filter(Boolean).map(x => { const k = x.indexOf(":"); return [x.slice(0, k), x.slice(k + 1).trim()]; });
const rootsOf = v => { const seen = new Set(), L = v.i.map(x => x.slice(0, x.indexOf(":"))).map(w => [w, Z.roots[bareWord(w)]]).filter(x => x[1] && !seen.has(x[1]) && seen.add(x[1])); return L.length ? `<p class="rts"><span>الجذور</span>${L.map(x => `<b title="${x[0]}">${x[1].split("").join(" ")}</b>`).join("")}</p>` : ""; };
const bareWord = w => w.replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, "").replace(/ٱ/g, "ا");
const viewsOf = t => ({
  poem: S.full ? [["", "النص"], ["sharh", "الشرح"], ["wazn", "الوزن"], ["irab", "الإعراب"]] : [["", "النص"], ["wazn", "مع الوزن"]],
  quran: [["", "المصحف"], ["tafsir", "المعنى"], ...(S.full ? [["words", "الكلمات"]] : []), ["irab", "الإعراب"]],
  prose: S.full && [["", "النص"], ["notes", "مع الحواشي"]], tr: S.full && [["", "بالعربية"], ["orig", "مع الأصل"]],
})[t];
const fullVerse = (i, under) => { const l = D.poem.lines[i]; return `<li class="by" data-u="poem:${i}"><button class="by-n" data-open="poem:${i}" aria-label="ما وراء البيت ${num(i + 1)}">${num(i + 1)}</button><div class="hs s">${l[0]}</div><div class="hs j">${l[1]}</div><div class="un">${under}</div></li>`; };
const DV = {
  poem: {
    sharh: () => `<ol class="pm shr">${Z.poem.lines.map((x, i) => fullVerse(i, `<p>${x.m}</p>${pairsOf(x.w)}${x.r ? `<p class="rh"><b>البلاغة</b> ${x.r}</p>` : ""}${wahidi(i)}`)).join("")}</ol><section class="nms"><h3>الأعلام</h3>${pairsOf(Z.poem.names)}</section>`,
    irab: () => `<ol class="pm shr">${Z.poem.lines.map((x, i) => fullVerse(i, lineIrab(i))).join("")}</ol>`,
  },
  quran: { words: () => `<div class="qv">${D.quran.map((a, i) => { const w = serajOf(i); return `<section data-u="quran:${i}"><p class="q">${a.t} <button class="ay-n" data-open="quran:${i}" aria-label="الآية ${num(a.n)}"><span>${num(a.n)}</span></button></p>${w.length ? pairsOf(w) : ""}${rootsOf(a)}</section>`; }).join("")}<p class="st-src">معاني الكلمات من «السراج في بيان غريب القرآن»، موسوعة القرآن الكريم</p></div>` },
  prose: { notes: () => `<div class="pro nts"><h2>${D.prose.head}</h2>${D.prose.paras.map((p, i) => `<div class="nt-r"><div>${proseHead(i)}<p data-u="prose:${i}">${proseText(i)}</p></div>${Z.prose.notes[i].length ? `<aside>${pairsOf(Z.prose.notes[i])}</aside>` : ""}</div>`).join("")}</div>` },
  tr: { orig: () => `<div class="trn">${aliceCover()}<div class="pairs">${Z.alice.map((a, i) => `<div class="pair"><p lang="en" dir="ltr">${esc(D.tr.paras[i])}</p><p class="ar${i ? "" : " h"}">${a}</p></div>`).join("")}</div></div>` },
};
const paraText = p => p.map(x => typeof x === "number" ? `<span class="pg" title="بداية الصفحة ${num(x)}"><span class="vh"> صفحة </span>${num(x)}</span>` : esc(x)).join(" ");
const aliceCover = () => { const c = D.pics.covers.find(x => x[0] === "مغامرات أليس في بلاد العجائب"); return `<figure><img src="${c[2]}" width="400" height="552" alt="غلاف مغامرات أليس في بلاد العجائب"></figure>`; };
/* a narrator opens in his own place in the chain */
const manOf = (m, i) => { const b = Z.hadith.men[i], yr = m[2] ? `ت ${num(m[2])} هـ` : b[3].replace(/^استشهد في ذي الحجة سنة /, "ت ").replace(/^في/, "ت في"); return `<details><summary><b>${m[0].replace(" رضي الله عنه", "")}</b><span>${yr}</span></summary><div>${pairsOf([["الكنية", b[0]], ["النسب", b[1]], ["الطبقة", b[2]], ["الوفاة", b[3]], ["قال ابن حجر", b[4]], ["روى له", b[5]]].filter(x => x[1]))}<p class="st-src">تقريب التهذيب، ابن حجر العسقلاني</p></div></details>`; };
const hadithWords = () => `<div class="hd-w"><section><h3>كلماته</h3>${pairsOf(Z.hadith.words)}</section><section><h3>بلاغته</h3>${pairsOf(Z.hadith.style)}</section></div>`;
/* one entry made from all the dictionaries, above what each of them says */
const entryOf = () => { const e = Z.dict[S.q.w === "sabr" ? "sabr" : "hbb"], a = e.ayah; return `<section class="de"><h2>المعاني</h2><ol class="sns">${e.senses.map(([m, d]) => `<li><p>${m}</p><span>${d.join("، ")}</span></li>`).join("")}</ol><h2>من هذا الجذر</h2><p class="drv">${e.from.map(x => `<span>${x}</span>`).join("")}</p><h2>شواهده</h2>${a ? `<div class="shw"><p class="q">﴿${D.suras[a[0]][a[1] - 1].t}﴾</p><span>سورة ${suraName(a[0])}، ${num(a[1])}</span></div>` : ""}${e.said.map(x => `<div class="shw"><p class="v"><span>${x[0]}</span><span>${x[1]}</span></p><span>${x[2]}</span></div>`).join("")}<h2>في كل معجم</h2></section>`; };
/* a proverb: when it is said, its story, then the old book's own words */
const PV = () => Math.min(Math.max(+S.q.n || 1, 1), Z.proverbs.length) - 1;
T.proverb = () => { const p = Z.proverbs[PV()]; return `<div class="pv">${S.full ? `<p class="pv-u"><b>يُضرب</b> ${p[1]}</p><h3>قصته</h3><p class="pv-s">${p[2]}</p><h3>كلماته</h3>${pairsOf(p[3])}` : ""}<details${S.full ? "" : " open"}><summary>كما رواه الميداني</summary><p>${esc(p[4])}</p></details></div>`; };
META.proverb = { get t() { return Z.proverbs[PV()][0]; }, by: "الميداني", in: "مجمع الأمثال", hall: "الأدب", facts: [["الكتاب", "مجمع الأمثال"], ["المؤلف", "الميداني، ت ٥١٨ هـ"]], get cite() { return `«${this.t}» الميداني، مجمع الأمثال`; } };
const proverbNext = () => { const i = PV(), l = (n, c, w) => Z.proverbs[n] ? `<a class="${c}" href="${U("read/proverb", { n: n + 1 })}"><i>${w}</i><b>${Z.proverbs[n][0]}</b></a>` : "<span></span>"; return `<nav class="nx-s" aria-label="الأمثال">${l(i - 1, "", "السابق")}${l(i + 1, "to", "التالي")}</nav>`; };
const famousProverbs = () => `<div class="pvl">${Z.proverbs.map((p, i) => `<a href="${U("read/proverb", { n: i + 1 })}"><b>${p[0]}</b><span>${S.full ? p[1] : ""}</span>${I.go}</a>`).join("")}</div>`;
/* what a volunteer's name looks like beside each finished layer; the names themselves come with the work */
const DONE_BY = { poem: ["الشرح والبلاغة", "الإعراب"], quran: ["جذور الكلمات"], hadith: ["شرح الكلمات", "البلاغة", "تراجم الرواة"], prose: ["الحواشي"], dict: ["جمع المعاني"], scan: ["القراءة الأولى", "القراءة الثانية"], tr: ["الترجمة", "المراجعة"], proverb: ["المعنى والقصة"] };
const doneBy = t => S.full ? DONE_BY[t].map(x => `<p><span>${x}</span><span class="crd nm"><i aria-hidden="true"></i>اسم المتطوّع</span></p>`).join("") : "";
