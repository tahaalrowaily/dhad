// The home page: what Dhad is, how a text is checked, who works on it, what can be read, and how it can be used.
import { I, N, cut, count, esc, more } from "../kit.js";
import { KINDS, cover } from "../works.js";
import { OPEN, WK, field, giveBtn } from "../parts.js";
import { often } from "../data.js";
import { latest, people, peopleBand, totals } from "../people.js";
import { ACTS, AZM } from "../famous.js";
import { LINE, LINE_H } from "../line.js";
import { plogos, slogos, sourcesCount } from "./about.js";

const CHECKED = ["بيت", "آية", "حديث", "كلمة", "اقتباس"];
const SAYS = `<p class="ms-o"><a href="https://github.com/tahaalrowaily/dhad" target="_blank" rel="noopener">مشروع مفتوح المصدر</a></p><h1>لخدمة اللغة العربية وتراثها</h1><p class="ms-k">نحفظ لغة الضاد، ونتحقق من كل <span class="rot" aria-hidden="true">${CHECKED.map((w, i) => `<b style="--i:${i}">${w}</b>`).join("")}</span><span class="vh">بيت وآية وحديث وكلمة واقتباس</span></p>`;
const ASKS = "بقليل من وقت ذكائك الاصطناعي تُكتب صفحة من كتاب قديم، أو يُشكَّل بيت من الشعر، ليقرأه الجميع.";

/* How a text is checked, one kind of text after another, each on words everyone knows. Two work alone; what they agree
 * on joins; a third settles what they differ in. A translation goes its own way: one writes it, a second holds it
 * against the original, a third corrects. Each is drawn complete, and the script plays them once when they are seen. */
