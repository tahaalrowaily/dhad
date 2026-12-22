// The map of Arabic and the page of each of its six doors; the metres; the dictionaries and the old prints, which are branches with a page of their own.
import { I, N, bare, count, crumbs, cut, dot, esc, foot, latin, more, num, pager, url } from "../kit.js";
import { COL, authorHref, cent, centName, colOf, cover, died, first, foreign, href, sizeOf, worksCount } from "../works.js";
import { authorRow, bookLine, field, finder } from "../parts.js";
import { DOOR, DOORS, branches, doorHead, lt } from "../doors.js";
import { often } from "../data.js";
import { AZM, METERS } from "../famous.js";
import { WK } from "../work-names.js";
import { TOPICS } from "../topics.js";

const BOOKS = ["كتاب واحد", "كتابان", "كتب", "كتاباً", "كتاب"], AYA = ["آية", "آيتان", "آيات", "آية"], RIW = ["رواية", "روايتان", "روايات", "رواية"], DIW = ["ديوان واحد", "ديوانان", "دواوين", "ديواناً", "ديوان"], POEMS = ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"];
const trail = (k, more = []) => [["ضاد", "/"], ["أبواب العربية", "/library"], ...(k ? [[DOOR[k].t, more.length ? DOOR[k].h : ""], ...more] : [])];
const sec = (t, body, { say = "", id = "", go = "" } = {}) => `<section class="wrap sec"${id ? ` id="${id}"` : ""}><header class="s-h"><h2>${t}</h2>${go}${say ? `<p class="lede">${say}</p>` : ""}</header>${body}</section>`;
/** What volunteers gather for a door from inside the old books: each with what it is and how many passages wait to be read. */
const gathered = (k, made) => { const L = DOOR[k].kinds.filter((x) => Object.hasOwn(TOPICS, x)).map((x) => [x, made.get(x) ?? 0]).sort((a, b) => b[1] - a[1]); return L.length ? sec("يُجمع من بطون الكتب", `<ul class="gth">${L.map(([x, n]) => `<li><a href="/topics/${x}"><b>${WK[x]}</b><span>${TOPICS[x].say}</span>${n ? `<em>${count(n, ...(x === "hand" ? ["صفحة", "صفحتان", "صفحات", "صفحة"] : x === "amiya" ? ["كلمة", "كلمتان", "كلمات", "كلمة"] : x === "colophon" ? ["مخطوط", "مخطوطان", "مخطوطات", "مخطوطاً", "مخطوط"] : x === "modern" ? ["مصطلح", "مصطلحان", "مصطلحات", "مصطلحاً", "مصطلح"] : ["مقطع", "مقطعان", "مقاطع", "مقطعاً", "مقطع"]))}</em>` : ""}</a></li>`).join("")}</ul>`, { id: "gathered", say: "موضوعات متفرقة في آلاف الكتب. يقرأ المتطوّعون بذكائهم الاصطناعي المقاطع التي تذكرها، ويجمعون ما فيها بلفظ المؤلف." }) : ""; };
/** The page of a door: its letter on its colour, what it holds, then its own view of it. env: null where the page is one part of the door (a century, a page of its list). */
const door = async (k, C, env, o, x = 0) => { const made = env ? new Map(((await often(env, "/api/made", 3600e3))?.kinds ?? []).map((m) => [m.kind, m.n])) : 0; return { view: "door", og: "website", ttl: 3600, path: DOOR[k].h, title: DOOR[k].t, trail: trail(k), ...o, body: `${doorHead(k, { crumbs: crumbs([["أبواب العربية", "/library"], [DOOR[k].t]]), title: DOOR[k].t, say: DOOR[k].s, more: branches(DOOR[k], C, x) + `<small>رُسم الحرف ${DOOR[k].hand}</small>` })}${o.body}${made ? gathered(k, made) : ""}` }; };

/* ---------- fourteen centuries of books ---------- */
/** What each century left: its old books, what was printed of them long ago, and its diwans. Bars on a wide screen, rows on a phone. to(c): where a century leads.
 * who: the men of each century instead of their books, the poets apart from the other authors. */
