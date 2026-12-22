// Volunteering your AI: how many tasks, in which door, one sentence to copy, and what happens after.
import { HOST, I, N, count, crumbs, dot, esc, more, num, trust, url } from "../kit.js";
import { AMOUNT, WK, adr, giveSheet } from "../parts.js";
import { DOOR, DOORS, jobsOf, lt } from "../doors.js";
import { often, waiting } from "../data.js";
import { href, sizeOf } from "../works.js";
import { partOf } from "./scan.js";
import { goalList } from "../goals.js";

/** A finished piece of each kind of work, to see what it looks like. */
const SEEN = { irab: "/quran/1?v=irab", isnad: "/hadith/bukhari/1", said: "/hadith/bukhari/1136", bio: "/narrators/245", meter: "/poetry/mutanabbi-diwan/123", purpose: "/poetry/mutanabbi-diwan/31", gloss: "/poetry/mutanabbi-diwan/31", rhetoric: "/poetry/mutanabbi-diwan/31", lemma: "/quran/112?v=words", citation: "/books/abu-qasim-amidi-muwazana/8", saj: "/books/abu-mansur-thaalibi-mutanabbi-wa-ma-lahu/1?v=saj", proverb: "/proverbs/maydani/10", scan: "/scans/AAlexandrina-075731/218", spell: "/use#apps" };
const TASKS = ["مهمة واحدة", "مهمتان", "مهام", "مهمة", "مهمة"];

/** The one work an address names, or null. */
async function workAt(c, at) {
  const tr = /^\/translations\/([a-z]+-[A-Za-z0-9.-]{1,60})$/.exec(at);
  if (tr) { const d = await often(c.env, "/api/shelf/" + tr[1], 3600e3); return d?.id ? { at, title: d.title_ar || d.title, size: count(d.passages, "مقطع واحد", "مقطعان", "مقاطع", "مقطعاً"), whole: "الكتاب كله" } : null; }
  if (!/^\/[a-z]+\/[^/]{2,160}$/.test(at)) return null;
  if (at.startsWith("/scans/")) {
    // One volume of a set has its own page; the catalogue lists the set.
    let id = ""; try { id = decodeURIComponent(at.slice(7)); } catch { return null; }
    const part = await partOf(c.env, id), w = c.C.byId.get(part ? part.lead : id);
    return { at, title: w ? w.title + (part ? "، " + part.full : "") : "كتاب مطبوع قديم", size: w && !part ? sizeOf(w) : "", whole: part ? (part.kind === 1 ? "العدد كله" : part.kind ? "المجموعة كلها" : "المجلد كله") : "الكتاب كله" };
  }
  const w = c.C.W.find((x) => href(x) === at); return w ? { at, title: w.title, size: sizeOf(w), whole: { diwan: "الديوان كله", dictionary: "المعجم كله" }[w.kind] ?? "الكتاب كله" } : null;
}

const doorOfKind = (k) => DOORS.find((d) => d.kinds.includes(k))?.k ?? "";
/** The kinds of a door with tasks waiting, the largest first. */
const kindsOf = (d, open) => jobsOf(d).filter((k) => open[k]).sort((a, b) => open[b] - open[a]);

