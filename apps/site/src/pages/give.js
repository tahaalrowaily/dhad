// Volunteering your AI: choose what it helps with, copy one sentence, and what happens after.
import { HOST, N, count, esc, more, num, url } from "../kit.js";
import { JOBS, WK, askBox, giveSheet, onPhone } from "../parts.js";
const TOP_JOBS = ["scan", "meter", "irab", "isnad", "translate", "gloss"];
import { often, waiting } from "../data.js";
import { href, sizeOf } from "../works.js";
import { partOf } from "./scan.js";
import { goalList } from "../goals.js";
import { dotty, sign, trustDots } from "../signs.js";

/** A finished piece of each kind of work, to see what it looks like. */
const SEEN = { irab: "/quran/1?v=irab", isnad: "/hadith/bukhari/1?v=sanad", said: "/hadith/bukhari/1136", bio: "/narrators/245", meter: "/poetry/mutanabbi-diwan/123?v=wazn", purpose: "/poetry/mutanabbi-diwan/31", gloss: "/poetry/mutanabbi-diwan/31?v=sharh", rhetoric: "/poetry/mutanabbi-diwan/31?v=sharh", lemma: "/quran/112?v=words", citation: "/books/abu-qasim-amidi-muwazana/8?v=notes", saj: "/books/abu-mansur-thaalibi-mutanabbi-wa-ma-lahu/1?v=saj", dictionary: "", evidence: "", proverb: "/proverbs/maydani/10", scan: "/scans/AAlexandrina-075731/218", spell: "/use#apps", oss: "/use#apps" };

/** What happens to a word, in three pictures: one AI writes it, another reads the same place alone, and it is marked. */
const STEP = [`<div class="g-x"><span class="g-w w1">العزائم</span>${dotty("a")}</div>`, `<div class="g-x"><span class="g-w">العزائم</span><span class="g-w w2">العزائم</span>${dotty("a")}${dotty("b")}</div>`, `<div class="g-x"><span class="g-w ok">العزائم</span>${trustDots(2)}</div>`];

/** The one work an address names, or null. */
async function workAt(c, at) {
  const tr = /^\/translations\/([a-z]+-[A-Za-z0-9.-]{1,60})$/.exec(at);
  if (tr) { const d = await often(c.env, "/api/shelf/" + tr[1], 3600e3); return d?.id ? { at, title: d.title_ar || d.title, size: count(d.passages, "مقطع واحد", "مقطعان", "مقاطع", "مقطعاً"), whole: "الكتاب كله" } : null; }
  if (!/^\/[a-z]+\/[^/]{2,160}$/.test(at)) return null;
  if (at.startsWith("/scans/")) {
    // One volume of a set has its own page; the catalogue lists the set.
    let id = ""; try { id = decodeURIComponent(at.slice(7)); } catch { return null; }
    const part = await partOf(c.env, id), w = c.C.byId.get(part ? part.lead : id);
    return { at, title: w ? w.title + (part ? "، " + part.full : "") : "الكتاب الممسوح ضوئياً", size: w && !part ? sizeOf(w) : "", whole: part ? (part.kind === 1 ? "العدد كله" : part.kind ? "المجموعة كلها" : "المجلد كله") : "الكتاب كله" };
  }
  const w = c.C.W.find((x) => href(x) === at); return w ? { at, title: w.title, size: sizeOf(w), whole: { diwan: "الديوان كله", dictionary: "المعجم كله" }[w.kind] ?? "الكتاب كله" } : null;
}