export function centuries(C, to = (c) => "/library?c=" + c, who = false) {
  const S = Array.from({ length: 14 }, (_, i) => ({ c: i + 1, book: 0, scan: 0, diwan: 0 }));
  if (who) { const P = new Map(); for (const w of C.W) { const c = cent(w); if (c < 15 && c > 0 && w.who) { const p = P.get(w.who) ?? { c, poet: false }; p.poet ||= w.kind === "diwan"; P.set(w.who, p); } } for (const p of P.values()) S[p.c - 1][p.poet ? "diwan" : "book"]++; }
  else for (const w of C.W) { const c = cent(w); if (c < 15 && w.kind in S[0]) S[c - 1][w.kind]++; }
  const top = Math.max(...S.map((s) => s.book + s.scan + s.diwan)), v = (n) => (n ? Math.max(0.6, (n / top) * 100).toFixed(1) : 0);
  return `<ol class="cen">${S.map((s) => `<li><a href="${esc(to(s.c))}"><span class="c-b" aria-hidden="true"><i class="k-b" style="--v:${v(s.book)}%"></i><i class="k-s" style="--v:${v(s.scan)}%"></i><i class="k-d" style="--v:${v(s.diwan)}%"></i></span><b aria-hidden="true">${num(s.c)}</b><em><strong>${centName(s.c)}</strong><span>${[s.book && (who ? count(s.book, "مؤلف واحد", "مؤلفان", "مؤلفين", "مؤلفاً", "مؤلف") : count(s.book, ...BOOKS) + " من التراث"), s.scan && count(s.scan, "مطبوع واحد", "مطبوعان", "مطبوعات", "مطبوعاً", "مطبوع"), s.diwan && (who ? count(s.diwan, "شاعر واحد", "شاعران", "شعراء", "شاعراً", "شاعر") : count(s.diwan, ...DIW))].filter(Boolean).join("، ")}</span></em></a></li>`).join("")}</ol><p class="cen-k">${who ? '<span class="k-b">المؤلفون</span><span class="k-d">الشعراء</span>' : '<span class="k-b">كتب التراث</span><span class="k-s">المطبوعات القديمة</span><span class="k-d">الدواوين</span>'}<small>بحسب القرن الهجري الذي توفي فيه ${who ? "صاحبه" : "المؤلف"}</small></p>`;
}
export async function map({ env, C }) {
  const x = { shelf: (await often(env, "/api/shelf"))?.total };
  return { view: "map", path: "/library", title: "أبواب العربية", og: "website", ttl: 3600, trail: trail(""), desc: `القرآن الكريم والحديث والشعر والكتب واللغة والناس والأماكن: ${N(C.W.length)} عمل عربي للقراءة والاستخدام بلا مقابل، كلٌّ في بابه.`,
    body: `<div class="wrap page-h">${crumbs([["ضاد", "/"], ["أبواب العربية"]])}<h1>أبواب العربية</h1><p class="lede">كل ما في العربية له مكان في ستة أبواب لا تتغيّر. وتحت كل باب فروع تزيد مع الأيام.</p>${finder(".atlas", "اعثر على فرع: العروض، الرواة، الأمثال", "/search")}</div>
<div class="atlas">${DOORS.map((d) => `<section class="at d-${d.k}"><div class="at-l" aria-hidden="true">${lt(d.k).replace(/^<span[^>]*>|<\/span>$/g, "")}</div><div class="at-t"><h2><a href="${d.h}">${d.t}</a></h2><p>${d.s}</p></div>${branches(d, C, x)}</section>`).join("")}</div>
<p class="wrap nyet-k"><span class="tr">${dot(0)}فرع له مكانه، ولم يبدأ العمل فيه بعد</span></p>
${sec("أربعة عشر قرناً من الكتب", centuries(C), { say: "اختر قرناً لترى كتبه.", go: more("/library?all=1", "كل الكتب العربية، " + N(C.W.length)) })}` };
}

