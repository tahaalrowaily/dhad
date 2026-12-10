// Chooses the OpenITI books the site takes as typed text, by the site's rules (CHARTER.md), from the release's
// metadata file (OpenITI_metadata_<release>.tsv, every text with its author's death year, source library and the
// source library's own shelf tags):
//   1. Arabic, a version that is not uncorrected OCR, an author who died by 1375 AH, a title (no bare documents).
//   2. Religious works only from the Sunni tradition. A version typed by a library of another school (the Shia,
//      Zaydi and Ibadi libraries OpenITI draws on: Shia, Masaha, Rafed, EShia, KetabOnline, Zaydiyya, ShamIbadiyya)
//      is never taken: another version of the same book from a Sunni library is taken instead, when there is one.
//      An author of another school (by GAL's tags, his books' shelves in those libraries, or by name) keeps only his
//      books of literature, language, history and science. Christian theology (the Tertullian and Bible corpora,
//      Christian tags) is out, and so are the works held in Shia scripture (Nahj al-Balagha).
//   3. Books the site already holds (diwans, books, dictionaries, hadith collections) are not taken twice.
//   4. Hindawi's modern editions are held: many are translations whose translator may hold rights.
// Writes data/citation/openiti-select.json: the books taken (version, path in OpenITI/RELEASE, title, author,
// death year, size, shelf) and the books left out with the reason.
//   node tools/openiti-select.ts [--tsv data/cache/openiti-release/OpenITI_metadata_2025-1-9.tsv]
import { readFileSync, writeFileSync, readdirSync, existsSync, openSync, readSync, closeSync } from "node:fs";
import { genreOf } from "./scan-genre.ts";
import { OTHER_SCHOOL_AUTHOR, SHIA_SCRIPTURE } from "./scan-select.ts";

export const RELEASE = "2025.1.9";
const LAST_AH = 1375;
/** By hand (data/citation/titles-ar.json): Arabic titles and authors where the catalogue has them only in Latin letters, a shelf where the tags mislead, and books left out after the religion check (`out`, the reason). */
const HAND: Record<string, { title?: string; author?: string; genre?: string; out?: string }> = existsSync("data/citation/titles-ar.json") ? JSON.parse(readFileSync("data/citation/titles-ar.json", "utf8")).books : {};
/** Libraries run by another school: their versions are never taken. */
const OTHER_SCHOOL_LIBRARY = /^(Shia|Masaha|Rafed|EShia|KetabOnline|Zaydiyya|ShamIbadiyya|Meshkat)/;
/** Christian theology and scripture; Jewish and Mu'tazili theology (JMIHE); Ismaili and Zaydi doctrine (AQ, MA, JT). */
const OTHER_FAITH_LIBRARY = /^(Tertullian|BibleCorpus|SyriacStudies|JMIHE|AQ|MA|JT)$/;
/** Christian devotion in a translation library: saints' sayings, bishops' sermons, hymns. */
const CHRISTIAN_TITLE = /القديس|أسقف|اسقف|الثالوث|^قصة مار |مديحة على جبل لبنان/;
/**
 * Authors of another school or faith whose religious works the libraries' shelves do not give away, found by reading
 * the selection: Shia (al-Hibari's and al-Junabidhi's tafsirs, Nasir al-Din al-Tusi), Zaydi (al-A'qam's tafsir),
 * Ismaili (the Fatimid imams, the Brethren of Purity), Mu'tazili (al-Qadi Abd al-Jabbar, al-Ka'bi, al-Zamakhshari,
 * Ibn Abi al-Hadid) and Jewish (Judah Halevi, Maimonides). Their books of literature, language and science stay.
 */
const OTHER_SCHOOL_URI = new Set(["0286IbnHakamHibari", "1350SultanCaliShahGanabadhi", "0672NasirDinTusi", "0850Acqam", "0322CabdAllahMahdi", "0341MansurBiAllah",
  "0375IkhwanSafa", "0415QadiCabdJabbar", "0319AbuQasimKacbi", "0538JarAllahZamakhshari", "0656IbnAbiHadid", "0535YehudaHalevi", "0601MusaIbnMaymun", "0921JibrailIbnQilaci"]);
