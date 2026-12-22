// Ten tasks of every kind of work were done by AIs that knew nothing of the project (2026-12-22). Each test here is an
// answer that was right and refused, or wrong and taken.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sameReading, SETTLED, RECORD_KINDS, checkCitationSubmission, checkEvidenceSubmission, checkForm, checkLemmaSubmission, checkMarkup, checkMorphSubmission, checkPrintAuthor, checkRecords, checkSajSubmission, checkScanSubmission, checkTakhrij, checkTitlePage, fillOffsets, fitLine, isFunctionWord, otherWording, partsOf, poetBefore, proofProblem, sameLetters, settle, standingOf, statedBabs, tellFaults, titleImages, titlePageTask } from "../src/index.ts";

const ok = (v: any) => assert.equal(v.verdict, "ACCEPTED", v.reason), no = (v: any, re: RegExp) => { assert.equal(v.verdict, "REJECTED"); assert.match(v.reason, re); };
const record = (section: string, text: string, words: string, r: any, more: any = {}) => {
  const s = text.indexOf(words), t: any = { id: section + "/0400Muallif.Kitab.Test/00001", section, book: { title: "كتاب" }, text, places: [{ n: 1, at: [s, s + words.length], words }], ...more };
  return checkRecords(t, { task: t.id, records: [{ n: 1, ...r }] });
};

test("every fault is told in one answer, the first eight in full", () => {
  assert.equal(tellFaults(["a"]), "a");
  assert.match(tellFaults(["a", "b"]), /^2 faults, mend them all: \(1\) a; \(2\) b$/);
  assert.match(tellFaults(Array.from({ length: 11 }, (_, i) => "x" + i)), /\(8\) x7; and 3 more$/);
});

test("records: one word is enough where one word is the answer", () => {
  ok(record("lahn", "ولا تقل النبق بفتحها، وهو النبق بكسرها.", "ولا تقل", { right: "النبق", wrong: "النبق", why: "بكسرها" }));
  ok(record("fiqh", "وقال مالك: لا تجوز الدباغة في هذا.", "وقال مالك", { who: "مالك", holds: "لا تجوز", matter: "الدباغة" }));
  ok(record("recited", "ومر جميل بالرجل وقد صلب فقال: ألا ليت شعري هل أبيتن ليلة", "فقال", { poet: "جميل", when: "وقد صلب", opens: "ألا ليت شعري هل أبيتن ليلة" }));
});

test("records: a name the passage lacks is copied from its heading", () => {
  const text = "ولد بدمشق وأخذ الفقه عن أبي حنيفة وبرع فيه.", head = "حماد بن دليل المدائني";
  ok(record("teacher", text, "أخذ الفقه عن", { teachers: ["أبي حنيفة"], studied: "الفقه", pupil: "حماد بن دليل" }, { head }));
  no(record("teacher", text, "أخذ الفقه عن", { teachers: ["أبي حنيفة"], pupil: "سفيان الثوري" }, { head }), /pupil/);
  no(record("teacher", text, "أخذ الفقه عن", { teachers: ["حماد بن دليل"] }, { head }), /teachers/); // only the fields that name the man of the entry
});

test("records: fields the book may leave out", () => {
  for (const [k, f] of [["saying", "who"], ["tajwid", "letters"], ["voice", "of"], ["town", "where"], ["qiraa", "readers"], ["waqf", "by"], ["recited", "poet"]]) { assert.ok(RECORD_KINDS[k].fields[f], k + "." + f); assert.ok(!RECORD_KINDS[k].fields[f].need, k + "." + f); }
  ok(record("voice", "الصراخ: صوت رفيع عند الفزع.", "صوت رفيع", { sound: "الصراخ" }));
  ok(record("taadi", "تعب يتعب تعبا، ويتعدى بالهمزة فيقال أتعبته.", "يتعدى بالهمزة", { verb: "تعب", how: "بالهمزة أو التضعيف" }));
});

test("marks: a text with nothing to mark, a verse printed as prose, two more purposes", () => {
  const st: any = { id: "structure/b/part001", section: "structure", text: "ثم رجع إلى داره وقال قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل ومضى" };
  ok(checkMarkup("structure", st, { task: st.id, marks: [], none: true }));
  const s = st.text.indexOf("قفا"), end = st.text.indexOf(" ومضى");
  no(checkMarkup("structure", st, { task: st.id, marks: [{ label: "verse", start: s, end }] }), /ajuz/);
  ok(checkMarkup("structure", st, { task: st.id, marks: [{ label: "verse", start: s, end, ajuz: "بسقط اللوى بين الدخول فحومل" }] }));
  for (const label of ["تعليم", "قصص"]) ok(checkMarkup("purpose", { id: "p", text: "قال محمد هو ابن مالك" } as any, { task: "p", labels: [label] }));
});