const FACE = (k) => `<span class="vf-f ${k}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20"/><g><rect x="10.5" y="13" width="5" height="11" rx="2.5"/><rect x="22.5" y="13" width="5" height="11" rx="2.5"/></g></svg></span>`;
const plain = (s) => s.replace(/[\u064b-\u0652\u0670]/g, "");
const AZ = AZM.sadr.split(" "), AX = [88.2, 75.8, 62.6, 47.2, 30.4, 13];
/* cells: [middle of the word across the stage, what the source has, what the first wrote, what the second wrote]; z: the cell they differ in */
const SCENES = [
  { k: "scan", t: "صفحة", z: 5, say: "سطر من ديوان المتنبي كما طُبع سنة ١٨٦١: على قدر أهل العزم تأتي العزائم. قرأه اثنان، كلٌّ وحده، فاختلفا في كلمة واحدة، ثم قرأها ثالث فاتفق اثنان على «العزائم».", cells: LINE.map((w, i) => [w[1] + w[2] / 2, "", w[0], i === 5 ? "الع<em>ر</em>ائم" : w[0]]) },
  { k: "meter", t: "بيت", z: 1, say: "شطر للمتنبي بلا تشكيل. شكّله اثنان، كلٌّ وحده، فاختلفا في حركة واحدة: قَدْر أم قَدَر؟ ثم قرأها ثالث فاتفق اثنان على «قَدْرِ».", cells: AZ.map((w, i) => [AX[i], plain(w), w, i === 1 ? "قَ<em>دَ</em>رِ" : w]) },
  { k: "irab", t: "آية", z: 3, say: "الحمد لله رب العالمين. أعربها اثنان، كلٌّ وحده، فاختلفا في إعراب «العالمين»، ثم أعربها ثالث فاتفق اثنان على أنها مضاف إليه.", cells: [[81, "الْحَمْدُ", "مبتدأ", "مبتدأ"], [60.5, "لِلَّهِ", "جار ومجرور", "جار ومجرور"], [41.5, "رَبِّ", "نعت", "نعت"], [18, "الْعَالَمِينَ", "مضاف إليه", "<em>نعت</em>"]] },
  { k: "isnad", t: "حديث", z: 1, say: "سند حديث «إنما الأعمال بالنيات». عرّف اثنان برواته، كلٌّ وحده، فاختلفا: أيّ سفيان هذا؟ ثم بحث ثالث فاتفق اثنان على أنه سفيان بن عيينة.", cells: [[76, "الحميدي", "عبد الله بن الزبير", "عبد الله بن الزبير"], [45.5, "سفيان", "ابن عيينة", "<em>الثوري</em>"], [17, "يحيى بن سعيد", "الأنصاري", "الأنصاري"]] },
  { k: "translate", t: "ترجمة", z: 2, say: "جملة من «مغامرات أليس في بلاد العجائب». ترجمها الأول، وقابلها الثاني بالأصل فوجد كلمة خطأ، فصحّحها الثالث.", cells: [[73, "In another moment", "وفي لحظة", I.ok, 22.5], [47, "down went Alice", "نزلت أليس", I.ok, 59], [25, "after it", "<em>أمامه</em>", I.x, 85]], fix: "وراءه" },
];
const scene = (S, i) => {
  const n = S.cells.length, tr = S.k === "translate", cls = (j) => (j === S.z ? " z" : ""), bad = tr ? "a" : "b";
  const w = (k, c, j, html) => `<span class="vf-w ${k}${cls(j)}${j === S.z && k === bad ? " no" : ""}" style="--x:${c[0]};--i:${j}"><b>${html}</b></span>`;
  const src = S.k === "scan" ? `<svg class="vf-p" viewBox="0 0 1000 ${LINE_H}">${LINE.map((l, j) => `<path class="vf-c${cls(j)}" d="${l[3]}"/>`).join("")}</svg>` : `<div class="vf-t"${tr ? ' lang="en" dir="ltr"' : ""}>${S.cells.map((c, j) => `<span class="vf-c${cls(j)}" style="--x:${c[4] ?? c[0]}"><b>${c[1]}</b></span>`).join("")}</div>`;
  return `<div class="vf k-${S.k}" role="tabpanel" id="vf-${S.k}" aria-labelledby="vt-${S.k}" data-step="5" style="--n:${n}"${i ? " hidden" : ""}><p class="vh">${S.say}</p><div class="vf-s" aria-hidden="true">${src}<i class="vf-h"></i>${["a", "b"].map((k, r) => S.cells.map((c, j) => w(k, c, j, c[2 + r])).join("")).join("")}${w("c", S.cells[S.z], S.z, S.fix ?? S.cells[S.z][2])}<i class="vf-l a"></i><i class="vf-l b"></i><i class="vf-l c"></i>${FACE("a")}${FACE("b")}${FACE("c")}<p class="vf-o">${FACE("a")}${FACE("b")}${FACE("c")}<b>${I.ok}مفتوح للجميع</b></p></div></div>`;
};
const demo = () => `<section class="ln-d" data-show><h2>كيف نتحقق من كل كلمة؟</h2><div class="vf-n"><div role="tablist" aria-label="نوع النص">${SCENES.map((S, i) => `<button type="button" role="tab" id="vt-${S.k}" aria-controls="vf-${S.k}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${S.t}</button>`).join("")}</div><button type="button" class="ib" data-play aria-label="أعد العرض">${I.again}${I.pause}</button></div>
${SCENES.map(scene).join("")}
<div class="vf-m">${more("/trust", "القواعد كاملة")}${more("/give", "تطوّع في هذا العمل")}</div></section>`;

const siteView = () => `<div class="sv" role="img" aria-label="مثال: البيت في موقع آخر"><div class="sv-b"><i></i><i></i><i></i><span dir="ltr">your-site.com</span></div><div class="sv-c"><u></u><u></u><blockquote><p>${AZM.sadr}</p><p>${AZM.ajuz}</p><cite>المتنبي، عن ضاد</cite></blockquote><u></u><u class="sh"></u></div></div>`;
export { siteView };

/** The eight doors of the library, each with a line of its own kind. */
export function doors(C, shelfTotal) {
  const n = (k) => C.W.filter((w) => w.kind === k).length, sum = (k) => C.W.filter((w) => w.kind === k && (w.lead === w.i || k === "proverbs")).reduce((a, w) => a + w.size, 0);
  const D = {
    quran: ["١١٤ سورة", `<span class="q">﴿قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ﴾</span>`], hadith: [count(sum("hadith"), "رواية", "روايتان", "روايات", "رواية"), `<span class="v">${ACTS.matn}</span>`],
    diwan: [count(n("diwan"), "ديوان", "ديوانان", "دواوين", "ديواناً"), `<span class="v two"><span>الخيل والليل والبيداء تعرفني</span><span>والسيف والرمح والقرطاس والقلم</span></span>`],
    dict: [count(n("dictionary"), "معجم", "معجمان", "معاجم", "معجماً"), `<span class="v"><b>صبر</b>الصبر: حبس النفس عن الجزع.</span>`],
    book: [count(n("book"), "كتاب", "كتابان", "كتب", "كتاباً"), `<span class="v">البخلاء، والبيان والتبيين، وعيون الأخبار، والعقد الفريد</span>`],
    proverb: [count(sum("proverbs"), "مثل", "مثلان", "أمثال", "مثلاً"), `<span class="v">إياك أعني واسمعي يا جارة</span>`],
    scan: [count(n("scan"), "كتاب", "كتابان", "كتب", "كتاباً"), cut(55.2, 0.17, 0.63, 3.9, "سطر من كتاب مصوَّر")],
    tr: [shelfTotal ? count(shelfTotal, "كتاب", "كتابان", "كتب", "كتاباً") : "", `<span lang="en" dir="ltr">Alice was beginning to get very tired of sitting by her sister on the bank…</span>`],
  };
  return `<div class="drs">${KINDS.map(([k, t, h]) => `<a class="dr-${k}" href="${h}"><span class="dr-t"><b>${t}</b><i>${D[k][0]}</i></span><span class="dr-x">${D[k][1]}</span>${I.go}</a>`).join("")}</div>`;
}

export async function home({ env, C }) {
  const shelf = await often(env, "/api/shelf"), P = await people(env, 5), t = await totals(env), last = await latest(env, C, 3);
  const body = `<section class="ln-h">${SAYS}<p class="ms-a">${ASKS}</p><div class="ln-a">${giveBtn()}</div><div class="ln-q">${field("qh", { ph: "أو ابحث عن بيت أو كتاب أو مؤلف" })}</div></section>