/** Documents, not books (letters and deeds). */
const DOCUMENTS = /^(IEDC)/;
/** A shelf tag of a Shia or Zaydi library that marks its own school's doctrine, law or narrators. */
const SCHOOL_SHELF = /الشيعة|الشيعية|الإمامية|الامامية|الائمة|أئمة أهل البيت|عرفان|الزيدية|مؤلفات المفيد|مؤلفات الطوسي|نهج البلاغة/;
/** Shelves that are not religious: an author of another school keeps these books. */
const SECULAR: ReadonlySet<string> = new Set(["poetry", "language", "dictionary", "adab", "history", "travel", "medicine", "math", "science", "philosophy"]);

export interface Row { version_uri: string; language: string; uncorrected_OCR: string; date: string; author_ar: string; author_lat: string; book: string; title_ar: string; title_lat: string; id: string; status: string; tok_length: string; local_path: string; tags: string }

export function readTsv(file: string): Row[] {
  const lines = readFileSync(file, "utf8").split("\n"), head = lines[0].split("\t");
  return lines.slice(1).filter(Boolean).map((l) => { const c = l.split("\t"), o: any = {}; head.forEach((h, i) => (o[h] = c[i] ?? "")); return o as Row; });
}
const tagsOf = (r: Row) => r.tags.split(" :: ").filter(Boolean);
/** The source library of a version (its id's letters: Shamela0010501 → Shamela). */
export const library = (r: Row) => (r.id.match(/^[A-Za-z]+/) ?? ["?"])[0];
/** The source library's own shelves of a version («الأدب والبلاغة»), as subject headings for genreOf. */
export const shelves = (r: Row) => tagsOf(r).filter((t) => /^[A-Za-z]+@/.test(t) && !/^(GAL|born|died|resided|visited)@/.test(t)).map((t) => t.replace(/^[A-Za-z]+@/, "").replace(/ - مرقم آليا$/, ""))
  .filter((s) => !/^الجوامع والمجلات/.test(s));   // Shamela's shelf of collections and magazines: their books are of every kind
const firstName = (s: string) => s.split(" :: ")[0].trim();
/** The author's short name: the shortest Arabic name given, without «(المتوفى: …)». */
export const shortName = (s: string) => s.split(" :: ").map((x) => x.replace(/\(?\s*المتوفى[^)]*\)?/g, "").replace(/\s+/g, " ").trim())
  .map((x) => (x.length > 40 && x.indexOf("،") > 8 ? x.slice(0, x.indexOf("،")).trim() : x))
  .filter((x) => /[ء-ي]/.test(x)).sort((a, b) => a.length - b.length)[0] ?? "";

/** Authors of another school: GAL's tag, a doctrinal shelf in a Shia or Zaydi library, or a name in the scans' list. */
export function otherSchoolAuthors(rows: Row[]): Set<string> {
  const out = new Set<string>();
  for (const r of rows) {
    const author = r.book.split(".")[0];
    if (tagsOf(r).some((t) => /^GAL@(shia|zaydis|ismailis|ibadis)$|^_ZAYDIYYA$/i.test(t))) out.add(author);
    if (OTHER_SCHOOL_LIBRARY.test(library(r)) && shelves(r).some((s) => SCHOOL_SHELF.test(s))) out.add(author);
    if (/^ShamIbadiyya/.test(library(r))) out.add(author);
    if (OTHER_SCHOOL_AUTHOR.test(r.author_ar) || OTHER_SCHOOL_URI.has(author)) out.add(author);
  }
  return out;
}

/** The book URIs the site already holds (its diwans, books and dictionaries are files named after a version); the
 * books this tool chose and tools/import-openiti.ts cut (their files start with the release's data_version) are not. */
