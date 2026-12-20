// What a template of the English or the French Wikisource shows its reader, where the general rule of
// tools/shelf-wikisource.ts (keep the longest text inside) would lose or double something: «{{M.|le}} comte» is
// «M. le comte», «{{hwe|taining|ascertaining}}» the whole word, «{{di|T}}he» «The», «{{c|1909}}» a year.
// said() gives the text, "" for nothing, or undefined to leave the template to the general rule.

const up = (s: string, set: string) => [...s].map((c) => set[Number(c)]).join("");
const sup = (s: string) => /^\d+$/.test(s) ? up(s, "⁰¹²³⁴⁵⁶⁷⁸⁹") : s, sub = (s: string) => /^\d+$/.test(s) ? up(s, "₀₁₂₃₄₅₆₇₈₉") : s;
const SIZE = /^\s*-?[\d.]*\s*(?:em|px|%|ex|pt|rem|left|right|center)?\s*$/;
const fraction = (a: string[]) => a.length === 1 ? `1/${a[0]}` : a.length === 2 ? `${a[0]}/${a[1]}` : a.length > 2 ? `${a[0]} ${a[1]}/${a[2]}` : "";
/** The arguments by place: «1=» and «2=» written out count as the first and the second; other named ones are left out. */
const placed = (args: string[]) => {
  const out: string[] = []; let n = 0;
  for (const a of args) { const m = /^\s*(\d)\s*=([\s\S]*)$/.exec(a); if (m) out[Number(m[1]) - 1] = m[2]; else if (!/^\s*[\p{L}\d _-]{2,30}\s*=/u.test(a)) out[n++] = a; }
  return Array.from(out, (x) => x ?? "");
};
/** The text given first, or second where the first is only a size («{{hi|2em|…}}»). */
const text = (a: string[]) => {
  // A template never closed takes in whole pages, with bars of their own: all of it is the text.
  if (a.length > 1 && a.slice(1).reduce((n, x) => n + x.length, 0) > 300) return a.filter((x) => x.trim() && !SIZE.test(x)).join("\n");
  return a.length > 1 && SIZE.test(a[0]) && a[1].trim() && !SIZE.test(a[1]) ? a[1] : a[0];
};

const EN_TEXT = /^(?:sc|asc|small-?caps|small caps|smaller|larger|(?:x+-)?(?:smaller|larger)(?: block)?|c|cen|center|centre|centered|right|left|float right|float left|u|uc|lc|sm|sp|hi|hanging indent|outdent|polytonic|greek|he|hebrew|nowrap|nw|nobr|blackletter|bl|serif|sans|fine|fine block|fs\d+|ph(?:\/.*)?|block center|block right|tooltip|abbr|shift left|shift right|letter-spacing|sic|di|li|dropinitial|drop ?initial|dropcap|drop cap|large initial|initial|1911link|11link|namespace link|reconstruct|uncertain|overfloat left|overfloat right|red|blue|b|i|bold|italic|underline|ul)$/;
const EN_NOTHING = /^(?:ts|table style|rh|running ?header|djvu page link.*|raw image|missing image|pline|stc line|brace\d?|bracket|verse|phantom|namespace detect|main other|div|div end|sle[eb]|section|np|white|custom rule|rule|multicol.*|.* missing|.*side ?notes?|.*sidenote.*|.*shoulder heading.*|outside (?:l|r|rl|lr)|insular|note|dhr\/.*|.*\/[se]|toc page|page break|peh|lhf|hws|hyphenated word start|nopt?|.*footer initials)$/;
const EN_SIGN: Record<string, string> = { ls: "s", "long s": "s", "ſ": "s", "'": "’", "' \"": "'\"", "\" '": "\"'", "\"": "\"", "...": "…", longdash: "—", "long dash": "—", "—": "—", "em dash": "—", "=": "=", cesura: " ", gap: " ", em: " ", fsp: " ", nbsp: " ", thinsp: " ", "ae": "æ", "oe": "œ", dhr: "\n\n", "paragraph break": "\n\n", parabr: "\n\n", pbr: "\n\n", br: "\n", illegible: "…", "***": "\n\n", "* * *": "\n\n", asterism: "\n\n" };

const FR_TITLE: Record<string, string> = { "m.": "M.", "mm.": "MM.", mme: "Mme", mmes: "Mmes", mlle: "Mlle", mlles: "Mlles", mgr: "Mgr", mr: "Mr", dr: "Dr", me: "Me", vve: "Vve", cie: "Cie", st: "St", ste: "Ste", "n°": "n°", "numéro": "n°", no: "no", "n^o": "no", "n°s": "nos", nos: "nos" };
const FR_SIGN: Record<string, string> = { er: "er", re: "re", e: "e", o: "o", os: "os", nd: "nd", nde: "nde", "ème": "e", "•": "•", "—": "—", "lié": "", em: " ", espace: " ", "***": "\n\n", "astérisme": "\n\n", "séparateur": "\n\n", "d°": "d°", "&": "&", "etc.": "etc.", "etc": "etc." };
const FR_TEXT = /^(?:sc|petites? capitales?|pc|c|centré|centrer|droite|gauche|g|taille|t\d?|nobr|abréviation|abr|sic2?|rom(?:-maj|2)?|hwp|refonte|souligner|personnage|didascalie|x-grand|grand|petit|smaller|larger)$/;
const FR_NOTHING = /^(?:nr|il|numérotation|numvers|interligne|pli|ts|textquality|brn|br0|manchette|caché|refa|refl|pagename|pg|tiret|intervalle|espaces|sdt|iwpage|filet|rule|image)$/;

