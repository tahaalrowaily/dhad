// Example work for the prototype only (tools/serve-site.mjs with DEMO=1): what volunteers' AI will add to a few real
// pages, so each way of showing it can be seen before the results come in. The texts are the real ones; the work on
// them is an example of the form and is never shown on the live site.
const J = async (res) => { try { return await res.clone().json(); } catch { return null; } };
const at = (t, w, from = 0) => { const s = t.indexOf(w, from); return s < 0 ? null : { start: s, end: s + w.length }; };

const HADITH = {
  "bukhari/1": (h) => {
    const t = String(h.matn), m = (w, label, from) => { const p = at(t, w, from); return p ? { label, ...p, owners: 2 } : null; };
    h.work = {
      text: t,
      gloss: { task: "gloss/hadith/bukhari/1", owners: 2, list: [{ i: 2, word: "بالنيات", root: "نوي", explain: "النية: القصد وعزم القلب على الشيء" }, { i: 10, word: "هجرته", root: "هجر", explain: "انتقاله من بلد إلى بلد" }, { i: 13, word: "يصيبها", root: "صوب", explain: "يحصّلها وينالها" }] },
      rhetoric: { task: "rhetoric/hadith/bukhari/1", owners: 2, marks: [m("فهجرته", "wordplay"), m("هاجر", "wordplay", t.indexOf("فهجرته") + 6), m("دنيا", "contrast"), m("امرأة", "contrast")].filter(Boolean) },
      names: { task: "names/hadith/bukhari/1", owners: 0, marks: [] },
      said: { task: "said/hadith/bukhari/1", owners: 2, marks: [{ label: "said", start: 0, end: t.length, owners: 2 }] },
      lemma: { task: "lemma/hadith/bukhari/1", owners: 2, roots: [{ word: "الأعمال", root: "عمل" }, { word: "بالنيات", root: "نوي" }, { word: "امرئ", root: "مرء" }, { word: "هجرته", root: "هجر" }] },
    };
    return h;
  },
};

const POEM = {
  "meter/0354Mutanabbi.Diwan.JK007610/p0123": (d) => {
    const L = new Map(d.lines.map((l) => [l.n, l])), on = (n, f) => { const l = L.get(n); if (l) f(l); };
    on(1, (l) => { l.glosses = [{ word: "العزائم", root: "عزم", explain: "جمع عزيمة: ما عقد عليه القلب من أمر" }]; });
    on(2, (l) => { l.marks = [{ layer: "rhetoric", label: "antithesis", half: "sadr", from: 0, to: 0 }, { layer: "rhetoric", label: "antithesis", half: "ajuz", from: 0, to: 0, pair: true }, { layer: "rhetoric", label: "contrast", half: "sadr", from: 3, to: 3 }, { layer: "rhetoric", label: "contrast", half: "ajuz", from: 3, to: 3, pair: true }]; });
    on(3, (l) => { l.marks = [{ layer: "names", label: "person", half: "sadr", from: 1, to: 2 }]; l.glosses = [{ word: "الخضارم", root: "خضرم", explain: "الكثيرة العظيمة" }, { word: "همه", root: "همم", explain: "ما يهمّ به ويعزم عليه" }]; });
    on(7, (l) => { l.marks = [{ layer: "names", label: "place", half: "sadr", from: 1, to: 1 }]; l.glosses = [{ word: "الغمائم", root: "غمم", explain: "السحاب" }]; });
    on(8, (l) => { l.marks = [{ layer: "rhetoric", label: "metaphor", half: "ajuz", from: 3, to: 4 }]; });
    d.layers = { ...d.layers, purpose: { ...(d.layers?.purpose ?? {}), owners: 2, labels: [{ label: "مدح" }] } };
    d.witnesses = [{ line: 1, book: "خزانة الأدب", part: "1", quote: "على قدر أهل العزم تأتي العزائم ... وتأتي على قدر الكرام المكارم", diff: ["same"] }, { line: 1, book: "يتيمة الدهر", part: "1", quote: "على قدر أهل العزم تأتي العزائم", diff: ["same"] }];
    return d;
  },
};

/* a dictionary entry divided by its meanings (al-Sihah, «صبر»): the first part of the entry, the rest as it is */
const ENTRY = {
  "dict/0393IbnHammadJawhari.SihahTajLugha.Shamela0023235/e01779": (d) => {
    const t = String(d.text), cut = t.indexOf("والصبير: السحاب"), end = t.indexOf("والجمع صبر"), S = [
      ["headword", "الصبر"], ["sense", ": حبس النفس عن الجزع."], ["text", "وقد صبر فلان عند المصيبة يصبر صبرا. وصبرته أنا: حبسته. قال الله تعالى:"], ["quran", "واصبر نفسك مع الذين يدعون ربهم", "quran/18:28"],
      ["text", "قال عنترة يذكر حربا كان فيها:"], ["verse", "فصبرت عارفة لذلك حرة % % ترسوا إذا نفس الجبان تطلع"], ["text", "يقول: حبست نفسا صابرة."],
      ["sense", "وصبرت الرجل، إذا حلفته صبرا أو قتلته صبرا. يقال: قتل فلان صبرا وحلف صبرا، إذا حبس على القتل حتى يقتل أو على اليمين حتى يحلف."], ["text", "وفي حديث النبي صلى الله عليه وسلم في رجل أمسك رجلا وقتله آخر، قال:"], ["hadith", "اقتلوا القاتل واصبروا الصابر"], ["text", "أي احبسوا الذي حبسه للموت حتى يموت."],
      ["sense", "والتصبر: تكلف الصبر. وتقول: اصطبرت، ولا يقال اطبرت، لأن الصاد لا تدغم في الطاء."],
      ["sense", "والصبير: الكفيل. تقول منه: صبرت أصبر بالضم صبرا وصبارة، أي كفلت به."],
      ["sense", t.slice(cut, end).replace(/\s*\(\d\)\s*/g, " ").replace(/\s+/g, " ").trim()],
      ["sense", t.slice(end).replace(/\s*\(\d\)\s*/g, " ").replace(/\n/g, " ")],
    ];
    if (cut < 0 || end < 0) return d;
    d.splits = [{ owners: 2, segments: S.map(([type, text, ref]) => ({ type, text, ...(ref ? { ref } : {}) })) }]; d.owners = 2;
    return d;
  },
};

