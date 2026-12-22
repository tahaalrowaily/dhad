// Small drawings: one for each kind of text and each kind of work. A drawing shows the thing itself, and its one
// movement shows what happens to it: a page is read line by line, a chain is followed man by man, a letter turns into
// another. It moves once when it comes into view, and again under the pointer (styles/signs.css, a/site.js).
// Ink is the page's ink (currentColor); yellow is the highlighter, the same yellow that marks a trusted word.
const S = (k, body) => `<svg class="sgn sg-${k}" viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const P = (d, c = "", x = "") => `<path d="${d}"${c ? ` class="${c}"` : ""}${x}/>`;
/** A letter's dot, as a reed pen leaves it. */
const D = (x, y, r, c = "") => `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z"${c ? ` class="${c}"` : ""}/>`;
const T = (x, y, t, c = "", z = 13) => `<text x="${x}" y="${y}" style="font-size:${z}px"${c ? ` class="${c}"` : ""}>${t}</text>`;

export const SIGNS = {
  // an open book on its stand
  quran: S("quran", P("M24 17C19 12.5 12 12 6 13.5V30c6-1.5 13-1 18 3.5 5-4.5 12-5 18-3.5V13.5C36 12 29 12.5 24 17Z", "hl") + P("M24 17C19 12.5 12 12 6 13.5V30c6-1.5 13-1 18 3.5", "a") + P("M24 17c5-4.5 12-5 18-3.5V30c-6-1.5-13-1-18 3.5", "b") + P("M24 17v16.5M14 42l20-9.5M34 42 14 32.5")),
  // a chain of men, down to the words
  hadith: S("hadith", P("M38 9 27 17M22 20.5 13 27M12.5 32.5 20 38", "ch") + `<circle cx="40" cy="8" r="3.6" class="n1"/><circle cx="24.5" cy="19" r="3.6" class="n2"/><circle cx="10.5" cy="29.5" r="3.6" class="n3"/>` + P("M22 34.5h21v8H22z", "hl") + P("M26 38.5h13", "wr")),
  // a verse: two halves, facing
  diwan: S("diwan", P("M27 18.5h16v6H27z", "hl") + P("M28 11h14M28 21.5h14M28 32h14", "a") + P("M6 11h14M6 21.5h14M6 32h14", "b") + P("M24 6v.01M24 38v.01")),
  // a word and the root inside it
  dict: S("dict", P("M8 8h26a6 6 0 0 1 6 6v26H14a6 6 0 0 1-6-6Z") + P("M8 34a6 6 0 0 1 6-6h26") + P("M11.5 12.5h25v10h-25z", "hl") + T(15.6, 19.8, "ر", "rt r3", 8) + T(23.2, 19.8, "ب", "rt r2", 8) + T(32.2, 19.8, "ص", "rt r1", 8)),
  // books on a shelf, one drawn out
  book: S("book", P("M5 41h38") + P("M8 41V13h7v28M15 41V9h8v32", "") + P("M23 41V15h8v26z", "hl out") + P("M23 41V15h8v26M25.5 21h3", "out") + P("m33.5 41-.8-24.5 7-.3L41 41")),
  // words said and passed on
  proverb: S("proverb", P("M7 9h34v23H24l-8 8v-8H7Z", "hl bb") + P("M7 9h34v23H24l-8 8v-8H7Z", "bb") + P("m19 16-4 4.5 4 4.5M14 16l-4 4.5 4 4.5", "q2") + P("m29 16 4 4.5-4 4.5M34 16l4 4.5-4 4.5", "q1") + P("M22 20.5h4", "wr")),
  // a printed page under the reader's line
  scan: S("scan", P("M12 6h24v36H12z") + P("M17 14h14M17 20h14M17 26h14M17 32h9", "wr") + P("M9 11h30v6H9z", "hl ln") + P("M5 13V6h3M43 13V6h-3M5 35v7h3M43 35v7h-3", "cr")),
  // a letter that becomes another
  tr: S("tr", P("M5 8h22v20H5z", "a") + P("M21 20h22v20H21z", "hl b") + P("M21 20h22v20H21z", "b") + `<text x="16" y="22.5" class="la">A</text>` + T(32, 34, "ع", "ar", 15) + P("M33 8h6v6m-3-3 3 3 3-3M15 40H9v-6m-3 3 3-3 3 3", "go")),
  // short and long, as a verse is weighed
  meter: S("meter", P("M4 30h40v8H4z", "hl") + P("M8 15a4 4 0 0 0 8 0M20 17h8M32 15a4 4 0 0 0 8 0", "bt") + P("M7 34h34", "wr") + P("M10 25v.01M24 25v.01M38 25v.01", "tk")),
  // one word governs another
  irab: S("irab", P("M27 31h15v8H27z", "hl") + P("M28 35h13M17 35h7M6 35h8", "wr") + P("M34 27C33 12 12 10 10 27", "ar") + P("m6 23 4 5 4.5-4.5", "ah")),
  // a hard word, and what it means
  gloss: S("gloss", P("M15 31h18v8H15z", "hl") + P("M5 35h7M17 35h14M36 35h7M5 43h22", "wr") + P("M9 6h30v15H28l-4 5-4-5H9Z", "nt") + P("M15 11.5h18M15 16h11", "nw")),
  // a man's entry in the books of men
  bio: S("bio", P("M8 8h32v32H8z") + D(31, 19, 6.5, "hl") + D(31, 19, 6.5) + P("M14 15h9M14 22h9M14 29h20M14 34.5h13", "wr")),
  // a name in the text
  names: S("names", P("M6 24 18 11h24v26H18Z", "hl") + P("M6 24 18 11h24v26H18Z") + P("M19 24v.01M25 21h11M25 28h7", "wr")),
  // one thing shown through another
  rhetoric: S("rhetoric", `<circle cx="18" cy="24" r="12" class="a"/><circle cx="30" cy="24" r="12" class="hl b"/><circle cx="30" cy="24" r="12" class="b"/>`),
  // branches from one root
  lemma: S("lemma", P("M24 42V28M24 30c0-9-11-6-12-16M24 30c0-9 11-6 12-16M24 28V10", "gr") + D(12, 11, 4, "n2") + D(24, 8, 4, "hl n1") + D(24, 8, 4, "n1") + D(36, 11, 4, "n3")),
  // a wave under a wrong word
  spell: S("spell", P("M23 7h18v11H23z", "hl") + P("M27 12.5h10", "wr ok") + P("M7 27h10M23 27h18", "wr") + P("M23 34q2.25-3 4.5 0t4.5 0 4.5 0 4.5 0", "wv bad") + P("M7 41h22", "wr")),
};
const OF = { verse: "meter", compare: "tr", terms: "tr", titlepage: "scan", harakat: "scan", author: "scan", record: "scan", place: "scan", difev: "scan", isnad: "hadith", said: "proverb", takhrij: "hadith", nihaya: "gloss", across: "bio", books: "irab", nuzul: "quran", gist: "book", rijal: "bio", scanhead: "scan", purpose: "diwan", occasion: "diwan", sharh: "gloss", wit: "book", lost: "diwan", citation: "proverb", structure: "book", saj: "meter", quotedby: "proverb", wd: "names", dictionary: "dict", sense: "dict", morph: "lemma", evidence: "dict", first: "dict", pacross: "proverb", oss: "spell", translate: "tr", poem: "diwan", verses: "diwan", ayat: "quran", had: "hadith", words: "dict", occ: "dict", lahn: "dict", dialect: "dict", loan: "dict", dabt: "meter", plural: "dict", derive: "lemma", naming: "dict", farq: "dict", term: "dict", nahw: "irab", khatt: "scan", qiraa: "quran", waqf: "quran", tajwid: "quran", person: "bio", town: "names", distance: "names", nasab: "bio", event: "book", works: "book", kutub: "book", letter: "book", saying: "proverb", drug: "book", creature: "dict", fiqh: "book", maxim: "book", opposite: "dict", wazn: "dict", gender: "dict", taadi: "irab", mathal: "proverb", measure: "dict", coined: "dict", tafsir: "quran", wujuh: "quran", sariqa: "meter", riddle: "meter", tale: "book", synonym: "dict", idiom: "dict", usage: "dict", shadh: "dict", ibdal: "dict", voice: "dict", sort: "dict", group: "dict", recited: "diwan", best: "diwan", teacher: "bio", laqab: "bio", office: "bio", journey: "names", modern: "dict", awail: "book", building: "names", star: "dict", hand: "scan", colophon: "scan", amiya: "dict" };
/** The drawing of a kind of text or work, or nothing when it has none. */
export const sign = (k) => SIGNS[k] ?? SIGNS[OF[k]] ?? "";

