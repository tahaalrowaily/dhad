import { test } from "node:test";
import assert from "node:assert/strict";
import { names, checkSource, sourcePoints, placeKey, pageWords, archiveRecord, type SourceTask, type Opened } from "../src/source.ts";
import { standingOf, type Reading } from "../src/settle.ts";
import { taskFiles, holder, under, totalOf } from "../src/taskfile.ts";

const L = ["قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل", "فتوضح فالمقراة لم يعف رسمها لما نسجتها من جنوب وشمأل", "ترى بعر الآرام في عرصاتها وقيعانها كأنه حب فلفل", "كأني غداة البين يوم تحملوا لدى سمرات الحي ناقف حنظل"];
const T: SourceTask = { id: "source/x/p0001", section: "source", of: "meter/x/p0001", what: "poem", title: "ديوان امرئ القيس", author: "امرؤ القيس", ours: { name: "نسخة", url: "https://github.com/OpenITI/x/blob/1/data/a" }, lines: L };
const html = (body: string) => `<html><script>var a="قفا"</script><body><p>${body}</p></body></html>`;
const WEB: Record<string, Opened> = {
  "https://a.org/p1": { ok: true, text: pageWords(html(L.join("<br>").replace("فلفل", "قرنفل") + "<div>تحقيق محمد أبو الفضل إبراهيم، دار المعارف، القاهرة ١٩٦٩</div>")) },
  "https://b.org/p": { ok: true, text: pageWords(html(L[0] + "&nbsp;" + L[1])) },
  "https://c.org/other": { ok: true, text: "كلام آخر لا صلة له بالقصيدة ولا بصاحبها" },
  "https://archive.org/details/diwan1": archiveRecord("diwan1", { metadata: { title: "ديوان امرئ القيس", creator: "امرؤ القيس", date: "1877", publisher: "بولاق", mediatype: "texts", imagecount: "210" } }),
  "https://archive.org/details/song": archiveRecord("song", { metadata: { title: "أغنية", mediatype: "audio" } }),
};
const open = async (u: string) => WEB[u] ?? { ok: false, why: "404" };
const looked = [{ where: "archive.org", for: "ديوان امرئ القيس" }];
const send = (o: any) => checkSource(T, { task: T.id, looked, ...o }, open) as Promise<any>;

test("a typed page that names its print backs the text, and what it says differently is kept", async () => {
  const r = await send({ found: [{ url: "https://a.org/p1", kind: "text", edition: { editor: "محمد أبو الفضل إبراهيم", press: "دار المعارف", year: "1969" }, says: "تحقيق محمد أبو الفضل إبراهيم، دار المعارف، القاهرة ١٩٦٩" }] });
  assert.equal(r.verdict, "ACCEPTED", r.reason);
  const f = r.output.found[0]; assert.equal(f.worth, "print"); assert.equal(f.edition.year, "1969"); assert.deepEqual([f.same, f.differs, f.absent], [3, 1, 0]);
  assert.deepEqual(f.lines, [{ n: 3, ours: "فلفل", theirs: "قرنفل" }]); assert.equal(sourcePoints(r.output, 12), 12);
});

test("a page that names no print is a copy: welcome, worth less", async () => {
  const r = await send({ found: [{ url: "https://b.org/p", kind: "text" }] });
  assert.equal(r.output.found[0].worth, "copy"); assert.equal(sourcePoints(r.output, 12), 4);
});

test("a photographed print is looked up in its library's record", async () => {
  const r = await send({ found: [{ url: "https://archive.org/details/diwan1", kind: "scan", page: 12 }] });
  assert.equal(r.verdict, "ACCEPTED", r.reason); assert.deepEqual([r.output.found[0].worth, r.output.found[0].key, r.output.found[0].edition.year], ["scan", "archive:diwan1", "1877"]);
});

test("what is refused, and why", async () => {
  const why = async (o: any) => (await send(o)).reason as string, t = (url: string, more = {}) => ({ found: [{ url, kind: "text", ...more }] });
  assert.match(await why({ found: [] }), /at least 5 searches/);
  assert.match(await why({ looked: [] }), /every place you searched/);
  assert.match(await why(t("https://c.org/other")), /found 0 of our 4 lines/);
  assert.match(await why(t("https://gone.org/x")), /could not open/);
  assert.match(await why(t("http://a.org/p1")), /full https address/); assert.match(await why(t("https://127.0.0.1/x")), /full https address/); assert.match(await why(t("https://localhost/x")), /full https address/);
  assert.match(await why(t("https://raw.githubusercontent.com/OpenITI/x/1/data/a")), /already hold/); assert.match(await why(t("https://dhadproject.org/poems/x")), /already hold/);
  assert.match(await why(t("https://a.org/p1", { edition: { press: "بولاق", year: 1877 }, says: "طبع في بولاق سنة 1877" })), /not on it as you wrote/);
  assert.match(await why(t("https://a.org/p1", { edition: { press: "بولاق" }, says: "دار المعارف، القاهرة" })), /neither the editor nor the press/);
  assert.match(await why(t("https://a.org/p1", { edition: { press: "دار المعارف", year: 1958 }, says: "دار المعارف، القاهرة" })), /1958 is not in/);
  assert.match(await why({ found: [{ url: "https://archive.org/details/song", kind: "scan", page: 1 }] }), /not a book/);
  assert.match(await why({ found: [{ url: "https://archive.org/details/diwan1", kind: "scan" }] }), /"page" is the number/);
  assert.match(await why({ found: [{ url: "https://b.org/p", kind: "text" }, { url: "https://www.b.org/p/?utm_source=x", kind: "text" }] }), /same address twice/);
});