test("places: the exact spelling first, a word without the particle written on to it, runs one after another", () => {
  const text = "سلم علي على وجهه وبالشام أقام";
  const at = (w: string) => { const m = fillOffsets({ marks: [{ text: w }] }, text).marks[0]; return text.slice(m.start, m.end); };
  assert.equal(fillOffsets({ marks: [{ text: "على" }] }, text).marks[0].start, text.indexOf("على وجهه"));
  assert.equal(at("الشام"), "الشام");
  const saj = "قال له كتاب وجاء له كتاب وسار", r = fillOffsets({ runs: [{ clauses: [{ text: "له كتاب" }, { text: "له كتاب" }] }] }, saj).runs[0].clauses;
  assert.ok(r[1].start > r[0].start);
});

test("rhymed prose one reader passed over is no dispute, and does not keep the part waiting", () => {
  const r = (owner: string, family: string, clauses: [number, number][][]) => ({ owner, family, result: {}, output: { runs: clauses.map((c) => ({ clauses: c, letter: "ن" })) } }), st = standingOf("saj", [r("x", "claude", [[[0, 20], [21, 40]]]), r("y", "gpt", [[[0, 20], [21, 40]], [[60, 80], [81, 99]]])]);
  assert.equal(st.places.filter((p) => p.state === "agreed").length, 2); assert.equal(st.places.filter((p) => p.state === "one").length, 2); assert.ok(st.closed); assert.equal(st.open.length, 0);
});

test("one meaning out of two dictionaries is agreement; two meanings of one root are not", () => {
  const g = (owner: string, family: string, L: [string, string, string][]) => ({ owner, family, result: { glosses: L.map(([root, entry, explain], i) => ({ n: 1, half: "sadr", i, root, entry, explain })) }, output: { glosses: L.map(([root, entry], i) => ({ key: `1:sadr:${i}`, root, entry })) } });
  const st = standingOf("gloss", [
    g("x", "claude", [["هدأ", "lisan/1", "الهدأة والهدوء: السكون عن الحركات"], ["طفي", "sihah/2", "وطفا الشيء فوق الماء علا ولم يرسب"], ["خرج", "sihah/3", "والخرج والخراج: الإتاوة"]]),
    g("y", "gpt", [["هدأ", "sihah/1", "هدأ هدءا وهدوءا: سكن"], ["طفو", "misbah/2", "طفا الشيء فوق الماء إذا علا ولم يرسب"], ["خرج", "mukhtar/3", "والخراج: غلة العبد والأمة"]])]);
  assert.deepEqual(st.places.map((p) => p.state), ["agreed", "agreed", "open"]);
});

test("chains: a man with a و written on to him is met inside his chain, not at a namesake after it", () => {
  const text = "حدثنا زيد وزائدة عن عمرو. ثم إن زائدة خرج.", got = fillOffsets({ task: "x", marks: [{ label: "chain", text: "حدثنا زيد وزائدة عن عمرو" }, { label: "narrator", text: "زيد" }, { label: "narrator", text: "زائدة" }] }, text);
  assert.equal(text.slice(got.marks[2].start, got.marks[2].end), "زائدة"); assert.ok(got.marks[2].start < got.marks[0].end);
});

test("evidence: a diwan line one reader found and the program matched is no dispute", () => {
  const r = (owner: string, family: string, refs: string[]) => ({ owner, family, result: {}, output: { verses: [{ start: 0, end: 20, meter: "طويل", poet: "زهير", refs }] } }), st = standingOf("evidence", [r("x", "claude", []), r("y", "gpt", ["poem/a/p1#3"])]);
  assert.equal(st.open.length, 0); assert.ok(st.closed); assert.equal(st.places.find((p) => p.key.startsWith("ref:"))!.state, "one");
});