/**
 * How far a text can be trusted, in the dots of the letters: one dot for each AI that gave the same answer, three and
 * no more. Two who differ stand apart, in two colours. n: how many agree; split: they differ.
 */
export const WORD_OF = ["ينتظر متطوّعاً", "قرأه ذكاء واحد", "اتفق عليه ذكاءان", "اتفق عليه ثلاثة أو أكثر"];
export const trustDots = (n, split = false, label = split ? "اختلف الذكاءان" : WORD_OF[Math.min(3, n)]) => `<svg class="td${split ? " df" : ""}" viewBox="0 0 30 26" role="img" aria-label="${label}">${[[23, 18.5], [7, 18.5], [15, 8]].map(([x, y], i) => D(x, y, 6, split ? (i === 2 ? "o" : "x" + i) : i < n ? "f" : "o")).join("")}</svg>`;

/** The reader: a letter's dot with eyes. «a» and «b» are the first and the second AI, «m» the one who looks on. */
const NOT = [
  P("M30 8 14 24l-3 9 9-3 16-16Z") + P("M11 41h26"),
  SIGNS.quran.replace(/^<svg[^>]*>|<\/svg>$/g, ""),
  P("M6 13h36v22H6z") + '<circle cx="24" cy="24" r="5.5"/>' + P("M12 24v.01M36 24v.01"),
  P("M12 6h24v36H12z") + P("M21 19a4 4 0 1 1 4.5 4.5V27M25 32.5v.01"),
];
/** What the project never does: 0 writes a text, 1 changes the Quran or a hadith, 2 takes money, 3 shows a text without its source. */
export const never = (i) => `<svg class="sgn nvr" viewBox="0 0 48 48" aria-hidden="true">${NOT[i]}${P("M7 43 41 5", "no")}</svg>`;

export const dotty = (k = "m", cls = "") => `<svg class="dy dy-${k}${cls ? " " + cls : ""}" viewBox="0 0 60 70" aria-hidden="true"><path class="lg" d="M23 52v13h-5M37 52v13h5"/><rect class="bd" x="11" y="11" width="38" height="38" rx="8.5" transform="rotate(45 30 30)"/><g class="ey"><ellipse cx="23" cy="29" rx="5.6" ry="7"/><ellipse cx="38" cy="29" rx="5.6" ry="7"/><circle cx="23.5" cy="30" r="3.2"/><circle cx="38.5" cy="30" r="3.2"/></g></svg>`;
