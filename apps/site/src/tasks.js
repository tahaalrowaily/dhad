// The name of a piece of work, and the page where its result is read, from the task's id alone.
import { num } from "./kit.js";
import { COL, href } from "./works.js";

const DO = { meter: "تشكيل", irab: "إعراب", gloss: "شرح كلمات", names: "أعلام", gist: "خلاصة", rijal: "شيوخ وتلاميذ", scanhead: "عناوين", rhetoric: "بلاغة", purpose: "غرض", lemma: "جذور كلمات", citation: "مصادر الاقتباسات في", structure: "أبواب", saj: "سجع", verse: "ضبط أبيات في", isnad: "رواة", said: "كلام النبي ﷺ في", occasion: "مناسبة", sharh: "شرح", wit: "من استشهد بأبيات", lost: "أبيات منسوبة إلى صاحب", difev: "اختلاف الطبعات في", variant: "اختيار الكلمة الأصح", nihaya: "غريب", takhrij: "مواضع", quotedby: "من نقل عن", record: "بيانات طبعة", place: "مقابلة طبعات", dict: "تقسيم مادة", dictionary: "تقسيم مادة", evidence: "شواهد مادة", morph: "صرف مادة", sense: "معاني مادة", first: "أقدم استعمال لكلمات مادة", wd: "ربط أعلام", lahn: "لحن العامة وصوابه", dialect: "لغات القبائل", loan: "الكلمات المعرّبة", dabt: "ضبط الكلمات والأسماء", plural: "المفرد والجمع", derive: "اشتقاق الكلمات", naming: "أسباب التسمية", farq: "الفروق بين الكلمات", term: "المصطلحات وتعريفاتها", nahw: "أقوال النحويين", khatt: "الخط والكتابة", qiraa: "أوجه القراءات", waqf: "الوقف والابتداء", tajwid: "أحكام التجويد", person: "تراجم الأعلام", town: "تعريف الأماكن", distance: "المسافات بين الأماكن", nasab: "الأنساب", event: "أحداث السنين", works: "مؤلفات العلماء", kutub: "كتب ذكرتها الفهارس", letter: "الخطب والرسائل", saying: "الأقوال والحكم", drug: "الأدوية القديمة", creature: "الحيوان والنبات", fiqh: "أقوال الفقهاء", maxim: "القواعد والضوابط", opposite: "الأضداد والنقائض", wazn: "أوزان الكلمات", gender: "المذكر والمؤنث", taadi: "الأفعال وما تتعدى به", mathal: "أمثال متفرقة في الكتب", measure: "المقادير والموازين", coined: "مصطلحات حديثة وأصلها الأجنبي", tafsir: "أقوال المفسرين الأوائل", wujuh: "وجوه الكلمات في القرآن", sariqa: "ما أخذه شاعر عن شاعر", riddle: "الألغاز والأحاجي", tale: "الحكايات والقصص", synonym: "مترادفات", idiom: "تعبيرات", usage: "قيود استعمال", shadh: "ما خالف القياس", ibdal: "إبدال وقلب", voice: "أسماء أصوات", sort: "ضروب أشياء", group: "أسماء جماعات", recited: "مناسبات أبيات", best: "أحسن ما قيل", teacher: "شيوخ علماء", laqab: "ألقاب وكنى", office: "مناصب", journey: "مراحل رحلات", modern: "مصطلحات", awail: "الأوائل", building: "المباني ومن بناها", star: "النجوم والأنواء", hand: "وصف خط المخطوط", colophon: "خاتمة الناسخ", amiya: "أصول كلمات العامية" };
const TR = { translate: "ترجمة", compare: "مراجعة ترجمة", mend: "تصحيح ترجمة", better: "تحسين ترجمة", choose: "المفاضلة بين ترجمتي", terms: "أسماء" };
const n0 = (s, re) => Number((re.exec(s ?? "") ?? [])[1] ?? 0);

