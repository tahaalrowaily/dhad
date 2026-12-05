// Chains of al-Bukhari marked by hand against the Taqrib (test/fixtures/bukhari-chains.json: the chain texts and the
// entries are copied from the data by script, never typed). Every one is accepted; each rule refuses a broken copy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkMarkup, markupFrom, narratorOf, proposeChain, findNarrators, generationOf, nameInEntry, kinFits, isUnnamed } from "../src/index.ts";

const fx = JSON.parse(readFileSync(new URL("./fixtures/bukhari-chains.json", import.meta.url), "utf8"));
const entries = new Map<string, string>(Object.entries(fx.entries));
const chain = (id: string) => fx.chains.find((c: any) => c.id === id);
const taskOf = (c: any) => ({ ...markupFrom("isnad", { id: "citation/x", section: "citation", text: c.text, found: [] }), id: `isnad/hadith/${c.id}` });
const check = (c: any, marks: any[]) => checkMarkup("isnad", taskOf(c), { task: `isnad/hadith/${c.id}`, marks: marks.map(({ span, ...m }) => m) }, entries) as any;
const withWho = (c: any, span: string, who: string, nth = 0) => {
  let k = -1;
  return c.marks.map((m: any) => (m.span === span && ++k === nth ? { ...m, who: `bio/taqrib/${who}` } : m));
};

test("chains: 30 hand-marked al-Bukhari chains are accepted", () => {
  assert.equal(fx.chains.length, 30);
  for (const c of fx.chains) assert.equal(check(c, c.marks).verdict, "ACCEPTED", `${c.id}: ${check(c, c.marks).reason}`);
});

test("chains: rule 4, a narrator with no code for the collection is refused", () => {
  assert.match(check(chain("bukhari/6"), withWho(chain("bukhari/6"), "يونس", "7899")).reason, /no code for this collection/);
});

test("chains: rule 5, «أبيه» must be the father the previous entry names", () => {
  assert.match(check(chain("bukhari/2"), withWho(chain("bukhari/2"), "أبيه", "4888")).reason, /must be the father/);
  // «حدثنا أبي»: سعيد بن يحيى بن سعيد → his father يحيى
  assert.ok(kinFits("father", entries.get("bio/taqrib/2415")!, entries.get("bio/taqrib/7554")!));
  assert.ok(!kinFits("father", entries.get("bio/taqrib/2415")!, entries.get("bio/taqrib/4561")!));
});

test("chains: rule 6, a man left unmarked is refused", () => {
  const c = chain("bukhari/7");
  assert.match(check(c, c.marks.filter((m: any) => m.span !== "عبيد الله بن عبد الله بن عتبة بن مسعود")).reason, /left unmarked/);
});

test("chains: rule 7, a named man labelled unnamed is refused", () => {
  const c = chain("bukhari/3");
  const marks = c.marks.map((m: any) => (m.span === "الليث" ? { label: "unnamed", start: m.start, end: m.end } : m));
  assert.match(check(c, marks).reason, /names a man/);
  assert.ok(isUnnamed("رجل من أهل المدينة") && isUnnamed("بعض أصحابه") && !isUnnamed("الليث"));
});

test("chains: rule 3, a student cannot be of an earlier generation than his teacher", () => {
  assert.match(check(chain("bukhari/43"), withWho(chain("bukhari/43"), "يحيى", "7636")).reason, /cannot have heard/);
});

test("chains: a hadith chain is marked whole; what follows the last chain is free", () => {
  const c = chain("bukhari/15"), cut = c.marks.findIndex((m: any, i: number) => i > 0 && m.label === "chain");
  assert.match(check(c, c.marks.slice(0, cut + 1)).reason, /opens another route/);
  assert.equal(check(chain("bukhari/1"), chain("bukhari/1").marks).verdict, "ACCEPTED"); // «على المنبر قال سمعت…» after it
});

test("chains: rule 2 reads the whole name part, a kunya, an accusative and one nisba spelled otherwise", () => {
  assert.ok(nameInEntry("أبو اليمان الحكم بن نافع", entries.get("bio/taqrib/1464")!));
  assert.ok(nameInEntry("أنسا", entries.get("bio/taqrib/0565")!));
  assert.ok(nameInEntry("أبا سفيان بن حرب", entries.get("bio/taqrib/2905")!));
  assert.ok(!nameInEntry("محمد بن المثنى", entries.get("bio/taqrib/5945")!));
  assert.equal(generationOf(entries.get("bio/taqrib/0565")!), null); // the entry states no generation
  assert.equal(generationOf(entries.get("bio/taqrib/6296")!), 4); // «من رءوس الطبقة الرابعة»
  assert.equal(generationOf(entries.get("bio/taqrib/2905")!), 1); // «صحابي»
});

test("baseline: the chain is cut into its men, «و» splits two men, «عبد الله» stays whole, and the hand link is a candidate", () => {
  const index = [...entries].map(([id, t]) => narratorOf(id, t));
  let found = 0, total = 0;
  for (const c of fx.chains) {
    const runs = proposeChain(c.text, index, "bukhari");
    for (const m of c.marks.filter((m: any) => m.label === "narrator")) {
      total++;
      const r = runs.find((r) => r.start === m.start && r.end === m.end);
      if (r && (r.kin || r.candidates.some((x) => x.who === m.who))) found++;
    }
  }
  assert.ok(found / total > 0.9, `${found} of ${total} hand links proposed`);
  const six = proposeChain(chain("bukhari/6").text, index, "bukhari").map((r) => r.text);
  assert.ok(six.includes("يونس") && six.includes("معمر") && six.includes("عبيد الله بن عبد الله"));
  assert.equal(findNarrators(index, "ابن عباس", { collection: "bukhari" })[0].id, "bio/taqrib/3409");
});

test("index: the death year takes its century from the generation the chain rules read", () => {
  assert.equal(narratorOf("bio/taqrib/6296", entries.get("bio/taqrib/6296")!).death, 125);
});
