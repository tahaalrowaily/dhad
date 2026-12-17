import { test } from "node:test";
import assert from "node:assert/strict";
import { scanHemistich, matchLine, findMeters, feetArabic, checkMeterSubmission, rawiy, type MeterTask } from "../src/index.ts";

// Three well-known lines, fully vowelled. Each scan below was worked out by hand first.
const MUTANABBI = { sadr: "ٱلْخَيْلُ وَٱللَّيْلُ وَٱلْبَيْدَاءُ تَعْرِفُنِي", ajuz: "وَٱلسَّيْفُ وَٱلرُّمْحُ وَٱلْقِرْطَاسُ وَٱلْقَلَمُ" };
const IMRU = { sadr: "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" };
const SHAWQI = { sadr: "وَمَا نَيْلُ ٱلْمَطَالِبِ بِٱلتَّمَنِّي", ajuz: "وَلَٰكِنْ تُؤْخَذُ ٱلدُّنْيَا غِلَابَا" };

test("al-Mutanabbi scans as al-basit", () => {
  const s = scanHemistich(MUTANABBI.sadr), a = scanHemistich(MUTANABBI.ajuz);
  assert.deepEqual(s.errors, []);
  assert.equal(s.units, "10101101011010101101110");
  assert.equal(a.units, "10101101011010101101110");
  const m = matchLine(s.units, a.units, "basit");
  assert.ok(m);
  assert.equal(feetArabic(m.sadrFeet), "مستفعلن فاعلن مستفعلن فعِلن");
});

test("a bare alif in the article reads like a wasla", () => {
  const s = scanHemistich("الْخَيْلُ وَاللَّيْلُ وَالْبَيْدَاءُ تَعْرِفُنِي");
  assert.deepEqual(s.errors, []);
  assert.equal(s.units, "10101101011010101101110");
});

test("Imru' al-Qais scans as al-tawil, with qabd in the ajuz", () => {
  const s = scanHemistich(IMRU.sadr), a = scanHemistich(IMRU.ajuz);
  assert.equal(s.units, "11010110101011010110110");
  assert.equal(a.units, "1101011010101101110110");
  const m = matchLine(s.units, a.units, "tawil");
  assert.ok(m);
  assert.equal(feetArabic(m.ajuzFeet), "فعولن مفاعيلن فعولُ مفاعلن");
});

test("Shawqi scans as al-wafir", () => {
  const s = scanHemistich(SHAWQI.sadr), a = scanHemistich(SHAWQI.ajuz);
  assert.equal(s.units, "1101010110111011010");
  assert.equal(a.units, "1101010110101011010");
  assert.ok(matchLine(s.units, a.units, "wafir"));
  assert.equal(matchLine(s.units, a.units, "tawil"), null);
});

test("al-khafif takes tash'ith (فالاتن) in its last foot: Ibn al-Rumi", () => {
  const s = scanHemistich("أَوْ فَرَغْمًا لَهُۥ هُنَاكَ وَدَغْمًا"), a = scanHemistich("أَلْحَمَ اللَّٰهُ أَنْفَهُ الْبَوْغَاءَ");
  assert.deepEqual([s.errors, a.errors], [[], []]);
  assert.equal(a.units, "1011010110110101010");
  const m = matchLine(s.units, a.units, "khafif");
  assert.ok(m);
  assert.equal(feetArabic(m.ajuzFeet), "فاعلاتن متفعلن فالاتن");
  assert.equal(matchLine(s.units, a.units, "madid"), null);
});

test("findMeters names the right meter", () => {
  const s = scanHemistich(IMRU.sadr).units, a = scanHemistich(IMRU.ajuz).units;
  assert.deepEqual(findMeters(s, a).map((m) => m.meter), ["tawil"]);
});

test("an unmarked consonant is an error, not a guess", () => {
  const r = scanHemistich("قفا نَبْكِ");
  assert.ok(r.errors.length > 0);
});

test("rhyme letter skips a final long vowel", () => {
  assert.equal(rawiy(SHAWQI.ajuz), "ب");
  assert.equal(rawiy(MUTANABBI.ajuz), "م");
});

const task: MeterTask = {
  id: "meter/example-02", section: "meter", poem: { poet: "امرؤ القيس" },
  source: { repo: "example/poetry", commit: "0000000", path: "imru.txt" },
  lines: [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }],
};

