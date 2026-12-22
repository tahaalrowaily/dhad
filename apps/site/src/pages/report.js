// «I found a mistake»: for a poem or a hadith, what the reader's own print has, with a photo of its page. Else a letter.
import { crumbs, esc, num } from "../kit.js";
import { colOf } from "../works.js";

/** The text a page shows, as the API names it. */
function unitOf(C, at) {
  let m = /^\/poetry\/([^/#?]+)\/(\d+)(?:\?[^#]*)?(?:#v(\d+))?/.exec(at); if (m) { const w = C.byHref.get("diwan/" + m[1]); return w && { kind: "poem", unit: `meter/${w.id}/p${m[2].padStart(4, "0")}`, line: m[3] ? +m[3] : 0 }; }
  m = /^\/hadith\/([a-z]+)\/(\d+(?:-\d+)?)/.exec(at); if (m && C.W.some((w) => w.kind === "hadith" && colOf(w) === m[1])) return { kind: "hadith", unit: `${m[1]}/${m[2]}`, line: 0 };
  return null;
}
export function report(c) {
  const { C, q } = c, at = /^\/[^/\\]/.test(q.at ?? "") ? q.at.slice(0, 200) : "/", what = String(q.t ?? "").trim().slice(0, 200), u = unitOf(C, at);
  const mail = `mailto:hello@dhadproject.org?subject=${encodeURIComponent("خطأ في نص: " + (what || "ضاد"))}&body=${encodeURIComponent(`الصفحة: https://dhadproject.org${at}\nالخطأ: \nالصواب: \nالمصدر: `)}`;
  const inner = u ? `<h2>وجدت خطأ؟</h2><p>إن كان في طبعة عندك غير ما هنا، فأرسل لنا ما فيها وصورة صفحتها.</p><form class="frm" data-form action="/api/reports" data-ok="وصلنا، شكراً لك. نراجعه ثم يُكتب من صورتك."><input type="hidden" name="kind" value="${u.kind}"><input type="hidden" name="unit" value="${esc(u.unit)}">${u.line ? `<input type="hidden" name="line" value="${u.line}">` : ""}
${what || u.line ? `<p class="nt">${[esc(what), u.line ? `البيت ${num(u.line)}` : ""].filter(Boolean).join("، ")}</p>` : ""}
<label>النص كما في طبعتك<textarea name="reading" required minlength="2" maxlength="2000" rows="3" dir="rtl"></textarea></label><label>أي طبعة هي؟<input name="book" required minlength="3" maxlength="400" placeholder="العنوان، والمحقق، والناشر، والسنة"></label>
<div class="f2"><label>الجزء<input name="vol" inputmode="numeric" maxlength="20" autocomplete="off"></label><label>الصفحة<input name="page" inputmode="numeric" maxlength="20" autocomplete="off"></label></div><label>صورة الصفحة<input type="file" name="image" accept="image/*" required></label><label>اسمك، إن أحببت أن نذكره<input name="name" maxlength="80" autocomplete="name"></label>
<p class="nt">إذا قُبلت نُشرت صورة الصفحة بجانب النص، فلا تصوّر غيرها.</p><button class="btn pri">أرسل</button><p role="status" class="say"></p></form>` : `<h2>وجدت خطأ؟</h2><p>اكتب لنا أين هو، وما صوابه، ومصدرك إن وُجد. نقرأ كل رسالة.</p>${what ? `<p class="nt">${esc(what)}</p>` : ""}<a class="btn pri" href="${esc(mail)}">اكتب إلينا</a><p class="nt ml-s"><bdi dir="ltr">hello@dhadproject.org</bdi></p>`;
  if (c.frag) return `<div class="lend">${inner}</div>`;
  const [, h, say, rest] = /^<h2>(.*?)<\/h2><p>(.*?)<\/p>([\s\S]*)$/.exec(inner);
  return { view: "report", path: "/report", robots: "noindex,follow", title: "وجدت خطأ؟", desc: "أرسل ما وجدته من خطأ في نص من نصوص ضاد، وسنراجعه.", body: `<div class="wrap page-h">${crumbs(at === "/" ? [["عن ضاد", "/about"], [h]] : [["ارجع إلى النص", esc(at)], [h]])}<h1>${h}</h1><p class="lede">${say}</p><div class="lend rep np">${rest}</div></div>` };
}