test("modern terms: «I found nothing» is no word against another's proven find", () => {
  const r = (owner: string, family: string, f: any) => ({ owner, family, result: {}, output: { f } }), none = (o: string, fam: string) => r(o, fam, { none: true }), found = r("y", "gpt", { arabic: ["تشتت الأمواج"], url: "https://a.edu/x", quote: "تشتت الأمواج في الماء العميق" });
  const st = standingOf("modern", [none("x", "claude"), found]); assert.equal(st.open.length, 0); assert.ok(!st.closed); // another is asked, not a judge
  assert.ok(standingOf("modern", [none("x", "claude"), none("z", "gpt")]).closed);
  assert.equal(standingOf("colophon", [none("x", "claude"), r("y", "gpt", { words: "تم الكتاب" })]).open.includes("none"), true);
});

test("a title page: the same field with a rank, a quarter or other capitals is the same; a commentary is another book", () => {
  const L = (o: Record<string, string>) => ({ links: Object.entries(o).map(([field, text]) => ({ field, quote: { text } })) }), r = (owner: string, family: string, o: Record<string, string>) => ({ owner, family, result: {}, output: L(o) });
  const st = (a: Record<string, string>, b: Record<string, string>) => Object.fromEntries(settle("titlepage", [r("x", "claude", a), r("y", "gpt", b)]).map((p) => [p.key, p.state]));
  assert.deepEqual(st({ title: "مبادئ الحساب", author: "محمد قاسم و حسين حسني", place: "مجريط", year: "١٨٨٦", publisher: "E. J. BRILL" }, { title: "مبادئ الحساب الجزء الأول", author: "محمد قاسم وحسين حسني", place: "مدينة مجريط", year: "١٨٨٦ المسيحية", publisher: "E. J. Brill" }), { title: "agreed", author: "agreed", place: "agreed", year: "agreed", publisher: "agreed" });
  assert.equal(st({ place: "مصر" }, { place: "الفجالة بمصر" }).place, "agreed"); assert.equal(st({ title: "ديوان المتنبي" }, { title: "شرح ديوان المتنبي" }).title, "open"); assert.equal(st({ year: "١٨٨٦" }, { year: "١٨٨٧" }).year, "open");
});

test("«عَلَىَّ» in a print without dots is «عَلَيَّ», and «هُدًى» keeps its alif", () => { assert.equal(sameReading("عَلَىَّ"), sameReading("عَلَيَّ")); assert.notEqual(sameReading("هُدًى"), sameReading("هُدًي")); });

test("one metaphor ended at different words is one figure; two kinds of figure are two answers", () => {
  const r = (owner: string, family: string, label: string, start: number, end: number) => ({ owner, family, result: {}, output: { marks: [{ label, start, end }] } });
  assert.deepEqual(standingOf("rhetoric", [r("x", "claude", "metaphor", 10, 24), r("y", "gpt", "metaphor", 18, 40)]).places.map((p) => p.state), ["agreed"]);
  assert.equal(standingOf("rhetoric", [r("x", "claude", "metaphor", 10, 24), r("y", "gpt", "metaphor", 25, 40)]).open.length, 2);
});

test("chains: one chain begun a word earlier is the same chain, and so are its men", () => {
  const r = (owner: string, family: string, marks: any[]) => ({ owner, family, result: {}, output: { marks } });
  const st = standingOf("isnad", [r("x", "claude", [{ label: "chain", start: 101, end: 160 }, { label: "narrator", start: 101, end: 105 }, { label: "narrator", start: 120, end: 130, who: "bio/taqrib/1" }]),
    r("y", "gpt", [{ label: "chain", start: 100, end: 160 }, { label: "narrator", start: 100, end: 105, who: "bio/taqrib/9" }, { label: "narrator", start: 120, end: 130, who: "bio/taqrib/2" }])]);
  assert.deepEqual(st.places.map((p) => p.state), ["agreed", "agreed", "open"]); // two entries for one man are still two answers
});

test("a name is one name wherever each reader marked it first", () => {
  const text = "دخل دمشق وخرج خالد بن يزيد من دمشق ثم قيل لخالد بن يزيد أقم بها يوم حنين وللبيهقي فيه خبر عن أبي بكر، قال البيهقي", mark = (label: string, w: string, nth = 0) => { let i = -1; for (let k = 0; k <= nth; k++) i = text.indexOf(w, i + 1); return { label, start: i, end: i + w.length }; };
  const read = (marks: any[]) => { const v = checkMarkup("names", { id: "names/b/part001", section: "names", text } as any, { task: "names/b/part001", marks }); ok(v); return v.output; };
  const a = read([mark("place", "دمشق"), mark("person", "خالد بن يزيد"), mark("place", "حنين"), mark("person", "وللبيهقي")]), b = read([mark("place", "دمشق", 1), mark("person", "لخالد بن يزيد"), mark("day", "حنين"), mark("person", "البيهقي")]);
  const P = settle("names", [{ owner: "x", family: "claude", result: {}, output: a }, { owner: "y", family: "gpt", result: {}, output: b }]);
  assert.equal(P.length, 4); assert.equal(P.filter((p) => p.state === "agreed").length, 3); assert.deepEqual(P.filter((p) => p.state === "open").map((p) => [...p.answers].sort()), [["day", "place"]]);
});

