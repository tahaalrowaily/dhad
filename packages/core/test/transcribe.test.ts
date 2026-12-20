import { test } from "node:test";
import assert from "node:assert/strict";
import { checkScanSubmission, scanTask } from "../src/index.ts";

const task = scanTask({ id: "AAlexandrina-133756", title: "ديوان النابغة", poet: "النابغة" }, 14);

test("transcription: a typed page passes the form check; two owners' verses give the same key", () => {
  assert.equal(task.id, "scan/AAlexandrina-133756/n0014");
  assert.match(task.image, /page\/n14_w1200\.jpg$/);
  const sub = { task: task.id, header: "ديوان النابغة الذبياني", verses: [{ sadr: "وصدر أراح الليل عازب همه", ajuz: "تضاعف فيه الحزن من كل جانب", note: 1 }], notes: [{ n: 1, text: "اراح رد يقال اراح الرجل ابله اذا ردها الى اهله" }] };
  const a = checkScanSubmission(task, sub) as any;
  assert.equal(a.verdict, "ACCEPTED", a.reason);
  const b = checkScanSubmission(task, { ...sub, verses: [{ sadr: "وَصَدْرٍ أَرَاحَ اللَّيْلُ عَازِبَ هَمِّهِ", ajuz: "تضاعف فيه الحزن من كل جانب", note: 1 }] }) as any;
  assert.equal(a.output.key, b.output.key); // vowels and hamza seats do not split agreement
});

test("transcription: transliteration, a missing note, a blank page with text are refused", () => {
  assert.match((checkScanSubmission(task, { task: task.id, verses: [{ sadr: "wa sadrin araha al-laylu", ajuz: "تضاعف" }] }) as any).reason, /Arabic/);
  assert.match((checkScanSubmission(task, { task: task.id, verses: [{ sadr: "وصدر أراح الليل", ajuz: "تضاعف فيه", note: 2 }] }) as any).reason, /note 2/);
  assert.match((checkScanSubmission(task, { task: task.id, blank: true, prose: ["نص"] }) as any).reason, /blank/);
  assert.equal(checkScanSubmission(task, { task: task.id, blank: true }).verdict, "ACCEPTED");
});

test("transcription: prose pages agree only when their words agree, however the paragraphs are split", () => {
  const one = checkScanSubmission(task, { task: task.id, prose: ["قال الأصمعي حدثني أبو عمرو", "قال كان النابغة يضرب له قبة"] }) as any;
  const two = checkScanSubmission(task, { task: task.id, prose: ["قال الأصمعي حدثني أبو عمرو قال كان النابغة يضرب له قبة"] }) as any;
  const other = checkScanSubmission(task, { task: task.id, prose: ["قال الأصمعي حدثني أبو عبيدة قال كان النابغة يضرب له قبة"] }) as any;
  assert.equal(one.verdict, "ACCEPTED", one.reason);
  assert.equal(one.output.key, two.output.key);
  assert.notEqual(one.output.key, other.output.key); // a different word is a different page
  assert.equal(one.output.words, 11);
});

test("transcription: a volume inside a larger archive.org item reads its own page images, numbered from 0000", () => {
  const t = scanTask({ id: "ZUB1888ARAR~01", ia: "ZUB1888ARAR", sub: "1. تاج العروس", title: "تاج العروس من جواهر القاموس" }, 5);
  assert.equal(t.id, "scan/ZUB1888ARAR~01/n0005");
  const s = encodeURIComponent("1. تاج العروس");
  assert.equal(t.image, `https://archive.org/download/ZUB1888ARAR/${s}_jp2.zip/${s}_jp2%2F${s}_0005.jp2&ext=jpg&quality=60`);
  assert.equal(t.viewer, `https://archive.org/details/ZUB1888ARAR/${s}/page/n5/mode/1up`);
});

