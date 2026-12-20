import { test } from "node:test";
import assert from "node:assert/strict";
import { ofVerse, paragraphs } from "./hindawi.ts";

const page = (body: string) => `<html><body>\n<section class="title center fp"><h1>الكتاب</h1></section>\n<div class="copyright"><div class="header"><div>حقوق</div></div></div>\n${body}</body></html>`;

test("a Hindawi page: its chapters and paragraphs, without the cover, the rights page and the notes", () => {
  assert.deepEqual(paragraphs(page(`<h1 class="title center">الفصل <br />الأول</h1>\n<p>جاء الربيع<sup><a href="#n">١</a></sup> إلى\n  المدينة.</p><h2 class="drafts">هوامش</h2><div class="footnote">(<a href="#x">١</a>) هامش.</div>
    <div class="dialogue"><strong>عمر:</strong> <span>كذبت؟</span></div>`)),
    ["### | الفصل الأول", "# جاء الربيع إلى المدينة.", "# عمر: كذبت؟"]);
});
test("verses keep their two halves, and prose after them is prose", () => {
  const rows = paragraphs(page(`<p>قال:</p><div class="poetry_container line">\n<div>\n<div>\n يا من يعز علينا أن نفارقهم\n</div>\n<div>\n وجداننا كل شيء بعدكم عدم\n</div>\n</div>\n</div>\n<p>فهنا الحرقة.</p>`));
  assert.deepEqual(rows, ["# قال:", "# يا من يعز علينا أن نفارقهم %~% وجداننا كل شيء بعدكم عدم", "# فهنا الحرقة."]);
  assert.equal(ofVerse(rows), true);
});