test("one figure under two names is one place with two answers", () => {
  const r = (owner: string, family: string, marks: any[]) => ({ owner, family, result: {}, output: { marks } }), P = settle("rhetoric", [r("x", "claude", [{ label: "metaphor", start: 40, end: 50 }, { label: "simile", start: 90, end: 110 }]), r("y", "gpt", [{ label: "simile", start: 38, end: 52 }, { label: "simile", start: 92, end: 110 }])]);
  assert.equal(P.length, 2); assert.deepEqual(P.filter((p) => p.state === "open").map((p) => [...p.answers].sort()), [["metaphor", "simile"]]); assert.equal(P.filter((p) => p.state === "agreed").length, 1);
});

test("a verse a dictionary quotes in another narration is still the diwan's line", () => {
  assert.ok(otherWording("ترجيها وقد وقعت بقر\nكما ترجوا أصاغرها عتيب", "تُرجّيها وَقَد صابَت بِقَرٍّ … كَما تَرجو أَصاغِرَها عَتيبُ"));
  assert.ok(otherWording("ما من جفانا إذا حاجاتنا حضرت\nكمن له عندنا التكريم واللطف", "ما من جفانا إذا حاجاتنا نزلت … كمن لنا عنده التكريم واللطف"));
  assert.ok(!otherWording("ألا ليت شعري هل أبيتن ليلة\nبواد وحولي إذخر وجليل", "ألا ليت شعري هل أبيتن ليلة … بجنب الغضا أزجي القلاص النواجيا"));
});

test("chains: each man is looked for inside the chain given before him", () => {
  const text = "حدثنا مالك عن نافع قال كذا ثم حدثنا الليث عن نافع قال كذا", marks = [["chain", "حدثنا مالك عن نافع"], ["narrator", "مالك"], ["narrator", "نافع"], ["chain", "حدثنا الليث عن نافع"], ["narrator", "الليث"], ["narrator", "نافع"]].map(([label, text]) => ({ label, text }));
  const m = fillOffsets({ marks }, text).marks; assert.ok(m[2].start < m[3].start && m[5].start > m[3].start && m[5].end <= m[3].end);
  ok(checkMarkup("isnad", { id: "isnad/b/part001", section: "isnad", text } as any, { task: "isnad/b/part001", marks: m }));
});

test("rhymed prose: the same word twice is no rhyme", () => {
  const text = "فلان خير الناس وفلان شر الناس وهو كريم النفس عظيم البأس", at = (w: string) => ({ start: text.indexOf(w), end: text.indexOf(w) + w.length });
  no(checkSajSubmission({ id: "s", section: "saj", text }, { task: "s", runs: [{ clauses: [at("فلان خير الناس"), at("وفلان شر الناس")] }] }), /one and the same word/);
  ok(checkSajSubmission({ id: "s", section: "saj", text }, { task: "s", runs: [] }));
});

test("roots of words: joined words of time, a cut word, a spoiled word", () => {
  for (const w of ["عندما", "بينما", "ربما", "هذان", "هاتان", "بلا"]) assert.ok(isFunctionWord(w), w);
  for (const w of ["أيام", "أولا"]) assert.ok(!isFunctionWord(w), w);
  const roots = new Set(["عنق", "كتب"]), t = { id: "l", words: ["أع", "ناق", "كتب", "صصض"] }, is = (r: string) => roots.has(r);
  const tags = (a: any, b: any, d: any = { kind: "unclear", why: "كلمة لا تُقرأ" }) => ({ task: "l", words: [{ w: "أع", ...a }, { w: "ناق", ...b }, { w: "كتب", kind: "verb", root: "كتب" }, { w: "صصض", ...d }] }) as any;
  const n = { kind: "noun", root: "عنق" };
  ok(checkLemmaSubmission(t, tags({ ...n, part: true }, { ...n, part: true }), is));
  no(checkLemmaSubmission(t, tags({ ...n, part: true }, n), is), /mark both/);
  no(checkLemmaSubmission(t, tags({ ...n, part: true }, { ...n, part: true }, { kind: "unclear" }), is), /needs "why"/);
});