${demo()}
${P.top.length ? peopleBand(P.top, t.ok, last) : ""}
<section class="ln-b"><h2>اقرأ من تراث العربية</h2>${doors(C, shelf?.total)}</section>
<section class="ln-u"><div><h2>استخدم النصوص في مشروعك</h2><p>في موقعك أو تطبيقك أو بحثك، بلا مقابل ولا تسجيل.</p><a class="btn" href="/use">كيف أستخدمها؟</a></div>${siteView()}</section>
<section class="ln-g"><h2>شركاؤنا</h2>${plogos()}<h2>ومصادرنا</h2>${slogos()}${more("/sources", "كل المصادر، " + N(sourcesCount(C, shelf?.total)))}</section>`;
  return { view: "home", path: "/", title: OPEN, desc: `${OPEN}. اقرأ القرآن الكريم والحديث والشعر والمعاجم وكتب التراث بنصوص متحقَّق منها، وتطوّع بذكائك الاصطناعي ليصير كل نص موثوقاً ومفتوحاً للجميع.`, body, ttl: 300,
    ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "ضاد", alternateName: ["Dhad", "مشروع ضاد"], url: "https://dhadproject.org/", inLanguage: "ar", description: OPEN, potentialAction: { "@type": "SearchAction", target: "https://dhadproject.org/search?q={search_term_string}", "query-input": "required name=search_term_string" } }, { "@context": "https://schema.org", "@type": "Organization", name: "ضاد", alternateName: "Dhad", url: "https://dhadproject.org/", logo: "https://dhadproject.org/a/icon-512.png", email: "hello@dhadproject.org", sameAs: ["https://github.com/tahaalrowaily/dhad"] }] };
}
export { WK, cover };