export function held(): Set<string> {
  const out = new Set<string>();
  const ours = (f: string) => { const fd = openSync(f, "r"), b = Buffer.alloc(64); readSync(fd, b, 0, 64, 0); closeSync(fd); return b.toString("utf8").includes("OpenITI/RELEASE@"); };
  for (const dir of ["data/openiti", "data/citation", "data/dictionaries"]) if (existsSync(dir))
    for (const f of readdirSync(dir)) {
      const m = f.match(/^(\d{4}[A-Za-z]+\.[A-Za-z0-9]+)\./);
      if (m && !(dir === "data/citation" && f.endsWith(".citation-tasks.json") && ours(`${dir}/${f}`))) out.add(m[1]);
    }
  return out;
}

/** The translation and science libraries shelve nothing: their books by title words, then by the library. */
export function sciences(genre: string, title: string, lib: string): string {
  if (genre !== "other") return genre;
  if (/أبقراط|ابقراط|جالينوس|الطب|طبية|الأدوية|الادوية|البيطرة|Tibb|Adwiya|Atibba/i.test(title) || lib === "ArabCommAph") return "medicine";
  if (/المجسطي|Majis|أوقليدس|اوقليدس|المخروطات|الهيأة|الهيئة|النجوم|الحساب|الجبر|المساحة|الأنواء|التقويم/i.test(title) || lib === "PAL") return "math";
  if (/الفلاحة|الزراعة|الحيوان|الحياوان|النبات|Filaha/i.test(title) || lib === "Filaha") return "science";
  if (/أرسطو|ارسطو|أفلاطون|افلاطون|المنطق|العبارة|أنولوطيقا|انولوطيقا|سوفسطيقا|طوبيقا|إيساغوجي|ايساغوجي|اساغوجي|النفس|العقل|الفلاسفة|الفلسفة|الطبيعيات|ما بعد الطبيعة|Najat/.test(title) || lib === "GRAR" || lib === "DARE") return "philosophy";
  return genre;
}

export interface Taken { book: string; version: string; path: string; title: string; author: string; died: number; words: number; genre: string; library: string }

/**
 * `works`: judge the work, not a typed version (for printed scans of it, tools/scan-dli.ts): any version will do, and
 * Hindawi's editions do not hold it back. The author and religion rules are the same.
 */
