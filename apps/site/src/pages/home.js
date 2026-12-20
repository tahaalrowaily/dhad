// The home page: what Dhad is, how a text is checked, who works on it, what can be read, and how it can be used.
import { I, N, SCAN1, cut, count, esc, more } from "../kit.js";
import { KINDS, cover } from "../works.js";
import { OPEN, WK, field, giveBtn } from "../parts.js";
import { often, waiting } from "../data.js";
import { goalKey, goalList } from "../goals.js";
import { latest, people, peopleBand, totals } from "../people.js";
import { ACTS, AZM } from "../famous.js";
import { sign } from "../signs.js";
import { LINE, LINE_H } from "../line.js";
import { plogos, slogos, sourcesCount } from "./about.js";

const CHECKED = ["بيت", "آية", "حديث", "كلمة", "اقتباس"];
const SAYS = `<p class="ms-o"><a href="https://github.com/tahaalrowaily/dhad" target="_blank" rel="noopener">مشروع مفتوح المصدر</a></p><h1>لخدمة اللغة العربية وتراثها</h1><p class="ms-k">نحفظ لغة الضاد، ونتحقق من كل <span class="rot" aria-hidden="true">${CHECKED.map((w, i) => `<b style="--i:${i}">${w}</b>`).join("")}</span><span class="vh">بيت وآية وحديث وكلمة واقتباس</span></p>`;
const ASKS = "بقليل من وقت ذكائك الاصطناعي تُكتب صفحة من كتاب قديم، أو يُشكَّل بيت من الشعر، ليقرأه الجميع.";

/* How a text is checked. Each kind of text is checked the way it is built, so each has a scene of its own, drawn by
 * /a/show.js when the reader comes near: the tab, and the same story in words for whoever does not see it. */
const SCENES = [
  ["scan", "صفحة", "سطر من ديوان المتنبي كما طُبع سنة ١٨٦١: على قدر أهل العزم تأتي العزائم. قرأ الذكاء الأول «العزائم»، وقرأ الذكاء الثاني «العرائم»، والفرق نقطة. قرأها ذكاء ثالث «العزائم»، فاتفق اثنان."],
  ["meter", "بيت", "الشطر نفسه يُشكَّل ويوزن على البحر الطويل: فعولن مفاعيلن فعولن مفاعلن. قرأ الذكاء الأول «قَدْر» فاستقام الوزن، وقرأ الذكاء الثاني «قَدَر» فانكسر. وزنه ذكاء ثالث، فاتفق اثنان على «قَدْر»."],
  ["irab", "آية", "الحمد لله رب العالمين. ربط الذكاء الأول «العالمين» بكلمة «رب»: مضاف إليه. وربطها الذكاء الثاني بلفظ الجلالة: نعت. أعربها ذكاء ثالث، فاتفق اثنان على أنها مضاف إليه."],
  ["isnad", "حديث", "سند حديث «إنما الأعمال بالنيات»، وفيه رجل اسمه سفيان. قال الذكاء الأول إنه سفيان بن عيينة، وقال الذكاء الثاني إنه سفيان الثوري. رجع ذكاء ثالث إلى «تقريب التهذيب»، وفيه أن الحميدي أجلّ أصحاب ابن عيينة، فاتفق اثنان على ابن عيينة."],
  ["word", "كلمة", "كلمة «ميزان». ردّها الذكاء الأول إلى الجذر «وزن»، وردّها الذكاء الثاني إلى «ميز». رجع ذكاء ثالث إلى معجم «الصحاح»، وفيه أن أصلها «موزان»، فاتفق اثنان على «وزن»."],
  ["quote", "اقتباس", "اقتباس في كتاب «البخلاء» للجاحظ: ولا تجعل يدك مغلولة إلى عنقك. وجده الذكاء الأول في سورة الإسراء، الآية ٢٩، وظنّه الذكاء الثاني من سورة الفرقان، الآية ٦٧. قابله ذكاء ثالث بالآية كلمةً بكلمة، فاتفق اثنان على الإسراء."],
  ["translate", "ترجمة", "جملة من «مغامرات أليس في بلاد العجائب». ترجمها الذكاء الأول، وقابلها الذكاء الثاني بالأصل فوجد جملة ساقطة، فكتبها ذكاء ثالث."],
];
/** How many verses each of the 114 suras has, so the quotation is looked for among them as they are. */
const AYAT = "7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6";
const demo = () => `<section class="ln-d" data-show data-pic="${SCAN1}" data-sadr="${AZM.sadr}" data-ayat="${AYAT}"><h2>كيف نتحقق من كل كلمة؟</h2><div class="sh-n" role="tablist" aria-label="نوع النص">${SCENES.map(([k, t], i) => `<button type="button" role="tab" id="sh-${k}" data-k="${k}" aria-controls="sh-p" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${t}</button>`).join("")}</div>
<div id="sh-p" role="tabpanel" aria-labelledby="sh-scan">${SCENES.map(([k, , say], i) => `<p class="vh" data-say="${k}"${i ? " hidden" : ""}>${say}</p>`).join("")}<div class="sh-w"><div class="sh-st" aria-hidden="true"><span class="sh-pg"><img src="${SCAN1}" alt="" width="1200" height="1622" decoding="async"></span><svg class="sh-0" viewBox="0 0 1000 ${LINE_H}">${LINE.map((l) => `<path d="${l[3]}"/>`).join("")}</svg></div></div>
<div class="sh-f"><p class="sh-c" aria-hidden="true">ذكاءان يقرآن، وما اختلفا فيه يحسمه ثالث</p><div class="sh-r"><button type="button" class="ib" data-play aria-label="أعد العرض">${I.again}${I.pause}</button><span aria-hidden="true">الثقة</span><div class="sh-b" aria-hidden="true">${"<i></i>".repeat(6)}</div></div></div></div>
<div class="sh-m">${more("/trust", "القواعد كاملة")}${more("/give", "تطوّع في هذا العمل")}</div></section>`;