test("transcription: an Arabic Collections Online volume reads NYU's IIIF images, which count pages from 1", () => {
  const t = scanTask({ id: "aub_aco000056", title: "كتاب" }, 0);
  assert.equal(t.id, "scan/aub_aco000056/n0000");
  assert.equal(t.image, "https://sites.dlib.nyu.edu/viewer/api/image/books/aub_aco000056/1/full/1200,/0/default.jpg");
  assert.equal(t.viewer, "https://aco.dlib.nyu.edu/book/aub_aco000056/1");
});

test("transcription: a Bonn periodical volume reads each page's image id from its runs of leaves", () => {
  const item = { id: "bonn_5636184", title: "المقتطف", leaves: [[5629842, 3], 5700000, [5629900, 2]] as (number | [number, number])[] };
  assert.equal(scanTask(item, 0).image, "https://digitale-sammlungen.ulb.uni-bonn.de/download/webcache/1200/5629842");
  assert.equal(scanTask(item, 2).image, "https://digitale-sammlungen.ulb.uni-bonn.de/download/webcache/1200/5629844");
  assert.equal(scanTask(item, 3).image, "https://digitale-sammlungen.ulb.uni-bonn.de/download/webcache/1200/5700000");
  assert.equal(scanTask(item, 5).viewer, "https://digitale-sammlungen.ulb.uni-bonn.de/periodical/pageview/5629901");
  assert.throws(() => scanTask(item, 6));
});

test("transcription: a Cairo (AUC) issue by its pages' numbers, a Munich book by its page from 1", () => {
  const a = scanTask({ id: "auc_p15795coll45_2194", title: "مجلة المصور", leaves: [[2166, 28]] }, 2);
  assert.equal(a.image, "https://digitalcollections.aucegypt.edu/iiif/2/p15795coll45:2168/full/1200,/0/default.jpg");
  assert.equal(a.viewer, "https://digitalcollections.aucegypt.edu/digital/collection/p15795coll45/id/2168");
  const b = scanTask({ id: "bsb10224108", title: "كتاب" }, 122);
  assert.equal(b.image, "https://api.digitale-sammlungen.de/iiif/image/v2/bsb10224108_00123/full/1200,/0/default.jpg");
  assert.equal(b.viewer, "https://www.digitale-sammlungen.de/en/view/bsb10224108?page=123");
});

test("an issue inside an archive.org upload: a folder stays in the address, a small scan is asked for whole", () => {
  const e = encodeURIComponent, t = scanTask({ id: "1885-0134~0820", ia: "1885-0134", sub: "جريدة القاهرة/العدد 0820", title: "جريدة القاهرة" }, 2);
  assert.equal(t.image, `https://archive.org/download/1885-0134/${e("جريدة القاهرة")}/${e("العدد 0820")}_jp2.zip/${e("العدد 0820")}_jp2%2F${e("العدد 0820")}_0002.jp2&ext=jpg&quality=60`);
  assert.equal(t.viewer, `https://archive.org/details/1885-0134/${e("جريدة القاهرة")}/${e("العدد 0820")}/page/n2/mode/1up`);
  assert.ok(scanTask({ id: "a~1", ia: "a", sub: "b", full: true, title: "ج" }, 0).image.endsWith("&quality=60&reduce=0"));
});

test("a manuscript added as one row a book keeps its library and shelf mark, so the page's instructions speak of handwriting", () => {
  const manuscript = { library: "مكتبة ولاية بافاريا في ميونخ", shelfmark: "BSB Cod.arab. 461", copied: "999 هـ (1591 م)", license: "Public Domain Mark 1.0" };
  const t = scanTask({ id: "bsb00110886", title: "خريدة العجائب", author: "ابن الوردي", year: "1591", manuscript }, 49);
  assert.deepEqual(t.book, { title: "خريدة العجائب", author: "ابن الوردي", year: "1591", manuscript });
  assert.equal("manuscript" in scanTask({ id: "bsb10249388", title: "كتاب" }, 1).book, false);
});