/** C: the catalogue. Returns [text, address or ""]. */
export function taskName(C, id, root) {
  // A third reader's task stands on the page of the item it settles.
  if (String(id).startsWith("third/")) { const [t, to] = taskName(C, String(id).slice(6), root); return ["حسم الخلاف في " + t, to]; }
  const p = String(id).split("/"), k = p[0], b = p[1] ?? "", it = p[2] ?? "", w = DO[k] ?? "عمل على";
  if (TR[k]) { const n = n0(it, /^p0*(\d+)/); return [n ? `${TR[k]} مقطع من كتاب` : `${TR[k]} كتاب يُترجم`, `/translations/${b}${n ? "/" + n : ""}`]; }
  if (b === "quran") {
    const s = n0(it, /^s0*(\d+)/), a = n0(it, /a0*(\d+)/) || n0(p[3], /^v?0*(\d+)/), name = C.suras[s - 1]?.[0];
    return name ? [`${k === "books" ? "كتب الإعراب في" : k === "nuzul" ? "سبب النزول في" : w} سورة ${name}${a ? "، الآية\u00a0" + num(a) : ""}`, `/quran/${s}${a ? "/" + a : ""}`] : [w + " القرآن الكريم", "/quran"];
  }
  if (b === "hadith") { const c = p[2], n = p[3] ?? ""; return [`${w} الحديث ${num(n.split("-")[0])} في ${COL[c] ?? "كتب الحديث"}`, `/hadith/${c}/${n}`]; }
  if (k === "bio" || k === "across" || (k === "wd" && b === "taqrib")) { const n = Number(p[2] ?? p[1]); return ["ترجمة راوٍ في تقريب التهذيب", n ? "/narrators/" + n : "/narrators"]; }
  if (k === "proverb" || k === "pacross") return ["شرح مثل من " + (b === "askari" ? "جمهرة الأمثال" : "مجمع الأمثال"), `/proverbs/${b}/${Number(it) || ""}`];
  if (k === "source") { const n = n0(it, /^p0*(\d+)/), x = C.byId.get(b) ?? C.byId.get("citation/" + b); return [`البحث عن مصدر ثانٍ لـ${n ? "قصيدة من " : ""}${x ? "«" + x.title + "»" : "نص"}`, x ? href(x) + (n ? "/" + n : "") : ""]; }
  if (k === "hand" || k === "colophon" || k === "amiya" || k === "modern") return [w, "/topics/" + k];
  if (k === "author") return ["مؤلف كتاب مطبوع", "/scans"];
  if (k === "spell") return ["كلمات للمدقق الإملائي", "/use#apps"];
  if (k === "oss") return ["إصلاح العربية في برنامج مفتوح", "/use#apps"];
  if (k === "scan" || k === "titlepage") { const x = C.byId.get(b), n = n0(it, /^n0*(\d+)/); return [`${k === "scan" ? "كتابة صفحة من" : "صفحة عنوان"} ${x ? "«" + x.title + "»" : "كتاب ممسوح ضوئياً"}`, `/scans/${encodeURIComponent(b)}${n ? "/" + n : ""}`]; }
  const part = n0(it, /^part0*(\d+)/), poem = n0(it, /^p0*(\d+)/), entry = /^e\d+(?:-p\d+)?/.exec(it)?.[0];
  if (part) { const x = C.byId.get("citation/" + b); if (x?.kind === "hadith") return [`${w} «${x.title}»`, href(x)]; return [`${w} «${x?.title ?? "كتاب"}»، الجزء ${num(part)}`, x ? `/books/${x.slug}/${part}` : ""]; }
  if (entry) { const x = C.byId.get(b); return [`${w}${root ? " «" + root + "»" : ""} من ${x?.title ?? "معجم"}`, x ? `/dictionaries/${x.slug}/${entry}` : ""]; }
  if (poem) { const x = C.byId.get(b); return [`${w} قصيدة من ${x ? x.title : "ديوان"}`, x ? `/poetry/${x.slug}/${poem}` : ""]; }
  const x = C.byId.get(b) ?? C.byId.get("citation/" + b); return [x ? `${w} ${/^\d{5,}$/.test(it) ? "من " : ""}«${x.title}»` : w + " نص", x && /^\d{5,}$/.test(it) ? href(x) : ""];
}