/* ---------- the Quran ---------- */
/** The suras in the order of the mushaf, each as long as its verses. q: a name or a number typed where there is no script. */
export function quran({ env, C, q }) {
  const s = bare(latin(q.q)).replace(/^سوره /, ""), L = C.suras.map((x, i) => [i + 1, ...x]).filter(([n, t]) => !s || (/^\d+$/.test(s) ? n === +s : bare(t).includes(s))), top = Math.max(...C.suras.map((x) => x[1]));
  return door("quran", C, s ? null : env, { robots: s ? "noindex,follow" : "", desc: "القرآن الكريم كاملاً: نص مشروع تنزيل كما هو، ومع كل آية تفسيرها من تفاسير قديمة وحديثة وإعراب كلماتها ومعانيها.",
    body: sec("المصحف كله، سورةً سورة", `${finder(".sr", "اسم السورة أو رقمها", "/quran", q.q ?? "")}${L.length ? "" : '<p class="nt">لا سورة بهذا الاسم.</p>'}<ol class="sr">${L.map(([n, t, v]) => `<li><a href="/quran/${n}"><i>${num(n)}</i><b>${t}</b><span class="sr-b" aria-hidden="true"><u style="width:${((v / top) * 100).toFixed(1)}%"></u></span><em>${count(v, ...AYA)}</em></a></li>`).join("")}</ol>`, { id: "suras", say: "طول كل خط بعدد آيات السورة. والنص من مشروع تنزيل، كما هو حرفاً بحرف." }) });
}

/* ---------- hadith ---------- */
export function hadith({ C }) {
  const L = Object.keys(COL).map((c) => C.W.find((w) => w.kind === "hadith" && colOf(w) === c)).filter(Boolean).sort((a, b) => a.died - b.died), top = Math.max(...L.map((w) => w.size));
  return door("hadith", C, null, { desc: "كتب الحديث المعتمدة بنصها من طبعاتها: الكتب الستة والموطأ ومسند أحمد، وكل رواية بسندها ورواتها ومواضعها.",
    body: `${sec("كتب الحديث", `<ol class="tom d-hadith">${L.map((w) => `<li><a href="${href(w)}"><span><b>${esc(COL[colOf(w)])}</b><small>${esc(first(w.author))}، ${died(w)}</small></span><i style="width:${((w.size / top) * 100).toFixed(1)}%" aria-hidden="true"></i><em>${count(w.size, ...RIW)}</em></a></li>`).join("")}</ol>`, { id: "books", say: "بترتيب وفاة أصحابها، وطول كل خط بعدد رواياته." })}
${sec("ابحث بكلمات من الحديث", field("qk", { ph: "مثل: إنما الأعمال بالنيات", plain: true, hold: { tab: "had" } }), { say: "نبحث في نص الروايات كلها، ونريك كل موضع جاءت فيه." })}
${sec("ثلاث قواعد لا نتركها", `<ul class="nd"><li><h3>لا يُغيَّر حرف</h3><p>نص الحديث من طبعته كما هو.</p></li><li><h3>لا حكم من عندنا</h3><p>لا تُعرض درجة إلا إذا نصّ عليها الكتاب نفسه.</p></li><li><h3>من الكتب المعتمدة</h3><p>الكتب الستة والموطأ ومسند أحمد.</p></li></ul>`)}` });
}

