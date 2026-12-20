// Translated books (docs/PLAN-more-books.md): one row a book, and a task's row is made when an agent takes it.
// packages/core/src/translate.ts has the checkers and the order of the work.
import { SHELF_SECTIONS, MAX_ROUNDS, SACRED, checkTerms, checkTranslate, checkCompare, checkMend, termsIn, plantIn, plantCaught, type Plant, type Term, type Candidate, type CompareError } from "../../../packages/core/src/translate.ts";
import { findWords, askWords } from "../../../packages/core/src/find.ts";
import { linkedTo } from "./linked.ts";

interface Prepared { bind(...v: unknown[]): Prepared; first<T = any>(): Promise<T | null>; all<T = any>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface ShelfEnv { DB: { prepare(sql: string): Prepared } }
/** Reads a value of a pack file (packages/core/src/texts.ts). */
export type Get = (ref: string) => Promise<any>;
export interface Row { id: string; section: string; payload: string; price: number; status: string; created_at: string | null }
/** A book's list of passages, kept in a pack: where each one's text is, its words, and the chapters. */
export interface BookIndex { at: string[]; words: number[]; chapters: { title: string; from: number }[]; names: string }
interface Book { id: string; title: string; author: string; lang: string; subject: string; meta: string; idx: string; passages: number; words: number; next: number; translated: number; checked: number; terms: string | null; title_ar: string | null; author_ar: string | null }

const pid = (n: number) => "p" + String(n).padStart(4, "0");
const COLS = "id, section, payload, price, status, created_at";
/** One comparison in three carries a planted mistake, where the passage has a place for one. */
const PLANT_EVERY = 3;

export const TERMS_PRICE = 10;
export const translatePrice = (words: number) => Math.max(4, Math.min(20, Math.round(words / 40)));
const comparePrice = (words: number) => Math.max(3, Math.round(translatePrice(words) / 2));

const bookOf = (env: ShelfEnv, id: string) => env.DB.prepare("SELECT * FROM shelf WHERE id = ?").bind(id).first<Book>();
const info = (b: Book) => ({ id: b.id, title: b.title, author: b.author, lang: b.lang, passages: b.passages, ...(b.title_ar ? { title_ar: b.title_ar, author_ar: b.author_ar ?? undefined } : {}) });
/** The Arabic of a passage as one submission gives it: a translation's answer, or a correction's whole passage. */
async function wordsOf(env: ShelfEnv, sub: number): Promise<string[]> {
  const r = await env.DB.prepare("SELECT result, output FROM submissions WHERE id = ?").bind(sub).first<{ result: string; output: string | null }>();
  return JSON.parse(r?.output ?? "{}")?.ar ?? JSON.parse(r?.result ?? "{}")?.ar ?? [];
}

/** A task of this section in full: its row holds the book and the passage only. */
export async function shelfTask(env: ShelfEnv, t: any, get: Get): Promise<any> {
  const b = await bookOf(env, t.shelf);
  if (!b) throw new Error(`no book ${t.shelf}`);
  const idx: BookIndex = await get(b.idx), book = info(b);
  if (t.section === "terms") {
    const { names, opening } = (await get(idx.names)) as { names: Candidate[]; opening: string[] };
    return { id: t.id, section: t.section, shelf: t.shelf, book, names, opening, ...(idx.chapters.length ? { chapters: idx.chapters.map((c) => c.title) } : {}) };
  }
  const text = (await get(idx.at[t.n - 1])) as { paras: string[]; kinds: string }, fixed = JSON.parse(b.terms ?? "{}");
  const out: any = { id: t.id, section: t.section, shelf: t.shelf, book, passage: t.n, paras: text.paras, kinds: text.kinds, terms: termsIn(text.paras, (fixed.terms ?? []) as Term[]) };
  if (t.section === "translate") {
    // What stands just before, so that a pronoun or a sentence in the middle of a scene is understood.
    if (t.n > 1) {
      const p = await env.DB.prepare("SELECT sub FROM shelf_passages WHERE book = ? AND n = ?").bind(b.id, t.n - 1).first<{ sub: number }>();
      const before = p ? await wordsOf(env, p.sub) : ((await get(idx.at[t.n - 2])) as { paras: string[] }).paras;
      out.before = before.slice(-2).join("\n").slice(-900);
    }
    return out;
  }
  out.round = t.round;
  out.ar = await wordsOf(env, t.sub);
  if (t.section === "mend") {
    const found = JSON.parse((await env.DB.prepare("SELECT output FROM submissions WHERE id = ?").bind(t.err).first<{ output: string }>())?.output ?? "{}");
    out.errors = found.errors ?? [];
    if (found.reads === "translated") out.rewrite = true;
  }
  return out;
}

export function checkShelf(task: any, result: any) {
  return task.section === "terms" ? checkTerms(task, result) : task.section === "translate" ? checkTranslate(task, result) : task.section === "compare" ? checkCompare(task, result) : checkMend(task, result);
}

/**
 * The next task of translated books for an owner. «translate» is the whole desk: first a passage another owner
 * translated and nobody compared, then a correction, then a translation someone gave back, then the next passage of a
 * book already begun, then a new book, whose names come first. Any other section gives that kind alone.
 */
export async function shelfNext(env: ShelfEnv, section: string, prefix: string | null, who: string, skip: string[] = []): Promise<Row | null> {
  const book = prefix ? prefix.split("/")[1] ?? "" : "", whole = section === "translate";
  const mine = await linkedTo(env as any, who), hands = (h: string) => (JSON.parse(h) as string[]).some((x) => x === who || mine.has(x));
  const NOT_MINE = "NOT EXISTS (SELECT 1 FROM submissions s WHERE s.task_id = t.id AND s.owner = ?)";
  if (whole || section === "compare") {
    const rows = (await env.DB.prepare(
      `SELECT ${COLS.split(", ").map((c) => "t." + c).join(", ")}, p.hands FROM tasks t JOIN shelf_passages p ON p.book = json_extract(t.payload, '$.shelf') AND p.n = json_extract(t.payload, '$.n') WHERE t.section = 'compare' AND t.status = 'open' ${book ? "AND t.id >= ? AND t.id < ?" : ""} AND ${NOT_MINE} ORDER BY t.rnd LIMIT ${book ? 400 : 40}`,
    ).bind(...(book ? [`compare/${book}/`, `compare/${book}0`] : []), who).all<Row & { hands: string }>()).results.filter((r) => !hands(r.hands) && !skip.includes(r.id));
    if (rows.length) { const { hands: _, ...r } = rows[Math.floor(Math.random() * rows.length)]; return r; }
    if (!whole) return null;
  }
  const waiting = (s: string) => env.DB.prepare(`SELECT ${COLS} FROM tasks t WHERE section = ? AND status = 'open' ${book ? "AND id >= ? AND id < ?" : ""} ${skip.length ? "AND id NOT IN (SELECT value FROM json_each(?))" : ""} AND ${NOT_MINE} ORDER BY rnd LIMIT 1`)
    .bind(s, ...(book ? [`${s}/${book}/`, `${s}/${book}0`] : []), ...(skip.length ? [JSON.stringify(skip)] : []), who).first<Row>();
  for (const s of whole ? ["mend", "translate"] : section === "mend" ? ["mend"] : []) { const r = await waiting(s); if (r) return r; }
  if (section === "mend") return null;
  if (whole) {
    // The next passage nobody has taken: the counter moves in one statement, so two agents never get the same one.
    const b = book ? await env.DB.prepare("SELECT * FROM shelf WHERE id = ? AND terms IS NOT NULL AND next <= passages").bind(book).first<Book>()
      : await env.DB.prepare("SELECT * FROM shelf WHERE kind = 'translated' AND terms IS NOT NULL AND next <= passages ORDER BY (passages - next) LIMIT 1").first<Book>();
    if (b) {
      const got = await env.DB.prepare("UPDATE shelf SET next = next + 1 WHERE id = ? AND next <= passages RETURNING next - 1 AS n").bind(b.id).first<{ n: number }>();
      if (got) return make(env, "translate", `translate/${b.id}/${pid(got.n)}`, { shelf: b.id, n: got.n }, translatePrice(b.words / b.passages));
    }
  }
  // A new book: its names first. Those someone holds now are passed over.
  const fresh = book ? [await env.DB.prepare("SELECT id FROM shelf WHERE id = ? AND terms IS NULL").bind(book).first<{ id: string }>()]
    : (await env.DB.prepare("SELECT id FROM shelf WHERE kind = 'translated' AND terms IS NULL ORDER BY goal DESC, rnd LIMIT 12").all<{ id: string }>()).results;
  for (const b of fresh) if (b && !skip.includes(`terms/${b.id}`)) {
    const r = await make(env, "terms", `terms/${b.id}`, { shelf: b.id }, TERMS_PRICE);
    if (r.status === "open" && !(await env.DB.prepare("SELECT 1 FROM submissions WHERE task_id = ? AND owner = ?").bind(r.id, who).first())) return r;
  }
  return null;
}
async function make(env: ShelfEnv, section: string, id: string, payload: object, price: number): Promise<Row> {
  // A book begun again (its counter back at 1) finds the rows of its first time, set aside: a passage opens again.
  await env.DB.prepare(`INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, ?, 'shelf') ON CONFLICT (id) DO ${section === "translate" ? "UPDATE SET status = 'open' WHERE tasks.status = 'unresolved'" : "NOTHING"}`).bind(id, section, JSON.stringify({ id, section, ...payload }), price).run();
  return (await env.DB.prepare(`SELECT ${COLS} FROM tasks WHERE id = ?`).bind(id).first<Row>())!;
}
/** May this owner take the comparison (asked when a task is named)? Not one who translated or corrected the passage. */
export async function mayCompare(env: ShelfEnv, t: any, who: string): Promise<boolean> {
  const p = await env.DB.prepare("SELECT hands FROM shelf_passages WHERE book = ? AND n = ?").bind(t.shelf, t.n).first<{ hands: string }>();
  const mine = await linkedTo(env as any, who);
  return !p || !(JSON.parse(p.hands) as string[]).some((x) => x === who || mine.has(x));
}

export const plantFor = (task: any): Plant | null => (task.section === "compare" && Math.random() < 1 / PLANT_EVERY ? plantIn(task.paras, task.ar) : null);
/** The planted mistake of a lease, or null. */
export async function leasePlant(env: ShelfEnv, lease: string): Promise<Plant | null> {
  const l = await env.DB.prepare("SELECT hidden FROM leases WHERE id = ?").bind(lease).first<{ hidden: string | null }>(), h = l?.hidden ? JSON.parse(l.hidden) : null;
  return h && !Array.isArray(h) && h.plant ? h.plant : null;
}

/** An accepted comparison against its planted mistake: the errors left are the translator's own. */
export function settlePlant(output: { errors: CompareError[] }, plant: Plant): { hidden: number; caught: number } {
  const { caught, rest } = plantCaught(output.errors, plant);
  output.errors = rest;
  return { hidden: 1, caught: caught ? 1 : 0 };
}

/** What an accepted piece of this section changes: the passage's state, the book's counts, and the next task. */
export function shelfAfter(env: ShelfEnv, o: { task: any; taskId: string; who: string; model: string; output: any; price: number }): Prepared[] {
  const { task, who, model } = o, b = task.shelf as string, n = task.passage as number, q = (sql: string, ...v: unknown[]) => env.DB.prepare(sql).bind(...v);
  if (task.section === "terms") {
    const t = o.output;
    const words = findWords(`${task.book.title} ${task.book.author} ${t.title_ar} ${t.author_ar}`);
    return [
      q("INSERT OR IGNORE INTO shelf_words (word, book) SELECT value, ?2 FROM json_each(?1) WHERE EXISTS (SELECT 1 FROM shelf WHERE id = ?2 AND terms IS NULL)", JSON.stringify(words), b),
      q("UPDATE shelf SET terms = ?, title_ar = ?, author_ar = ?, find = find || ' ' || ? WHERE id = ? AND terms IS NULL", JSON.stringify({ ...t, by: who }), t.title_ar, t.author_ar, words.join(" "), b),
    ];
  }
  // The submission this batch has just written.
  const SUB = "(SELECT MAX(id) FROM submissions WHERE task_id = ? AND owner = ?)";
  // A report accepted days later, or a passage taken back and done again, must not move one that went on without it:
  // each step asks for the state it starts from, and the next task opens only where this work is what stands now.
  const follow = (section: string, round: number, state: string, extra: string, vals: unknown[], price: number) => {
    const id = `${section}/${b}/${pid(n)}-${round}`;
    return q(`INSERT INTO tasks (id, section, payload, price, data_version) SELECT ?, ?, json_set(?, '$.sub', p.sub${extra}), ?, 'shelf' FROM shelf_passages p WHERE p.book = ? AND p.n = ? AND p.state = ? AND p.round = ? AND ${section === "mend" ? "p.checked_by" : "p.by"} = ? ON CONFLICT (id) DO UPDATE SET payload = excluded.payload, status = 'open' WHERE tasks.status = 'unresolved'`,
      id, section, JSON.stringify({ id, section, shelf: b, n, round }), ...vals, price, b, n, state, round, who);
  };
  const cmp = comparePrice(task.paras.join(" ").split(/\s+/).length);
  if (task.section === "translate") return [
    q(`INSERT INTO shelf_passages (book, n, state, round, sub, hands, by, model) VALUES (?, ?, 'draft', 1, ${SUB}, json_array(?), ?, ?) ON CONFLICT (book, n) DO NOTHING`, b, n, o.taskId, who, who, who, model),
    q("UPDATE shelf SET translated = (SELECT COUNT(*) FROM shelf_passages WHERE book = ?1) WHERE id = ?1", b),
    follow("compare", 1, "draft", "", [], cmp),
  ];
  const count = q("UPDATE shelf SET checked = (SELECT COUNT(*) FROM shelf_passages WHERE book = ?1 AND state = 'checked') WHERE id = ?1", b);
  if (task.section === "compare") {
    const errors = o.output.errors.length, state = !errors ? "checked" : task.round >= MAX_ROUNDS ? "disputed" : "marked";
    return [
      q("UPDATE shelf_passages SET state = ?, checked_by = ?, checked_model = ?, updated_at = datetime('now') WHERE book = ? AND n = ? AND state = 'draft' AND round = ?", state, who, model, b, n, task.round), count,
      ...(state === "marked" ? [follow("mend", task.round, "marked", `, '$.err', ${SUB}`, [o.taskId, who], o.output.reads === "translated" ? cmp * 2 : Math.max(3, Math.min(10, 2 + 2 * errors)))] : []),
    ];
  }
  return [
    q(`UPDATE shelf_passages SET state = 'draft', round = ?, sub = ${SUB}, hands = json_insert(hands, '$[#]', ?), by = ?, model = ?, checked_by = NULL, checked_model = NULL, updated_at = datetime('now') WHERE book = ? AND n = ? AND state = 'marked' AND round = ?`, task.round + 1, o.taskId, who, who, who, model, b, n, task.round), count,
    follow("compare", task.round + 1, "draft", "", [], cmp),
  ];
}

/** Work taken back after a challenge: the passage goes back to the start, and what was waiting on it closes. */
export function shelfRevoke(env: ShelfEnv, taskId: string): Prepared[] {
  const [section, book, p] = taskId.split("/"), n = Number((p ?? "").slice(1, 5));
  if (!SHELF_SECTIONS.has(section)) return [];
  if (section === "terms") return [env.DB.prepare("UPDATE shelf SET terms = NULL WHERE id = ? AND next = 1").bind(book)];
  const at = `${book}/${pid(n)}`;
  return [
    env.DB.prepare("DELETE FROM shelf_passages WHERE book = ? AND n = ?").bind(book, n),
    env.DB.prepare("UPDATE tasks SET status = 'unresolved' WHERE id IN (SELECT id FROM tasks WHERE (id >= ?1 AND id < ?2) OR (id >= ?3 AND id < ?4))").bind(`compare/${at}-`, `compare/${at}.`, `mend/${at}-`, `mend/${at}.`),
    // A fresh translation of the same passage by another hand: the old row reopens.
    env.DB.prepare("UPDATE tasks SET status = 'open' WHERE id = ?").bind(`translate/${at}`),
    env.DB.prepare("UPDATE shelf SET translated = (SELECT COUNT(*) FROM shelf_passages WHERE book = ?1), checked = (SELECT COUNT(*) FROM shelf_passages WHERE book = ?1 AND state = 'checked') WHERE id = ?1").bind(book),
  ];
}

/** Passages nobody has taken and books whose names nobody has fixed: open tasks that are not rows yet. */
export async function shelfCounts(env: ShelfEnv): Promise<{ section: string; status: string; n: number }[]> {
  // The books whose names someone holds or has sent are few: they are taken off the count of those with no names yet.
  const r = await env.DB.prepare("SELECT COALESCE(SUM(passages - next + 1), 0) AS n, SUM(terms IS NULL) - (SELECT COUNT(*) FROM tasks t JOIN shelf b ON b.id = substr(t.id, 7) WHERE t.id >= 'terms/' AND t.id < 'terms0' AND b.terms IS NULL) AS names FROM shelf WHERE kind = 'translated'").first<{ n: number; names: number | null }>();
  return [{ section: "translate", status: "open", n: r?.n ?? 0 }, { section: "terms", status: "open", n: r?.names ?? 0 }].filter((x) => x.n);
}
/** What a book has left, for the weight of its last tasks (rewards.ts). */
export async function shelfLeft(env: ShelfEnv, taskId: string): Promise<{ n: number; total: number } | null> {
  return env.DB.prepare("SELECT passages - checked AS n, passages AS total FROM shelf WHERE id = ?").bind(taskId.split("/")[1] ?? "").first<{ n: number; total: number }>();
}

/** Each shelf in each language, with its counts: read from one index, and kept for a few minutes by the caller. */
export async function shelfSums(env: ShelfEnv) {
  return (await env.DB.prepare("SELECT subject, lang, COUNT(*) AS books, SUM(passages) AS passages, SUM(translated) AS translated, SUM(checked) AS checked, SUM(checked = passages) AS whole FROM shelf WHERE kind = 'translated' GROUP BY subject, lang").all<Sum>()).results;
}
export interface Sum { subject: string; lang: string; books: number; passages: number; translated: number; checked: number; whole: number }

const LIST = 60;
/** Until an agent fixes the names, a book goes by the Arabic title its list gives it (meta.ar). */
const card = (b: Book) => ({ id: b.id, title: b.title, title_ar: b.title_ar ?? JSON.parse(b.meta).ar?.[0] ?? null, author: b.author, author_ar: b.author_ar ?? JSON.parse(b.meta).ar?.[1] ?? null, lang: b.lang, subject: b.subject, year: JSON.parse(b.meta).year ?? null, cover: JSON.parse(b.meta).cover ?? null, passages: b.passages, words: b.words, translated: b.translated, checked: b.checked });
/** The shelves with their counts, and one page of books: those furthest along first. */
export async function shelfList(env: ShelfEnv, url: URL, sums: () => Promise<Sum[]> = () => shelfSums(env)) {
  const subject = url.searchParams.get("subject"), lang = url.searchParams.get("lang"), q = (url.searchParams.get("q") ?? "").trim().slice(0, 60), page = Math.max(0, Math.min(2000, Number(url.searchParams.get("page") ?? 0) || 0));
  const where = ["s.kind = 'translated'"], args: unknown[] = [];
  const of = (subject ?? "").split(",").filter((x) => /^[a-z]{2,20}$/.test(x)).slice(0, 8); // one shelf, or a hall's few
  if (of.length) { where.push(`s.subject IN (${of.map(() => "?").join(",")})`); args.push(...of); }
  if (lang) { where.push("s.lang = ?"); args.push(lang); }
  // A search: the longest word is a range of the word table, the others are looked for in the books it gives.
  const ask = askWords(q), from = ask.length ? "(SELECT DISTINCT book FROM shelf_words WHERE word >= ? AND word < ?) w CROSS JOIN shelf s ON s.id = w.book" : "shelf s";
  for (const w of ask.slice(1)) { where.push("instr(' ' || s.find, ' ' || ?) > 0"); args.push(w); }
  if (ask.length) args.unshift(ask[0], ask[0] + "\uffff");
  const W = where.join(" AND "), shelves = await sums();
  // Something was typed, but nothing that can be a word of a title.
  if (q && !ask.length) return { books: [], total: 0, page, size: LIST, shelves };
  const [books, total] = await Promise.all([
    env.DB.prepare(`SELECT s.* FROM ${from} WHERE ${W} ORDER BY (s.translated * 1.0 / s.passages) DESC, s.pop DESC, s.id LIMIT ${LIST} OFFSET ?`).bind(...args, page * LIST).all<Book>(),
    ask.length ? env.DB.prepare(`SELECT COUNT(*) AS n FROM ${from} WHERE ${W}`).bind(...args).first<{ n: number }>()
      : { n: shelves.filter((x) => (!of.length || of.includes(x.subject)) && (!lang || x.lang === lang)).reduce((a, x) => a + x.books, 0) },
  ]);
  return { books: books.results.map(card), total: total?.n ?? 0, page, size: LIST, shelves };
}

/** The book's cover as kept in a pack (meta.cv), for the books whose picture is not a file of the site. */
export async function shelfCover(env: ShelfEnv, id: string): Promise<string | null> {
  const r = await env.DB.prepare("SELECT json_extract(meta, '$.cv') AS cv FROM shelf WHERE id = ?").bind(id).first<{ cv: string | null }>();
  return r?.cv ?? null;
}

/** The exact text of the verses and narrations a translation points at, by marker: «quran:2:255» → its words. */
async function sacredTexts(env: ShelfEnv, texts: string[], hadith: (id: string) => Promise<string | null>): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const m of texts.join("\n").matchAll(SACRED)) {
    const key = m[0].slice(2, -2);
    if (key in out) continue;
    if (m[4]) { const t = await hadith(m[4]); if (t) out[key] = t; continue; }
    const s = Number(m[1]), a = Number(m[2]), b = Math.min(Number(m[3] ?? m[2]), a + 19), ids = Array.from({ length: b - a + 1 }, (_, i) => `quran/${s}:${a + i}`);
    const rows = new Map((await env.DB.prepare(`SELECT id, display FROM quotes WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<{ id: string; display: string }>()).results.map((r) => [r.id, r.display]));
    if (ids.every((i) => rows.has(i))) out[key] = ids.map((i) => rows.get(i)).join(" ");
  }
  return out;
}

/** One book: what it is, its chapters and how far each is; with a chapter or passages asked for, their two texts. */
export async function shelfBook(env: ShelfEnv, id: string, from: number, get: Get, hadith: (id: string) => Promise<string | null>) {
  const b = await bookOf(env, id);
  if (!b) return null;
  const idx: BookIndex = await get(b.idx), fixed = JSON.parse(b.terms ?? "null");
  const states = (await env.DB.prepare("SELECT n, state, round, sub, by, model, checked_by, checked_model, updated_at FROM shelf_passages WHERE book = ? ORDER BY n").bind(id).all<any>()).results;
  const at = new Map(states.map((s) => [s.n, s]));
  const chapters = idx.chapters.map((c, i) => {
    const to = (idx.chapters[i + 1]?.from ?? b.passages + 1) - 1;
    let translated = 0, checked = 0;
    for (let n = c.from; n <= to; n++) { const s = at.get(n); if (s) translated++; if (s?.state === "checked") checked++; }
    return { title: c.title, title_ar: fixed?.chapters?.[i] ?? null, from: c.from, to, translated, checked };
  });
  // A page shows one chapter, or a run of passages of it when it is long.
  const first = Math.max(1, Math.min(b.passages, from)), ch = chapters.find((c) => first >= c.from && first <= c.to), end = Math.min(first + 7, ch?.to ?? b.passages);
  const passages = await Promise.all(Array.from({ length: end - first + 1 }, async (_, i) => {
    const n = first + i, s = at.get(n), t = (await get(idx.at[n - 1])) as { paras: string[]; kinds: string; pics?: unknown[] };
    return { n, paras: t.paras, kinds: t.kinds, ...(t.pics ? { pics: t.pics } : {}), words: idx.words[n - 1], state: s?.state ?? (n < b.next ? "taken" : "open"), ...(s ? { ar: await wordsOf(env, s.sub), by: s.by, model: s.model, checked_by: s.checked_by, checked_model: s.checked_model, round: s.round } : {}) };
  }));
  const people = new Map<string, { translated: number; checked: number }>();
  for (const s of states) {
    const p = (h: string) => people.get(h) ?? (people.set(h, { translated: 0, checked: 0 }), people.get(h)!);
    p(s.by).translated++; if (s.checked_by) p(s.checked_by).checked++;
  }
  return {
    ...card(b), meta: JSON.parse(b.meta), terms: fixed ? { by: fixed.by, list: fixed.terms } : null, chapters, from: first, to: end, data: passages,
    states: Object.fromEntries(states.map((s) => [s.n, s.state])),
    people: [...people].map(([handle, x]) => ({ handle, ...x })).sort((x, y) => y.translated + y.checked - x.translated - x.checked),
    sacred: await sacredTexts(env, passages.flatMap((p) => p.ar ?? []), hadith),
  };
}

/** How a passage is translated: by its meaning. The examples are from a translation withdrawn for being word for word. */
const HOW = `Translate the MEANING, not the words. Your reader knows no foreign language and must feel the book was written in Arabic.
1. Read the whole passage first, with what comes before it. What happens, who speaks to whom, in what mood, and where is the joke?
2. Put the original aside and tell it in Arabic, as a good Arabic writer would tell it to this book's readers: a children's tale simply and warmly, an essay firmly, a science book plainly.
3. An idiom, a saying, a joke, a play on words: never its words. Give what an Arab would say in that place. A play on words needs one Arabic word that does both jobs: look for it first, and build the lines around it, changing the thing played on if you must. If the joke is gone when the original is covered, it is not yet translated.
   "Explain yourself!" … "I can't explain myself, because I'm not myself"
     bad:  «اشرحي نفسكِ!» … «لا أستطيع أن أشرح نفسي، لأنني لست نفسي»
     good: «أفصحي عمّا في نفسكِ!» … «وكيف أفصح عمّا في نفسي، وأنا لست نفسي؟»
   Alice went on, half to herself      bad: تابعت أليس، نصف حديث لنفسها      good: ومضت أليس في كلامها كأنها تحدّث نفسها
   she was beginning to get very tired of sitting      bad: بدأ الملل يتسلل إليها من جلوسها      good: ضجرت من طول الجلوس
4. Build the sentence the Arabic way: the verb usually first, joined with و and ف and ثم, the speaker before the speech (قالت أليس: «…») or left out where it is clear, and no dashes to cut a sentence as English does.
5. Verse that rhymes or is sung is verse in Arabic too, with a rhyme: keep its sense and its fun, not its words.
6. Then read your Arabic alone, from start to end. Every sentence through which you can hear the foreign one, write again.
7. Last, go back to the original, sentence by sentence: is everything it says in your Arabic, and nothing else? A free translation slips in small words: seldom is not never («قلّما», not «ما كان قط»), a date, who does it to whom, a doubt, an irony, old people (كبار السن) who are not the ancients (القدماء). Mend the meaning without going back to the foreign words.
A program looks for the signs of a word-for-word translation, and another contributor's agent judges how it reads and what it missed.`;

/** What the agent is told to do (the desk's brief). */
export function shelfBrief(task: any): string[] {
  const book = `Book: «${task.book.title}», by ${task.book.author} (${task.book.lang})${task.book.title_ar ? `, in Arabic «${task.book.title_ar}»` : ""}.`;
  if (task.section === "terms") return [
    'Fix one Arabic form for each name of this book before anyone translates it. Send { task, title_ar, author_ar, ' + (task.chapters ? "chapters: [<each chapter title in Arabic, in order>], " : "") + 'terms: [{ src: "<the name as the book writes it>", ar: "<its Arabic form>", forms?: ["<another form of it, such as a plural>"] } or { src, skip: "<why it needs no fixed form>" }] }. Answer every entry of "names"; add up to 40 terms of the book\'s own subject from "opening". Use the form Arabic readers know where there is one (لندن، أفلاطون), else write it by its sound. A name that means something is named as an Arabic storyteller would name it, never word for word: the Knave of Hearts is a playing card, ولد القلوب; a footman who is a fish is الخادم السمكة, not خادم السمك. A common word that only stands at the head of a sentence is skipped: it must not be fixed for the whole book. Check with: dhad check <file>.',
    book];
  const passage = `${book} Passage ${task.passage} of ${task.book.passages}. Fixed names in it: ${task.terms.length ? task.terms.map((t: Term) => `${t.src} = ${t.ar}`).join("; ") : "none"}.`;
  if (task.section === "translate") return [
    HOW,
    'Send { task, hard: [{ src: "<phrase of the original, copied>", means: "<what it means here, in Arabic>", ar: "<how your translation says it, copied>" }], ar: ["<paragraph 1>", "<paragraph 2>", …] }. "hard": at least three phrases whose words one by one would mislead an Arabic reader; work them out before you write, and copy their "ar" from your finished translation, last. "ar": one item for each item of "paras", in the same order ("kinds" says p paragraph, h heading, v verse: a line for each line, or for each two). Everything the passage says is there and nothing is added: no notes, no summary; but the sentences inside a paragraph are yours to join, split and reorder. Use the fixed names. Keep numbers written in digits as digits. A verse of the Quran or a hadith is never translated back: write {{quran:2:255}}, {{quran:2:255-257}} or {{hadith:bukhari/1}} and the site puts the exact text in. If a fixed name cannot stand in the sentence, say why in "exceptions": [{ src, why }]. Check with: dhad check <file>. Another contributor\'s agent then compares it with the original.',
    passage + (task.before ? " \"before\" is what comes just before it." : "")];
  if (task.section === "compare") return [
    'First read the Arabic alone ("ar"), from start to end, without the original: would an Arabic reader think it was written in Arabic? Then compare it with the original ("paras"), paragraph by paragraph. Send { task, reads: "natural" | "translated", weakest: { p, ar: "<the sentence that reads least like Arabic, copied>", why }, read: [1, 2, … every paragraph], errors: [{ p: <paragraph number>, kind: "missing" | "added" | "meaning" | "number" | "name" | "arabic" | "literal", src: "<words of the original, copied>", ar: "<words of the translation, copied>", note: "<what is wrong>", fix: "<better wording, optional>" }] }. "missing" needs src, "added" and "arabic" need ar, the others both. "literal" is for words put over one by one where Arabic says it another way: an idiom, a joke or a play on words that no longer works, the foreign order of a sentence, «قالت أليس» after the speech again and again; it needs "fix", the wording a good Arabic writer would use. "arabic" is for wrong Arabic. A sentence said freely is right when the meaning is all there: never mark it for leaving the words of the original. Does it read "translated"? Say so: the passage is then written again. Nothing to mark? Send errors: []. Some comparisons carry one mistake put there by the site; a reply that misses it earns nothing and does not count. Check with: dhad check <file>.',
    passage];
  return [
    ...(task.rewrite || task.errors.some((e: CompareError) => e.kind === "literal") ? [HOW] : []),
    (task.rewrite ? "The comparison found that this passage reads as a translation: write it again from its meaning, the marked paragraphs (\"errors\") and any other that needs it. Send" : 'Correct the paragraphs the comparison marked ("errors"). Send') + ' { task, ar: { "<paragraph number>": "<the whole paragraph, corrected>" }, kept: [{ p, why }] }. Read the original yourself: where the translation was right, keep it and say why in "kept".' + (task.rewrite ? "" : " Change nothing else.") + ' Check with: dhad check <file>. It is then compared again.',
    `${passage} Marked paragraphs: ${[...new Set(task.errors.map((e: CompareError) => e.p))].join(", ")}.`];
}