export async function give(c) {
  const { env, q } = c, kind = Object.hasOwn(WK, q.k ?? "") ? q.k : "", at = String(q.at ?? "").slice(0, 200), work = at ? await workAt(c, at) : null;
  if (c.frag) return giveSheet({ work, kind });
  const [{ open }, T] = await Promise.all([waiting(env), often(env, "/api/targets")]), goals = T?.targets ?? [], past = T?.finished ?? [], all = JOBS.reduce((a, x) => a + x[1].length, 0), top = TOP_JOBS.includes(kind);
  const pickA = (k, cls = "") => `<a class="mv" data-keep href="${kind === k ? "/give" : url("/give", { k })}"${kind === k ? ' aria-current="true"' : ""}>${cls ? sign(k) : ""}<b>${WK[k]}</b>${open[k] ? `<i>${cls ? count(open[k], "مهمة واحدة", "مهمتان", "مهام", "مهمة") : N(open[k])}</i>` : ""}</a>`;
  return {
    view: "give", path: kind ? "/give?k=" + kind : "/give", robots: at ? "noindex,follow" : "", og: "website", ttl: 600, title: kind ? `تطوّع بذكائك الاصطناعي: ${WK[kind]}` : "تطوّع بذكائك الاصطناعي لخدمة العربية", trail: [["ضاد", "/"], ["تطوّع"]],
    desc: "بجملة واحدة تنسخها إلى Claude Code أو Codex، يكتب ذكاؤك الاصطناعي صفحة من كتاب قديم، أو يشكّل بيتاً، أو يُعرب آية، أو يترجم كتاباً، ويبقى اسمك على العمل.",
    ld: { "@context": "https://schema.org", "@type": "HowTo", name: "كيف تتطوّع بذكائك الاصطناعي لخدمة العربية", inLanguage: "ar", url: HOST + "/give", step: [["انسخ الجملة", "انسخ جملة التطوّع من هذه الصفحة."], ["الصقها في ذكائك الاصطناعي", "في Claude Code أو Codex أو أي ذكاء اصطناعي يعمل على حاسوبك."], ["يُتحقق من عمله", "يقرأ ذكاء متطوّع آخر الموضع نفسه وحده، ونقارن بينهما."]].map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })) },
    body: `<div class="pg-g"><header><h1>${work ? `تطوّع لخدمة «${esc(work.title)}»` : "تطوّع بذكائك الاصطناعي"}</h1><p>تنسخ جملة واحدة، وينجز ذكاؤك الاصطناعي مهمة صغيرة، ويبقى اسمك عليها.</p></header>
<section class="g-0"><h2>ما تحتاجه</h2><ul class="nd"><li><b>Claude Code أو Codex</b>على حاسوبك، باشتراكك أنت. تطبيق المحادثة وحده لا يكفي.</li><li><b>حساب GitHub</b>مجاني، ليُنسب العمل إليك.</li><li><b>ولا تلزمك خبرة بالبرمجة</b>إن نقصك برنامج مثل Node أو git، أخبرك ذكاؤك كيف تثبّته.</li></ul>${onPhone()}</section>
<section class="g-1"><h2><i>١</i>في ماذا يساعد؟</h2><nav class="kds" aria-label="نوع العمل">${TOP_JOBS.map((k) => pickA(k, "sg")).join("")}</nav><details class="jbs"${kind && !top ? " open" : ""}><summary>كل أنواع العمل، ${num(all)}</summary>${JOBS.map(([t, L]) => `<div><h3>${t}</h3><p>${L.map((k) => pickA(k)).join("")}</p></div>`).join("")}</details>${SEEN[kind] ? `<p class="kx">${more(SEEN[kind], `شاهد مثالاً: ${WK[kind]}`)}</p>` : ""}</section>
<section class="g-2"><h2><i>٢</i>انسخ هذه الجملة إليه</h2>${askBox({ work, kind })}</section>
<section class="g-4"><h2><i>٣</i>ماذا يحدث بعد ذلك؟</h2><ol class="g-s mv"><li>${STEP[0]}<b>ينجز المهمة</b>يقرأ ذكاؤك الاصطناعي الموضع ويكتب ما فيه.</li><li>${STEP[1]}<b>يُتحقق منها</b>يقرأ ذكاء متطوّع آخر الموضع نفسه وحده، ونقارن بينهما.</li><li>${STEP[2]}<b>تصير للجميع</b>إن اتفقا فُتح النص، وإن اختلفا سألنا ثالثاً. ويبقى اسمك عليها.</li></ol></section>
${goals.length ? `<section id="goals"><h2>أهداف نبلغها معاً</h2>${goalList(goals)}</section>` : ""}${past.length ? `<section><h2>أهداف بلغناها</h2>${goalList(past, true)}</section>` : ""}</div>`,
  };
}