test("a correct submission is accepted with its feet", () => {
  const v = checkMeterSubmission(task, { task: task.id, meter: "tawil", lines: [{ n: 1, ...IMRU }] });
  assert.equal(v.verdict, "ACCEPTED", v.reason);
});

test("the wrong meter is rejected", () => {
  const v = checkMeterSubmission(task, { task: task.id, meter: "kamil", lines: [{ n: 1, ...IMRU }] });
  assert.equal(v.verdict, "REJECTED");
  assert.match(v.reason ?? "", /does not fit/);
});

test("changing a letter to force a fit is rejected", () => {
  const forced = { n: 1, sadr: IMRU.sadr.replace("حَبِيبٍ", "حَبِيبَةٍ"), ajuz: IMRU.ajuz };
  const v = checkMeterSubmission(task, { task: task.id, meter: "tawil", lines: [forced] });
  assert.equal(v.verdict, "REJECTED");
  assert.match(v.reason ?? "", /letters/);
});

test("an honest unscannable answer is accepted when it gives a reason", () => {
  const v = checkMeterSubmission(task, { task: task.id, lines: [{ n: 1, unscannable: true, reason: "the second half seems damaged in this edition" }] });
  assert.equal(v.verdict, "ACCEPTED");
  const w = checkMeterSubmission(task, { task: task.id, lines: [{ n: 1, unscannable: true }] });
  assert.equal(w.verdict, "REJECTED");
});

test("مخلع البسيط and الكامل الأحذّ are recognised", () => {
  const mukhalla = "1010110" + "10110" + "11010";
  assert.equal(matchLine(mukhalla, mukhalla, "basit")?.form, "mukhalla");
  const ahadh = "1110110" + "1110110" + "1110";
  assert.equal(matchLine(ahadh, ahadh, "kamil")?.form, "ahadh");
});

test("a small waw after a pronoun ha marks صلة, and keeps the letters unchanged", () => {
  assert.equal(scanHemistich("أُجَرِّبُهُۥ لَكَ فِي ذَا ٱلْفَتَى").units, "1101110111010110");
  assert.equal(scanHemistich("أُجَرِّبُهُ لَكَ فِي ذَا ٱلْفَتَى").units, "110111111010110");
});

test("checker report 2/3: the article after لِ drops its alif and its lam assimilates into a sun letter", () => {
  // al-Mutanabbi, diwan poem 2 line 17 and poem 61 line 2 (JK007610).
  assert.equal(scanHemistich("لِلشَّاكِرِينَ عَلَى الْإِلَٰهِ ثَنَاءُ").units, "10101101110110111010");
  assert.equal(scanHemistich("لِلْشَّاكِرِينَ عَلَى الْإِلَٰهِ ثَنَاءُ").units, "10101101110110111010");
  assert.equal(scanHemistich("يَزِيدُ فِي السَّبْكِ لِلدِّينَارِ دِينَارَا").units, "1101101011010101101010");
  assert.equal(scanHemistich("وَلِلدَّارِ").units, scanHemistich("وَلِدْدَارِ").units);
  assert.deepEqual(scanHemistich("لِلشَّاكِرِينَ عَلَى الْإِلَٰهِ ثَنَاءُ").errors, []);
  // a moon letter keeps its lam: unmarked is still refused, a sukun counts it
  assert.ok(scanHemistich("لِلقَوْلِ").errors.length > 0);
  assert.equal(scanHemistich("لِلْقَوْلِ").units, "101010");
  // لِلَّهِ: the second lam carries its own shadda and vowel, unchanged
  assert.deepEqual(scanHemistich("لِلَّٰهِ").errors, []);
});

test("meter 0.6.0: مجزوء الكامل المرفّل (al-Nabulsi), and a final ة rhymes with ه (Abu al-Aswad)", () => {
  const sadr = scanHemistich("وَإِذَا حَصَلْتَ عَلَى ٱلَّذِي").units, ajuz = scanHemistich("تَحْوِي فَيَوْمُكَ فَوْقَ أَمْسِكْ").units;
  assert.deepEqual(matchLine(sadr, ajuz, "kamil")?.ajuzFeet, ["mutfailun", "mutafailatun"]);
  assert.equal(matchLine(sadr, ajuz + "10", "kamil"), null);
  assert.equal(rawiy("فشديد عادة منتزعة"), rawiy("وشريف بخله قد وضعه"));
});