test("nothing found is accepted after a real search", async () => {
  const r = await send({ looked: ["archive.org", "ar.wikisource.org", "نور", "archive.org", "المكتبة الشاملة"].map((where, i) => ({ where, for: "بحث " + i })) });
  assert.equal(r.verdict, "ACCEPTED"); assert.equal(r.output.none, true); assert.equal(sourcePoints(r.output, 12), 3);
});

test("two searches close a text: what each found is kept, and different finds are no dispute", () => {
  const s = (owner: string, family: string, keys: string[]): Reading => ({ owner, family, result: null, output: { found: keys.map((key) => ({ key, worth: "copy" })), none: !keys.length } });
  const one = standingOf("source", [s("a", "claude", ["a.org/1"])]); assert.equal(one.closed, false); assert.equal(one.waiting, 1);
  const two = standingOf("source", [s("a", "claude", ["a.org/1", "b.org"]), s("b", "gpt", ["b.org", "c.org"])]);
  assert.equal(two.closed, true); assert.deepEqual(two.open, []); assert.deepEqual(two.places.map((p) => [p.key, p.state]), [["a.org/1", "one"], ["b.org", "agreed"], ["c.org", "one"]]);
  assert.equal(standingOf("source", [s("a", "claude", []), s("b", "gpt", ["b.org"])]).closed, true);
  assert.equal(standingOf("source", [s("a", "claude", []), s("b", "gpt", [])]).closed, true);
});

test("task files: any task is found by its name, and a prefix by its blocks", () => {
  const all = Array.from({ length: 3000 }, (_, i) => ({ id: `source/${"abc"[i % 3]}/p${String(i).padStart(5, "0")}`, section: "source", price: 12, lines: ["نص ".repeat(30)] }));
  const { files, directory } = taskFiles([...all, { id: "names/q", section: "names", price: 3 }], 900001, 300_000);
  assert.equal(totalOf(directory, "source"), 3000); assert.equal(totalOf(directory, "names"), 1); assert.ok(files.length > 3);
  const dec = new TextDecoder(), at = (pack: number) => files.find((f) => f.pack === pack)!.bytes;
  const find = (id: string) => { const f = holder(directory.source, (x) => x.first, id); if (!f || id > f.last) return null; const B = JSON.parse(dec.decode(at(f.pack).subarray(f.at, f.at + f.len))), b = holder(B, (x: any) => x[0], id) as any; return dec.decode(at(f.pack).subarray(b[1], b[1] + b[2])).split("\n").filter(Boolean).map((l) => JSON.parse(l)).find((t) => t.id === id) ?? null; };
  for (const t of all.filter((_, i) => i % 97 === 0)) assert.deepEqual(find(t.id), t);
  assert.equal(find("source/b/p99999"), null); assert.equal(find("source/a"), null);
  for (const f of directory.source) assert.ok(at(f.pack).length < 320_000);
  let n = 0; for (const f of directory.source) { const B = JSON.parse(dec.decode(at(f.pack).subarray(f.at, f.at + f.len))); for (const b of under(B, "source/b/")) n += dec.decode(at(f.pack).subarray(b[1], b[1] + b[2])).split("\n").filter((l) => l && JSON.parse(l).id.startsWith("source/b/")).length; }
  assert.equal(n, 1000);
  assert.throws(() => taskFiles([all[0], all[0]], 1), /two tasks named/);
  assert.equal(placeKey("https://www.x.org/a/?utm_source=q&b=1"), "x.org/a?b=1");
});

test("a photographed print stands for a book by its title, not by its author alone; for a poem by its poet", () => {
  const book = { what: "book" as const, title: "استحقاق الإمامة", author: "الجاحظ" };
  assert.equal(names(book, "196367 - البيان والتبيين الجاحظ"), false); assert.equal(names(book, "رسالة في استحقاق الامامة للجاحظ"), true);
  assert.equal(names({ what: "book", title: "حاشية الرملي على أسنى المطالب", author: "الرملي" }, "أسنى المطالب وبهامشه حاشية الرملي"), true);
  assert.equal(names({ what: "book", title: "الأم", author: "الشافعي" }, "كتاب الأم"), true); assert.equal(names({ what: "book", title: "الأم", author: "الشافعي" }, "الرسالة للشافعي"), false);
  assert.equal(names({ what: "poem", title: "ديوان جرير، القصيدة 3", author: "جرير" }, "شرح ديوان جرير"), true); assert.equal(names({ what: "poem", title: "ديوان جرير، القصيدة 3", author: "جرير" }, "ديوان الفرزدق"), false);
});