/* a translated book (Alice, 1865): the first passage in Arabic, and the names kept the same in every chapter */
const AR1 = [
  "الفصل الأول: في جُحر الأرنب",
  "كانت أليس قد ضجرت من الجلوس إلى جانب أختها على ضفة النهر بلا شيء تفعله. اختلست النظر مرة أو مرتين إلى الكتاب الذي تقرؤه أختها، فإذا هو بلا صور ولا حوار. فقالت في نفسها: «وما نفع كتاب لا صور فيه ولا حوار؟»",
  "فأخذت تقلّب الأمر في ذهنها، على قدر ما أعانها يوم حارّ أثقل جفنيها وأبطأ فكرها: أتستحق متعة نظم عقد من الأقحوان عناء القيام وقطف الزهر؟ وبينما هي كذلك إذا بأرنب أبيض ورديّ العينين يمرّ مسرعاً قريباً منها.",
  "لم يكن في ذلك ما يدعو إلى العجب كثيراً، ولم تستغرب أليس أن تسمع الأرنب يقول لنفسه: «يا ويلي! يا ويلي! سأتأخر!» (ولما فكرت في الأمر بعدُ رأت أنه كان ينبغي أن يدهشها، لكنه بدا لها حينها طبيعياً تماماً). غير أن الأرنب أخرج ساعة من جيب صُدرته، ونظر فيها، ثم أسرع في طريقه، فهبّت أليس واقفة؛ إذ خطر لها أنها لم ترَ قطّ أرنباً له جيب في صُدرة، ولا ساعة يخرجها منه. فركضت خلفه عبر الحقل تتّقد فضولاً، ولحقته في اللحظة التي اندسّ فيها في جحر أرنب كبير تحت السياج.",
  "وفي اللحظة التالية نزلت أليس خلفه، ولم يخطر لها مرة واحدة كيف ستخرج بعد ذلك.",
  "كان جحر الأرنب يمتدّ مستقيماً كالنفق مسافةً، ثم ينحدر فجأة، فجأةً لم تترك لأليس لحظة تفكر فيها في التوقف، فإذا هي تهوي في بئر عميقة جداً.",
  "فإما أن البئر كانت عميقة جداً، وإما أنها كانت تسقط ببطء شديد؛ فقد اتسع لها الوقت وهي تهبط لتنظر حولها وتتساءل عما سيحدث بعد ذلك. حاولت أولاً أن تنظر إلى الأسفل لتعرف إلى أين تمضي، لكن الظلام كان أشدّ من أن ترى شيئاً. ثم نظرت إلى جدران البئر فرأتها مليئة بالخزائن ورفوف الكتب، وهنا وهناك خرائط وصور معلّقة على مسامير. وتناولت وهي تمرّ برطمان من أحد الرفوف مكتوب عليه «مربّى البرتقال»، فخاب أملها إذ وجدته فارغاً. ولم تشأ أن تلقيه خشية أن يقتل أحداً في الأسفل، فتدبّرت وضعه في إحدى الخزائن وهي تهوي بجانبها.",
  "وقالت أليس في نفسها: «يا لها من سقطة! بعدها لن أبالي بالتدحرج على الدرج! وكم سيرونني شجاعة في البيت! بل لن أقول شيئاً عن هذا ولو سقطتُ من أعلى السطح!» (وهذا على الأرجح صحيح).",
];
const SHELF = {
  "pg-11": (d) => {
    const p = d.data?.find((x) => x.n === 1); if (!p || p.paras.length !== AR1.length) return d;
    p.ar = AR1; p.state = "translated"; p.by = "jadmadi";
    d.terms = { owners: 2, list: [{ src: "Alice", ar: "أليس" }, { src: "White Rabbit", ar: "أرنب أبيض" }, { src: "ORANGE MARMALADE", ar: "مربّى البرتقال" }] };
    if (d.chapters?.[0]) d.chapters[0].title_ar = "في جُحر الأرنب";
    return d;
  },
};

/** The API's answer for path, with the example work added where there is some. */
export async function demo(path, res) {
  const u = new URL("http://x" + path), id = u.searchParams.get("id");
  let f = null, key = "";
  if (u.pathname === "/api/hadith" && id && HADITH[id]) f = HADITH[(key = id)];
  else if (u.pathname.startsWith("/api/entry/")) f = ENTRY[decodeURIComponent(u.pathname.slice(11))];
  else if (u.pathname.startsWith("/api/shelf/") && u.searchParams.get("from") === "1") f = SHELF[decodeURIComponent(u.pathname.slice(11))];
  else if (u.pathname.startsWith("/api/poem/")) { key = decodeURIComponent(u.pathname.slice(10)); f = POEM[key]; }
  if (!f) return res;
  const j = await J(res); if (!j) return res;
  return new Response(JSON.stringify(f(j)), { status: 200, headers: { "content-type": "application/json" } });
}
export const DEMO_PAGES = ["/hadith/bukhari/1", "/poetry/mutanabbi-diwan/123", "/dictionaries/ibn-hammad-jawhari-sihah-taj-lugha/e01779", "/translations/pg-11/1"];