/* ---------- poetry ---------- */
const ERAS = [["الجاهلية", 0, 1], ["صدر الإسلام والعصر الأموي", 2, 132], ["العصر العباسي", 133, 656], ["بعد العباسيين", 657, 1213], ["العصر الحديث", 1214, 9999]];
/** Whether a title already says whose it is: «ديوان المتنبي», «ديوان أبي نواس» for «أبو نواس». */
const namesPoet = (t, a) => { const k = (s) => bare(s).replace(/(^| )ل?اب[يا](?= )/g, "$1ابو").replace(/(^| )(?:ال|لل)/g, "$1"); return k(t).includes(k(a)); };
export function poetry({ env, C, q }) {
  const s = bare(q.q), A = C.W.filter((w) => w.kind === "diwan"), L = A.filter((w) => !s || (bare(w.title) + " " + bare(w.author)).includes(s)), many = (w) => A.filter((x) => x.who === w.who).length > 1, y = (w) => (foreign(w) ? 9999 : w.died || 9999);
  const nameOf = (w) => { const p = first(w.author); return !p || many(w) || foreign(w) ? w.title : p; };
  const E = ERAS.map(([t, a, b], i) => [t, "era" + (i + 1), L.filter((w) => y(w) >= a && y(w) <= b).sort((p, q) => y(p) - y(q))]).filter((x) => x[2].length);
  const row = (w) => { const p = first(w.author), t = nameOf(w); return `<a href="${href(w)}"><b>${esc(t)}${p && t !== p && !namesPoet(t, p) ? `<small>${esc(p)}</small>` : ""}</b><i>${sizeOf(w)}</i></a>`; };
  const by = Array.from({ length: 14 }, () => []); for (const w of A) { const c = cent(w); if (c < 15) by[c - 1].push(w); }
  const me = A.find((w) => w.slug === "mutanabbi-diwan") ?? A[0], says = (w) => `<b>${esc(nameOf(w))}</b><span>${[died(w), sizeOf(w)].filter(Boolean).join("، ")}</span>${more(href(w), "افتح الديوان")}`;
  const sky = `<div class="sky" data-sky><ol>${by.map((G, i) => (G.length ? `<li><b>${centName(i + 1)}</b><div>${G.sort((a, b) => b.size - a.size).map((w) => `<a href="${href(w)}" style="--s:${Math.min(64, Math.round(9 + Math.sqrt(w.size) * 1.1))}px" data-n="${esc(nameOf(w))}" data-s="${esc([died(w), sizeOf(w)].filter(Boolean).join("، "))}" aria-label="${esc(nameOf(w) + "، " + sizeOf(w))}"${w === me ? ' class="on"' : ""}></a>`).join("")}</div></li>` : "")).join("")}</ol><p class="sky-c" aria-live="polite">${says(me)}</p></div>`;
  return door("poetry", C, s ? null : env, { robots: s ? "noindex,follow" : "", desc: `${count(A.length, ...DIW)} من الجاهلية إلى عصر النهضة، فيها ${N(C.extra.verses)} بيت: النص والوزن والشرح.`,
    body: `${s ? "" : sec("كل شاعر في قرنه", sky, { id: "ages", say: "كل نقطة ديوان، وحجمها بعدد قصائده." }) + sec("بحور الشعر", `<ul class="bh4">${METERS.slice(0, 4).map(([t, f]) => `<li><a href="/meters"><h3>${t}</h3><span class="wz-f">${f.split(" ").map((x) => foot(x)).join("")}</span></a></li>`).join("")}</ul>`, { go: more("/meters", "الستة عشر بحراً، بإيقاعها") })}
${sec(`الدواوين، وفيها ${N(C.extra.verses)} بيت`, `${finder(".ers", "اسم الشاعر أو الديوان", "/poetry", q.q ?? "")}${E.length > 1 ? `<nav class="seg era" aria-label="العصور">${E.map(([t, id]) => `<a href="#${id}">${t}</a>`).join("")}</nav>` : ""}${E.length ? "" : '<p class="nt">لا شاعر بهذا الاسم هنا.</p>'}<div class="ers">${E.map(([t, id, G]) => `<section id="${id}"><h3>${t}<i>${count(G.length, ...DIW)}</i></h3><div class="dws">${G.map(row).join("")}</div></section>`).join("")}</div>`, { id: "diwans" })}` });
}

/* ---------- books ---------- */
export async function books({ env, C }) {
  const x = { shelf: (await often(env, "/api/shelf"))?.total }, H = C.halls.map((h, i) => [h, C.W.filter((w) => w.hall === i).length]).sort((a, b) => b[1] - a[1]), B = C.W.filter((w) => w.kind === "book" && w.lead === w.i).sort((a, b) => b.weight - a.weight).slice(0, 8), cites = C.extra.cites.map(([id, a, b]) => [C.byId.get(id), a, b]).filter((c) => c[0]).slice(0, 8);
  return door("books", C, env, { desc: `${N(C.W.filter((w) => w.kind === "book").length)} كتاب من كتب التراث العربي بنصها الكامل، ومعها آلاف الكتب المطبوعة قديماً وكتب تُترجم إلى العربية.`,
    body: `${sec("رف لكل علم", `<ol class="shelf">${H.map(([h, n], i) => `<li style="--f:${n};--i:${i}"><a href="/library?h=${h.id}"><b>${h.name}</b><span>${count(n, ...BOOKS)}</span></a></li>`).join("")}</ol>`, { say: "عرض كل كتاب على الرف بعدد ما في هذا العلم من الكتب.", go: more("/library?all=1", "كل الكتب") })}
${sec("من أشهرها", `<div class="bls">${B.map((w) => bookLine(w, false)).join("")}</div>`, { go: more("/library?k=book", "كل كتب التراث") })}
${sec("بحسب القرن", centuries(C), { say: "اختر قرناً لترى كتبه." })}
${cites.length ? sec("أكثر الكتب نقلاً للآيات والأبيات", `<ol class="tom d-books">${cites.map(([w, a, b]) => `<li><a href="${href(w)}"><span><b>${esc(w.title)}</b><small>${esc([first(w.author), died(w)].filter(Boolean).join("، "))}</small></span><i style="width:${(((a + b) / Math.max(...cites.map((c) => c[1] + c[2]))) * 100).toFixed(1)}%" aria-hidden="true"></i><em>${count(a, ...AYA)}، ${count(b, "بيت", "بيتان", "أبيات", "بيتاً")}</em></a></li>`).join("")}</ol>`, { say: "كل آية وكل بيت في الكتاب مربوط بموضعه من المصحف والديوان." }) : ""}` }, x);
}