test("word engine: a class named by its like, and nobody told what others found", () => {
  assert.deepEqual(statedBabs("قربت الأمر مثل قرب يقرب"), ["كرم"]);
  assert.ok(SETTLED.has("morph"));
  const t = { id: "m", root: "بور", text: "البور الأرض التي لم تزرع وبائر مثله وأباره الله أهلكه" };
  ok(checkMorphSubmission(t, { task: "m", forms: [{ form: "I", slot: "active", word: "وبائر" }, { form: "IV", slot: "past", word: "وأباره" }] } as any));
});

test("verses: a madda on a wasl and two words run together are the print's slips", () => {
  assert.ok(sameLetters("لآزدان قلبي", "لَٱزْدَانَ قَلْبِي")); assert.ok(sameLetters("رمت نبالناكما رمينا", "رَمَتْ نِبَالُنَا كَمَا رَمَيْنَا"));
  assert.ok(!sameLetters("آدم", "ادم") && !sameLetters("قال آمن", "قال من") && !sameLetters("رمت نبالنا", "رمت نبال لنا"));
  assert.ok("m" in fitLine("قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ", "tawil"));
  assert.match((fitLine("قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ", "kamil") as any).fault, /does not fit/);
});

test("evidence: the poet named before the verb that brings the verse", () => {
  for (const [t, p] of [["وبيت ابن أحمر: وما ألواح درة", "ابن أحمر"], ["وجعله أبو ذؤيب للنخل، فقال: وما ألواح درة", "أبو ذؤيب"], ["وقال أبو ذؤيب يصف الكلاب: وما ألواح درة", "أبو ذؤيب"]]) assert.ok(poetBefore(t, p, t.indexOf("وما ألواح")), t);
  assert.equal(poetBefore("ذكره الجوهري في الصحاح وما ألواح درة", "الجوهري", 24), null);
  const text = "المد: قال زيد: كلام أول وقال عمرو: كلام ثان", at = (w: string) => ({ start: text.indexOf(w), end: text.indexOf(w) + w.length, sadr: w, meter: "wafir" });
  no(checkEvidenceSubmission({ id: "e", section: "evidence", entry: "x", text, found: [] } as any, { task: "e", verses: [at("كلام أول"), at("كلام ثان")] }, new Map()), /^2 faults.*verse 1.*verse 2/s);
});

test("citation: a quotation that runs on into the next verse names both", () => {
  const refs = new Map([["quran/112:1", "قل هو الله أحد"], ["quran/112:2", "الله الصمد"], ["quran/112:3", "لم يلد ولم يولد"]]), book = "ثم قرأ قل هو الله أحد الله الصمد وسكت";
  const claim = (r: string[]) => checkCitationSubmission("c", book, { task: "c", claims: [{ start: book.indexOf("قل هو"), end: book.indexOf(" وسكت"), kind: "quran", refs: r }] }, refs);
  ok(claim(["quran/112:1", "quran/112:2"])); no(claim(["quran/112:1", "quran/112:3"]), /./);
});

test("hadith: a name in the accusative, and one man named two ways", () => {
  const T: any = { id: "takhrij/a", section: "takhrij", unit: { id: "a", isnad: "حدثنا مالك عن نافع أن سعدا", matn: "قال النبي" }, candidates: [{ id: "b", isnad: "حدثنا الليث عن نافع أن سعد", matn: "قال النبي", share: 0.9 }, { id: "c", isnad: "حدثنا الليث عن ثابت عن الخدري", matn: "قال النبي", share: 0.9 }] };
  const sub = (two: any) => ({ task: T.id, links: [{ id: "b", same: true, ours: "سعدا", theirs: "سعد" }, { id: "c", same: true, ours: "سعدا", theirs: "الخدري", ...two }] });
  no(checkTakhrij(T, sub({})), /^c: .*two_names/);
  const two: any = checkTakhrij(T, sub({ two_names: true })); ok(two); assert.deepEqual(two.output.links.map((l: any) => !!l.two_names), [false, true]);
});