test("meter 0.7.0: a vowelled final ة rhymes with ت, and the plural و (…بُوا) is not the rhyme letter (Abu Talib, reports 5 and 6)", () => {
  const ta: MeterTask = {
    id: "meter/abutalib-p0014", section: "meter", poem: { poet: "أبو طالب" },
    source: { repo: "example/poetry", commit: "0000000", path: "abutalib.txt" },
    lines: [
      { n: 1, sadr: "أسبلت عبرة على الوجنات", ajuz: "قد مرتها عظيمة الحسرات" },
      { n: 5, sadr: "من بني هاشم وعبد مناف", ajuz: "وقصي أرباب أهل الحياة" },
    ],
  };
  const v = checkMeterSubmission(ta, { task: ta.id, meter: "khafif", lines: [
    { n: 1, sadr: "أَسْبَلَتْ عَبْرَةً عَلَى الْوَجَنَاتِ", ajuz: "قَدْ مَرَتْهَا عَظِيمَةُ الْحَسَرَاتِ" },
    { n: 5, sadr: "مِنْ بَنِي هَاشِمٍ وَعَبْدِ مَنَافٍ", ajuz: "وَقُصَيٍّ أَرْبَابِ أَهْلِ الْحَيَاةِ" },
  ] });
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal((v.output as any).rawiy, "ت");
  // In pause (ة with sukun) it is ه, which does not rhyme with ت.
  const w = checkMeterSubmission(ta, { task: ta.id, meter: "khafif", lines: [
    { n: 1, sadr: "أَسْبَلَتْ عَبْرَةً عَلَى الْوَجَنَاتِ", ajuz: "قَدْ مَرَتْهَا عَظِيمَةُ الْحَسَرَاتِ" },
    { n: 5, sadr: "مِنْ بَنِي هَاشِمٍ وَعَبْدِ مَنَافٍ", ajuz: "وَقُصَيٍّ أَرْبَابِ أَهْلِ الْحَيَاةْ" },
  ] });
  assert.equal(w.verdict, "REJECTED");

  assert.equal(rawiy("أَقَامُوا جَمِيعًا ثُمَّ صَاحُوا وَأَجْلَبُوا"), "ب");
  assert.equal(rawiy("أقاموا جميعا ثم صاحوا وأجلبوا"), "ب");
  // A rhyme on و itself keeps it: «لَهْوَا» (و with a vowel).
  assert.equal(rawiy("وَمَا كَانَ ذَاكَ الْعَيْشُ إِلَّا لَهْوَا"), "و");
  const ba: MeterTask = {
    id: "meter/abutalib-p0009", section: "meter", poem: { poet: "أبو طالب" },
    source: { repo: "example/poetry", commit: "0000000", path: "abutalib.txt" },
    lines: [
      { n: 1, sadr: "ألا من لهم آخر الليل منصب", ajuz: "وشعب العصا من قومك المتشعب" },
      { n: 3, sadr: "إذا قائم في القوم قام بخطة", ajuz: "أقاموا جميعا ثم صاحوا وأجلبوا" },
    ],
  };
  const b = checkMeterSubmission(ba, { task: ba.id, meter: "tawil", lines: [
    { n: 1, sadr: "أَلَا مَنْ لِهَمٍّ آخِرَ اللَّيْلِ مُنْصِبُ", ajuz: "وَشَعْبِ الْعَصَا مِنْ قَوْمِكَ الْمُتَشَعِّبُ" },
    { n: 3, sadr: "إِذَا قَائِمٌ فِي الْقَوْمِ قَامَ بِخُطَّةٍ", ajuz: "أَقَامُوا جَمِيعًا ثُمَّ صَاحُوا وَأَجْلَبُوا" },
  ] });
  assert.equal(b.verdict, "ACCEPTED", b.reason);
  assert.equal((b.output as any).rawiy, "ب");
});

test("meter 0.7.1: «بن» between two names, its alif dropped in writing, reads like «ٱبْن» (Abu Talib, #45)", () => {
  const sadr = scanHemistich("وَخَالِي ٱلْوَلِيدُ ٱلْعَدْلُ عَالٍ مَكَانُهُۥ"), ajuz = scanHemistich("وَخَالُ أَبِي سُفْيَانَ عَمْرُو بْنُ مَرْثَدِ");
  assert.deepEqual(ajuz.errors, []);
  assert.equal(ajuz.units, scanHemistich("وَخَالُ أَبِي سُفْيَانَ عَمْرُو ٱبْنُ مَرْثَدِ").units);
  assert.deepEqual(findMeters(sadr.units, ajuz.units).map((m) => m.meter), ["tawil"]);
});