export function said(lang: string, name: string, args: string[]): string | undefined {
  const n = name.toLowerCase().replace(/_/g, " ").replace(/\s+/g, " ").trim(), a = placed(args);
  if (/^(?:eb1911 )?[sett]*frac$|^fraction$|^over$/.test(n) && a.length) return fraction(a.map((x) => x.trim()).filter(Boolean));
  if (/^sups?$|^exp$/.test(n) && a[0] !== undefined) return sup(a[0].trim());
  if (/^subs?$/.test(n) && a[0] !== undefined) return sub(a[0].trim());
  if (lang === "en") {
    if (n in EN_SIGN && (n !== "ae" || !a.length)) return n === "***" || n === "..." ? EN_SIGN[n] : /^(?:gap|em|dhr|fsp)$/.test(n) || !a.length ? EN_SIGN[n] : undefined;
    if (n === "bar") return "—";
    if (n === "fqm") return a[0] || "“";
    if (/^(?:hwe|hyphenated word end|pt)$/.test(n)) return a[1] ?? a[0] ?? "";
    if (EN_NOTHING.test(n)) return "";
    if (/(?:lkpl|article link)$|^(?:w|wikt|taxon|place|author link|anchor\+)$/.test(n)) return (a[1]?.trim() ? a[1] : a[0]) ?? "";
    if (/^(?:lang|fs|toc link|font-size)$/.test(n) && a[1]?.trim()) return a[1];
    if (EN_TEXT.test(n) && a.length) return text(a);
  }
  if (lang === "fr") {
    if (n in FR_TITLE) return FR_TITLE[n] + (a[0]?.trim() ? " " + a[0].trim() : "");
    if (n in FR_SIGN && (!a.length || n === "***" || n === "em" || n === "séparateur" || n === "astérisme")) return FR_SIGN[n];
    if (/^\d+(?:er|re|e|o|nd|nde)$/.test(n)) return n;
    if (n === "tiret2") return (a[0] ?? "") + (a[1] ?? "");
    if (FR_NOTHING.test(n)) return "";
    if (/^(?:roi|reine|pape|empereur|unité2?|date)$/.test(n)) return a.map((x) => x.trim()).filter(Boolean).join(" ");
    if (/^s(?: ?mini)?-?$/.test(n) && /^\s*[ivxlcIVXLC]+\s*$/.test(a[0] ?? "")) return a[0].trim() + (a[1]?.trim() && a[1].trim() !== "-" ? a[1].trim() : "e") + (n.endsWith("-") || a[2]?.trim() === "-" ? "" : " siècle");
    if (n === "heure" && a[0]) return a[0].trim() + " h" + (a[1]?.trim() ? " " + a[1].trim() : "");
    if (n === "corr" && a.length > 1) return a[1];
    if (/^(?:lang|ancre|fs)$/.test(n) && a[1]?.trim()) return a[1];
    if (FR_TEXT.test(n) && a.length) return text(a);
  }
  return undefined;
}

// What is left of templates and tables after the rules above, at the head of a line: «f=90%», «l=0.5emXXIV.»,
// «colspan="2" | Total», «e=offering a …», and the list of a work's own pages («/Chapter 1»).
const VALUE = String.raw`(?:-?\d+(?:\.\d+)?(?:em|ex|px|pt|%)|#[0-9a-fA-F]{3,6}|inline\b)`;
const SIZED = new RegExp(String.raw`^(?:(?:l|f|t|v|c|L|e|w|m|h|o|width|height)=${VALUE}\s*)+`);
const BARE = /^(?:(?:l|f|t|v|w|n|number)=-?\d{1,3}|(?:start|end)=(?:follow|stanza)|c=#?\w{1,12})$/;
const TABLE = /^\{?\s*(?:col )?(?:(?:width|align|valign|alignv|colspan|colpsan|rowspan|rowsspan|style|class|scope|headers|bgcolor|height)=(?:"[^"\n]*"|[^\s|]+)\s*|nowrap\s+)+(?:[a-zA-Z]{1,3}\s*)?(?:\|+|$)\s*/;
const MARK = /^([\u2060-\u2064]*)([\s\S]*)$/;
export function tidy(book: string): string {
  const ls = book.split("\n"), own = (l: string) => /^[\u2060-\u2064]*\/(?=[\p{L}\d])/u.test(l) && l.length < 300;
  const list = ls.filter(own).length > 2, out: string[] = [];
  for (const l of ls) {
    if (list && own(l)) { if (out.at(-1) !== "") out.push(""); continue; }
    const [, mark, t] = MARK.exec(l)!;
    if (!t.includes("=")) { out.push(l); continue; }
    const u = BARE.test(t.trim()) ? "" : t.replace(TABLE, "").replace(SIZED, "").replace(/^(?:\w{1,3}\|)?(?:e|t|text)=(?=\p{L}{2}|\p{Lu} )/u, "");
    if (u === t) out.push(l); else if (u) out.push(mark + u);
  }
  // The blank lines stay as they are: a chapter is known by the four or more before it.
  return out.join("\n");
}