export function select(rows: Row[], have: Set<string>, works = false): { taken: Taken[]; left: { book: string; version: string; title: string; author: string; reason: string }[] } {
  const ara = rows.filter((r) => r.language === "ara");
  const other = otherSchoolAuthors(ara);
  const byBook = new Map<string, Row[]>();
  for (const r of ara) byBook.set(r.book, [...(byBook.get(r.book) ?? []), r]);
  const taken: Taken[] = [], left: { book: string; version: string; title: string; author: string; reason: string }[] = [];
  for (const [book, versions] of byBook) {
    const pri = versions.find((v) => v.status === "pri") ?? versions[0];
    const leave = (reason: string) => left.push({ book, version: pri.version_uri, title: firstName(pri.title_ar), author: firstName(pri.author_ar), reason });
    const died = Number(pri.date);
    if (have.has(book)) { left.push({ book, version: pri.version_uri, title: firstName(pri.title_ar), author: firstName(pri.author_ar), reason: "already on the site", genre: sciences(genreOf({ id: book, title: firstName(pri.title_ar) || pri.title_lat, subjects: [...new Set(versions.flatMap(shelves))] }), firstName(pri.title_ar), library(pri)) } as any); continue; }
    if (HAND[book]?.out) { leave(HAND[book].out!); continue; }
    if (!died || died > LAST_AH) { leave(died ? `the author died after ${LAST_AH} AH` : "the author's death year is not known"); continue; }
    if (DOCUMENTS.test(library(pri)) || !firstName(pri.title_ar) && !pri.title_lat) { leave("a document, not a book"); continue; }
    if (versions.some((v) => OTHER_FAITH_LIBRARY.test(library(v)) || tagsOf(v).some((t) => /^(CHRISTIANITY|CHR)$|مسيحية/.test(t))) || CHRISTIAN_TITLE.test(firstName(pri.title_ar))) { leave("religious work of another faith or school (Christian, Jewish, Mu'tazili, Ismaili or Zaydi theology)"); continue; }
    if (SHIA_SCRIPTURE.test(versions.map((v) => v.title_ar).join(" ")) || /NahjBalagha/i.test(book)) { leave("held in Shia scripture, though read as literature (left out by the owner's decision)"); continue; }
    // The version: the primary one unless it is OCR or from another school's library; then the largest other.
    const usable = works ? versions : versions.filter((v) => v.uncorrected_OCR !== "True" && !OTHER_SCHOOL_LIBRARY.test(library(v)) && Number(v.tok_length) > 0);
    if (!usable.length) {
      leave(versions.every((v) => v.uncorrected_OCR === "True") ? "only uncorrected OCR" : versions.some((v) => OTHER_SCHOOL_LIBRARY.test(library(v))) ? "typed only by a library of another school (Shia, Zaydi or Ibadi)" : "no text");
      continue;
    }
    const v = usable.includes(pri) ? pri : usable.sort((a, b) => Number(b.tok_length) - Number(a.tok_length))[0];
    if (!works && /^Hindawi/.test(library(v))) { leave("Hindawi's modern edition: the translator or editor may hold rights"); continue; }
    const subjects = [...new Set(versions.flatMap(shelves))];
    // «كتاب » before the title: the scans' rule that a title starting «المقتبس» or «المقتطف» is a magazine does not hold here (Ibn Hayyan's «المقتبس» is a history).
    const genre = HAND[book]?.genre ?? sciences(genreOf({ id: book, title: "كتاب " + (firstName(v.title_ar) || v.title_lat), subjects }), firstName(v.title_ar) + " " + v.title_lat, library(v));
    // A magazine has many writers, and OpenITI names only its editor: who else wrote in it, and when they died, is not checked.
    if (/^(مجلة|جريدة)\s/.test(firstName(v.title_ar))) { leave("a magazine: its many writers are not named, so their death years are not checked"); continue; }
    const author = book.split(".")[0];
    if (other.has(author) && !SECULAR.has(genre)) { leave(`a religious work (or one not shelved as literature, language, history or science) by an author of another school`); continue; }
    if (genre === "quran" && /^(Quran|Mushaf)/i.test(book.split(".")[1])) { leave("the Quran itself: the site has its own exact text"); continue; }
    taken.push({ book, version: v.version_uri, path: v.local_path, title: (HAND[book]?.title || firstName(v.title_ar) || v.title_lat).replace(/\s*¶\s*/g, " "), author: HAND[book]?.author || shortName(v.author_ar) || shortName(pri.author_ar) || v.author_lat, died, words: Number(v.tok_length), genre, library: library(v) });
  }
  taken.sort((a, b) => a.died - b.died || a.book.localeCompare(b.book));
  return { taken, left };
}

if (import.meta.main) {
  const i = process.argv.indexOf("--tsv");
  const tsv = i > 0 ? process.argv[i + 1] : `data/cache/openiti-release/OpenITI_metadata_${RELEASE.replace(/\./g, "-")}.tsv`;
  const { taken, left } = select(readTsv(tsv), held());
  const about = `OpenITI books (release ${RELEASE}) the site takes as typed text, chosen by tools/openiti-select.ts: Sunni-only religious works, authors died by ${LAST_AH} AH, no uncorrected OCR, one version a book; and the books left out, with the reason.`;
  writeFileSync("data/citation/openiti-select.json", `{\n "about": ${JSON.stringify(about)},\n "taken": [\n` + taken.map((t) => "  " + JSON.stringify(t)).join(",\n") + `\n ],\n "left": [\n` + left.map((t) => "  " + JSON.stringify(t)).join(",\n") + "\n ]\n}\n");
  const words = taken.reduce((n, t) => n + t.words, 0);
  const by = (xs: { [k: string]: any }[], k: string) => Object.entries(xs.reduce((m: Record<string, number>, x) => ((m[x[k]] = (m[x[k]] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${n}`).join(", ");
  console.log(`taken ${taken.length} books, ${(words / 1e6).toFixed(1)}M words; by shelf: ${by(taken, "genre")}`);
  console.log(`left ${left.length}: ${by(left, "reason")}`);
}