/* ---------- the language ---------- */
export const wordForm = (v = "", ph = "كلمة أخرى، مثل: صبر") => `<form class="wdf" action="/word"><input name="w" aria-label="كلمة" autocomplete="off" placeholder="${ph}" value="${esc(v)}"><button class="btn pri">ابحث</button></form>`;
/** The dictionaries on a line of years, each where its author died; those near each other rise one above the other. */
function axis(C) {
  const L = C.W.filter((w) => w.kind === "dictionary").sort((a, b) => a.died - b.died), a = 300, z = Math.max(1210, L.at(-1)?.died ?? 0), R = [];
  for (let i = L.length - 1; i >= 0; i--) R[i] = L[i + 1] && (L[i + 1].died - L[i].died) / (z - a) < 0.14 ? R[i + 1] + 1 : 0;
  return `<ol class="axis" style="--top:${Math.max(0, ...R)}">${L.map((w, i) => `<li style="--p:${(((w.died - a) / (z - a)) * 100).toFixed(1)}%;--r:${R[i]}"><a href="${href(w)}"><b>${esc(w.title)}</b><small>${esc(first(w.author))}، ${num(w.died)}\u00a0هـ</small></a></li>`).join("")}</ol>`;
}
const SCI = [["المعجم", "/word/" + encodeURIComponent("صبر"), "<p class=\"ex\">الصبر: حبس النفس عن الجزع</p>", "ما معنى الكلمة؟"], ["الصرف", "/word/" + encodeURIComponent("صبر"), '<p class="ex">صَبور <i>على وزن</i> فَعول</p>', "كيف بُنيت الكلمة؟"], ["النحو", "/quran/103?v=irab", '<p class="ex">إِنَّ <u class="c-ns">الْإِنسَانَ</u> لَفِي <u class="c-jr">خُسْرٍ</u></p>', "ما عمل الكلمة في الجملة؟"], ["البلاغة", "/library?h=language", '<p class="ex">زيدٌ <u class="c-rf">كالأسد</u></p>', "كيف زاد جمال المعنى؟"], ["العروض", "/meters", `<span class="wz-f">${["فعولن", "مفاعيلن"].map((x) => foot(x)).join("")}</span>`, "كيف يُوزن الشعر؟"], ["الإملاء", "/use#apps", '<p class="ex"><s>إختبار</s> اختبار</p>', "كيف تُكتب الكلمة؟"]];
export function language({ env, C }) {
  return door("lang", C, env, { desc: "معنى الكلمة في معاجم العربية كلها، وجذرها وما اشتُق منها، والنحو والصرف والبلاغة والعروض والإملاء.",
    body: `${sec("ابحث عن كلمة", wordForm("", "كلمة، مثل: صبر"), { say: "نبحث عنها في المعاجم كلها، من أقدمها إلى أحدثها." })}${sec("كل علم بمثاله", `<ul class="sci">${SCI.map(([t, h, x, say]) => `<li><a href="${h}"><h3>${t}</h3>${x}<span>${say}</span></a></li>`).join("")}</ul>`)}${sec("تسعة قرون من المعاجم", axis(C), { say: "موضع كل معجم سنة وفاة صاحبه.", go: more("/dictionaries", "كل المعاجم") })}` });
}
export function dictionaries({ C }) {
  const L = C.W.filter((w) => w.kind === "dictionary").sort((a, b) => a.died - b.died), top = Math.max(...L.map((w) => w.size));
  return { view: "door", og: "website", ttl: 3600, path: "/dictionaries", title: "المعاجم", trail: trail("lang", [["المعاجم"]]), desc: `${N(L.length)} معجماً عربياً في بحث واحد، من أقدمها إلى أحدثها: ${L.map((w) => w.title).join("، ")}.`,
    body: `${doorHead("lang", { cls: "sm", crumbs: crumbs([[DOOR.lang.t, DOOR.lang.h], ["المعاجم"]]), title: "المعاجم", say: "ابحث بكلمة واحدة في المعاجم كلها.", more: wordForm("", "كلمة، مثل: صبر") })}${sec("من أقدمها إلى أحدثها", `<ol class="tom d-lang">${L.map((w) => `<li><a href="${href(w)}"><span><b>${esc(w.title)}</b><small>${esc(first(w.author))}، ${died(w)}</small></span><i style="width:${((w.size / top) * 100).toFixed(1)}%" aria-hidden="true"></i><em>${sizeOf(w)}</em></a></li>`).join("")}</ol>`, { say: "طول كل خط بعدد مواد المعجم." })}` };
}
export function meters() {
  return { view: "door", og: "article", ttl: 86400, path: "/meters", title: "بحور الشعر الستة عشر", trail: trail("lang", [["العروض"]]), desc: `بحور الشعر العربي بتفعيلاتها وإيقاعها: ${METERS.map((m) => m[0]).join("، ")}. اقرأ وزن كل بحر واسمعه.`,
    body: `${doorHead("lang", { cls: "sm", crumbs: crumbs([[DOOR.lang.t, DOOR.lang.h], ["العروض"]]), title: "بحور الشعر الستة عشر", say: "العروض علم أوزان الشعر، وضعه الخليل بن أحمد. الشَّرطة صوت طويل، والنقطة صوت قصير." })}
<ol class="wrap bh" data-beat>${METERS.map(([t, f, ex]) => `<li><button type="button" class="ib" data-play aria-label="اسمع إيقاع ${t}" hidden>${I.play}</button><h2>${t}</h2><span class="wz-f">${f.split(" ").map((x) => foot(x)).join("")}</span>${ex ? `<p class="ex">${ex[0]} ${more(ex[1], "المتنبي")}</p>` : ""}</li>`).join("")}</ol>` };
}

