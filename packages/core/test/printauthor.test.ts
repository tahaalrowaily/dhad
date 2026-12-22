import { test } from "node:test";
import assert from "node:assert/strict";
import { ahToCe, checkPrintAuthor, partsOf } from "../src/index.ts";

const t = { id: "author/x1", section: "author" as const, price: 3, author: "نعوم مغبغب", prints: [{ id: "x1", title: "كتاب", year: "1912" }], images: [], viewer: "" };
const good = { task: t.id, name: "نعوم مغبغب اللبناني", died_ce: 1919, translator: null, source: { url: "https://ar.wikipedia.org/wiki/x", quote: "نعوم مغبغب كاتب لبناني توفي سنة ١٩١٩" } };
const v = (x: object) => checkPrintAuthor(t, { ...good, ...x });

test("author: a death year stands with the words that give it", () => {
  const ok: any = v({});
  assert.equal(ok.verdict, "ACCEPTED"); assert.equal(ok.output.free, true);
  assert.equal((v({ died_ce: 1960, source: { ...good.source, quote: "نعوم مغبغب، ت 1960" } }) as any).output.free, false);
  assert.equal(v({ died_ce: 1920 }).verdict, "REJECTED"); // the quotation says another year
  assert.equal(v({ source: { url: "https://www.google.com/search?q=x", quote: good.source.quote } }).verdict, "REJECTED");
  assert.equal(v({ name: "جرجي زيدان" }).verdict, "REJECTED"); // another man
  assert.equal(v({ source: { ...good.source, quote: "كاتب لبناني توفي سنة ١٩١٩" } }).verdict, "REJECTED"); // names no one
  assert.equal(v({ died_ce: undefined }).verdict, "REJECTED");
});
test("author: Hijri years, and an honest «not found»", () => {
  assert.equal(ahToCe(1337), 1918);
  assert.equal(v({ died_ce: undefined, died_ah: 1337, source: { ...good.source, quote: "نعوم مغبغب المتوفى سنة ١٣٣٧ هـ" } }).verdict, "ACCEPTED");
  assert.equal(v({ died_ah: 1300, source: { ...good.source, quote: "نعوم مغبغب ١٣٠٠ - 1919" } }).verdict, "REJECTED");
  assert.equal(checkPrintAuthor(t, { task: t.id, unknown: true }).verdict, "REJECTED");
  assert.equal(checkPrintAuthor(t, { task: t.id, unknown: true, looked: ["https://viaf.org/1", "https://ar.wikipedia.org/w"] }).verdict, "ACCEPTED");
});
test("author: a translated print opens by its translator's years too", () => {
  const tr = (died_ce: number) => ({ name: "محمد عوض محمد", died_ce, source: { url: "https://ar.wikipedia.org/wiki/y", quote: `محمد عوض محمد جغرافي مصري توفي سنة ${died_ce}` } }), free = (translator: any) => (v({ translator }) as any).output;
  assert.equal(free(tr(1972)).free, false); assert.equal(free(tr(1972)).last, 1972); assert.equal(free(tr(1940)).free, true);
  assert.equal(free({ name: "محمد عوض محمد", unknown: true }).free, false); assert.equal(free({ unknown: true }).last, null);
  assert.match((v({ translator: undefined, ...{} }) as any).verdict, /ACCEPTED/); // said, and said to be nobody
  const { translator, ...bare } = good; assert.match((checkPrintAuthor(t, bare) as any).reason, /"translator": null/);
  assert.match((v({ translator: { name: "محمد عوض محمد", died_ce: 1972, source: good.source } }) as any).reason, /translator: the quoted words do not hold the year 1972/);
});
test("author: owners agree on the year and on whether the print may open", () => {
  const p = (o: object) => partsOf("author", {}, (v(o) as any).output);
  assert.deepEqual(p({}), ["died:1919", "free:yes"]);
  assert.deepEqual(partsOf("author", {}, { unknown: true }), ["unknown"]);
});