test("the title page: none among the images, a press in Latin letters, a print of 1929, twenty images", async () => {
  const t = titlePageTask({ id: "AAlexandrina-1", title: "كتاب", pages: 300 } as any), sub = (x: any) => checkTitlePage(t, { task: t.id, ...x });
  ok(sub({ absent: true })); no(sub({ absent: true, title: "كتاب" }), /goes alone/); assert.deepEqual(partsOf("titlepage", {}, (sub({ absent: true }) as any).output), ["absent"]);
  ok(sub({ page: 8, title: "كتاب الحيل", publisher: "E. J. Brill", place: "Lugduni Batavorum", year: "١٣٤٨ هـ - ١٩٢٩ م" })); no(sub({ page: 8, title: "Kitab al-hiyal" }), /Arabic letters/);
  const L = titleImages(t.images); assert.equal(L.length, 20); assert.equal(L[19], "https://archive.org/download/AAlexandrina-1/page/n19_w1200.jpg"); assert.equal(titleImages(t.images.slice(0, 3)).length, 3);
});

test("pictures and today's words: «تم» alone, two words told apart by vowels, a page of half a verse, a proof in PDF", async () => {
  const c: any = { id: "colophon/x/00001", section: "colophon", book: { title: "ك" }, images: ["a"] };
  ok(checkForm(c, { task: c.id, page: 1, words: "تم" }));
  const a: any = { id: "amiya/x/00001", section: "amiya", book: { title: "ك" } }, w = (fusha: string[]) => checkForm(a, { task: a.id, from: "عربي", root: "قسم", fusha, why: "كلمة عربية بقيت على لفظها" });
  ok(w(["قِسْم", "قَسَم"])); no(w(["قسم", "قِسْم"]), /twice/);
  const s: any = { id: "scan/x/n0001", image: "u" }; ok(checkScanSubmission(s, { task: s.id, verses: [{ sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "" }] } as any));
  const out: any = { f: { arabic: ["التحبب"], url: "https://uni.example/thesis.pdf", quote: "دراسة التحبب في الرواسب" } };
  assert.equal(await proofProblem("modern", out, async () => ({ ok: false, file: true, why: "it is a file" })), null); assert.equal(out.unread, true);
  assert.match((await proofProblem("modern", { f: out.f }, async () => ({ ok: false, why: "answer 404" })))!, /could not be read/);
});

test("two who worked alone: a piece begun a word away is one piece, a clause is known by its end, a word list is proved", () => {
  const S = (types: [string, string][]) => ({ segments: types.map(([type, text]) => ({ type, text })) }), r = (owner: string, family: string, result: any, output: any = {}) => ({ owner, family, result, output });
  const a = r("x", "claude", S([["headword", "آرها يئيرها"], ["sense", "جامعها في داره"]])), b = r("y", "gpt", S([["headword", "آرها"], ["form", "يئيرها"], ["sense", "جامعها في داره"]]));
  const P = settle("dictionary", [a, b]); assert.deepEqual(P.filter((p) => p.state === "agreed").map((p) => p.key).sort(), ["headword@0-2", "sense@2-5"]); assert.deepEqual(P.filter((p) => p.state === "open").map((p) => p.key), ["form@1-2"]);
  const far = r("y", "gpt", S([["text", "آرها"], ["sense", "يئيرها جامعها في داره"]])); assert.equal(settle("dictionary", [a, far]).find((p) => p.key === "sense@2-5")!.state, "agreed"); assert.equal(settle("dictionary", [a, far]).find((p) => p.key === "headword@0-2")!.state, "open");
  const run = (c: [number, number][]) => ({ runs: [{ clauses: c, letter: "ب" }] });
  assert.ok(settle("saj", [r("x", "claude", {}, run([[0, 20], [21, 40]])), r("y", "gpt", {}, run([[8, 20], [21, 40]]))]).every((p) => p.state === "agreed"));
  assert.ok(settle("spell", [r("x", "claude", { entries: ["كتاب/ADP"] }), r("y", "gpt", { entries: ["كتاب", "الكتاب"] })]).every((p) => p.state === "agreed"));
});

test("a print's author may have died before Christ", () => {
  const t: any = { id: "author/x", section: "author", author: "أرسطو", prints: [] };
  const v: any = checkPrintAuthor(t, { task: t.id, name: "أرسطوطاليس", died_ce: -322, translator: { unknown: true }, source: { url: "https://ar.example.org/a", quote: "توفي أرسطوطاليس سنة 322 قبل الميلاد" } });
  ok(v);
});