/* ---------- people and places ---------- */
const PER = 60;
export function people({ env, C, q }) {
  const c = q.c >= 1 && q.c <= 14 ? +q.c : 0, s = String(q.q ?? "").trim().slice(0, 80), b = bare(s), A = new Map();
  for (const w of C.W) { if (!w.who) continue; const a = A.get(w.who) ?? { name: w.who, died: 0, n: 0, c: 15, w: 0, kinds: {} }; if (w.lead === w.i) a.n++; a.died ||= w.died; a.w = Math.max(a.w, w.weight); a.c = Math.min(a.c, cent(w)); a.kinds[w.kind] = (a.kinds[w.kind] ?? 0) + 1; A.set(w.who, a); }
  const all = [...A.values()], L = all.filter((a) => (!c || a.c === c) && (!b || bare(a.name).includes(b))).sort((x, y) => (c || b ? (x.died || 9999) - (y.died || 9999) : y.n - x.n || y.w - x.w)), p = Math.min(Math.max(1, Math.floor(+q.page) || 1), Math.max(1, Math.ceil(L.length / PER)));
  const poets = C.W.filter((w) => w.kind === "diwan" && w.died > 100 && w.died < 1000 && w.lead === w.i).sort((x, y) => y.size - x.size).slice(0, 12), title = b ? `مؤلفون باسم «${esc(s)}»` : c ? "من توفي في " + centName(c) : "المؤلفون", at = (n) => url("/authors", { c: c || "", q: s, page: n > 1 ? n : "" }), picked = c || b || p > 1;
  const list = sec(title, `${field("qa", { ph: "اسم المؤلف أو الشاعر", action: "/authors", plain: true, q: s })}${c || b ? `<div class="cps"><a href="/authors#list">${b ? "«" + esc(s) + "»" : centName(c)}${I.x}</a></div>` : ""}${L.length ? `<div class="aus">${L.slice((p - 1) * PER, p * PER).map(authorRow).join("")}</div>${pagerOf(L.length, p, at)}` : '<p class="nt">لا مؤلف بهذا الاسم هنا.</p>'}`, { id: "list", say: c || b ? `${count(L.length, "مؤلف واحد", "مؤلفان", "مؤلفين", "مؤلفاً", "مؤلف")}، بترتيب الوفاة` : `${N(all.length)} مؤلف، يبدؤون بأكثرهم كتباً هنا.` });
  return door("people", C, picked ? null : env, { robots: b || p > 1 ? "noindex,follow" : "", path: b || c || p > 1 ? at(p) : "/authors", title: c ? `المؤلفون في ${centName(c)}` : DOOR.people.t, desc: `${N(all.length)} من الشعراء والعلماء والمؤلفين العرب، بقرونهم وكتبهم، ومعهم رواة الحديث.`,
    body: picked ? list + sec("قرون أخرى", centuries(C, (n) => `/authors?c=${n}#list`, true), { id: "centuries" }) : `${sec("المؤلفون بحسب القرون", centuries(C, (n) => `/authors?c=${n}#list`, true), { id: "centuries", say: "اختر قرناً لترى من توفي فيه." })}${sec("أصحاب أكثر القصائد هنا", `<ul class="ppl">${poets.map((w) => `<li><a href="${esc(authorHref(w.who))}"><b>${esc(first(w.author))}</b><span>${died(w)}</span><em>${count(w.size, ...POEMS)}</em></a></li>`).join("")}</ul>`, { go: more("/poetry#ages", "كل الشعراء") })}${list}` });
}
const pagerOf = (n, p, at) => pager(n, PER, p, (x) => at(x) + "#list");

/* ---------- the old prints ---------- */
export function scans({ C }) {
  const A = C.W.filter((w) => w.kind === "scan"), one = C.byId.get("AAlexandrina-224000"), top = A.filter((w) => w.lead === w.i && w.author && w.title.length < 34 && /[ء-ي]/.test(w.title) && w !== one).sort((a, b) => b.weight - a.weight).slice(0, 12), H = C.halls.map((h, i) => [h, A.filter((w) => w.hall === i).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]), m = H[0][1];
  return { view: "door", og: "website", ttl: 3600, path: "/scans", title: "المطبوعات القديمة", trail: trail("books", [["المطبوعات القديمة"]]), desc: `${N(A.length)} كتاب عربي طُبع قديماً، صورها في مكتبات العالم ونصها يكتبه المتطوّعون صفحةً صفحة.`,
    body: `${doorHead("books", { cls: "sm", crumbs: crumbs([[DOOR.books.t, DOOR.books.h], ["المطبوعات القديمة"]]), title: "المطبوعات القديمة", say: `${N(A.length)} كتاب طُبعت قديماً. صورها في مكتبات العالم، ونصها يُكتب هنا صفحةً صفحة.`, more: field("qk", { ph: "عنوان الكتاب أو مؤلفه", action: "/library", plain: true, hold: { k: "scan" } }) })}
${one ? `<section class="wrap sec one-s">${cut(55.2, 0.1, 0.78, 10.5, "سطور من ديوان المتنبي، طبعة ١٨٦١")}<div><h2>من الصورة إلى النص</h2><div class="bayt"><p>${AZM.sadr}</p><p>${AZM.ajuz}</p></div><p class="nt">${esc(one.title)}، طُبع سنة ${num(one.printed)}، ${sizeOf(one)}</p>${more(href(one), "افتح الكتاب")}</div></section>` : ""}
${sec("من هذه الكتب", `<div class="bls">${top.map((w) => bookLine(w, false)).join("")}</div>`, { go: more("/library?k=scan", "كلها، " + N(A.length)) })}${sec("بحسب العلم", `<ol class="tom d-lang">${H.map(([h, n]) => `<li><a href="${url("/library", { k: "scan", h: h.id })}"><span><b>${h.name}</b></span><i style="width:${((n / m) * 100).toFixed(1)}%" aria-hidden="true"></i><em>${count(n, ...BOOKS)}</em></a></li>`).join("")}</ol>`)}` };
}
export { cover, worksCount };