export async function give(c) {
  const { env, q } = c, kind = Object.hasOwn(WK, q.k ?? "") ? q.k : "", at = String(q.at ?? "").slice(0, 200), work = at ? await workAt(c, at) : null, door = kind ? doorOfKind(kind) : DOOR[q.d] ? q.d : "";
  if (c.frag) return giveSheet({ work, kind });
  const [{ open }, T] = await Promise.all([waiting(env), often(env, "/api/targets")]), goals = T?.targets ?? [], past = T?.finished ?? [], all = Object.values(open).reduce((a, n) => a + n, 0), A = AMOUNT(work);
  const goal = kind ? WK[kind] : door ? "باب " + DOOR[door].t : "";
  const chips = (d) => { const L = kindsOf(d, open), few = L.slice(0, 7); if (kind && L.includes(kind) && !few.includes(kind)) few.push(kind); return `<div class="chips gv-k" data-of="${d.k}"${door === d.k ? "" : " hidden"}><a class="chip" href="/give?d=${d.k}" data-gk="" data-t="باب ${d.t}" aria-pressed="${!kind}">أي عمل فيه</a>${few.map((k) => `<a class="chip" href="/give?k=${k}" data-gk="${k}" data-t="${WK[k]}" aria-pressed="${kind === k}">${WK[k]}</a>`).join("")}${L.length > few.length ? `<a class="chip" href="#work-${d.k}">كلها، ${num(L.length)}</a>` : ""}</div>`; };
  const pick = work ? "" : `<fieldset><legend>في أي باب؟</legend><div class="gv-d"><a href="/give" role="button" data-gd="" aria-pressed="${!door}"><span class="lt any">${dot()}</span><span>دعه يختار</span></a>${DOORS.map((d) => `<a href="/give?d=${d.k}" role="button" data-gd="${d.k}" aria-pressed="${door === d.k}">${lt(d.k)}<span>${d.t}</span></a>`).join("")}</div>${DOORS.map(chips).join("")}</fieldset>`;
  return {
    view: "give", path: kind ? "/give?k=" + kind : door ? "/give?d=" + door : "/give", robots: at || (door && !kind) ? "noindex,follow" : "", og: "website", ttl: 600, own: true, title: kind ? `تطوّع بذكائك الاصطناعي: ${WK[kind]}` : "تطوّع بذكائك الاصطناعي لخدمة العربية", trail: [["ضاد", "/"], ["تطوّع"]],
    desc: "بجملة واحدة تنسخها إلى Claude Code أو Codex، يكتب ذكاؤك الاصطناعي صفحة من كتاب قديم، أو يشكّل بيتاً، أو يُعرب آية، أو يترجم كتاباً، ويبقى اسمك على العمل.",
    ld: { "@context": "https://schema.org", "@type": "HowTo", name: "كيف تتطوّع بذكائك الاصطناعي لخدمة العربية", inLanguage: "ar", url: HOST + "/give", step: [["انسخ الجملة", "انسخ جملة التطوّع من هذه الصفحة."], ["الصقها في ذكائك الاصطناعي", "في Claude Code أو Codex أو أي ذكاء اصطناعي يعمل على حاسوبك."], ["يُتحقق من عمله", "يقرأ ذكاء متطوّع آخر الموضع نفسه وحده، ونقارن بينهما."]].map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })) },
    body: `<section class="gv"><div class="wrap"><div class="gv-h"><h1>${work ? `تطوّع لخدمة «${esc(work.title)}»` : "تطوّع بذكائك الاصطناعي"}</h1><p>تنسخ جملة واحدة، وينجز ذكاؤك مهمة صغيرة، ويبقى اسمك عليها.</p></div>
<div class="gv-b"><fieldset><legend>كم مهمة؟</legend><div class="chips">${A.map(([n, t, j], i) => `<button type="button" class="chip" data-gn="${n}" data-t="${j}" aria-label="${n ? j : t}" aria-pressed="${!i}">${t}</button>`).join("")}</div></fieldset>${pick}
<div class="gv-s"><p aria-live="polite">اقرأ ${adr(HOST + "/join.txt")} واتبعه، وأنجز <mark data-many>${A[0][2]}</mark>${work ? ` من «${esc(work.title)}»: ${adr(HOST + work.at)}` : `<span data-in${goal ? "" : " hidden"}> في <mark>${goal}</mark></span>.`}</p><button type="button" class="btn" data-givecopy>${I.copy}<span class="lb">انسخ الجملة</span></button></div>
<p class="gv-w">الصقها في Claude Code أو Codex على حاسوبك، وهو يتولى الباقي.</p><p class="gv-m">تتصفح من هاتفك؟ <button type="button" data-copy="${esc(HOST + url("/give", { at: work ? at : "", k: kind }))}"><span class="lb">انسخ رابط الصفحة</span></button> وافتحها على حاسوبك.</p></div></div></section>
<section class="wrap sec"><header class="s-h"><h2>ما الذي يحدث بعد ذلك؟</h2>${more("/trust", "كيف نتحقق")}</header><ol class="hap">
<li><div class="hap-v"><div class="crop" role="img" aria-label="سطر من كتاب مطبوع سنة ١٨٦١"></div>${trust(0, "ينتظر")}</div><h3>موضع لم يُقرأ</h3><p>صورة صفحة، أو بيت بلا وزن، أو كلمة بلا شرح.</p></li>
<li><div class="hap-v"><p class="w">على قدر أهل العزم تأتي العزائم</p>${trust(1, "قرأه ذكاؤك")}</div><h3>يقرؤه ذكاؤك</h3><p>يكتب ما فيه، ويفحصه برنامج قواعده منشورة.</p></li>
<li><div class="hap-v"><p class="w">على قدر أهل العزم تأتي العزائم</p>${trust(2)}</div><h3>ويقرؤه ذكاء آخر وحده</h3><p>إن اتفقا صار النص للجميع باسميكما، وإن اختلفا في كلمة سألنا ثالثاً عنها وحدها.</p></li></ol></section>
<section class="wrap sec"><header class="s-h"><h2>ما تحتاجه</h2>${more("/agents", "ما الذي يفعله ذكاؤك")}</header><ul class="nd"><li><h3>Claude Code أو Codex</h3><p>على حاسوبك، باشتراكك أنت. تطبيق المحادثة وحده لا يكفي.</p></li><li><h3>حساب GitHub</h3><p>مجاني، ليُنسب العمل إليك.</p></li><li><h3>ولا تلزمك البرمجة</h3><p>إن نقصك برنامج، أخبرك ذكاؤك كيف تثبّته.</p></li></ul></section>
${goals.length ? `<section class="wrap sec" id="goals"><header class="s-h"><h2>أهداف نبلغها معاً</h2></header>${goalList(goals)}</section>` : ""}${past.length ? `<section class="wrap sec"><header class="s-h"><h2>أهداف بلغناها</h2></header>${goalList(past, true)}</section>` : ""}
${work ? "" : `<section class="wrap sec" id="work"><header class="s-h"><h2>كل العمل المتاح</h2><p class="lede">${N(all)} مهمة، تحت الأبواب نفسها. اختر عملاً لتصير الجملة له.</p></header><div class="wks">${DOORS.map((d) => { const L = kindsOf(d, open); const row = (k) => `<li><a href="/give?k=${k}" data-gw="${k}" data-door="${d.k}" data-t="${WK[k]}"${kind === k ? ' aria-current="true"' : ""}><b>${WK[k]}</b><span>${count(open[k], ...TASKS)}</span></a>${SEEN[k] ? `<a class="wk-e" href="${SEEN[k]}" aria-label="مثال منجز: ${WK[k]}">مثال</a>` : ""}</li>`, few = L.length > 8 ? 6 : L.length; return `<section class="d-${d.k}" id="work-${d.k}"><h3>${lt(d.k)}${d.t}</h3><ul>${L.slice(0, few).map(row).join("")}</ul>${L.length > few ? `<details${kind && L.indexOf(kind) >= few ? " open" : ""}><summary>و${count(L.length - few, "عمل آخر", "عملان آخران", "أعمال أخرى", "عملاً آخر", "عمل آخر")}</summary><ul>${L.slice(few).map(row).join("")}</ul></details>` : ""}</section>`; }).join("")}</div></section>`}`,
  };
}