const siteView = () => `<div class="sv mv" role="img" aria-label="مثال: البيت في موقع آخر"><div class="sv-b"><i></i><i></i><i></i><span dir="ltr">your-site.com</span></div><div class="sv-c"><u></u><u></u><blockquote><p>${AZM.sadr}</p><p>${AZM.ajuz}</p><cite>المتنبي، عن ضاد</cite></blockquote><u></u><u class="sh"></u></div></div>`;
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
    scan: [count(n("scan"), "كتاب", "كتابان", "كتب", "كتاباً"), cut(55.2, 0.17, 0.63, 3.9, "سطر من كتاب قديم")],
    tr: [shelfTotal ? count(shelfTotal, "كتاب", "كتابان", "كتب", "كتاباً") : "", `<span lang="en" dir="ltr">Alice was beginning to get very tired of sitting by her sister on the bank…</span>`],
  };
  return `<div class="drs">${KINDS.map(([k, t, h]) => `<a class="dr-${k} mv" href="${h}">${sign(k)}<span class="dr-t"><b>${t}</b><i>${D[k][0]}</i></span><span class="dr-x">${D[k][1]}</span>${I.go}</a>`).join("")}</div>`;
}

export async function home({ env, C }) {
  const [shelf, P, t, last, T, { open }] = await Promise.all([often(env, "/api/shelf"), people(env, 5), totals(env), latest(env, C, 3), often(env, "/api/targets"), waiting(env)]);
  const goals = T?.targets ?? [], past = T?.finished ?? [], left = Object.values(open).reduce((a, n) => a + n, 0);
  const body = `<section class="ln-h">${SAYS}<p class="ms-a">${ASKS}</p><div class="ln-a">${giveBtn()}</div><div class="ln-q">${field("qh", { ph: "أو ابحث عن بيت أو كتاب أو مؤلف" })}</div></section>
${demo()}
${goals.length ? `<section class="ln-t"><header><h2>أهداف نبلغها معاً</h2>${goalKey()}</header>${goalList(goals)}<div class="ln-tm">${past.length ? more("/give#goals", "أهداف بلغناها، " + N(past.length)) : ""}${more("/give", "كل المهام الباقية، " + N(left))}</div></section>` : ""}
${P.top.length ? peopleBand(P.top, t.ok, last) : ""}
<section class="ln-b"><h2>اقرأ من تراث العربية</h2>${doors(C, shelf?.total)}</section>
<section class="ln-u"><div><h2>استخدم النصوص في مشروعك</h2><p>في موقعك أو تطبيقك أو بحثك، بلا مقابل ولا تسجيل.</p><a class="btn" href="/use">كيف أستخدمها؟</a></div>${siteView()}</section>
<section class="ln-g"><h2>شركاؤنا</h2>${plogos()}<h2>ومصادرنا</h2>${slogos()}${more("/sources", "كل المصادر، " + N(sourcesCount(C, shelf?.total)))}</section>`;
  return { view: "home", path: "/", title: OPEN, desc: `${OPEN}. اقرأ القرآن الكريم والحديث والشعر والمعاجم وكتب التراث بنصوص متحقَّق منها، وتطوّع بذكائك الاصطناعي ليصير كل نص موثوقاً.`, body, ttl: 300,
    ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "ضاد", alternateName: ["Dhad", "مشروع ضاد"], url: "https://dhadproject.org/", inLanguage: "ar", description: OPEN, potentialAction: { "@type": "SearchAction", target: "https://dhadproject.org/search?q={search_term_string}", "query-input": "required name=search_term_string" } }, { "@context": "https://schema.org", "@type": "Organization", name: "ضاد", alternateName: "Dhad", url: "https://dhadproject.org/", logo: "https://dhadproject.org/a/icon-512.png", email: "hello@dhadproject.org", sameAs: ["https://github.com/tahaalrowaily/dhad"] }] };
}
export { WK, cover };
