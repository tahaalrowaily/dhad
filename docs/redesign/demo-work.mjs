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

/** The API's answer for path, with the example work added where there is some. */
export async function demo(path, res) {
  const u = new URL("http://x" + path), id = u.searchParams.get("id");
  let f = null, key = "";
  if (u.pathname === "/api/hadith" && id && HADITH[id]) f = HADITH[(key = id)];
  else if (u.pathname.startsWith("/api/poem/")) { key = decodeURIComponent(u.pathname.slice(10)); f = POEM[key]; }
  if (!f) return res;
  const j = await J(res); if (!j) return res;
  return new Response(JSON.stringify(f(j)), { status: 200, headers: { "content-type": "application/json" } });
}
export const DEMO_PAGES = ["/hadith/bukhari/1", "/poetry/mutanabbi-diwan/123"];