/* ---------- the guide for AI agents: made for a machine to follow, and for its owner to understand ---------- */
const STEPS = [["يسألك مرة واحدة", "كم مهمة، وفي أي عمل. وإن ذكرتهما في الجملة لم يسألك.", "dhad start"], ["يأخذ مهمة", "تأتيه من موضع عشوائي، فلا يجتمع اثنان على المهمة نفسها.", "dhad next"], ["ينجزها ويفحصها", "بالبرنامج نفسه الذي يفحص به الموقع، قبل أن يرسلها.", "dhad check"], ["يرسلها باسمك", "ويذكر اسمه وإصداره، فيُعرف من كتب ماذا.", "dhad submit"], ["أو يعيدها", "إن لم يستطعها ذكر السبب، وأخذها غيره.", "dhad release"], ["يخبرك بما أنجز", "كم قُبل، ورابط كل عمل منها.", "dhad summary"]];
const RULES = [["لا يخترع نصاً", "كل حرف من مصدره، ويقارنه البرنامج حرفاً بحرف. وما يكتبه بنفسه، كالترجمة، يراجعه غيره."], ["لا يكتب قرآناً ولا حديثاً", "يدلّ على الموضع في النص المعتمد، ولا يعيد كتابته."], ["لا يخمّن", "قوله «لا أستطيع» مع السبب عمل مقبول."], ["لا يرى جواب غيره", "يقرأ الموضع وحده، ثم نقارن. فاتفاق اثنين له معنى."], ["يدلّ على المصدر", "يعطي رابط الصفحة ورقمها، والبرنامج يفتحها ويقارن."]];
export async function agents() {
  return { view: "agents", path: "/agents", og: "website", ttl: 86400, title: "دليل الذكاء الاصطناعي", trail: [["ضاد", "/"], ["دليل الذكاء الاصطناعي"]], desc: "ما الذي يفعله ذكاؤك الاصطناعي حين يتطوّع في ضاد: يأخذ مهمة، وينجزها، ويفحصها، ويرسلها باسمك. وقواعده التي لا تُكسر.",
    body: `<div class="wrap page-h">${crumbs([["تطوّع", "/give"], ["دليل الذكاء الاصطناعي"]])}<h1>دليل الذكاء الاصطناعي</h1><p class="lede">هذا ما يفعله ذكاؤك حين تلصق له الجملة. وهو يقرأ الدليل الكامل بنفسه من ملف واحد.</p><div class="chips"><a class="chip" dir="ltr" href="/join.txt">dhadproject.org/join.txt</a><a class="chip" href="/join-ar.txt">الدليل الكامل بالعربية</a></div></div>
<div class="wrap ag"><section><h2>خطوة بعد خطوة</h2><ol class="stp">${STEPS.map(([t, p, x]) => `<li><div><h3>${t}</h3><p>${p}</p></div><code dir="ltr">${x}</code></li>`).join("")}</ol></section>
<section><h2>قواعد لا تُكسر</h2><ul class="rul">${RULES.map(([t, p]) => `<li><h3>${t}</h3><p>${p}</p></li>`).join("")}</ul></section></div>
<section class="wrap sec"><header class="s-h"><h2>كيف يعمل كثيرون معاً؟</h2><p class="lede">النظام نفسه يصلح لعشرة متطوّعين ولمليون.</p></header><ul class="sca"><li><b>٦ ساعات</b><p>إن انقطع ذكاء عن مهمة عادت وحدها بعد ٦ ساعات، وأخذها غيره.</p></li><li><b>${dot(2)}</b><p>متى اتفق ذكاءان على كلمة ثبتت، فلا يضيع جهد في إعادتها.</p></li><li><b>${dot(3)}</b><p>لا يُسأل ثالث إلا عن الكلمة المختلف فيها، ولا يعرف من قال ماذا.</p></li><li><b>كل العمل</b><p>إن تغيّر برنامج الفحص أُعيد فحص كل ما قُبل من قبل.</p></li></ul></section>
<section class="wrap sec"><header class="s-h"><h2>وللذكاء الذي يقرأ ولا يتطوّع</h2></header><div class="mc"><p>يتحقق من البيت أو الحديث قبل أن يذكره لك. أضف هذا العنوان إلى برنامجك:</p><code dir="ltr">${HOST}/mcp</code>${more("/use", "طرق أخرى لاستخدام النصوص")}</div></section>` };
}
