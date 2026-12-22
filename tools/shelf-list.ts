// The list of foreign books that may be translated (docs/TRANSLATION-SOURCES.md), from Project Gutenberg's catalogue:
//   node tools/shelf-list.ts <pg_catalog.csv> --out <file.csv>
// (https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz, unpacked.)
//
// A book is listed when it is a text in another language than Arabic, is no religious work, and everyone named
// (author, translator, editor) died by 1975: out of copyright where a text is protected for 50 years after its
// author's death (Saudi Arabia among them), and in the United States, as Gutenberg checks. A book whose people's death years are not all known is
// listed with `check`, so that someone looks before it goes in.
// Religion: the site carries Sunni Muslim works only. Gutenberg's books about Islam are by others, so they are held
// too, and so are scripture, sermons, prayers and the doctrine of any faith (Library of Congress classes BL to BX,
// and the headings below). Myths, folk tales, history and philosophy stay.

import { readFileSync, writeFileSync } from "node:fs";

/** A CSV file's rows: quotes, doubled quotes and line breaks inside quotes. */
export function csv(s: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const RELIGION_CLASS = /(^|; )B[LMPQRSTVX]\d*(;|$)/;
const RELIGION = /\bBible\b|\bSermons|\bPrayers?\b|Prayer-books|Devotional|Theolog|Catechism|Hymns|Liturg|Christian (life|ethics|education|science|union)|Christianity|Catholic Church|Church of (England|Jesus)|Church history|Jesus Christ|\bJesuits|Missions\b|Missionar|\bSaints\b|Popes|Papacy|Mormon|Latter.Day|Theosoph|Spiritualism|Occultism|Buddh|Hinduism|\bVedas|Upanishad|Judaism|Talmud|\bIslam\b|Muslims|Muhammad|Koran|Qur'an|\bGod\b|Salvation|Religio(n|us)|Rosicrucian|Magic\b|Witchcraft|Astrology|Fortune-telling/i;
const ADULT = /Erotic|Sexual (behavior|intercourse)|Pornograph|Prostitut/i;

/** The shelf of a book, from its Library of Congress class, then its headings. */
export function shelfOf(locc: string, subj: string, shelves: string): string {
  const s = subj + "; " + shelves, c = (re: RegExp) => new RegExp(`(^|; )(${re.source})`).test(locc);
  if (/Children|Juvenile|Fairy tales|School stories/i.test(s) || c(/PZ/)) return "children";
  if (/Folklore|Mytholog|Legends|\bTales\b/i.test(s) || c(/GR/)) return "myths";
  if (/\bDrama\b|\bplays\b/i.test(s)) return "drama";
  if (/\bPoetry\b|Poems|Ballads/i.test(s)) return "poetry";
  if (/Arab|Egypt|Syria|Palestine|Arabia|Morocco|Algeria|Tunis|Iraq|Mesopotamia|Sudan|Moors|Saracens|Crusades|Orient(al|alis)|Ottoman/i.test(subj) && !/fiction/i.test(subj)) return "arabs";
  if (/fiction|short stories|novel/i.test(s)) return "stories";
  if (/Biograph|Autobiograph|Correspondence|Diaries/i.test(s) || c(/CT/)) return "biography";
  if (/travel|voyages|discovery and exploration/i.test(s) || c(/G(?![A-Z])/)) return "travel";
  if (c(/BF/)) return "psychology"; if (c(/B(?![A-Z])|B[CDHJ]/)) return "philosophy";
  if (c(/QA/)) return "math"; if (c(/Q[BC]/)) return "physics"; if (c(/Q|G[BCE]/)) return "nature"; if (c(/R/)) return "medicine";
  if (c(/TX/)) return "food"; if (c(/[ST]|U|V/)) return "technology"; if (c(/H/)) return "economics"; if (c(/[JK]/)) return "law"; if (c(/L/)) return "education";
  if (c(/[MN]/)) return "arts"; if (c(/[CDEF]/)) return "history"; if (c(/G/)) return "customs"; if (c(/PE|P(?![A-Z])|PA/)) return "language"; if (c(/P|AC/)) return "essays"; if (c(/[AZ]/)) return "general";
  return "general";
}

/** The years after a person's name: «Curie, Marie, 1867-1934» → 1934; null when not known. */
const death = (p: string): number | null => { const m = /(\d{3,4})\??(?: BCE?)?\s*-\s*(\d{3,4})\??(?! BCE?)/.exec(p) ?? null; return m ? Number(m[2]) : /BCE?\b|-(?:\d{1,3})\??(?:\s|$|\[)|\d(?:st|nd|rd|th) cent/.test(p) ? 0 : null; };

/** A row of Gutenberg's catalogue as a book to translate (its shelf, and `check` when someone's death year is not known), or why it is not one. */
export function gutenbergRule(o: Record<string, string>): { no: string } | { shelf: string; check: string; late: boolean } {
  const [type, title, lang, authors, subj, locc, bs] = ["Type", "Title", "Language", "Authors", "Subjects", "LoCC", "Bookshelves"].map((k) => o[k] ?? "");
  if (type !== "Text") return { no: "not a text" };
  if (/(^|; )ar(;|$)/.test(lang)) return { no: "Arabic" };
  if (RELIGION_CLASS.test(locc) || RELIGION.test(subj) || /Category: Religion/i.test(bs) && !/Philosoph|Histor|Mytholog/i.test(subj)) return { no: "religion" };
  if (ADULT.test(subj)) return { no: "adult" };
  if (/Periodicals|Indexes|Dictionaries|Bibliograph/i.test(subj) && /Punch|Index of|Project Gutenberg/i.test(title)) return { no: "an index or a magazine issue" };
  const people = authors.split("; ").filter((p) => p && !/^(Various|Anonymous|Unknown)/i.test(p)), ds = people.map(death);
  if (ds.some((d) => d !== null && d > 1975)) return { no: "someone died after 1975" };
  return { shelf: shelfOf(locc, subj, bs), check: people.length > 0 && ds.some((d) => d === null) ? "check" : "", late: ds.some((d) => d !== null && d > 1955) };
}

if (import.meta.main) {
  const [file] = process.argv.slice(2), out = process.argv[process.argv.indexOf("--out") + 1];
  const rows = csv(readFileSync(file, "utf8")), head = rows.shift()!;
  const n: Record<string, number> = {}, add = (k: string) => { n[k] = (n[k] ?? 0) + 1; };
  const langs: Record<string, number> = {}, shelves: Record<string, number> = {}, lines: string[] = [];
  const q = (s: string | number) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
  for (const r of rows) {
    if (r.length < 8) continue;
    const o = Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])) as Record<string, string>, v = gutenbergRule(o), { "Text#": id, Title: title, Authors: authors, Language: lang } = o;
    if ("no" in v) { add(v.no); continue; }
    const { shelf: s, check } = v;
    add(check ? "listed, to check" : "listed"); if (v.late) add("of these, someone died 1956-1975");
    shelves[s] = (shelves[s] ?? 0) + 1; for (const l of lang.split("; ")) langs[l] = (langs[l] ?? 0) + 1;
    lines.push([id, title.replace(/\s+/g, " "), authors.replace(/\s+/g, " "), lang, s, check].map(q).join(","));
  }
  writeFileSync(out, "gutenberg,title,people,language,shelf,check\n" + lines.join("\n") + "\n");
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ");
  console.log(`${rows.length} rows\n${top(n)}\nlanguages: ${top(langs)}\nshelves: ${top(shelves)}`);
}