test("meter 0.8.0: tanween before a dropped wasl, the waw of «عمرو», الخرم and نقل الحركة (Abu Talib; checker report 7)", () => {
  // «عَلِيًّا ٱبْنِي» is read «عَلِيًّنِ ٱبْنِي»: the nun of tanween takes a kasra.
  assert.equal(scanHemistich("عَلِيًّا ٱبْنِي").units, "11011010");
  assert.deepEqual(findMeters(scanHemistich("أُوصِي بِنَصْرِ ٱلنَّبِيِّ ٱلْخَيْرِ مَشْهَدُهُ").units, scanHemistich("عَلِيًّا ٱبْنِي وَعَمَّ ٱلْخَيْرِ عَبَّاسَا").units).map((m) => m.meter), ["basit"]);
  // The silent waw after the tanween of «عمرو».
  assert.equal(scanHemistich("لِعَمْرٍو أَنْتَ").units, scanHemistich("لِعَمْرٍ أَنْتَ").units);
  // الخرم: «صبرًا أبا يعلى…» opens الطويل one letter short; the checker takes it only where nothing else fits.
  const kh: MeterTask = { id: "meter/kharm", section: "meter", poem: {}, source: { repo: "x", commit: "0", path: "x" },
    lines: [{ n: 1, sadr: "صبرا أبا يعلى على دين أحمد", ajuz: "وكن مظهرا للدين وفقت صابرا" }] };
  const k = checkMeterSubmission(kh, { task: kh.id, meter: "tawil", lines: [{ n: 1, sadr: "صَبْرًا أَبَا يَعْلَى عَلَى دِينِ أَحْمَدٍ", ajuz: "وَكُنْ مُظْهِرًا لِلدِّينِ وُفِّقْتَ صَابِرَا" }] });
  assert.equal(k.verdict, "ACCEPTED", k.reason);
  assert.equal((k.output as any).lines[0].licence, "kharm");
  assert.equal(checkMeterSubmission(kh, { task: kh.id, meter: "kamil", lines: [{ n: 1, sadr: "صَبْرًا أَبَا يَعْلَى عَلَى دِينِ أَحْمَدٍ", ajuz: "وَكُنْ مُظْهِرًا لِلدِّينِ وُفِّقْتَ صَابِرَا" }] }).verdict, "REJECTED");
  // نقل حركة الهمزة, as the Alfiyya is recited: «نَفْيًا أَوْ» read «نَفْيَنَوْ».
  assert.equal(scanHemistich("نَفْيًا أَوْ", { naql: () => true }).units, "10110");
  const al: MeterTask = { id: "meter/naql", section: "meter", poem: {}, source: { repo: "x", commit: "0", path: "x" },
    lines: [{ n: 1, sadr: "وأول لكن نفيا أو نهيا ولا", ajuz: "نداء أو أمرا أو إثباتا تلا" }] };
  const q = checkMeterSubmission(al, { task: al.id, meter: "rajaz", lines: [{ n: 1, sadr: "وَأَوْلِ لَٰكِنْ نَفْيًا أَوْ نَهْيًا وَلَا", ajuz: "نِدَاءً أَوْ أَمْرًا أَوْ إِثْبَاتًا تَلَا" }] });
  assert.equal(q.verdict, "ACCEPTED", q.reason);
  assert.equal((q.output as any).lines[0].licence, "naql");
});
test("meter 0.8.1: a final ya after fatha is the alif maqsura printed with its dots (Abu Talib p0009: «الثأي»)", () => {
  const a = scanHemistich("وَرَأْبِ ٱلثَّأَي فِي يَوْمِ لَاحِينَ مَشْعَبِ");
  assert.deepEqual(a.errors, []);
  assert.equal(a.units, scanHemistich("وَرَأْبِ ٱلثَّأَى فِي يَوْمِ لَاحِينَ مَشْعَبِ").units);
  assert.ok(findMeters(scanHemistich("وَمَا ظُلْمُ مَنْ يَدْعُو إِلَى ٱلْبِرِّ وَٱلتُّقَى").units, a.units).some((m) => m.meter === "tawil"));
  // a ya after fatha inside a word still needs its sukun
  assert.notDeepEqual(scanHemistich("عَلَيهِ").errors, []);
});

// meter-0.9.0, from the text issues of al-Mutanabbi's diwan (2026-12-10).
const one = (sadr: string, ajuz: string, meter: string, vs: string, va: string) => checkMeterSubmission(
  { id: "meter/t", section: "meter", poem: {}, source: { repo: "x", commit: "0", path: "x" }, lines: [{ n: 1, sadr, ajuz }] } as MeterTask,
  { task: "meter/t", meter, lines: [{ n: 1, sadr: vs, ajuz: va }] });

test("«أنا» may be read short (أَنَ) where nothing else fits", () => {
  const r = one("أريك الرضى لو أخفت النفس خافيا", "وما أنا عن نفسي ولا عنك راضيا", "tawil",
    "أُرِيكَ الرِّضَى لَوْ أَخْفَتِ النَّفْسُ خَافِيَا", "وَمَا أَنَا عَنْ نَفْسِي وَلَا عَنْكَ رَاضِيَا");
  assert.equal(r.verdict, "ACCEPTED", r.reason);
  assert.equal((r.output as any).lines[0].licence, "ana");
});

test("a word-opening alif the edition prints bare may carry its hamza; no other letter may change", () => {
  const ed = ["وبمهجتي يا عاذلي الملك الذي", "اسخطت كل الناس في ارضائه"] as const;
  const vs = "وَبِمُهْجَتِي يَا عَاذِلِي الْمَلِكُ الَّذِي";
  assert.equal(one(ed[0], ed[1], "kamil", vs, "أَسْخَطْتُ كُلَّ النَّاسِ فِي إِرْضَائِهِ").verdict, "ACCEPTED");
  // The edition's own hamza stays: إسخطت printed is not أسخطت.
  assert.equal(one(ed[0], "إسخطت كل الناس في ارضائه", "kamil", vs, "أَسْخَطْتُ كُلَّ النَّاسِ فِي إِرْضَائِهِ").verdict, "REJECTED");
});

test("an edition's «ألناس» is the article; the munsarih may end in مفعولن", () => {
  assert.equal(one("ألناس ما لم يروك أشباه", "والدهر لفظ وأنت معناه", "munsarih",
    "ٱلنَّاسُ مَا لَمْ يَرَوْكَ أَشْبَاهُ", "وَالدَّهْرُ لَفْظٌ وَأَنْتَ مَعْنَاهُ").verdict, "ACCEPTED");
  assert.equal(one("أوه بديل من قولتي واها", "لمن نأت والبديل ذكراها", "munsarih",
    "أَوْهِ بَدِيلٌ مِنْ قَوْلَتِي وَاهَا", "لِمَنْ نَأَتْ وَالْبَدِيلُ ذِكْرَاهَا").verdict, "ACCEPTED");
});

// meter-0.9.1, from the text issues of Abu Talib's and al-Mutanabbi's diwans (2026-12-17).
test("the waw of «أولي» and «أولئك» is written only; «أُولَى» keeps its long vowel", () => {
  assert.equal(scanHemistich("أُولِي جَدَلٍ").units, scanHemistich("أُلِي جَدَلٍ").units);
  assert.equal(scanHemistich("أُولَٰئِكَ قَوْمٌ").units, scanHemistich("أُلَٰئِكَ قَوْمٌ").units);
  assert.equal(scanHemistich("أُولَى").units, "1010");
  const r = one("ولا يوم خصم إذ أتوك ألدة", "أولي جدل من الخصوم المساجل", "tawil",
    "وَلَا يَوْمِ خَصْمٍ إِذْ أَتَوْكَ أَلِدَّةٍ", "أُولِي جَدَلٍ مِنَ الْخُصُومِ الْمَسَاجِلِ");
  assert.equal(r.verdict, "ACCEPTED", r.reason);
});

test("«والد» and «بال» are one word, not a prefix and the article", () => {
  assert.equal(scanHemistich("وَالِدَهَا").units, "1011" + "10");
  assert.equal(scanHemistich("وَمَا بَالُكُمْ").units, "11010110");
  assert.equal(scanHemistich("وَالدَّارُ").units, scanHemistich("وَٱلدَّارُ").units);
  assert.equal(scanHemistich("وَالِٱسْمُ").units, scanHemistich("وَٱلِٱسْمُ").units);
});

test("a bare alif after the article may carry its hamza («الاغاريد»)", () => {
  assert.equal(one("أصخرة أنا مالي لا تحركني", "هذي المدام ولا هذي الاغاريد", "basit",
    "أَصَخْرَةٌ أَنَا مَالِي لَا تُحَرِّكُنِي", "هَٰذِي الْمُدَامُ وَلَا هَٰذِي الْأَغَارِيدُ").verdict, "ACCEPTED");
});
