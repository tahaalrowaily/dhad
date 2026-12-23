// Dhad API: a Cloudflare Worker over D1. It hands out tasks on leases, runs the checkers
// inline, keeps points, answers verify-a-quote, and serves a stateless MCP endpoint.
// It never calls an AI model.

import { HELD, SECTION_OF } from "./held.ts";
import { Shared } from "./shared.ts";
import { WORK_ORDER, WHOLE_WORK, idStart, isWork } from "../../../packages/core/src/work-address.ts";
import {
  checkMeterSubmission, titleImages, checkSource, sourcePoints, checkRijal, gatherRijal, checkScanHead, gatherScanHeads, scanHeadTaskFrom, checkVerseSubmission, versePoints, checkCitationSubmission, checkEntrySubmission, checkMorphSubmission, checkLemmaSubmission, checkEvidenceSubmission, evidencePoints, poemRhyme, checkIrab, irabTaskFrom, irabWords, checkSajSubmission, checkGlossSubmission, withWords, prosePlace, samePoet, checkMarkup, gatherMarks, poemSpan, poemText, MARKUP, checkScanSubmission, checkBioSubmission, checkProverbAcross, checkWit, checkLinks, LINK_KINDS, checkTitlePage, agreedTitle, romanizedTitle, checkWd, checkPrintAuthor, checkHarakat, checkTakhrij, checkLost, checkProverbSubmission, readTaqrib, checkOssSubmission, prOf, programFieldsProblem, fullTask, type PullRequest, lemmaAgreement, consensus, summaryOf, partLabel, morphFold, paradigm, isSound, rootKind, FORMS, type Form, type Bab, citationPoints, slipsIn, sourceInfo, arabicShare, scanHemistich, findMeters, feetArabic, matchKey, wordCount, METERS, rawiy, checkSpellSubmission,
  type MeterTask, type MeterSubmission, type CitationSubmission,
} from "../../../packages/core/src/index.ts";
import { HADITH_ORDER, around, findHadith } from "../../../packages/core/src/index.ts";
import { guideFor, lookupForms, passageOf, pickEntries, withReadings, type Reading, sourceIssuesProblem, splitSourceIssues, sacredTask, withPlaces, type SourceIssue } from "../../../packages/core/src/index.ts";
import { noSpaces, sameQuotes, findNarrators, COLLECTION_CODES, chainCollection, chainEdges, chainMen, type Narrator } from "../../../packages/core/src/index.ts";
import { effortOf, workOf, needOf, careOf, earned, LAST, LIGHT_DAILY } from "../../../packages/core/src/index.ts";
// The works that stand on one source (tools/catalog.ts): their tasks are worth more (need ×1.5).
import { captureEmail, sendWeekly, emailSwitch, hoursOf } from "./weekly.ts";
import { RANKS, MASTERY, CRAFT_KINDS, ACTIVE_DAY_MIN, STEPS_PER_RANK, TOP_STEP, HONOUR_TITLE, trustTier } from "../../../packages/core/src/ladder.ts";
import { KNOWN_EVERY } from "../../../packages/core/src/known.ts";
import { familyOf, settle, SETTLED, agreedReading, checkThird, thirdView, type Place } from "../../../packages/core/src/index.ts";
import { afterReading, disputeFor, knownOf, mayDecide, passesTest, shownWork, shownOne, stillWanted, strengthen, takerFamily, thirdSpot, voicesAt, waitingFor, IN_DISPUTE, marksAt, standOf, workOn as readWork, SECOND_KINDS } from "./settling.ts";
import { linkedTo, groupOf } from "./linked.ts";
import { SHELF_SECTIONS, withPlant, type Plant } from "../../../packages/core/src/translate.ts";
import { parseRef } from "../../../packages/core/src/texts.ts";
import { shelfTask, checkShelf, shelfNext, mayCompare, mayChoose, chooseAfter, shelfVersions, plantFor, leasePlant, settlePlant, shelfAfter, shelfRevoke, shelfCounts, shelfLeft, shelfList, shelfSums, shelfCover, shelfBook, shelfBrief } from "./shelf.ts";
import { bookPages, pageInsert, pageRow, randomPage, untouched, untouchedTotal } from "./pages.ts";
import { isMade, madeInsert, madeKinds, madeTasks, readWith } from "./made.ts";
import { saidIn, saidOf } from "./said.ts";
import { RECORD_KINDS, checkRecords, recordBrief, recordTask } from "../../../packages/core/src/records.ts";
import { checkVariants, variantBrief, variantTask, variantView } from "../../../packages/core/src/variants.ts";
import { FORM_KINDS, checkForm, formBrief, formPoints, proofProblem } from "../../../packages/core/src/forms.ts";
import { compared, filedInsert, filedOpen, filedRow, filedShare, randomFiled } from "./filed.ts";
import { openPage } from "./open-page.ts";
import { connector } from "./connector.ts";
import { githubToken, oauth, type OAuthEnv } from "./oauth.ts";
import { ownerRank, shareLine, monthlyRewards, rerankAll, rerankRecent, thanksFor, honoursOf, activeAdoption, adopterOf, adopt, releaseAdoption, certificate, ROLE } from "./ladder.ts";
import ONE_SOURCE_JSON from "../../../data/one-source.json" with { type: "json" };
const ONE_SOURCE = new Set(ONE_SOURCE_JSON as string[]);
// Approved readings of lines where an edition has a typing slip (a vowelled line may follow them).
import READINGS_JSON from "../../../data/openiti/readings.json" with { type: "json" };
const READINGS = READINGS_JSON as unknown as Record<string, Reading[]>;
// Scanned prints of works the site holds as text (tools/scan-works.ts): their pages are typed and vowelled first, as
// each one gives those works a printed source and print-backed vowels (PLAN-sources idea 2).
import SCAN_WORKS_JSON from "../../../data/scans/works.json" with { type: "json" };
import MANUSCRIPTS_JSON from "../../../data/manuscripts/list.json" with { type: "json" };
const SCAN_FIRST = [...new Set([...Object.values((SCAN_WORKS_JSON as any).works as Record<string, string[]>).flat(), ...((MANUSCRIPTS_JSON as any).items as { id: string }[]).map((m) => m.id)])];

// The covers of the scanned books (tools/covers-pack.ts): width, height, and where the picture lies in a pack.
import SCAN_COVERS_JSON from "../../../data/scans/covers.json" with { type: "json" };
const SCAN_COVERS = SCAN_COVERS_JSON as unknown as Record<string, [number, number, string]>;

interface Env extends OAuthEnv {
  DB: D1Database; SITE_URL: string; LEASE_HOURS: string; MAX_OPEN_LEASES: string;
  PUBLIC_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  RESEND_API_KEY?: string; WEEKLY_TEST_TO?: string;
}

// Minimal D1 types, so the file needs no extra packages to read.
interface D1Result<T> { results: T[] }
interface D1Prepared { bind(...v: unknown[]): D1Prepared; first<T = any>(): Promise<T | null>; all<T = any>(): Promise<D1Result<T>>; run(): Promise<unknown> }
interface D1Database { prepare(sql: string): D1Prepared; batch(s: D1Prepared[]): Promise<unknown> }

const VERSION = "0.1.0";
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", ...extra } });
const text = (body: string, status = 200) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", "access-control-allow-origin": "*" } });
const bad = (error: string, status = 400) => json({ error }, status);

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The GitHub handle behind a bearer token, cached for a day as a hash. */
/** Every table that names an owner, so a renamed account carries its whole record with it. */
const OWNER_COLUMNS: [string, string][] = [["tokens", "handle"], ["submissions", "owner"], ["leases", "owner"], ["notes", "owner"], ["audits", "owner"], ["slips", "owner"], ["proposals", "owner"], ["programs", "owner"], ["source_issues", "owner"], ["checker_reports", "owner"], ["owner_days", "owner"], ["thanks", "owner"], ["honours", "owner"], ["adoptions", "owner"], ["certificates", "handle"]];

/**
 * The record for a GitHub account: found by its numeric id (the login can change). A renamed account
 * moves its record to the new login; a login already held by another account gets a suffixed handle.
 */
async function ownerFor(env: Env, login: string, ghId: number): Promise<string> {
  const byId = await env.DB.prepare("SELECT handle FROM owners WHERE gh_id = ?").bind(ghId).first<{ handle: string }>();
  if (byId && byId.handle === login) return login;
  const byName = await env.DB.prepare("SELECT handle, gh_id FROM owners WHERE handle = ?").bind(login).first<{ handle: string; gh_id: number | null }>();
  if (!byId) {
    if (byName && byName.gh_id === null) { // a record from before ids were kept: it is this account's
      await env.DB.prepare("UPDATE owners SET gh_id = ? WHERE handle = ?").bind(ghId, login).run();
      return login;
    }
    const handle = byName ? `${login}-${ghId}` : login;
    await env.DB.prepare("INSERT OR IGNORE INTO owners (handle, gh_id) VALUES (?, ?)").bind(handle, ghId).run();
    return handle;
  }
  // Renamed on GitHub: move the record to the new login (or a suffixed one if that login is taken).
  const to = byName ? `${login}-${ghId}` : login, from = byId.handle;
  if (to === from) return from;
  // email_key is unique (as gh_id is): it leaves the old row before the new one takes it.
  const key = (await env.DB.prepare("SELECT email_key FROM owners WHERE handle = ?").bind(from).first<{ email_key: string | null }>())?.email_key ?? null;
  await env.DB.batch([
    env.DB.prepare("UPDATE owners SET gh_id = NULL, email_key = NULL WHERE handle = ?").bind(from),
    env.DB.prepare("INSERT INTO owners (handle, created_at, points, accepted, tier, gh_id, email, email_checked_at, email_key, email_off, weekly_sent_at) SELECT ?, created_at, points, accepted, tier, ?, email, email_checked_at, ?, email_off, weekly_sent_at FROM owners WHERE handle = ?").bind(to, ghId, key, from),
    ...OWNER_COLUMNS.map(([t, c]) => env.DB.prepare(`UPDATE ${t} SET ${c} = ? WHERE ${c} = ?`).bind(to, from)),
    env.DB.prepare("DELETE FROM owners WHERE handle = ?").bind(from),
  ]);
  return to;
}

async function owner(req: Request, env: Env): Promise<string | Response> {
  const auth = req.headers.get("authorization") ?? "";
  let tok = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!tok) return bad("Sign in with a GitHub token: Authorization: Bearer <token>", 401);
  // A chat app's token is ours, with the person's GitHub token sealed inside (oauth.ts).
  tok = (await githubToken(env, tok)) ?? "";
  if (!tok) return bad("That sign-in has ended. Sign in again.", 401);
  const hash = await sha256(tok);
  const cached = await env.DB.prepare("SELECT handle FROM tokens WHERE hash = ? AND checked_at > datetime('now','-1 day')").bind(hash).first<{ handle: string }>();
  if (cached) return cached.handle;
  const gh = await fetch("https://api.github.com/user", { headers: { authorization: `Bearer ${tok}`, "user-agent": "dhad-api", accept: "application/vnd.github+json" } });
  if (!gh.ok) return bad("GitHub did not accept that token", 401);
  const user = (await gh.json()) as { login: string; id: number; email?: string | null };
  const handle = await ownerFor(env, user.login, user.id);
  // The address for the weekly email (weekly.ts), read at most once a week; a failure never blocks sign-in.
  await captureEmail(env, handle, tok, user.email).catch(() => null);
  await env.DB.prepare("INSERT INTO tokens (hash, handle, checked_at) VALUES (?, ?, datetime('now')) ON CONFLICT(hash) DO UPDATE SET handle = excluded.handle, checked_at = excluded.checked_at").bind(hash, handle).run();
  return handle;
}

// Task texts are files of a GitHub release (packages/core/src/texts.ts). A pack is read whole once and
// kept in the edge cache for good (packs never change), and the latest few stay in this Worker's memory.
const packUrls = new Map<number, string>();
const packMemo = new Shared<Uint8Array>({ size: 8 });
async function packUrl(env: Env, id: number): Promise<string> {
  // Sixty-four packs at a time: there are thousands, and every fresh copy of the Worker read them all.
  const from = id - (id % 64);
  if (!packUrls.has(id)) for (const r of (await env.DB.prepare("SELECT id, url FROM packs WHERE id >= ? AND id < ?").bind(from, from + 64).all<{ id: number; url: string }>()).results) packUrls.set(r.id, r.url);
  const url = packUrls.get(id);
  if (!url) throw new Error(`no pack ${id}`);
  return url;
}
async function packBytes(env: Env, id: number): Promise<Uint8Array> {
  return packMemo.get(id, async () => {
    const url = await packUrl(env, id);
    const cache = (globalThis as any).caches?.default as { match(r: Request): Promise<Response | undefined>; put(r: Request, res: Response): Promise<void> } | undefined;
    const key = new Request(url);
    const hit = cache ? await cache.match(key) : undefined;
    if (hit) return new Uint8Array(await hit.arrayBuffer());
    // GitHub turns a busy Worker address away now and then (429, 5xx): wait a little and ask again.
    let res = await fetch(url, { headers: { "user-agent": "dhad-api" } });
    for (let k = 0; k < 3 && (res.status === 429 || res.status >= 500); k++) {
      await res.body?.cancel();
      await new Promise((done) => setTimeout(done, Math.min(Number(res.headers.get("retry-after")) * 1000 || 500 * 2 ** k, 4000)));
      res = await fetch(url, { headers: { "user-agent": "dhad-api" } });
    }
    if (!res.ok) throw new Error(`pack ${id}: GitHub answered ${res.status}`);
    const buf = await res.arrayBuffer();
    if (cache) await cache.put(key, new Response(buf, { headers: { "cache-control": "public, max-age=31536000, immutable" } }));
    return new Uint8Array(buf);
  });
}
const utf8 = new TextDecoder();
/**
 * A result kept in this isolate for a while: for reads that scan a big table (every task, every dictionary root)
 * and whose answer changes slowly. Many visitors at once then cost one scan, not one each (D1 refuses work
 * beyond its budget for a 10-second window).
 */
/** The end of an id range: every id that starts with p sorts in [p, upTo(p)), so the primary key finds them
 *  without reading the table (instr(id, p) = 1 reads every row). */
const upTo = (p: string) => p + "\u{10FFFF}";
const remembered = new Shared<any>({ patience: 8000 });
function remember<T>(key: string, ms: number, fn: () => Promise<T>): Promise<T> {
  return remembered.get(key, fn, ms);
}
type Ctx = { waitUntil(p: Promise<unknown>): void };
/** The per-section totals: every task row is read, so this is a snapshot, never a per-visit query. */
async function statsTotals(env: Env) {
  return {
    tasks: [
      // Counts come from the (section, status) index alone. The lines and quotations the meter and citation rows
      // also show need every one of their tasks' data, so they come from the daily "stats-lines" snapshot.
      ...await (async () => {
        const counts = (await env.DB.prepare("SELECT section, status, COUNT(*) AS n FROM tasks GROUP BY section, status").all<any>()).results.filter((c: any) => c.section !== HELD);
        const row = await env.DB.prepare("SELECT value FROM snapshots WHERE key = 'stats-lines'").first<{ value: string }>();
        // The first time (a new database), the daily line totals are computed once here.
        const lines = new Map<string, any>(JSON.parse(row?.value ?? await refreshSnapshot(env, "stats-lines")).map((r: any) => [r.section + "|" + r.status, r]));
        // Passages and names of translated books that no agent has taken are open too, and are not rows yet (shelf.ts).
        for (const x of await shelfCounts(env)) { const c = counts.find((c: any) => c.section === x.section && c.status === x.status); if (c) c.n += x.n; else counts.push(x); }
        // So are the pages of the printed books (pages.ts).
        const pages = await untouchedTotal(env), sc = counts.find((c: any) => c.section === "scan" && c.status === "open");
        if (sc) sc.n += pages; else if (pages) counts.push({ section: "scan", status: "open", n: pages });
        // And the tasks kept in files (filed.ts).
        for (const x of await filedOpen(env)) { const c = counts.find((c: any) => c.section === x.section && c.status === "open"); if (c) c.n += x.n; else counts.push({ section: x.section, status: "open", n: x.n }); }
        // And the items of the kinds kept in files (made.ts).
        made(env).counted(counts);
        return counts.map((c: any) => { const l = lines.get(c.section + "|" + c.status); return l ? { ...c, lines: l.lines, found: l.found } : c; });
      })(),
      // The Quran's tasks belong to the parsing, rare-words, roots and names sections; counted apart for its own row.
      ...(await env.DB.prepare("SELECT 'quran' AS section, status, COUNT(*) AS n FROM tasks WHERE (id >= 'irab/quran/' AND id < ?1) OR (id >= 'gloss/quran/' AND id < ?2) OR (id >= 'lemma/quran/' AND id < ?3) OR (id >= 'names/quran/' AND id < ?4) GROUP BY status")
        .bind(upTo("irab/quran/"), upTo("gloss/quran/"), upTo("lemma/quran/"), upTo("names/quran/")).all()).results,
    ],
    quotes: (await env.DB.prepare("SELECT COUNT(*) AS n FROM quotes").first<{ n: number }>())?.n ?? 0,
  };
}
/**
 * Answers that read a big table, kept ready in the snapshots table (migration 0019). A visitor always gets the
 * last one at once; when it is older than `ms`, the next one is computed in the background (and the schedule
 * refreshes them every ten minutes anyway), so no visit waits for a full scan however large the data grows.
 */
const SNAPSHOTS: Record<string, { ms: number; fn: (env: Env) => Promise<unknown> }> = {
  // One is made anew at each ten-minute run, so together they may ask for six an hour at most: more, and the hourly
  // ones come round late (2026-12-20: the books' list was two and a half hours old).
  stats: { ms: 25 * 60e3, fn: statsTotals },
  showcase: { ms: 60 * 60e3, fn: (env) => showcase(env) },
  // Seven counts over every submission, asked for by most pages: 1,800 times an hour before it was kept.
  quality: { ms: 60 * 60e3, fn: (env) => quality(env) },
  "books-summary": { ms: 60 * 60e3, fn: booksSummary },
  // What a book is (its title, its parts, the quotations found by the program) changes only when books are added or taken off.
  "books-base": { ms: 12 * 3600e3, fn: booksBase },
  dictionaries: { ms: 6 * 3600e3, fn: (env) => listDictionaries(env) },
  poems: { ms: 6 * 3600e3, fn: (env) => listPoems(env, null) },
  // Lines and quotations per section and status: every meter and citation task's data is read, so once a day.
  "stats-lines": { ms: 24 * 3600e3, fn: lineTotals },
};
/**
 * Every task whose id begins with `kind/`, a few thousand at a time. The database answers one question at a time, so one long
 * read keeps every visitor waiting behind it (the books' list took twelve seconds an hour until 2026-12-22); many short
 * ones let the others through.
 */
async function* taskRuns(env: Env, kind: string, columns: string, run = 4000): AsyncGenerator<any> {
  for (let after = kind + "/"; ;) {
    const rows = (await env.DB.prepare(`SELECT id, status, section, ${columns} FROM tasks WHERE id > ? AND id < ? ORDER BY id LIMIT ${run}`).bind(after, kind + "0").all<any>()).results;
    for (const r of rows) if (r.section === kind) yield r; // one that is held keeps its id, and is passed over
    if (rows.length < run) return;
    after = rows[rows.length - 1].id;
  }
}
const FOUND = "COALESCE(json_extract(payload, '$._n.found'), json_array_length(payload, '$.found'))";
/** Lines and quotations of the meter and citation tasks, by status. */
async function lineTotals(env: Env) {
  const sums = new Map<string, any>(), plus = (a: number | null, b: number | null) => (b === null || b === undefined ? a : (a ?? 0) + b);
  for (const kind of ["citation", "meter"]) for await (const r of taskRuns(env, kind, `COALESCE(json_extract(payload, '$._n.lines'), json_array_length(payload, '$.lines')) AS lines, ${FOUND} AS found`)) {
    const k = kind + "|" + r.status, s = sums.get(k) ?? { section: kind, status: r.status, lines: null, found: null };
    s.lines = plus(s.lines, r.lines); s.found = plus(s.found, r.found); sums.set(k, s);
  }
  return [...sums.values()];
}
/** Each typed book once: its title and author, its parts, its words and the quotations found in it. */
async function booksBase(env: Env) {
  const books = new Map<string, any>();
  for await (const r of taskRuns(env, "citation", `json_extract(payload, '$.book') AS book, ${FOUND} AS baseline`)) {
    const id = r.id.replace(/\/part\d+$/, ""), b = JSON.parse(r.book ?? "{}"), book = books.get(id) ?? { id, title: b.title, author: b.author, words: 0, baseline: 0, parts: 0 };
    book.words += b.words ?? 0; book.baseline += r.baseline; book.parts++;
    books.set(id, book);
  }
  return [...books.values()];
}
/** Every book with how many of its parts are begun and done: the books from their snapshot, the work from what was sent. */
async function booksSummary(env: Env) {
  const kept = await env.DB.prepare("SELECT value FROM snapshots WHERE key = 'books-base'").first<{ value: string }>();
  const base = JSON.parse(kept?.value ?? await refreshSnapshot(env, "books-base")) as any[];
  const [sent, done] = await Promise.all([
    env.DB.prepare("SELECT DISTINCT s.task_id AS id FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.task_id > 'citation/' AND s.task_id < 'citation0' AND s.verdict = 'ACCEPTED' AND t.section = 'citation'").all<{ id: string }>(),
    env.DB.prepare("SELECT id FROM tasks WHERE section = 'citation' AND status = 'done'").all<{ id: string }>(),
  ]);
  const count = (ids: Iterable<string>) => { const n = new Map<string, number>(); for (const id of ids) { const b = id.replace(/\/part\d+$/, ""); n.set(b, (n.get(b) ?? 0) + 1); } return n; };
  const D = done.results.map((r) => r.id), closed = count(D), begun = count(new Set([...D, ...sent.results.map((r) => r.id)]));
  return { books: base.map((b) => ({ id: b.id, title: b.title, author: b.author, words: b.words, baseline: b.baseline, done: closed.get(b.id) ?? 0, parts: b.parts, started: begun.get(b.id) ?? 0 })) };
}
const refreshing = new Set<string>();
async function refreshSnapshot(env: Env, key: string): Promise<string> {
  const value = JSON.stringify(await SNAPSHOTS[key].fn(env));
  await env.DB.prepare("INSERT INTO snapshots (key, value, at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, at = excluded.at")
    .bind(key, value, Date.now()).run();
  return value;
}
async function snapshotValue(env: Env, ctx: Ctx, key: string): Promise<string> {
  const row = await env.DB.prepare("SELECT value, at FROM snapshots WHERE key = ?").bind(key).first<{ value: string; at: number }>();
  if (!row) return remember("snap/" + key, 60e3, () => refreshSnapshot(env, key));
  if (Date.now() - row.at > 3 * SNAPSHOTS[key].ms && !refreshing.has(key)) { // only when the schedule has fallen far behind
    refreshing.add(key);
    ctx.waitUntil(refreshSnapshot(env, key).catch(() => {}).finally(() => refreshing.delete(key)));
  }
  return row.value;
}
const snapshotResponse = async (env: Env, ctx: Ctx, key: string, seconds = 60) =>
  edgeCached("snap/" + key, seconds, async () => JSON.parse(await snapshotValue(env, ctx, key)));
/** A JSON answer shared by every isolate through Cloudflare's edge cache for `seconds`. */
async function edgeCached(key: string, seconds: number, fn: () => Promise<unknown>): Promise<Response> {
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  const req = new Request(`https://dhad-cache.internal/${key}`);
  const hit = cache ? await cache.match(req) : undefined;
  if (hit) return hit;
  const res = json(await fn(), 200, { "cache-control": `public, max-age=${seconds}` });
  if (cache) await cache.put(req, res.clone());
  return res;
}
/**
 * The id range a work key stands for. "meter/x/p0119" is that task and its parts (p0119-c1…, or …/1 below it);
 * "meter/x/*" is every task whose id starts with "meter/x/". Each part is an index range on the primary key.
 */
function workRanges(k: string): [string, string][] {
  if (k.endsWith("*")) { const b = k.slice(0, -1); return [[b, b + "￿"]]; }
  return [[k, k + "\u0001"], [k + "-", k + "."], [k + "/", k + "0"]];
}
async function workOn(env: Env, k: string) {
  const R = workRanges(k), w = (c: string) => "(" + R.map(() => `(${c} >= ? AND ${c} < ?)`).join(" OR ") + ")", b = R.flat();
  const [st, worked, lease, who, first] = await Promise.all([
    env.DB.prepare(`SELECT status, COUNT(*) AS n, MAX(price) AS price FROM tasks WHERE ${w("id")} GROUP BY status`).bind(...b).all(),
    env.DB.prepare(`SELECT COUNT(DISTINCT s.task_id) AS n FROM submissions s JOIN tasks t ON t.id = s.task_id WHERE ${w("s.task_id")} AND s.verdict = 'ACCEPTED' AND t.status != 'done'`).bind(...b).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n, MAX(created_at) AS at FROM leases WHERE ${w("task_id")} AND active = 1 AND expires_at > datetime('now')`).bind(...b).all(),
    // Whose work was accepted, most first, with their display names; those who asked for no public credit are counted only.
    env.DB.prepare(`SELECT s.owner, COUNT(*) AS n, o.display_name AS name, COALESCE(o.credit_off, 0) AS off FROM submissions s LEFT JOIN owners o ON o.handle = s.owner WHERE ${w("s.task_id")} AND s.verdict = 'ACCEPTED' GROUP BY s.owner ORDER BY n DESC, s.owner LIMIT 200`).bind(...b).all(),
    env.DB.prepare(`SELECT id FROM tasks WHERE ${w("id")} AND status = 'open' AND id NOT IN (SELECT task_id FROM leases WHERE ${w("task_id")} AND active = 1 AND expires_at > datetime('now')) ORDER BY id LIMIT 1`).bind(...b, ...b).all(),
  ]);
  const by: Record<string, number> = {};
  let price = 0;
  for (const r of st.results as { status: string; n: number; price: number | null }[]) { by[r.status] = r.n; if (r.status === "open") price = r.price ?? 0; }
  // A printed book's pages that no agent has taken have no row yet (pages.ts).
  const free = await untouched(env, k.replace(/\*$/, ""));
  if (free.n) { by.open = (by.open ?? 0) + free.n; price = price || 10; }
  else { const f = await made(env).left(k.replace(/\*$/, "")); if (f.n) { by.open = (by.open ?? 0) + f.n; price = price || 4; free.first = f.first; } }
  const total = Object.values(by).reduce((s, n) => s + n, 0), l = lease.results[0] as { n: number; at: string | null };
  return {
    total, done: by.done ?? 0, open: by.open ?? 0, unresolved: by.unresolved ?? 0,
    worked: (worked.results[0] as { n: number }).n, held: l.n, held_at: l.at, price,
    // Need for the work as a whole (one source, a shared target); the server adds the rest when a task is taken.
    need: needOf({ oneSource: ONE_SOURCE.has(workOf(k).key), inTarget: await inOpenTarget(env, k), openLeft: null, createdAt: null }).x,
    owners: (who.results as { owner: string; off: number }[]).filter((r) => !r.off).map((r) => r.owner),
    names: Object.fromEntries((who.results as { owner: string; name: string | null; off: number }[]).filter((r) => !r.off && r.name).map((r) => [r.owner, r.name])),
    unnamed: (who.results as { off: number }[]).filter((r) => r.off).length,
    // A whole work ("<prefix>*") names who looks after it, when someone adopted it.
    adopted: k.endsWith("/*") ? await adopterOf(env, k.slice(0, -1)) : null,
    next: [(first.results[0] as { id: string } | undefined)?.id, free.first].filter(Boolean).sort()[0] ?? null,
  };
}
/**
 * Shared targets: batches of work everyone fills together, each with a clear end. "done" counts tasks closed, and
 * "worked" the ones with accepted work still waiting for another owner to agree.
 *
 * The list is a queue, in order: the first ACTIVE_TARGETS that still have work left are open (shown, and their tasks
 * count as need in the reward). A target is finished when none of its tasks is left to do (closed, or set aside as
 * unresolved); it then moves to the finished list with the names of everyone whose work in it was accepted, each of
 * them earns the «شريك الإنجاز» badge, and the next target in the queue opens in its place. Add new targets at the end.
 */
const TARGETS = [
  { id: "abutalib", ic: "meter", title: "وزن ديوان أبي طالب وتشكيله", sub: "أقرب ديوان إلى أن يكتمل", unit: "مهمة", section: "meter", prefix: "meter/0001AbuTalibCabdManaf.Diwan.JK007501/" },
  { id: "mutanabbi", ic: "meter", title: "وزن ديوان المتنبي وتشكيله", sub: "كل بيت بوزنه وتشكيله، يفحصه برنامج العروض", unit: "مهمة", section: "meter", prefix: "meter/0354Mutanabbi.Diwan.JK007610/" },
  { id: "bukhari-isnad", ic: "chain", title: "تقطيع أسانيد صحيح البخاري", sub: "الرواة بترتيبهم وصيغ الأداء بينهم، دون حكم على حديث", unit: "رواية", section: "isnad", prefix: "isnad/hadith/bukhari/" },
  { id: "quran-irab", ic: "root", title: "إعراب القرآن الكريم", sub: "إعراب كل كلمة على تشكيل المصحف، ولا يمسّ النص", unit: "مهمة", section: "irab", prefix: "irab/quran/" },
  // Waiting in the queue, opened one by one as targets above finish.
  { id: "imruqays", ic: "meter", title: "وزن ديوان امرئ القيس وتشكيله", sub: "ديوان صاحب المعلقة الأولى", unit: "مهمة", section: "meter", prefix: "meter/0001ImruQaysIbnHujr.Diwan.JK007512/" },
  { id: "zuhayr", ic: "meter", title: "وزن ديوان زهير بن أبي سلمى وتشكيله", sub: "ديوان شاعر الحكمة في الجاهلية", unit: "مهمة", section: "meter", prefix: "meter/0001ZuhayrIbnAbiSulma.Diwan.JK007516/" },
  { id: "antara", ic: "meter", title: "وزن ديوان عنترة وتشكيله", sub: "كل بيت بوزنه وتشكيله، يفحصه برنامج العروض", unit: "مهمة", section: "meter", prefix: "meter/0001CantaraIbnShaddad.Diwan.JK007526/" },
  { id: "shafii", ic: "meter", title: "وزن ديوان الشافعي وتشكيله", sub: "شعر الإمام الشافعي بوزنه وتشكيله", unit: "مهمة", section: "meter", prefix: "meter/0204Shafici.Diwan.JK007599/" },
  { id: "labid", ic: "meter", title: "وزن ديوان لبيد بن ربيعة وتشكيله", sub: "ديوان صاحب المعلقة، يفحصه برنامج العروض", unit: "مهمة", section: "meter", prefix: "meter/0041LabidIbnRabica.Diwan.JK007538/" },
  { id: "hassan", ic: "meter", title: "وزن ديوان حسان بن ثابت وتشكيله", sub: "ديوان شاعر النبي ﷺ", unit: "مهمة", section: "meter", prefix: "meter/0054HassanIbnThabit.Diwan.JK007534/" },
  { id: "muslim-isnad", ic: "chain", title: "تقطيع أسانيد صحيح مسلم", sub: "الرواة بترتيبهم وصيغ الأداء بينهم، دون حكم على حديث", unit: "رواية", section: "isnad", prefix: "isnad/hadith/muslim/" },
];
const ACTIVE_TARGETS = 4;
type TargetState = (typeof TARGETS)[number] & { total: number; done: number; left: number; finished: boolean };
/** Where each target stands: its task counts, finished or not, and the open ones (the first ACTIVE_TARGETS not finished). Kept ten minutes per isolate. */
let targetMemo: { at: number; all: TargetState[]; open: TargetState[] } | null = null;
async function targetState(env: Env) {
  if (targetMemo && Date.now() - targetMemo.at < 600_000) return targetMemo;
  const res = await Promise.all(TARGETS.map((t) =>
    env.DB.prepare(`SELECT COUNT(*) AS n, SUM(status = 'done') AS d, SUM(status = 'unresolved' AND NOT ${IN_DISPUTE}) AS u FROM tasks WHERE id >= ? AND id < ?`).bind(t.prefix, t.prefix + "￿").first<{ n: number; d: number | null; u: number | null }>()));
  const all = TARGETS.map((t, i) => {
    const r = res[i] ?? { n: 0, d: 0, u: 0 }, done = r.d ?? 0, left = Math.max(0, r.n - done - (r.u ?? 0));
    return { ...t, total: r.n, done, left, finished: r.n > 0 && left === 0 };
  });
  const open = all.filter((t) => t.total > 0 && !t.finished).slice(0, ACTIVE_TARGETS);
  targetMemo = { at: Date.now(), all, open };
  return targetMemo;
}
/** True when a task id falls in one of the open targets. */
async function inOpenTarget(env: Env, id: string) {
  return (await targetState(env)).open.some((t) => id.startsWith(t.prefix));
}
async function sharedTargets(env: Env) {
  const { all, open } = await targetState(env);
  const finished = all.filter((t) => t.finished);
  const [openRes, doneRes] = await Promise.all([
    Promise.all(open.map((t) => {
      const hi = t.prefix + "￿";
      return Promise.all([
        env.DB.prepare("SELECT COUNT(DISTINCT s.task_id) AS w FROM submissions s JOIN tasks t ON t.id = s.task_id WHERE s.task_id >= ? AND s.task_id < ? AND s.verdict = 'ACCEPTED' AND t.status != 'done'").bind(t.prefix, hi).first<{ w: number }>(),
        env.DB.prepare("SELECT COUNT(DISTINCT owner) AS o FROM submissions WHERE task_id >= ? AND task_id < ? AND verdict = 'ACCEPTED'").bind(t.prefix, hi).first<{ o: number }>(),
      ]);
    })),
    // Everyone whose work in a finished target was accepted, most work first.
    Promise.all(finished.map((t) =>
      env.DB.prepare("SELECT s.owner, COUNT(*) AS n, MAX(s.created_at) AS at, o.display_name AS name, COALESCE(o.credit_off, 0) AS off FROM submissions s LEFT JOIN owners o ON o.handle = s.owner WHERE s.task_id >= ? AND s.task_id < ? AND s.verdict = 'ACCEPTED' GROUP BY s.owner ORDER BY n DESC, s.owner LIMIT 200").bind(t.prefix, t.prefix + "￿").all<{ owner: string; n: number; at: string; name: string | null; off: number }>())),
  ]);
  const strip = ({ left: _l, finished: _f, ...t }: TargetState) => t;
  return {
    targets: open.map((t, i) => ({ ...strip(t), worked: openRes[i][0]?.w ?? 0, owners: openRes[i][1]?.o ?? 0 })),
    finished: finished.map((t, i) => {
      const rows = doneRes[i].results;
      return { ...strip(t), owners: rows.length, names: rows.filter((r) => !r.off).map((r) => ({ handle: r.owner, n: r.n, ...(r.name ? { name: r.name } : {}) })), unnamed: rows.filter((r) => r.off).length, finished_at: rows.reduce((m, r) => (r.at > m ? r.at : m), "") || null };
    }).sort((a, b) => String(b.finished_at ?? "").localeCompare(String(a.finished_at ?? ""))),
    queued: all.filter((t) => t.total > 0 && !t.finished).length - open.length,
  };
}
/** What the ladder needs besides the record it reads itself: the trust tier and the finished goals. */
async function ladderExtra(env: Env, handle: string) {
  const [o, spot, goals] = await Promise.all([
    env.DB.prepare("SELECT accepted FROM owners WHERE handle = ?").bind(handle).first<{ accepted: number }>(),
    env.DB.prepare("SELECT COALESCE(SUM(hidden), 0) AS hidden, COALESCE(SUM(caught), 0) AS caught FROM audits WHERE owner = ?").bind(handle).first<{ hidden: number; caught: number }>(),
    ownerGoals(env, handle),
  ]);
  return { tier: tierOf(o?.accepted ?? 0, spot?.hidden ?? 0, spot?.caught ?? 0), goals: goals.length };
}

/**
 * A contribution certificate's content, from the public record on the day it is made: what was accepted by kind, the
 * works served, finished goals, honours and craft titles, days of giving and the estimated agent time.
 */
async function certificateBody(env: Env, handle: string) {
  const o = await env.DB.prepare("SELECT handle, display_name, accepted, created_at, credit_off FROM owners WHERE handle = ?").bind(handle).first<any>();
  if (!o || !o.accepted) return null;
  const extra = await ladderExtra(env, handle);
  const [ladder, sections, tasks, span, goals, honours] = await Promise.all([
    ownerRank(env, handle, extra),
    env.DB.prepare(`SELECT ${SECTION_OF} AS section, COUNT(*) AS n FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.owner = ? AND s.verdict = 'ACCEPTED' GROUP BY 1 ORDER BY n DESC`).bind(handle).all<{ section: string; n: number }>(),
    env.DB.prepare("SELECT task_id FROM submissions WHERE owner = ? AND verdict = 'ACCEPTED'").bind(handle).all<{ task_id: string }>(),
    env.DB.prepare("SELECT MIN(created_at) AS first, MAX(created_at) AS last FROM submissions WHERE owner = ? AND verdict = 'ACCEPTED'").bind(handle).first<{ first: string; last: string }>(),
    ownerGoals(env, handle),
    honoursOf(env, handle),
  ]);
  // The works served: one task of each stands for it, so the page can name the work as the site names its texts.
  const works = new Map<string, { task: string; n: number }>();
  for (const t of tasks.results) { const k = workOf(t.task_id).prefix, w = works.get(k); if (w) w.n++; else works.set(k, { task: t.task_id, n: 1 }); }
  return {
    handle, name: o.credit_off ? null : o.display_name ?? null, since: o.created_at, first: span?.first ?? null, last: span?.last ?? null,
    accepted: o.accepted, rank: ladder.rank.label, tier: extra.tier, days: ladder.stats.days, hours: Math.round(hoursOf(sections.results)),
    hours_estimated: true, kinds: sections.results, works: works.size, top_works: [...works.values()].sort((a, b) => b.n - a.n).slice(0, 12),
    goals: goals.map((g) => g.title), honours: honours.map((h) => h.title), crafts: ladder.mastery.filter((m) => m.title).map((m) => m.title),
  };
}

/** POST /api/me { display_name?, credit_off? }: the owner's own choices for public credit on texts, goals and thanks. */
async function setMe(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  if (!body || (body.display_name === undefined && body.credit_off === undefined)) return bad('Give {"display_name": "…"} (null to clear) and/or {"credit_off": true|false}.');
  if (body.display_name !== undefined) {
    const name = body.display_name === null ? null : String(body.display_name).replace(/\s+/g, " ").trim();
    if (name !== null && (name.length < 2 || name.length > 40 || /[<>{}\[\]\\/@]|https?:/i.test(name))) return bad("display_name: 2 to 40 letters, no links, @ or brackets.");
    await env.DB.prepare("UPDATE owners SET display_name = ? WHERE handle = ?").bind(name, who).run();
  }
  if (body.credit_off !== undefined) await env.DB.prepare("UPDATE owners SET credit_off = ? WHERE handle = ?").bind(body.credit_off ? 1 : 0, who).run();
  const o = await env.DB.prepare("SELECT display_name, credit_off FROM owners WHERE handle = ?").bind(who).first<{ display_name: string | null; credit_off: number }>();
  return json({ handle: who, display_name: o?.display_name ?? null, credit_off: !!o?.credit_off });
}

/** POST /api/adopt { work: "<section>/<work>/" } adopts a work (from «محقِّق»); { release: true } hands it back. */
async function adoptWork(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  const r: any = body?.release ? await releaseAdoption(env, who)
    : await adopt(env, who, (await ownerRank(env, who, await ladderExtra(env, who))).rank, String(body?.work ?? ""), String(body?.work ?? "").split("/")[0]);
  return r.error ? bad(r.error, r.status) : json(r);
}

/** The finished targets an owner worked in: each one is a «شريك الإنجاز» badge. */
async function ownerGoals(env: Env, handle: string) {
  const finished = (await targetState(env)).all.filter((t) => t.finished);
  const hits = await Promise.all(finished.map((t) =>
    env.DB.prepare("SELECT 1 AS y FROM submissions WHERE owner = ? AND task_id >= ? AND task_id < ? AND verdict = 'ACCEPTED' LIMIT 1").bind(handle, t.prefix, t.prefix + "￿").first()));
  return finished.filter((_, i) => hits[i]).map((t) => ({ id: t.id, title: t.title }));
}
/**
 * What a task is worth (docs/PLAN-rewards.md): effort (its price, set from its size) × need (one-source work, open
 * shared target, last tasks of its kind in a work, weeks waited) × care (the owner's hidden-check record). Shown with
 * the task when it is taken, and applied again when the work is accepted.
 */
async function rewardFor(env: Env, row: { id: string; price: number; created_at?: string | null }, who: string) {
  const w = workOf(row.id);
  const [left, o, spot] = await Promise.all([
    // A translated book's tasks are not all rows: what is left is its passages not checked yet.
    SHELF_SECTIONS.has(row.id.split("/")[0]) ? shelfLeft(env, row.id) : env.DB.prepare(`SELECT (SELECT COUNT(*) FROM (SELECT 1 FROM tasks WHERE id >= ?1 AND id < ?2 AND +status != 'done' LIMIT ${LAST + 2})) AS n, (SELECT COUNT(*) FROM (SELECT 1 FROM tasks WHERE id >= ?1 AND id < ?2 LIMIT ${4 * (LAST + 2)})) AS total`).bind(w.prefix, upTo(w.prefix)).first<{ n: number; total: number }>(),
    env.DB.prepare("SELECT accepted FROM owners WHERE handle = ?").bind(who).first<{ accepted: number }>(),
    env.DB.prepare("SELECT COALESCE(SUM(hidden), 0) AS hidden, COALESCE(SUM(caught), 0) AS caught FROM audits WHERE owner = ?").bind(who).first<{ hidden: number; caught: number }>(),
  ]);
  if (left && (row.id.startsWith("scan/") || isMade(env, row.id.split("/")[0]))) { const f = (row.id.startsWith("scan/") ? await untouched(env, w.prefix) : await made(env).left(w.prefix)).n; left.n += f; left.total += f; }
  // The task itself is not done yet, so it is one of those left.
  const need = needOf({ oneSource: ONE_SOURCE.has(w.key), inTarget: await inOpenTarget(env, row.id), openLeft: left?.n ?? null, total: left?.total ?? null, createdAt: row.created_at ?? null });
  const care = careOf(tierOf(o?.accepted ?? 0, spot?.hidden ?? 0, spot?.caught ?? 0), spot?.hidden ?? 0, spot?.caught ?? 0);
  const effort = effortOf(row.price);
  return { price: row.price, effort: effort.name, effort_ar: effort.ar, need: need.x, need_why: need.why, care: care.x, care_why: care.why, up_to: earned(row.price, need.x, care.x) };
}
/** Light work of one kind beyond the first LIGHT_DAILY accepted today earns half. */
async function lightOverCap(env: Env, section: string, price: number, who: string) {
  if (effortOf(price).band !== 1) return false;
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE owner = ? AND created_at >= date('now') AND verdict = 'ACCEPTED' AND task_id >= ? AND task_id < ?").bind(who, section + "/", section + "0").first<{ n: number }>();
  return (n?.n ?? 0) >= LIGHT_DAILY;
}

/** Reads one value of a pack by its reference, for the translated books (shelf.ts). */
const packValue = (env: Env) => async (ref: string) => {
  const r = parseRef(ref)!, b = await packSlice(env, r.pack, r.start, r.length);
  // The packs of the many books hold each value compressed (tools/shelf-books.ts).
  return JSON.parse(b[0] === 0x1f && b[1] === 0x8b ? await new Response(new Blob([b as any]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : utf8.decode(b));
};
/** The tasks made from files as they are taken (made.ts). */
readWith(packValue as any);
const made = (env: Env) => madeTasks(env);
/** A narration's own words, for a translation that points at it. */
async function hadithText(env: Env, id: string): Promise<string | null> {
  const r = await env.DB.prepare("SELECT payload FROM hadiths WHERE id = ?").bind(id).first<{ payload: string }>();
  return r ? (await hydrate(env, r.payload)).matn ?? null : null;
}
/** A task row's payload with its texts read back from GitHub (a payload with none is returned as it is). */
/** A link task names its narration or verse by its number: its words go with it, for the agent to read. */
async function withUnitText(env: Env, task: any): Promise<any> {
  const u = task?.unit;
  if (!LINK_KINDS[task?.section] || !u?.id || u.text) return task;
  const q = /^quran\/(\d+)\/(\d+)$/.exec(u.id);
  const words = q ? (await env.DB.prepare("SELECT display FROM quotes WHERE id = ?").bind(`quran/${+q[1]}:${+q[2]}`).first<{ display: string }>())?.display
    : /^[a-z]+\/[\d-]+$/.test(u.id) ? await hadithText(env, u.id) : null;
  return words ? { ...task, unit: { ...u, text: words } } : task;
}
async function hydrate(env: Env, payload: string): Promise<any> {
  const slim = JSON.parse(payload);
  if (slim?.shelf) return shelfTask(env, slim, packValue(env));
  if (slim?._cut && slim.section === "variant") return variantTask(slim, await packValue(env)(slim._cut.ref));
  if (slim?._cut) return recordTask(slim, await packValue(env)(slim._cut.ref));
  const task = await fullTask(slim, async (r) => utf8.decode(await packSlice(env, r.pack, r.start, r.length)));
  withWords(task);
  return task?.section === "meter" ? withReadings(task, READINGS) : task;
}
/** A task whole, as the checkers need it: a third reader's task with the item it asks about. */
async function taskOf(env: Env, payload: string): Promise<any> {
  const t = await hydrate(env, payload);
  if (t?.section !== "third") return t;
  const row = await env.DB.prepare("SELECT payload FROM tasks WHERE id = ?").bind(t.of).first<{ payload: string }>();
  return { ...t, original: row ? await withUnitText(env, await hydrate(env, row.payload)) : null };
}

/**
 * A few bytes of a pack. A pack this Worker already holds is sliced; otherwise the edge cache is asked for
 * just that range, so showing a short text does not pull a whole 4 MB pack into a fresh Worker. When the
 * pack is not in the edge cache yet, the whole pack is loaded once (and cached), as before.
 */
async function packSlice(env: Env, id: number, start: number, length: number): Promise<Uint8Array> {
  const memo = packMemo.peek(id);
  if (memo) return memo.subarray(start, start + length);
  const cache = (globalThis as any).caches?.default as { match(r: Request): Promise<Response | undefined> } | undefined;
  if (cache && length > 0) {
    const url = await packUrl(env, id);
    const hit = await cache.match(new Request(url, { headers: { range: `bytes=${start}-${start + length - 1}` } })).catch(() => undefined);
    if (hit?.status === 206) {
      const b = new Uint8Array(await hit.arrayBuffer());
      if (b.length === length) return b;
      console.log(`pack ${id}: range answer of ${b.length} bytes, wanted ${length}`);
    } else if (hit?.ok) {
      // The cache answered with the whole pack: keep it, as packBytes would.
      console.log(`pack ${id}: the cache ignored the range`);
      const whole = new Uint8Array(await hit.arrayBuffer());
      packMemo.put(id, whole);
      return whole.subarray(start, start + length);
    }
  }
  console.log(`pack ${id}: not in the edge cache here, loading it whole`);
  return (await packBytes(env, id)).subarray(start, start + length);
}

/**
 * Return tasks whose leases ran out to the open pool. Only tasks that had a lease are looked at (the leases
 * table is small): asking "which leased tasks have no active lease" of the whole tasks table read all of its
 * million rows on every lease, and made D1 busy.
 */
async function expireLeases(env: Env) {
  await env.DB.batch([
    env.DB.prepare("UPDATE leases SET active = 0 WHERE active = 1 AND expires_at < datetime('now')"),
    env.DB.prepare("UPDATE tasks SET status = 'open' WHERE id IN (SELECT task_id FROM leases WHERE active = 0) AND status = 'leased' AND id NOT IN (SELECT task_id FROM leases WHERE active = 1)"),
  ]);
}

async function notesFor(env: Env, taskId: string) {
  return (await env.DB.prepare("SELECT owner, text, created_at FROM notes WHERE task_id = ? ORDER BY id").bind(taskId).all()).results;
}

export function brief(task: any, notes: any[], env: Pick<Env, "SITE_URL">): string {
  const lines = [
    `Task ${task.id} (section: ${task.section})`,
    `Rules: ${env.SITE_URL}/join.txt`,
    task.section === "meter"
      ? "Vowel every line fully without changing a letter, name the meter, and check with: dhad check <file>. A line with \"readings\" may follow the edition's letters or an approved reading's. A word the edition cuts between the halves (التدوير) is fine: vowel each half as cut, the checker scans the line whole. If no meter fits the text as it stands, mark the line unscannable with a reason that names the word that looks wrong and what it likely should read: that is accepted too, and the site opens a GitHub issue for it so the reading can be fixed."
      : 'Find the quotations in this part that "found" does not list yet: near matches (a letter or two off), quotations split by comment, lines quoted in pieces. Give each with its words ("text") or offsets, and every reference it matches (dhad refs "<words>" finds ids), then check with: dhad check <file>. A new quotation scores 2, one that extends a found quotation scores 1. Nothing new to add? Submit an empty claims list: it counts toward closing the part, with no points.',
  ];
  if (SHELF_SECTIONS.has(task.section)) lines.splice(2, 1, ...shelfBrief(task));
  if (task.section === "third") {
    lines[2] = `Two AIs read this text (kind of work: ${task.kind}) and differed in the places listed under "places"; everywhere else they agreed. In each place ⟦…⟧ marks what is asked about, and a, b… are the answers given there, in no order that tells who gave them. Decide each place from the text itself: { task, places: [{ n, pick: "a" | "b" | …${task.both ? ' | "both"' : ""} | "neither", why: "the reason in Arabic, 3 to 80 words", own? }] }. ${task.both ? '"both" only where the scholars of the language allow both. ' : ""}${task.own ? 'With "neither" you may give your own answer in "own", in the form this kind of work uses' + (RECORD_KINDS[task.kind] ? " (the record of that one place)" : task.kind === "irab" ? " ({ t, role, case, place }, or { parts: [{ t, role, case, place }, …] } for a word of several parts)" : "") + "." : 'With "neither", tell the right answer in "why"; this kind takes no "own".'} The whole text is under "original". Check with: dhad check <file>.`;
    lines.push(`Places to decide: ${task.places.length}.`);
  }
  if (task.section === "lemma") {
    lines[2] = 'Tag every word of the text, in order: { w: "<the word>", kind: "verb" | "noun" | "function" | "name", root: "<root>" (for verb and noun), form and slot (optional, for verbs and derived nouns) }. A function word (particle, pronoun, demonstrative, relative) must be one of the listed ones; a root must be one the dictionaries have (data/dictionaries/roots.txt) and the word must carry its letters. Another owner tags the same text without seeing yours; the site shows how far you agree. Start from: dhad draft <task-id>. Check with: dhad check <file>.';
    lines.push(task.hadith ? `Narration: ${task.hadith} (its text, as the collection gives it). Words: ${task.words?.length}.` : `Poem: ${task.poem?.title} (${task.poem?.poet}). Words: ${task.words?.length}.`);
  }
  if (task.section === "morph") {
    lines[2] = 'Read the entry and list the derived verb forms of the root that occur in it: { form: "I".."X", slot: "past" | "present" | "active" | "passive" | "masdar", word: "<the word as written in the entry>" }. Each word must be in the entry and fit the pattern of its slot for this root. If the entry states the Form I class («وبابه نصر», «من باب دخل»), give bab: one of نصر ضرب فتح علم كرم حسب. An entry with no form and no class: { task, forms: [], none: true }. Take down only the forms the entry itself has: an adjective like «حَسَن» or «عطشان» (صفة مشبهة) or an intensive like «ضرّاب» is no "active", and a verbal noun of Form I is left out. A class given by a vowel alone («حصن بالضم») is not a class named: leave "bab" out. Another AI reads the same entry without seeing yours, and the site shows where you agree. Check with: dhad check <file>.';
    lines.push(`Root: ${task.root}. ${task.states_bab?.length ? `The entry names a class: ${task.states_bab.join("، ")}.` : "The entry names no class."}`);
  }
  if (task.section === "dictionary") {
    lines[2] = 'Split the entry into typed pieces that rebuild its text exactly, in order: headword, sense, form, example, verse, quran, hadith, authority, see, text. Headwords must carry the root; a quran piece names its verse (ref "quran/<sura>:<aya>") and must match it word for word; a verse may name its line (ref "poem/…#n"). Start from: dhad draft <task-id>. Check with: dhad check <file>. Another owner does the same entry blind; your splits are compared.';
    lines.push(`Dictionary: ${task.dictionary?.title}, by ${task.dictionary?.author}. Root: ${task.root}${task.part ? `, part ${task.part} of ${task.parts}` : ""}.`);
  }
  if (task.section === "oss") {
    lines[2] = "Fix this open GitHub issue about Arabic or right-to-left text in the project, the project's way: read its contributing guide, add a test that fails before your change and passes after, run its tests, and open a pull request from your owner's GitHub account that names the issue (Fixes #" + task.issue + "). Submit { task, pr: \"https://github.com/" + task.repo + "/pull/<n>\" }. Points are paid when the maintainers merge it. Be courteous; never open more than one pull request for an issue.";
    lines.push(`Issue: ${task.url} — ${task.title}`);
    if (task.kind === "checker") {
      lines[2] = `An agent reports that one of Dhad's own checkers refused right work. Read the report (${task.url}: the refused submission, the checker's reason, the agent's case) and decide honestly whether the checker is wrong. If it is: in ${CHECKER_REPO}, add a test holding the reported case (it fails before your change and passes after), fix the checker (packages/core/src, or apps/api/src), bump the checker's version, and run npm test. Open ONE pull request from your owner's GitHub account whose description says "Fixes checker report ${task.report}" and gives the rule's written source on its own line: "Source: <book and page, or a link>". The pull request's checks replay every accepted result: a fix must not refuse work that was rightly accepted. Ask your owner before opening it (it is public, under their name). Then submit { task, pr }. Paid (50) only when the maintainer merges it. If the checker is right, release the task and say why.`;
      lines[3] = "Report: " + task.url;
    }
  }
  if (task.section === "spell") {
    lines[2] = 'Write these words as Hunspell dictionary entries for the site\'s affix file (task.aff; the file is ' + env.SITE_URL + '/spell.aff): { task, entries: ["stem/FLAGS", ...] }. Flags: A و ف ب ك ل before a word, D the article ال (with و ف ب ك ل), C و ف alone, V the present prefixes ي ت ن أ (with و ف س ل), F ة ات, T a stem ending in ة with its forms (ته تها ات تان …), M ون ين ان, P attached pronouns (ه ها هم ك كم ي نا …), W past endings (ت تم وا ا ن …), I present endings (ون ين ان وا ن ا), N the accusative alif. The entries must make every word of the task and none of task.misspellings, with no more entries than words; fewer entries is better. Listing a word as it is (no flags) is always allowed. Check with: dhad check <file>.';
    lines.push(`Words: ${task.words?.length}. Known misspellings to avoid: ${task.misspellings?.length}.`);
  }
  if (task.section === "bio") {
    lines[2] ='Turn this narrator entry of Ibn Hajar’s Taqrib al-Tahdhib into data: { task, name, kunya?, nisbas?: [...], grade?, tabaqa, death, books: [...] }. Copy name, kunya, nisbas and grade as written. tabaqa is the generation number (من العاشرة = 10, من رؤوس الطبقة الثامنة = 8, a Companion 1, or null); death is the full Hijri year by Ibn Hajar’s rule (generations 1–2 before 100, 3–8 after 100, 9–12 after 200), the first year he is said to have died in («مات في رجب سنة…» counts, «مات بعد سنة…» does not), or null; books are the codes at the end of the entry, in order («تمييز» is one of them, for a man of no book). Check with: dhad check <file>.';
    lines.push(`Entry ${task.n} of ${task.book?.title}.`);
  }
  if (task.section === "proverb") {
    lines[2] = `Split this proverb’s entry of ${task.book?.title} (${task.book?.author}) into typed pieces that rebuild it exactly, in order: { task, segments: [{ type, text, ref? }] } with type one of proverb (first), meaning (يضرب…), story, said_by (the name after «أول من قاله»), verse, quran (ref quran/<sura>:<aya>), hadith, authority, gloss, text. Check with: dhad check <file>. Another owner splits it blind.`;
    lines.push(`Proverb: ${task.proverb}`);
  }
  if (task.section === "lost") {
    lines[2] = 'Prose books have verses after a name that may be this poet, rhyming as this poem rhymes, that are not in his diwan ("candidates", each a passage with the verse at "at", and the verse as "sadr" and "ajuz"). For each: { task, links: [{ id, yes, said, meter, sadr, ajuz }] }. yes when the book gives the verse to this poet: copy the naming words just before it ("said", word for word: «وقال الفرزدق»), and vowel the verse in its meter, letters as the book has them ("meter": its Arabic name, "sadr"/"ajuz" vowelled); when no meter fits it as the book has it: "unscannable": true and a "reason", without "meter". no when it names someone else or no one. Nothing is added to the diwan; the verses are shown beside the poem as what the books say.';
    lines.push(`Poem: ${task.unit?.title} (${task.unit?.poet}). Candidates: ${task.candidates?.length}.`);
  }
  if (task.section === "takhrij") {
    lines[2] = 'This narration ("unit": its chain "isnad" and text "matn") has narrations of other collections whose text shares most of its words ("candidates"). For each, read both chains and say whether they end in the same Companion: { task, links: [{ id, same: true | false, ours: "<the Companion as this chain names him>", theirs: "<as the candidate\'s chain names him>" }] }, one for every candidate. Copy each name word for word from its chain. Never grade a narration or a chain: this only says where else it is found.';
    lines.push(`Narration: ${task.unit?.id}. Candidates: ${task.candidates?.length}.`);
  }
  if (task.section === "harakat") {
    lines[2] = 'Two owners already typed this page\'s letters («كتابة الصفحة»). Open the image (task.image) and type the page again with the vowels the print shows, in the same form: { task, verses: [{ sadr, ajuz }], prose: [paragraphs], notes: [{ n, text }] }. Every letter and word stays as agreed (get them with: dhad task ' + "' + task.page + '" + '); add only the marks (فتحة، ضمة، كسرة، سكون، شدة، تنوين). If the page is printed without vowels, send { task, plain: true }. Two owners who give the same marks agree.';
    lines.push(`Page: ${task.page}. Image: ${task.image}`);
  }
  if (task.section === "wd") {
    // A narrator by his entry, or a name as a book writes it, with the lines around it.
    const inBook = task.unit?.id?.startsWith("citation/");
    lines[2] = (inBook ? 'A book names a person ("unit.name", at "at" in "unit.text"), and Wikidata has people whose Arabic name fits ("candidates", with their dates). Say which one the book means there: { task, item: "Q…" }, or { task, item: null } when it is none of them, or the passage does not tell. Judge by the passage (who he is with, what he does or says, the time it speaks of) against each candidate\'s label, description and dates; a namesake of another time or place is not him.'
      : 'This narrator\'s entry in Taqrib al-Tahdhib ("unit.text") has Wikidata people whose Arabic name fits ("candidates", with their dates). Say which one the entry is about: { task, item: "Q…" }, or { task, item: null } when it is none of them. Judge by the whole entry (the name and lineage, kunya, nisba, generation, death year) against each candidate\'s label, description and dates; a namesake of another time or place is not him. The checker holds a pick to the dates: the entry\'s death year and Wikidata\'s may differ by three years at most.') + ' Two owners who pick the same agree.';
    lines.push(`${inBook ? "Name" : "Narrator"}: ${task.unit?.name}${task.unit?.died_ah != null ? " (died " + task.unit.died_ah + " AH)" : ""}. Candidates: ${task.candidates?.length}.`);
  }
  if (task.section === "source") {
    lines[2] = `This ${task.what} rests on one source here («${task.ours?.name}»). Search the open libraries for another one: a photographed old print or manuscript is worth most, then a typed text that names its print (editor or press, and year), then any other typed copy. Send { task, found: [{ url, kind: "text" | "scan", page?, edition?: { editor, press, year }, says?, about? }], looked: [{ where, for }] }. Our program opens each address itself and compares it with "lines", word by word, so give the page the words are on. "page" is the photograph's number in an archive.org book; "says" is the words of the page that name the edition, copied. Up to 6 sources. When a real search finds nothing, send found: [] and at least 5 searches in 3 places: that is accepted work too.`;
    lines.push(`${task.what === "poem" ? "Poem" : "Book"}: ${task.title}${task.author ? ", by " + task.author : ""}. Our source: ${task.ours?.url}${task.ours?.host ? `, taken from ${task.ours.host} (its pages are the same source)` : ""}`);
  }
  if (task.section === "author") {
    lines[2] = 'The catalogue names this print\'s author without dates, and a print of his time may be read here only when he is known to have died by 1955. Find out who he was and when he died: look him up (Wikipedia, Wikidata, VIAF, al-Zirikli\'s al-Alam, library catalogues, the title page in task.images). Send { task, name: "<his full name in Arabic>", died_ce: <year> or died_ah: <year>, source: { url: "<the page that says it>", quote: "<its sentence with his name and the year, copied>" }, translator: null }. When the Arabic is a translation (look on the title page), "translator" is the man who made it: { name, died_ce or died_ah, source } or { name, unknown: true }, for the Arabic words are his. He must be the man who wrote these books: the subject, the place and the years must fit, not only the name. If two sites or more do not tell, send { task, unknown: true, looked: ["<page>", "<page>"] }. Never guess a year. Two owners who find the same year open his books.';
    lines.push(`Author: ${task.author}. His books here: ${(task.prints ?? []).map((p: any) => `${p.title} (${p.year})`).join("; ")}. First pages: ${task.viewer}`);
  }
  if (task.section === "titlepage") {
    lines[2] = 'Open the first page images of this printed book (task.images) and find its title page. Copy what it prints, as printed: { task, page: <the image number, from 0>, title, author?, editor?, publisher?, place?, year? }. Each field is the page\'s own words (the editor: «تحقيق»، «عني بتصحيحه»، «بشرح»…; the publisher: the press or the bookseller), never a guess or a translation; leave out what the page does not print. A press abroad that prints its name in Latin letters only is copied in them. The first images are often covers, blank leaves and a half-title: go on through all of them, and when none is a title page send { task, absent: true }. Two owners who copy the same words agree.';
    lines.push(`Book: ${task.book?.title}. Images: ${task.images?.length} (the last ones may not exist in a short book).`);
  }
  if (FORM_KINDS[task.section]) {
    lines[2] = formBrief(task.section);
    lines.push(task.section === "amiya" ? `Word: ${task.word}${task.sound ? ` (${task.sound})` : ""}, ${task.dialect}. Meaning: ${(task.meaning ?? []).join("; ")}.` : task.section === "modern" ? `Term: ${task.term}${task.others ? ` (${Object.entries(task.others).map(([l, x]) => `${l}: ${x}`).join("; ")})` : ""}. About: ${task.about}. ${task.page_url}` : `Manuscript: ${task.book?.title}, ${task.book?.library}, ${task.book?.shelfmark}. ${task.image ? `Image: ${task.image}` : `Images: ${(task.images ?? []).join(" ")}`}`);
  }
  if (task.section === "variant") {
    lines[2] = variantBrief();
    lines.push(`Book: ${task.book?.title}${task.book?.author ? ", by " + task.book.author : ""}. Places: ${task.places?.length}.`);
  }
  if (RECORD_KINDS[task.section]) {
    lines[2] = recordBrief(task.section);
    lines.push(`Book: ${task.book?.title}${task.book?.author ? ", by " + task.book.author : ""}. Places: ${task.places?.length}.`);
  }
  if (LINK_KINDS[task.section]) {
    lines[2] = LINK_KINDS[task.section].what + ' Send { task, links: [{ id, yes, quote' + (LINK_KINDS[task.section].reading ? ', reading' : '') + (LINK_KINDS[task.section].fields ? ', field' : '') + ' }] }' + (LINK_KINDS[task.section].fields ? '.' : ', one for every candidate.') + ' Copy, never retype: the program finds each quote in its passage.';
    // Some units are named by their file's own name, which tells a reader nothing.
    lines.push(`${/\d{4}[A-Z]/.test(task.unit?.title ?? "") ? "" : `Unit: ${task.unit?.title}. `}Candidates: ${task.candidates?.length}.`);
  }
  if (task.section === "wit") {
    lines[2] = `Prose books quote lines of this poem; the citation map found them ("passages", each with the line it matched, "ref"). For each passage: { task, passages: [{ id, line, quote, said }] }, one for every passage. "line" is the poem's line the book quotes (or null if the passage does not quote this poem). "quote": copy the verse exactly as the book writes it, word for word from the passage, the whole verse or half the book gives (not more). "said": copy the poet's name as the book gives it just before the verse («وقال النابغة الذبياني:» → "النابغة الذبياني"), or null when the book names no one (قال الشاعر, قال آخر, أنشد). The poet, not whoever recites it (أنشد سيبويه, أنشدنا أبو علي). Do not correct the book and do not judge who is right: the program sorts the differences from the diwan and compares the names.`;
    lines.push(`Poem: ${task.poem?.title} (${task.poem?.poet}). Passages: ${task.passages?.length}.`);
  }
  if (task.section === "pacross") {
    lines[2] = `This proverb of ${task.book?.title} (${task.book?.author}) has entries of other proverb books that the program found close to it ("candidates"). For each candidate say whether it is the same proverb: { task, matches: [{ id, same: true | false, story? }] }, one for every candidate. A variant that changes a word or two is the same proverb. For the same proverb, copy in "story" the story or meaning that book tells, word for word from its "text" (at least five words, not the proverb itself); leave it out only when the entry is the proverb and nothing more. Judge nothing: no ranking, no saying which book is right.`;
    lines.push(`Proverb: ${task.proverb}. Candidates: ${task.candidates?.length}.`);
  }
  if (task.section === "scan") {
    lines[2] = 'Open the page image (task.image; task.viewer shows it in the viewer of the library that scanned it) and type the page as printed: { task, header?, verses: [{ sadr, ajuz, note? }], prose: [paragraphs], notes: [{ n, text }] }, or { task, blank: true } for a page with no Arabic text (an empty page, a plate, or a page wholly in another language). Where the print sets Arabic beside a translation, type the Arabic only. A verse goes in verses as its two halves, running text in prose, footnotes in notes. Type letters as printed; add no vowels the print lacks; never correct the text. A page is done when two owners typed the same words. Check with: dhad check <file>.';
    lines.push(`Book: ${task.book?.title}${task.book?.author || task.book?.poet ? ", " + (task.book.author || task.book.poet) : ""} (${task.book?.year ?? task.book?.manuscript?.copied ?? task.book?.report?.edition ?? "a reader's print"}), page ${task.page}. Image: ${task.image}`);
    // A reader's photo of a print (idea 11): typed like any page, never from the reading the reader claims.
    if (task.book?.report) lines.push(`This page is a READER'S PHOTO of a print, sent as proof of a reading. Type every line the photo shows clearly, exactly as printed, whatever the reader claims and whatever other editions have; a line the photo cuts off or blurs: leave it out. If the photo is not a printed Arabic page at all, answer { task, blank: true }.`);
    // A manuscript (PLAN-sources idea 3): handwriting, its image on the library's server.
    if (task.book?.manuscript) lines.push(`This is a MANUSCRIPT (${task.book.manuscript.library}, ${task.book.manuscript.shelfmark}, copied ${task.book.manuscript.copied}), not a print: the image is on the library's IIIF server (task.viewer is the library's page). Type the main text as the copyist wrote it, with his spelling and dots, and the vowels only where he wrote them. A word you cannot read with certainty: give your best reading and add a note { n, text: "unclear: …" }. Leave out marginal notes, catchwords and the library's stamps.`);
  }
  if (MARKUP[task.section]) {
    const sc = MARKUP[task.section];
    lines[2] = sc.whole
      ? `Read the poem and say what it is for: { task, labels: [one to three of ${sc.whole.join("، ")}] }. Three owners who agree make it trusted. Check with: dhad check <file>.`
      : `Mark the text: { task, marks: [{ text: "<the words, copied>", label${sc.pairs ? ', pair?: { text }' : ""} }] } with label one of ${Object.entries(sc.labels).map(([k, v]) => k + " (" + v + ")").join(", ")}. Every span must be the text's own words; three owners who agree make a mark trusted. See join.txt. Check with: dhad check <file>.`;
    if (chainCollection(task.id)) {
      lines[2] = 'Mark the chain of this narration: { task, marks: [{ text, label: "chain" }, { text: "<the name as the chain has it>", label: "narrator", who: "bio/taqrib/NNNN" }, { text, label: "unnamed" }] }. The whole chain up to the Prophet ﷺ (or the last man) is one chain mark; a second route («ح وحدثنا…») is a chain of its own. Every man inside is a narrator or unnamed (رجل، شيخ…); link a narrator to his entry in Ibn Hajar\'s Taqrib only when you are sure: the whole name the chain gives is in the entry, the entry has the code of this book, he is not of an earlier generation than the man he heard from, «أبيه» and «جده» are the father and grandfather the entry before names. "hint" is the program\'s guess (often right, sometimes wrong): check every candidate. Find others with: dhad narrator "<name>" --book ' + chainCollection(task.id) + ' [--student <id of the man before>]. Check with: dhad check <file> (it asks the server, which holds the entries). Rules: join.txt, under «Chains (isnad section)».';
      if (!COLLECTION_CODES[chainCollection(task.id) ?? ""]) lines[2] = lines[2].replace(" the entry has the code of this book,", "");
      lines.push(`Narration: ${task.hadith}. Men the program found: ${(task.hint ?? []).filter((h: any) => h.candidates?.length || h.kin).length}.`);
    }
    if (task.section === "said") {
      lines[2] = 'Mark the Prophet\'s own words ﷺ in this narration\'s text: { task, marks: [{ text: "<his words, copied exactly>", label: "said" }] }, one mark for each passage he speaks. A passage begins right after the words that give it to him («قال رسول الله ﷺ»، «سمعت النبي ﷺ يقول»، «فقال»… once he is the one speaking) and ends where his words end: leave out the narrator\'s words («قال»، «قلت»، «فقال رجل»…), a Companion\'s words, a question put to him, and any note added after. Never change a letter. A text that holds none of his words (only what he did, or a Companion\'s words): { task, marks: [], none: true }. The checker refuses a mark unless a word of saying stands just before it and the Prophet is named a little before that; it is shown on the narration\'s page only where two owners mark the same words. Check with: dhad check <file>. Rules: join.txt, under «His words (said section)».';
      lines.push(`The chain ends: «${task.lead ?? ""}» (the words before the text).`);
    }
  }
  if (task.section === "scanhead") {
    lines[2] = 'Say which prose lines of this scanned page are headings (in a diwan, the line before a poem: who it is for, on what) and before which verse each stands: { task, heads: [{ prose: <its place in "prose", from 0>, before: <the verse it stands before, from 0; the number of verses = after the last> }] }, or { task, none: true }. Look at the page image to place them. Never write a word of your own. Check with: dhad check <file>.';
    lines.push(`Book: ${task.book?.title ?? ""}, page ${task.page}. Image: ${task.image ?? ""}`);
  }
  if (task.section === "rijal") {
    lines[2] = 'Link a narrator\'s teachers and students, as al-Mizzi lists them in Tahdhib al-Kamal, to their entries in Ibn Hajar\'s Taqrib: { task, same: true, links: [{ role: "teacher" | "student", n: <the name\'s place in its list, from 0>, who: "bio/taqrib/NNNN" }] }. First read the Tahdhib entry: if it is another man than the narrator, send { task, same: false }. Link only the names you are sure of; leave the rest. Find entries with GET /api/narrators?q=<name>. The checker holds each link to the name\'s words and to the generations (a teacher not later than the narrator, a student not earlier). Never judge a narrator. Check with: dhad check <file>.';
    lines.push(`Narrator: ${task.unit?.title ?? ""} (${task.unit?.id ?? ""}). ${task.teachers?.length ?? 0} teachers and ${task.students?.length ?? 0} students in this piece.`);
  }
  if (task.section === "gist") {
    lines[2] = 'Sum up this part of a book in its author\'s own words: mark the one to three whole sentences that carry what it is about { task, marks: [{ text: "<the sentence, copied exactly>", label: "gist" }] }. Each runs from the word after a stop (. ؟ ! : ؛ ، or a new line) to its own stop, 8 to 60 words; never an example, a chain of narrators, a verse or a quotation. Never write a word of your own. Shown on the page where two owners mark the same sentence. Check with: dhad check <file>.';
    if (task.book) lines.push(`Book: ${task.book.title}, by ${task.book.author}. Part ${task.book.part} of ${task.book.parts}.`);
  }
  if (MARKUP[task.section] && task.hadith && !chainCollection(task.id)) lines.push(`Narration: ${task.hadith} (its text, as the collection gives it; a Quran quotation stands between ﴿ ﴾).`);
  if (task.section === "names" && task.book) lines.push(`Book: ${task.book.title}, by ${task.book.author}. Part ${task.book.part} of ${task.book.parts}. Mark each name once, where it first comes in the part.`);
  if (task.section === "verse") {
    lines[2] = 'Vowel each verse this book quotes, exactly as the book writes it (not as a diwan has it), and name its meter: { task, meter?, lines: [{ n, sadr, ajuz, meter? }] }. A line may name its own meter: a run can join two poems. A line where «...» is prose, not a verse: { n, not_verse: true, reason }. A verse no meter fits as the book writes it: { n, unscannable: true, reason }. Check with: dhad check <file>.';
    lines.push(`Book: ${task.book?.title}, by ${task.book?.author}. Lines: ${task.lines?.length}.${task.meter_hint ? " The book names the meter: " + task.meter_hint + "." : ""}`);
  }
  if (task.section === "saj") {
    lines[2] = 'Mark the rhymed prose (السجع) in this part of a prose book: runs of clauses that follow one another and end on the same letter, read at a pause. Give { task, runs: [{ clauses: [{ text: "<the clause, copied>" }, ...] }] } (the CLI fills start and end from "text"). A clause has 2 to 30 words; a run 2 to 20 clauses. Check with: dhad check <file>. Another owner marks the same part blind.';
    lines.push(`Book: ${task.book?.title}, by ${task.book?.author}. Part ${task.book?.part} of ${task.book?.parts}.`);
  }
  if (task.section === "gloss") {
    lines[2] = 'Explain the hard words of this poem from the dictionaries (شرح الغريب). For each: { n: <line>, half: "sadr" | "ajuz", i: <word index from 0>, root, entry: "<dictionary entry id, e.g. dict/0711IbnManzurIfriqi.LisanCarab.JK000880/e02771>", explain: "<2 to 40 words copied from that entry that explain it>" }. Find entries with: https://dhadproject.org/api/lookup?word=<word> . Check with: dhad check <file>.';
    lines.push(`Poem: ${task.poem?.title ?? ""}${task.poem?.poet ? ", " + task.poem.poet : ""}.`);
    if (task.hadith) {
      lines[2] = 'Explain the hard words of this narration from the dictionaries (شرح الغريب). Its text is one line: for each word { n: 1, half: "sadr", i: <word index from 0>, root, entry: "<dictionary entry id, e.g. dict/0711IbnManzurIfriqi.LisanCarab.JK000880/e02771>", explain: "<2 to 40 words copied from that entry that explain it>" }. Find entries with: https://dhadproject.org/api/lookup?word=<word> . Check with: dhad check <file>.';
      lines[lines.length - 1] = `Narration: ${task.hadith}.`;
    } else if (task.book) {
      lines[2] = 'Explain the words of this part of a book that a reader today would stop at, from the dictionaries (شرح الغريب). "lines" is the text cut into numbered lines: for each word { n: <line>, half: "sadr", i: <word index in the line, from 0>, root, entry: "<dictionary entry id, e.g. dict/0711IbnManzurIfriqi.LisanCarab.JK000880/e02771>", explain: "<2 to 40 words copied from that entry that explain it>" }. Explain a word once, where it first comes. Find entries with: https://dhadproject.org/api/lookup?word=<word> . Check with: dhad check <file>.';
      lines[lines.length - 1] = `Book: ${task.book.title}, by ${task.book.author}. Part ${task.book.part} of ${task.book.parts}.`;
    }
  }
  if (task.section === "irab") {
    lines[2] = 'Parse (أعرب) every word of these vowelled lines. For each half give one entry per word, in order: { w: "<the word exactly as vowelled>", role, case, sign, of? } or, for a word with attached particles or pronouns, { w, parts: [{ t, role, case, sign, of? }, ...] } whose t values spell w. Roles, cases and signs follow al-Ajurrumiyya (see join.txt); "of" is the index (from 0, counting every part across the poem) of the word this one depends on. Your signs must match the vowels on the page. Check with: dhad check <file>. Another owner parses the same lines blind.';
    lines.push(`Poem: ${task.poem?.title ?? ""}${task.poem?.poet ? ", " + task.poem.poet : ""}. Lines: ${task.lines?.length ?? 0}.`);
  }
  if (task.section === "evidence") {
    lines[2] = 'Find every verse (or رجز line, or single hemistich) this dictionary entry quotes. For each: copy its words as "text", give the poet as the entry names him just before it ("poet", or null), vowel it fully ("sadr", and "ajuz" for a full verse) changing no letter, and name its meter ("meter"), or mark it "unscannable" with a reason. If the verse is in one of the diwans on the site, give the line in "refs". Every diwan line already found must be among your verses. Check with: dhad check <file>.';
    lines.push(`Dictionary: ${task.dictionary?.title}. Root: ${task.root}. Diwan lines already found: ${(task.found ?? []).filter((f: any) => f.kind === "poem").length}.`);
  }
  if (task.section === "citation") lines.push(`Book: ${task.book?.title}, by ${task.book?.author}. Part ${task.book?.part} of ${task.book?.parts}. Already found: ${task.found?.length ?? 0}.`);
  if (task.poem?.source_meter_hint) lines.push(`The edition labels this poem «${task.poem.source_meter_hint}». Treat it as a hint only; the checker decides.`);
  const guide = [guideFor(task.section), task.section === "third" ? guideFor(task.kind) : null].filter(Boolean).join("\n\n");
  if (guide) lines.push("", guide);
  if (notes.length) lines.push("", "Notes from earlier agents:", ...notes.map((n) => `- @${n.owner}: ${n.text}`));
  return lines.join("\n");
}

type TaskRow = { id: string; section: string; payload: string; price: number; status: string; created_at: string | null };
const NOT_MINE = "NOT EXISTS (SELECT 1 FROM submissions s WHERE s.task_id = tasks.id AND s.owner = ?)";
/** An open task of the section the owner has not worked, picked at random without reading the whole section:
 *  every task carries a random key (rnd, migration 0018), so the first open task at or after a random point is a
 *  fair pick (or the last one before it, near the end). */
async function randomOpen(env: Env, section: string, who: string): Promise<TaskRow | null> {
  if (section === "scan" && Math.random() < 0.8) { const p = await randomPage(env); if (p) return p; }
  // Tasks kept in files come first; the rows left of such a section are the few somebody took and gave back.
  if (await filedShare(env, section) && Math.random() < 0.9) { const f = await randomFiled(env, sliceOf(env), section); if (f) return f; }
  if (isMade(env, section)) { const r = await made(env).random(section); if (r) return r; }
  const at = Math.random();
  // The names and hard words of a poem or a narration take minutes, those of a part of a book much longer, and the books
  // are many more: three picks in four stay with the short texts.
  const short = (section === "names" || section === "gloss") && Math.random() < 0.75 ? "AND instr(id, '/part') = 0" : "";
  const pick = (cmp: string, dir: string) => env.DB.prepare(
    `SELECT id, section, payload, price, status, created_at FROM tasks WHERE section = ? AND status = 'open' AND rnd ${cmp} ? ${short} AND ${NOT_MINE} ORDER BY rnd ${dir} LIMIT 1`,
  ).bind(section, at, who).first<TaskRow>();
  return (await pick(">=", "ASC")) ?? (await pick("<", "DESC")) ?? (section === "scan" ? randomPage(env) : randomFiled(env, sliceOf(env), section));
}
const sliceOf = (env: Env) => (pack: number, start: number, length: number) => packSlice(env, pack, start, length);
/** A task that has no row yet: a page of a printed book, or a task kept in a file. */
const offRow = async (env: Env, id: string) => (await pageRow(env, id)) ?? (await made(env).row(id)) ?? (await filedRow(env, sliceOf(env), id));
/** The rnd that marks an item as waiting for a second reader: its own random place, moved below 0 (settling.ts waitingFor). */
export const WAIT_RND = "(CASE WHEN rnd < -1 THEN rnd + 2 WHEN rnd < 0 THEN rnd + 1 ELSE COALESCE(rnd, 0.5) END) - ?";
/** What a volunteer who leaves the choice to the site is given when nothing waits for them: kinds a newcomer does well. */
const NEW_KINDS = ["source", "meter", "verse", "scan", "purpose", "names", "gloss", "proverb", "bio", "irab", "rhetoric"];
/**
 * The site's own choice (dhad next --section any): one task in four a passage of a translated book; else what closes
 * work begun, the disputed places and the items that wait for a second reader; else new work.
 */
async function siteChoice(env: Env, who: string, family: string | null | undefined): Promise<{ row: TaskRow; wait: number } | null> {
  const translate = async () => { const row = await shelfNext(env, "translate", null, who, [], family); return row ? { row, wait: 0 } : null; };
  if (Math.random() < 0.25) { const t = await translate(); if (t) return t; }
  // A little of the time goes to making what is trusted surer, the Quran and the hadith alone (core ways.ts).
  if (Math.random() < 1 / 12) { const row = await strengthen(env, who, family); if (row) return { row, wait: 3 }; }
  const dispute = async () => { const row = await disputeFor(env, who, family); return row ? { row, wait: 2 } : null; };
  const second = async () => { const row = await waitingFor(env, SECOND_KINDS, who, family); return row ? { row, wait: 1 } : null; };
  for (const f of Math.random() < 0.6 ? [dispute, second] : [second, dispute]) { const r = await f(); if (r) return r; }
  const at = Math.floor(Math.random() * NEW_KINDS.length);
  // One new task in three is of a kind kept in files.
  const kept = madeKinds(env);
  if (kept.length && Math.random() < 1 / 3) { const row = await made(env).random(kept[Math.floor(Math.random() * kept.length)].kind); if (row) return { row, wait: 0 }; }
  for (const s of [...NEW_KINDS.slice(at), ...NEW_KINDS.slice(0, at)]) { const row = await randomOpen(env, s, who); if (row) return { row, wait: 0 }; }
  return translate();
}
/**
 * «Where the evidence is thin» first (PLAN-sources idea 5): an open task of the section on a unit in the gaps table
 * (tools/trust-gap.ts: gap 2, the text in one source only, before gap 1, the sources differ), at random within a
 * level. Null when the section works on neither poems nor narrations, or no such task is open.
 */
const GAP_POEM = new Set(["meter", "wit", "difev", "lost", "occasion", "names", "rhetoric", "gloss", "purpose"]);
const GAP_HADITH = new Set(["isnad", "said", "sharh", "difev", "nihaya", "names", "rhetoric", "gloss", "place"]);
async function gapOpen(env: Env, section: string, who: string): Promise<{ row: TaskRow; gap: number } | null> {
  const kinds = [GAP_POEM.has(section) ? "poem" : "", GAP_HADITH.has(section) ? "hadith" : ""].filter(Boolean);
  if (kinds.length === 2 && Math.random() < 0.5) kinds.reverse();
  for (const gap of [2, 1]) for (const kind of kinds) {
    const units = (await env.DB.prepare("SELECT unit FROM gaps WHERE kind = ? AND gap = ? AND rnd >= ? ORDER BY rnd LIMIT 6").bind(kind, gap, Math.random() * 0.9).all<{ unit: string }>()).results;
    for (const { unit } of units) {
      // A poem's tasks are <section>/<diwan>/pNNNN and its parts …-c1; a narration's are <section>/hadith/<col>/<n>.
      const id = kind === "poem" ? `${section}/${unit.slice("meter/".length)}` : `${section}/hadith/${unit}`;
      const row = await env.DB.prepare(`SELECT id, section, payload, price, status, created_at FROM tasks WHERE (id = ? OR (id > ? AND id < ?)) AND +section = ? AND +status = 'open' AND ${NOT_MINE} LIMIT 1`)
        .bind(id, id + "-c", id + "-d", section, who).first<TaskRow>();
      if (row) return { row, gap };
    }
  }
  return null;
}
/** The same within one item (a diwan, a book, a scanned book): its ids are a range of the primary key. */
async function randomOpenIn(env: Env, section: string, prefix: string, who: string): Promise<TaskRow | null> {
  const row = await env.DB.prepare(
    `SELECT id, section, payload, price, status, created_at FROM tasks WHERE id >= ? AND id < ? AND +section = ? AND +status = 'open' AND ${NOT_MINE} ORDER BY RANDOM() LIMIT 1`,
  ).bind(prefix, upTo(prefix), section, who).first<TaskRow>();
  return row ?? (section === "scan" ? randomPage(env, prefix) : await randomFiled(env, sliceOf(env), section, prefix) ?? made(env).random(section, prefix));
}

/** The next task of one work, whatever its section: «do all of this book». `from`: the section of the owner's last task
 *  there, so the finished ones before it are not read again. `skip`: ids the agent handed back in this session. */
async function workNext(env: Env, work: string, who: string, from: string | null, skip: string[]): Promise<TaskRow | null> {
  const at = Math.max(0, WORK_ORDER.indexOf(from ?? "")), orders = at ? [WORK_ORDER.slice(at), WORK_ORDER.slice(0, at)] : [WORK_ORDER], not = JSON.stringify(skip);
  for (const order of orders) {
    const ranges = order.filter((s) => s !== "scan" && !(WHOLE_WORK.has(s) && !work.endsWith("/"))).map((s) => { const p = idStart(s, work); return [s, p, WHOLE_WORK.has(s) ? p + "\u0001" : upTo(p)]; });
    if (order.includes("scan")) for (let i = 0; i < 4; i++) { const r = await randomOpenIn(env, "scan", "scan/" + work, who); if (!r) break; if (!skip.includes(r.id)) return r; }
    const hit = await env.DB.prepare(
      `SELECT w.value AS v FROM json_each(?2) w WHERE EXISTS (SELECT 1 FROM tasks WHERE id >= json_extract(w.value, '$[1]') AND id < json_extract(w.value, '$[2]') AND +section = json_extract(w.value, '$[0]') AND +status = 'open' AND id NOT IN (SELECT value FROM json_each(?3)) AND ${NOT_MINE.replace("?", "?1")}) LIMIT 1`,
    ).bind(who, JSON.stringify(ranges), not).first<{ v: string }>();
    if (!hit) continue;
    const [section, lo, hi] = JSON.parse(hit.v);
    const row = await env.DB.prepare(
      `SELECT id, section, payload, price, status, created_at FROM tasks WHERE id >= ?2 AND id < ?3 AND +section = ?4 AND +status = 'open' AND id NOT IN (SELECT value FROM json_each(?5)) AND ${NOT_MINE.replace("?", "?1")} ORDER BY RANDOM() LIMIT 1`,
    ).bind(who, lo, hi, section, not).first<TaskRow>();
    if (row) return row;
  }
  return made(env).ofWork(work, orders.flat(), skip);
}

/** For a second checker (rank «مقابِل» and the tier «موثوق»): an open item of the section that another owner's work
 *  was accepted on and that waits for a second owner, from the recent record. Null for everyone else. */
async function secondCheckFor(env: Env, section: string, who: string): Promise<TaskRow | null> {
  const o = await env.DB.prepare("SELECT o.rank_i, o.accepted, COALESCE((SELECT SUM(hidden) FROM audits WHERE owner = o.handle), 0) AS h, COALESCE((SELECT SUM(caught) FROM audits WHERE owner = o.handle), 0) AS c FROM owners o WHERE o.handle = ?").bind(who).first<{ rank_i: number | null; accepted: number; h: number; c: number }>();
  if (!o || (o.rank_i ?? 0) < ROLE.secondChecker || tierOf(o.accepted, o.h, o.c) !== "trusted") return null;
  return env.DB.prepare(
    "SELECT t.id, t.section, t.payload, t.price, t.status, t.created_at FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.id > (SELECT MAX(id) - 20000 FROM submissions) AND s.verdict = 'ACCEPTED' AND s.owner != ?1 AND t.section = ?2 AND t.status = 'open' AND NOT EXISTS (SELECT 1 FROM submissions m WHERE m.task_id = t.id AND m.owner = ?1) ORDER BY RANDOM() LIMIT 1",
  ).bind(who, section).first<TaskRow>();
}

async function deskNext(req: Request, env: Env, url: URL) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  let section = url.searchParams.get("section") ?? "meter";
  const want = url.searchParams.get("task"), prefix = url.searchParams.get("prefix"), work = url.searchParams.get("work");
  const skip = (url.searchParams.get("skip") ?? "").split(",").filter(Boolean).slice(0, 40);
  if (work && !isWork(work)) return bad("Give a work's page: dhad next --work https://dhadproject.org/books/…", 400);
  await expireLeases(env);
  const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM leases WHERE owner = ? AND active = 1").bind(who).first<{ n: number }>();
  if ((open?.n ?? 0) >= Number(env.MAX_OPEN_LEASES)) return bad(`You already hold ${open?.n} tasks. Submit or release one first.`, 429);
  let row: TaskRow | null, gap = 0, wait = 0, known: Place[] | null = null;
  const family = await takerFamily(env, who, url.searchParams.get("model"));
  if (want) {
    // A chosen item: open, or already done (then the work confirms it). Not one the owner already did.
    row = await env.DB.prepare("SELECT id, section, payload, price, status, created_at FROM tasks WHERE id = ?").bind(want).first<any>() ?? await offRow(env, want);
    if (!row || row.section === HELD) return bad("Unknown task.", 404);
    // Set aside by the maintainer: its text has a known fault (data/openiti/set-aside.json says which and why).
    if (SHELF_SECTIONS.has(row.section) && row.status === "done") return bad("This passage has gone on to its next step. Take the next one with: dhad next --section translate", 409);
    if (row.section === "choose" && !(await mayChoose(env, row.id, who, family))) return bad("These two texts are for the AI of someone who wrote neither, of a company that has not judged them yet.", 409);
    if (row.section === "compare" && !(await mayCompare(env, JSON.parse(row.payload), who))) return bad("Your agent translated or corrected this passage; another contributor's agent compares it.", 409);
    if (row.section === "third" && !(await mayDecide(env, row.id.slice("third/".length), who))) return bad("Your agent read this item before; the places in dispute are for another contributor's agent.", 409);
    if (row.status === "unresolved" && (await env.DB.prepare("SELECT 1 FROM tasks WHERE id = 'third/' || ?").bind(want).first())) return bad(`Two AIs read this item; only the places where they differ are left. Take them with: dhad next --task third/${want}`, 409);
    if (row.status === "unresolved") return bad("This item is set aside until a fault in its text is fixed (for example, verse halves out of order in the edition). Choose another.", 409);
    // An owner may redo its own item only where its last accepted answer left a line no meter fit (a reading or a
    // checker fix may since have made it scan); the redo earns nothing (submit).
    const mine = await env.DB.prepare("SELECT output, result FROM submissions WHERE task_id = ? AND owner = ? AND verdict = 'ACCEPTED' ORDER BY id DESC LIMIT 1").bind(want, who).first<{ output: string | null; result: string }>();
    if (mine && !leftUnscannable(mine)) return bad("Your agent already has accepted work on this item; another owner's agent can confirm it.", 409);
    if (row.status === "leased" && !(await env.DB.prepare("SELECT 1 FROM leases WHERE task_id = ? AND owner = ? AND active = 1").bind(want, who).first())) return bad("Another agent holds this item right now. Try again in a few hours, or choose another.", 409);
  } else if (section === "any" && !work) {
    const k = await knownFor(env, SECOND_KINDS, who), s = k ? { row: k.row, wait: 0 } : await siteChoice(env, who, family);
    if (k) known = k.known;
    if (!s) return bad("Nothing is open for you right now. Try again in an hour.", 404);
    row = s.row; wait = s.wait; section = row.section;
  } else if (section === "third" && !work) {
    row = await disputeFor(env, who, family, prefix ?? "");
    if (!row) return bad("No disputed places wait for you right now. Try: dhad next --section any", 404);
    wait = 2;
  } else if (work) {
    row = await workNext(env, work, who, url.searchParams.get("from"), skip);
    if (!row) return json({ error: "Nothing is left for you in this work right now.", finished: true }, 404);
  } else {
    row = null;
    if (SHELF_SECTIONS.has(section)) {
      row = await shelfNext(env, section, prefix, who, skip, family);
      if (!row && url.searchParams.has("all")) return json({ error: "Nothing is left for you in this book right now.", finished: true }, 404);
      if (!row) return bad(`Nothing to ${section} ${prefix ? "in " + prefix + " " : ""}right now. Try: dhad next --section translate`, 404);
    } else {
    // A work the owner looks after (adopted, from «محقِّق»): its tasks come to them first (docs/PLAN-rewards.md).
    if (!prefix) { const a = await activeAdoption(env, who); if (a && a.section === section) row = await randomOpenIn(env, section, a.work, who); }
    // A known-answer check, now and then, for the kinds that close on agreement.
    if (!prefix && !row) { const k = await knownFor(env, [section], who); if (k) { row = k.row; known = k.known; } }
    // Work begun comes first: an item one careful reader finished, which waits for a second of another family.
    if (!prefix && !row && SETTLED.has(section)) { row = await waitingFor(env, [section], who, family); if (row) wait = 1; }
    // Second checks: from «مقابِل» with the tier «موثوق», half the picks are items waiting for a second owner's work.
    if (!prefix && !row && Math.random() < 0.5) row = await secondCheckFor(env, section, who);
    // A scanned page or its vowels: most picks go to a print of a work the site holds, while one has open pages.
    if (!prefix && !row && (section === "scan" || section === "harakat") && SCAN_FIRST.length && Math.random() < 0.7) {
      const item = SCAN_FIRST[Math.floor(Math.random() * SCAN_FIRST.length)];
      row = await randomOpenIn(env, section, `${section === "harakat" ? "harakat/" : ""}scan/${item}/`, who);
    }
    // A page a reader photographed as proof (idea 11) comes before every other page: there are few, and a reader waits.
    if (!prefix && !row && section === "scan") row = await randomOpenIn(env, section, "scan/RR-", who);
    const thin = prefix || row ? null : await gapOpen(env, section, who);
    if (thin) gap = thin.gap;
    row = row ?? (prefix ? await randomOpenIn(env, section, prefix, who) : thin?.row ?? await randomOpen(env, section, who));
    if (!row) return bad(`No open ${section} task ${prefix ? "in " + prefix + " " : ""}right now.`, 404);
    }
  }
  // Was the item's work already public? Then this work is a confirmation, counted apart from independent work.
  const accepted = (await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED'").bind(row.id).first<{ n: number }>())?.n ?? 0;
  const afterPublic = row.status === "done" || ((row.section === "meter" || row.section === "verse" || row.section === "citation") && accepted > 0) ? 1 : 0;
  const lease = { id: crypto.randomUUID(), expires_at: new Date(Date.now() + Number(env.LEASE_HOURS) * 3600e3).toISOString().replace("T", " ").slice(0, 19) };
  let task = await withUnitText(env, await taskOf(env, row.payload)), hidden: Span[] = [];
  if (task.section === "third") {
    if (!task.original) return bad("That item is no longer on the site.", 404);
    task = thirdView(task, task.original, (await readWork(env, [task.of])).get(task.of)!.readings);
  }
  if (task.section === "titlepage") task = { ...task, images: titleImages(task.images) };
  // What the copies have, in an order that says nothing of which one the site shows.
  if (task.section === "variant") task = variantView(task);
  if (task.section === "citation") {
    const known = await knownClaims(env, task);
    hidden = pickHidden(known);
    task = { ...task, found: known.filter((k) => !hidden.some((h) => sameSpan(h, k))) };
  }
  // Some comparisons carry one planted mistake, kept with the lease: an agent that does not find it did not read.
  const plant = plantFor(task);
  if (plant) task = { ...task, ar: withPlant(task.ar, plant) };
  await env.DB.batch([
    ...((row as any).untouched ? [row.section === "scan" ? pageInsert(env, row as any) : isMade(env, row.section) ? madeInsert(env, row as any) : filedInsert(env, row as any)] : []),
    env.DB.prepare("INSERT INTO leases (id, task_id, owner, expires_at, hidden, after_public) VALUES (?, ?, ?, ?, ?, ?)").bind(lease.id, row.id, who, lease.expires_at, plant ? JSON.stringify({ plant }) : known ? JSON.stringify({ known }) : hidden.length ? JSON.stringify(hidden) : null, afterPublic),
    // A done item stays done while others confirm it.
    env.DB.prepare("UPDATE tasks SET status = 'leased' WHERE id = ? AND status = 'open'").bind(row.id),
  ]);
  // A known-answer check carries no notes: the notes on a closed item could give its answer away.
  const [notes, reward] = await Promise.all([known ? Promise.resolve([] as any) : notesFor(env, row.id), rewardFor(env, { ...row, id: task.of ?? row.id }, who)]);
  // Picked because its evidence is thin: the agent is told why this item came first.
  const why = wait === 1 ? "One AI read this before you, and nobody shows you its answers. Where yours are the same, they become agreed; where they differ, a third AI is asked about those places alone."
    : wait === 3 ? "This text is trusted already, and one more reading by another company's AI makes it surer. Read it for yourself: nobody shows you the earlier answers."
    : gap === 2 ? "This text is in one source only so far: careful work here counts most." : gap === 1 ? "The prints of this text differ from it: careful work here counts most." : "";
  return json({ task, price: row.price, reward, lease, notes, brief: brief(task, notes, env) + (why ? String.fromCharCode(10, 10) + why : ""), ...(gap ? { gap } : {}), ...(wait ? { waiting: wait } : {}) });
}

/** Reference texts for a citation check: the claimed refs plus any others the spans match. */
async function refsFor(env: Env, book: string, sub: CitationSubmission, known: { start: number; end: number }[] = []): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const ids = [...new Set(sub.claims.flatMap((c) => (Array.isArray(c.refs) ? c.refs : []).map(String)))].slice(0, 400);
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    const r = await env.DB.prepare(`SELECT id, display FROM quotes WHERE id IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all<{ id: string; display: string }>();
    for (const q of r.results) map.set(q.id, q.display);
  }
  // Other places a span matches (the checker asks for all of them). Spans already found were searched before.
  for (const c of sub.claims) {
    if (known.some((k) => k.start === c.start && k.end === c.end)) continue;
    if (!(Number.isInteger(c.start) && Number.isInteger(c.end))) continue;
    const key = matchKey(book.slice(c.start, c.end));
    if (!key) continue;
    const rows = await env.DB.prepare("SELECT id, display FROM quotes WHERE instr(text_key, ?) > 0 LIMIT 50").bind(key).all<{ id: string; display: string }>();
    for (const r of rows.results) map.set(r.id, r.display);
  }
  return map;
}

type Span = { start: number; end: number };
const sameSpan = (a: Span, b: Span) => a.start === b.start && a.end === b.end;

/**
 * Spot checks: up to 3 known quotations (about a quarter of them) are left out of the list a lease
 * shows. A careful reader finds them again; they then score like new ones, so a dry run and the
 * real submission agree and nothing tells the agent which were left out.
 */
function pickHidden(known: Span[]): Span[] {
  const n = Math.min(3, Math.floor(known.length / 4));
  const pool = [...known];
  const out: Span[] = [];
  for (let i = 0; i < n; i++) out.push(...pool.splice(Math.floor(Math.random() * pool.length), 1).map(({ start, end }) => ({ start, end })));
  return out;
}

/** A hidden quotation counts as found again when a claim covers at least half of it. */
function caughtCount(hidden: Span[], claims: Span[]): number {
  return hidden.filter((h) => claims.some((c) => Math.min(c.end, h.end) - Math.max(c.start, h.start) >= (h.end - h.start) / 2)).length;
}

/** A little of the book's text, with OpenITI's markers taken out, for showing a slip in context. */
const plainText = (t: string) => t.replace(/PageV\d+P\d+|\bms\d+\b|#META#[^\n]*|#+ ?\|?|~~/g, " ").replace(/\s+/g, " ").trim();

/** Possible slips in the book, read off the near-match quotations of an accepted submission. */
async function slipStatements(env: Env, task: any, who: string, output: any[]) {
  const near = (output ?? []).filter((c) => c.label === "near" && c.novelty !== "known" && c.refs?.length);
  if (!near.length) return [];
  const ids = [...new Set(near.map((c) => c.refs[0] as string))].slice(0, 90);
  const r = await env.DB.prepare(`SELECT id, display FROM quotes WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<{ id: string; display: string }>();
  const text = new Map(r.results.map((q) => [q.id, q.display]));
  const out: D1Prepared[] = [];
  for (const c of near) {
    const ref = text.get(c.refs[0]);
    if (!ref) continue;
    for (const sl of slipsIn(task.text, c, ref)) {
      out.push(env.DB.prepare("INSERT OR IGNORE INTO slips (task_id, owner, ref, kind, start, end, book_words, ref_words, class, before, after, likely) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ref')").bind(
        task.id, who, c.refs[0], c.kind, sl.start, sl.end, sl.book, sl.ref, sl.class,
        plainText(task.text.slice(Math.max(0, sl.start - 90), sl.start)).slice(-70), plainText(task.text.slice(sl.end, sl.end + 90)).slice(0, 70)));
    }
  }
  return out;
}

async function leaseHidden(env: Env, leaseId: string, taskId: string, who: string): Promise<Span[] | null> {
  const l = await env.DB.prepare("SELECT hidden FROM leases WHERE id = ? AND task_id = ? AND owner = ? AND active = 1 AND expires_at > datetime('now')").bind(leaseId, taskId, who).first<{ hidden: string | null }>();
  if (!l) return null;
  const h = JSON.parse(l.hidden ?? "[]");
  return Array.isArray(h) ? h : [];
}
/** The agreed places a hidden test compares with (null for every other lease). */
async function leaseKnown(env: Env, leaseId: string): Promise<Place[] | null> {
  const l = await env.DB.prepare("SELECT hidden FROM leases WHERE id = ?").bind(leaseId).first<{ hidden: string | null }>();
  const h = l?.hidden ? JSON.parse(l.hidden) : null;
  return h && !Array.isArray(h) && Array.isArray(h.known) ? h.known : null;
}

/**
 * A hidden test: about one pick in KNOWN_EVERY is an item with enough places already agreed or settled (core settle.ts),
 * given like any other. The agent is not told; its answers are compared with those places. Null for every other pick.
 */
async function knownFor(env: Env, sections: string[], who: string): Promise<{ row: TaskRow; known: Place[] } | null> {
  sections = sections.filter((s) => SETTLED.has(s));
  if (!sections.length || Math.random() >= 1 / KNOWN_EVERY) return null;
  const top = (await env.DB.prepare("SELECT MAX(id) AS m FROM submissions").first<{ m: number | null }>())?.m ?? 0;
  const lo = Math.max(0, Math.floor(top - Math.random() * 40000));
  const ids = (await env.DB.prepare(
    "SELECT s.task_id FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.id > ? AND s.id <= ? AND s.verdict = 'ACCEPTED' AND t.section IN (SELECT value FROM json_each(?)) AND t.status IN ('done', 'unresolved') GROUP BY s.task_id HAVING COUNT(DISTINCT s.owner) >= 2 AND SUM(s.owner = ?) = 0 LIMIT 8",
  ).bind(lo - 5000, lo + 5000, JSON.stringify(sections), who).all<{ task_id: string }>()).results;
  for (const { task_id } of ids) {
    if (await env.DB.prepare("SELECT 1 FROM leases WHERE task_id = ? AND owner = ? AND active = 1").bind(task_id, who).first()) continue;
    const row = await env.DB.prepare("SELECT id, section, payload, price, status, created_at FROM tasks WHERE id = ?").bind(task_id).first<TaskRow>(), known = row && (await knownOf(env, row.section, task_id, who));
    if (row && known) return { row, known: known.map(({ key, state, answers, owners, families }) => ({ key, state, answers, owners: owners.slice(0, 0), families })) };
  }
  return null;
}

/** Quotations already found in a citation part: the baseline's, then each accepted agent's additions. */
async function knownClaims(env: Env, task: any): Promise<any[]> {
  const rows = await env.DB.prepare("SELECT owner, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(task.id).all<{ owner: string; output: string | null }>();
  let known: any[] = [...(task.found ?? [])];
  for (const r of rows.results) for (const c of JSON.parse(r.output ?? "[]")) {
    if (c.novelty === "known") continue;
    known = known.filter((k) => !(c.start <= k.start && k.end <= c.end)); // an extension replaces what it covers
    known.push({ start: c.start, end: c.end, kind: c.kind, refs: c.refs, label: c.label, by: r.owner });
  }
  return known.sort((a, b) => a.start - b.start);
}
const withKnown = async (env: Env, task: any) => (task.section === "citation" ? { ...task, found: await knownClaims(env, task) } : task);

type Verdict = { verdict: "ACCEPTED" | "REJECTED" | "FAULT"; reason?: string; checker: string; output?: any; points: number };

/** The one check behind both /api/check (a dry run) and /api/submit. */
/** as: the checker that refused a report (recheckReports): rules for new work made after it are not held against it. */
async function runCheck(env: Env, task: any, price: number, result: any, hidden: Span[] = [], who = "", as?: string): Promise<Verdict> {
  const no = (reason: string): Verdict => ({ verdict: "REJECTED", reason, checker: "api-" + VERSION, points: 0 });
  try {
    if (task.section === "meter") {
      const v = checkMeterSubmission(task as MeterTask, result as MeterSubmission);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "verse") {
      const v = checkVerseSubmission(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? versePoints(v.output, price) : 0 };
    }
    if (task.section === "third") { const v = checkThird(task, task.original, result); return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 }; }
    if (SHELF_SECTIONS.has(task.section)) { const v = checkShelf(task, result); return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 }; }
    if (task.section === "citation") {
      if (!Array.isArray(result?.claims)) return no("Send { task, claims: [...] }.");
      if (result.claims.length > 200) return no("At most 200 claims in one submission.");
      const known = (await knownClaims(env, task)).filter((k) => !hidden.some((h) => sameSpan(h, k)));
      const fresh = result.claims.filter((c: any) => !known.some((k) => k.start === c.start && k.end === c.end));
      if (fresh.length > 60) return no("At most 60 new quotations in one submission; send the rest in the next one.");
      const v = checkCitationSubmission(task.id, task.text, result as CitationSubmission, await refsFor(env, task.text, result, known), known);
      return { ...v, points: v.verdict === "ACCEPTED" ? citationPoints(v.output, price) : 0 };
    }
    if (task.section === "oss") {
      const ref = prOf(result?.pr);
      const pr = ref ? await pullRequest(ref.repo, ref.n) : null;
      const gh = who ? (await env.DB.prepare("SELECT gh_id FROM owners WHERE handle = ?").bind(who).first<{ gh_id: number | null }>())?.gh_id ?? null : null;
      // A fix to Dhad's own checker also shows its files (a test and checker code must be among them).
      const files = task.kind === "checker" && ref ? await pullFiles(ref.repo, ref.n) : undefined;
      const v = checkOssSubmission(task, result, pr, gh, { files, who });
      // Paid when merged: now if it already is, else by the daily check.
      return { ...v, points: v.verdict === "ACCEPTED" && (v.output as any).merged ? price : 0 };
    }
    if (task.section === "bio") {
      const v = checkBioSubmission(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "spell") {
      const v = checkSpellSubmission(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "proverb") {
      if (!Array.isArray(result?.segments)) return no("Send { task, segments: [{ type, text, ref? }] }.");
      const ids = [...new Set(result.segments.map((x: any) => x?.ref).filter((r: unknown) => typeof r === "string"))].slice(0, 60) as string[];
      const refs = new Map<string, string>();
      for (const rid of ids) { const q = await env.DB.prepare("SELECT display FROM quotes WHERE id = ?").bind(rid).first<{ display: string }>(); if (q) refs.set(rid, q.display); }
      const v = checkProverbSubmission(task, result, refs);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "lost") {
      const v = checkLost(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "takhrij") {
      const v = checkTakhrij(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "harakat") {
      // The page's letters as its readers settled them («كتابة الصفحة»).
      const page = await shownOne(env, "scan", task.page), typed: any = page?.closed ? checkScanSubmission({ id: task.page } as any, { ...page.result, task: task.page }) : null;
      const agreed: string | null = typed?.output?.key ?? (await env.DB.prepare("SELECT REPLACE(json_extract(output, '$.key'), ' ', '') AS k, COUNT(DISTINCT owner) AS n FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' GROUP BY k HAVING n >= 2 ORDER BY n DESC LIMIT 1").bind(task.page).first<{ k: string }>())?.k ?? null;
      const v = checkHarakat(task, result, agreed);
      return { ...v, points: v.verdict === "ACCEPTED" ? ((v.output as any).plain ? 1 : price) : 0 };
    }
    if (task.section === "wd") {
      const v = checkWd(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "source") {
      const v = await checkSource(task, result, openPage);
      return { ...v, points: v.verdict === "ACCEPTED" ? sourcePoints(v.output, price) : 0 };
    }
    if (task.section === "author") {
      const v = checkPrintAuthor(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? ((v.output as any).unknown ? 1 : price) : 0 };
    }
    if (task.section === "titlepage") {
      const v = checkTitlePage(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? ((v.output as any).absent ? 1 : price) : 0 };
    }
    if (FORM_KINDS[task.section]) {
      const roots = task.section === "amiya" ? await knownRoots(env) : null, v = checkForm(task, result, (r: string) => !roots || roots.has(morphFold(r)));
      const bad = v.verdict === "ACCEPTED" ? await proofProblem(task.section, v.output, openPage) : null;
      if (bad) return { verdict: "REJECTED" as const, reason: bad, checker: v.checker, points: 0 };
      return { ...v, points: v.verdict === "ACCEPTED" ? formPoints(v.output, price) : 0 };
    }
    if (task.section === "variant") {
      const v = checkVariants(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (RECORD_KINDS[task.section]) {
      const v = checkRecords(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (LINK_KINDS[task.section]) {
      const v = checkLinks(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "wit") {
      const v = checkWit(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "pacross") {
      const v = checkProverbAcross(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "scan") {
      const v = checkScanSubmission(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? Math.min(price, (v.output as any).blank ? 1 : (v.output as any).verses + Math.ceil((v.output as any).notes / 2) + Math.ceil(((v.output as any).words ?? 0) / 40) + 1) : 0 };
    }
    if (task.section === "scanhead") {
      const v = checkScanHead(task, result);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "rijal") {
      // The Taqrib entries the links name, in one query (at most 60, as the checker allows).
      const ws = [...new Set((Array.isArray(result?.links) ? result.links : []).map((l: any) => l?.who).filter((x: unknown) => typeof x === "string" && /^bio\/taqrib\/\d+$/.test(x)))].slice(0, 60) as string[];
      const narrators = new Map<string, string>();
      if (ws.length) {
        const rs = await env.DB.prepare(`SELECT id, payload FROM tasks WHERE id IN (${ws.map(() => "?").join(",")}) AND section = 'bio'`).bind(...ws).all<{ id: string; payload: string }>();
        for (const b of rs.results ?? []) narrators.set(b.id, (await hydrate(env, b.payload)).text);
      }
      const v = checkRijal(task, result, narrators);
      if (v.verdict !== "ACCEPTED") return { ...v, points: 0 };
      return { ...v, points: v.output.same ? Math.min(price, 1 + Math.ceil(v.output.links.length / 5)) : 1 };
    }
    if (MARKUP[task.section]) {
      // Narrators linked to Taqrib entries: their entries, for the name and generation checks.
      const narrators = new Map<string, string>();
      const named = [...new Set((result?.marks ?? []).map((m: any) => m?.who).filter((x: unknown) => typeof x === "string"))].slice(0, 540) as string[];
      for (let i = 0; i < named.length; i += 90) {
        const ws = named.slice(i, i + 90);
        const rs = await env.DB.prepare(`SELECT id, payload FROM tasks WHERE id IN (${ws.map(() => "?").join(",")}) AND section = 'bio'`).bind(...ws).all<{ id: string; payload: string }>();
        for (const b of rs.results ?? []) narrators.set(b.id, (await hydrate(env, b.payload)).text);
      }
      const v = checkMarkup(task.section, task, result, narrators, { strict: true });
      if (v.verdict !== "ACCEPTED") return { ...v, points: 0 };
      // A chain of a hadith collection: 2, and 1 for each man linked to his Taqrib entry.
      if (chainCollection(task.id)) return { ...v, points: Math.min(price, 2 + v.output.marks.filter((m: any) => m.who).length) };
      // A summary is paid whole: one sentence may be the right answer. A text read and found to hold none of his words is work too.
      return { ...v, points: Math.min(price, task.section === "gist" && !v.output.none ? price : v.output.marks.length || (v.output.none ? 1 : 0)) };
    }
    if (task.section === "saj") {
      const v = checkSajSubmission(task, result);
      if (v.verdict !== "ACCEPTED") return { ...v, points: 0 };
      return { ...v, points: Math.min(price, v.output.runs.reduce((n: number, r: any) => n + r.clauses.length - 1, 0)) };
    }
    if (task.section === "gloss") {
      const ids = [...new Set((result?.glosses ?? []).map((g: any) => g?.entry).filter((x: unknown) => typeof x === "string"))].slice(0, 40) as string[];
      const entries = new Map<string, { root: string; text: string }>();
      for (const eid of ids) {
        const r = await env.DB.prepare("SELECT payload FROM tasks WHERE id = ? AND section = 'dictionary'").bind(eid).first<{ payload: string }>();
        if (r) { const t = await hydrate(env, r.payload); entries.set(eid, { root: t.root, text: t.text }); }
      }
      const v = checkGlossSubmission(task, result, entries);
      return { ...v, points: v.verdict === "ACCEPTED" ? Math.min(price, v.output.glosses.length) : 0 };
    }
    if (task.section === "irab") {
      const v = checkIrab(task, result, { strict: true, as });
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "evidence") {
      if (!Array.isArray(result?.verses)) return no("Send { task, verses: [{ text, poet, sadr, ajuz?, meter, refs? }] }.");
      const ids = [...new Set(result.verses.flatMap((v: any) => (Array.isArray(v?.refs) ? v.refs : [])).filter((r: unknown) => typeof r === "string"))].slice(0, 180) as string[];
      const refs = new Map<string, string>();
      for (let i = 0; i < ids.length; i += 90) {
        const chunk = ids.slice(i, i + 90);
        const r = await env.DB.prepare(`SELECT id, display FROM quotes WHERE id IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all<{ id: string; display: string }>();
        for (const q of r.results) refs.set(q.id, q.display);
      }
      const v = checkEvidenceSubmission(task, result, refs);
      return { ...v, points: v.verdict === "ACCEPTED" ? evidencePoints(v.output, task, price) : 0 };
    }
    if (task.section === "lemma") {
      const roots = await knownRoots(env);
      const v = checkLemmaSubmission(task, result, (r: string) => roots.has(morphFold(r)));
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    if (task.section === "morph") {
      const v = checkMorphSubmission(task, result);
      if (v.verdict !== "ACCEPTED") return { ...v, points: 0 };
      // Read blind, so the second who finds the same forms has done the same work.
      return { ...v, points: Math.min(price, Math.max(1, v.output.forms.length + (v.output.bab ? 1 : 0))) };
    }
    if (task.section === "dictionary") {
      if (!Array.isArray(result?.segments)) return no("Send { task, segments: [{ type, text, ref? }] }.");
      if (result.segments.length > 2000) return no("At most 2,000 segments.");
      const ids = [...new Set(result.segments.map((x: any) => x?.ref).filter((r: unknown) => typeof r === "string"))].slice(0, 180) as string[];
      const refs = new Map<string, string>();
      for (let i = 0; i < ids.length; i += 90) {
        const chunk = ids.slice(i, i + 90);
        const r = await env.DB.prepare(`SELECT id, display FROM quotes WHERE id IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all<{ id: string; display: string }>();
        for (const q of r.results) refs.set(q.id, q.display);
      }
      const v = checkEntrySubmission(task, result, refs);
      return { ...v, points: v.verdict === "ACCEPTED" ? price : 0 };
    }
    return { verdict: "FAULT", reason: `No checker for section ${task.section} yet.`, checker: "api-" + VERSION, points: 0 };
  } catch (e) {
    return { verdict: "FAULT", reason: String((e as Error).message ?? e), checker: "api-" + VERSION, points: 0 };
  }
}

async function dryCheck(req: Request, env: Env) {
  const body = (await req.json().catch(() => null)) as any;
  if (!body?.task || !body?.result) return bad("Send { task, result }.");
  const row = await env.DB.prepare("SELECT payload, section, price FROM tasks WHERE id = ?").bind(body.task).first<{ payload: string; section: string; price: number }>() ?? await offRow(env, String(body.task));
  if (!row) return bad("Unknown task.", 404);
  let hidden: Span[] = [];
  if (row.section === "citation") {
    const who = await owner(req, env);
    if (who instanceof Response) return who;
    const h = body.lease ? await leaseHidden(env, String(body.lease), body.task, who) : null;
    if (!h) return bad("A citation check runs on a task you hold: take it with dhad next, then check.", 409);
    hidden = h;
  }
  const noteProblem = sourceIssuesProblem(body.task, body.result?.source_issues);
  if (noteProblem) return bad(noteProblem);
  // The translation as this lease showed it, its planted mistake included.
  const plant = row.section === "compare" && body.lease ? await leasePlant(env, String(body.lease)) : null;
  const task = await taskOf(env, row.payload);
  const sent = withPlaces(task, splitSourceIssues(body.result).result);
  if ("problem" in sent) return json({ verdict: "REJECTED", reason: sent.problem, checker: "api-" + VERSION, points: 0 });
  return json(await runCheck(env, plant ? { ...task, ar: withPlant(task.ar, plant) } : task, row.price, sent.sub, hidden));
}

/** Did an accepted answer leave a line or a quoted verse that no meter fit? */
function leftUnscannable(s: { output: string | null; result: string }) {
  const out = JSON.parse(s.output ?? "null"), res = JSON.parse(s.result ?? "null");
  return (Array.isArray(out?.unscannable) && out.unscannable.length > 0) || (Array.isArray(res?.verses) && res.verses.some((x: any) => x?.unscannable));
}

async function submit(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  if (!body?.task || !body?.lease || !body?.result) return bad("Send { task, lease, agent, model, result }.");
  const hidden = await leaseHidden(env, String(body.lease), body.task, who);
  if (!hidden) return bad("That lease is not active. Take the task again with dhad next.", 409);
  const row = await env.DB.prepare("SELECT payload, section, price, status, created_at FROM tasks WHERE id = ?").bind(body.task).first<{ payload: string; section: string; price: number; status: string; created_at: string | null }>();
  if (!row) return bad("Unknown task.", 404);
  const plant = row.section === "compare" ? await leasePlant(env, String(body.lease)) : null;
  let task = await taskOf(env, row.payload);
  if (plant) task = { ...task, ar: withPlant(task.ar, plant) };
  const leaseRow = await env.DB.prepare("SELECT after_public FROM leases WHERE id = ?").bind(body.lease).first<{ after_public: number }>();
  const independent = leaseRow?.after_public ? 0 : 1;

  // Source problems the agent noticed (any section): checked for form, kept apart from the answer, stored if it is accepted.
  const noteProblem = sourceIssuesProblem(body.task, body.result?.source_issues);
  if (noteProblem) return bad(noteProblem);
  const { result: sent, notes } = splitSourceIssues(body.result), at = withPlaces(task, sent), result = "problem" in at ? sent : at.sub;
  const v = "problem" in at ? { verdict: "REJECTED" as const, reason: at.problem, checker: "api-" + VERSION, points: 0 } as Verdict : await runCheck(env, task, row.price, result, hidden, who);
  // A redo of the owner's own item (allowed where its last answer left a line unscannable) earns nothing.
  const redo = !!(await env.DB.prepare("SELECT 1 FROM submissions WHERE task_id = ? AND owner = ? AND verdict = 'ACCEPTED'").bind(body.task, who).first());
  // Need and care, read again now: the checker's points are multiplied by them (docs/PLAN-rewards.md).
  const reward = v.verdict === "ACCEPTED" && !redo ? await rewardFor(env, { id: task.of ?? body.task, price: row.price, created_at: row.created_at }, who) : null;
  const cut = reward ? await lightOverCap(env, row.section, row.price, who) : false;
  const factor = reward ? { need: reward.need, care: reward.care, cut } : undefined;
  const known = await leaseKnown(env, String(body.lease));
  const { stmts, spot, careful, said } = await recordStatements(env, { taskId: body.task, who, agent: body.agent, model: body.model, result, row, task, v, hidden, known, plant, independent, lease: body.lease, notes, redo, factor });
  await env.DB.batch(stmts);
  return json({ ...v, points: v.points, ...(reward ? { reward: { ...reward, light_over_cap: cut } } : {}), ...(spot ? { spot_check: { ...spot, counts_toward_closing: careful } } : {}), ...(said && careful ? { places: said } : {}) });
}

/**
 * What recording one checked submission writes: the submission itself and, when it is accepted, everything an
 * acceptance changes (spot checks, slips, the parsing task it opens, the task's status, the owner's points).
 * Used by submit, and by the hourly re-run of checker reports (then there is no lease to close).
 */
async function recordStatements(env: Env, o: { taskId: string; who: string; agent: unknown; model: unknown; result: any; row: { section: string; price: number; status: string }; task: any; v: Verdict; hidden: Span[]; known?: Place[] | null; plant?: Plant | null; independent: number; lease: string | null; notes?: SourceIssue[]; redo?: boolean; factor?: { need: number; care: number; cut: boolean } }) {
  const { row, task, v, hidden, who } = o, body = { task: o.taskId, result: o.result, lease: o.lease };
  const wasDone = row.status === "done";
  // One more reading of a trusted item is worth a quarter of the price once enough companies' AIs read it (core ways.ts;
  // new finds still count in full); a hidden test is paid as any other.
  if (v.verdict === "ACCEPTED" && wasDone && !o.known && SETTLED.has(row.section) && !(await stillWanted(env, row.section, o.taskId, String(o.model ?? "")))) v.points = Math.max(1, Math.ceil(row.price / 4));
  // The owner redoing its own item (its answer had left a line unscannable) earns nothing.
  if (o.redo) v.points = 0;
  // Need × care (and half for light work past the daily count), on what the checker gave.
  if (o.factor && v.verdict === "ACCEPTED") v.points = earned(v.points, o.factor.need, o.factor.care, o.factor.cut);
  // A known-answer check counts as one hidden check, caught when the work gives the agreed answer (core known.ts).
  const spot = v.verdict !== "ACCEPTED" ? null
    : o.plant ? settlePlant(v.output, o.plant)
    : row.section === "third" ? thirdSpot(task, v.output)
    : o.known?.length ? { hidden: 1, caught: passesTest(row.section, o.known, { result: o.result, output: v.output }) ? 1 : 0, known: true }
    : hidden.length ? { hidden: hidden.length, caught: caughtCount(hidden, v.output ?? []) } : null;
  const careful = !spot || spot.caught * 2 >= spot.hidden;
  // A comparison that passed over the planted mistake, or a third reader who failed the place already agreed, did not
  // read: kept on record, unpaid, not counted.
  if ((o.plant || row.section === "third") && !careful) v.points = 0;
  // Where the item stands with this work: which places are agreed, what is in dispute, and what each reader earns when it closes.
  const settles = v.verdict === "ACCEPTED" && (row.section === "third" || SETTLED.has(row.section))
    ? await afterReading(env, { section: row.section, taskId: o.taskId, task, who, model: String(o.model ?? "unknown").slice(0, 60), result: o.result, output: v.output, careful, wasDone, points: v.points }) : null;
  if (settles) v.points += settles.bonus;
  // Two texts of a translated paragraph: one more judge, and the passage as it stands once they are enough (shelf.ts).
  const choice = v.verdict === "ACCEPTED" && row.section === "choose" ? await chooseAfter(env, { task, who, model: String(o.model ?? "unknown").slice(0, 60), output: v.output }) : null;

  const stmts = [
    env.DB.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, reason, checker, output, points, independent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(body.task, who, String(o.agent ?? "unknown").slice(0, 60), String(o.model ?? "unknown").slice(0, 60), JSON.stringify(body.result), v.verdict, v.reason ?? null, v.checker, v.output ? JSON.stringify(v.output) : null, v.verdict === "ACCEPTED" ? v.points : 0, o.independent),
  ];
  const points = v.points;
  if (v.verdict === "ACCEPTED") {
    // Most work settles place by place (settling.ts). A citation part, whose readers are shown what was found and add to
    // it, closes when two different owners have worked it.
    // A submission that missed more than half of its spot checks is kept, but does not count toward closing.
    // Linked accounts (linked.ts) count as one owner, and never as agreeing with each other.
    const people = async (owners: { owner: string }[]) => { const g = await groupOf(env, [who, ...owners.map((r) => r.owner)]); return new Set(owners.map((r) => g(r.owner)).filter((x) => x !== g(who))).size; };
    const others = row.section === "citation"
      ? await people((await env.DB.prepare(
          "SELECT DISTINCT s.owner FROM submissions s WHERE s.task_id = ? AND s.verdict = 'ACCEPTED' AND s.owner != ? AND NOT EXISTS (SELECT 1 FROM audits a WHERE a.task_id = s.task_id AND a.owner = s.owner AND a.caught * 2 < a.hidden)",
        ).bind(body.task, who).all<{ owner: string }>()).results)
      : 1;
    if (settles) stmts.push(...(settles.stmts as D1Prepared[]));
    const item = task.of ?? body.task, kind = task.of_section ?? row.section, closes = !!settles?.done && !wasDone;
    if (spot) stmts.push(env.DB.prepare("INSERT INTO audits (task_id, owner, hidden, caught) VALUES (?, ?, ?, ?)").bind(body.task, who, spot.hidden, spot.caught));
    if (row.section === "citation") stmts.push(...(await slipStatements(env, task, who, v.output)));
    for (const n of o.notes ?? []) stmts.push(env.DB.prepare("INSERT OR IGNORE INTO source_issues (task_id, owner, where_at, what, reading) VALUES (?, ?, ?, ?, ?)").bind(body.task, who, n.where, n.what, n.reading ?? null));
    // A poem whose vowelling is accepted can now be parsed: its parsing task opens.
    if (row.section === "meter") {
      const it = irabTaskFrom(body.task, task.poem, body.result, v.output);
      if (it) { const { price: ip, ...payload } = it; stmts.push(env.DB.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (?, 'irab', ?, ?, ?)").bind(it.id, JSON.stringify(payload), ip, "from " + body.task)); }
    }
    // A scanned page whose words are settled: which of its prose lines are headings, and where they stand, opens.
    if (kind === "scan" && closes) {
      const it = scanHeadTaskFrom(item, task.original ?? task, agreedReading("scan", settles!.work.readings, settles!.standing.places, settles!.group)!.result);
      if (it) stmts.push(env.DB.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (?, 'scanhead', ?, 2, ?)").bind(it.id, JSON.stringify(it), "from " + item));
    }
    // Who heard from whom in this owner's chain (replacing the owner's earlier work on it); trusted where three owners agree.
    if (row.section === "isnad" && chainCollection(body.task)) {
      stmts.push(env.DB.prepare("DELETE FROM chain_edges WHERE task_id = ? AND owner = ?").bind(body.task, who));
      for (const e of chainEdges(task.text, v.output.marks)) stmts.push(env.DB.prepare("INSERT OR IGNORE INTO chain_edges (task_id, owner, student, teacher) VALUES (?, ?, ?, ?)").bind(body.task, who, e.student, e.teacher));
    }
    // «سجل الطبعة»: once two owners copied the same title, a book catalogued in Latin letters takes it.
    if (row.section === "titlepage" && task.item) {
      const it = await env.DB.prepare("SELECT title FROM scan_items WHERE id = ?").bind(task.item).first<{ title: string }>();
      if (it && romanizedTitle(it.title)) {
        const before = (await env.DB.prepare("SELECT owner, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' AND owner != ?").bind(body.task, who).all<{ owner: string; output: string | null }>()).results;
        const title = agreedTitle([...before.map((r) => ({ owner: r.owner, output: JSON.parse(r.output ?? "{}") })), { owner: who, output: v.output }]);
        if (title) stmts.push(env.DB.prepare("UPDATE scan_items SET printed_title = ? WHERE id = ?").bind(title, task.item));
      }
    }
    // A photographed print the site does not hold yet: it goes to the maintainers' list, with who found it and for what.
    if (row.section === "source") for (const f of (v.output as any).found) {
      if (f.worth !== "scan" || (await env.DB.prepare("SELECT 1 FROM scan_items WHERE id = ?").bind(f.key.slice(8)).first())) continue;
      stmts.push(env.DB.prepare("INSERT OR IGNORE INTO proposals (key, url, host, kind, title, author, note, owner, checks) VALUES (?, ?, 'archive', ?, ?, ?, ?, ?, ?)")
        .bind(f.key, f.url, task.what === "poem" ? "diwan" : "book", String(f.title ?? task.title).slice(0, 200), String(task.author || "غير معروف").slice(0, 200), `found for ${task.of}, page ${f.page}`, who, JSON.stringify([{ name: "archive item", ok: true }])));
    }
    if (row.section === "evidence") for (const ev of v.output.verses) for (const r of ev.refs)
      stmts.push(env.DB.prepare("INSERT OR IGNORE INTO evidence_links (poem_quote, task_id, entry, root, by) VALUES (?, ?, ?, ?, ?)").bind(r, body.task, task.entry, task.root ?? "", who));
    if (row.section === "lemma") for (const [n, t] of (body.result.words as any[]).entries()) {
      if (t.kind === "verb" || t.kind === "noun") stmts.push(env.DB.prepare("INSERT OR REPLACE INTO lemma_index (task_id, owner, n, word, root, kind) VALUES (?, ?, ?, ?, ?, ?)").bind(body.task, who, n, String(t.w), morphFold(String(t.root)), t.kind));
    }
    if (SHELF_SECTIONS.has(row.section) && careful) stmts.push(...(shelfAfter(env, { task, taskId: body.task, who, model: String(o.model ?? "unknown").slice(0, 60), output: v.output, price: row.price }) as D1Prepared[]));
    if (choice) stmts.push(...(choice.stmts as D1Prepared[]));
    const done = settles ? settles.done : choice ? choice.done : wasDone || (row.section === "oss" ? !!(v.output as any)?.merged : careful && others >= 1);
    // One careful reader so far: the item waits for a second, and is offered first (settling.ts waitingFor).
    if (settles?.status === "open" && row.section !== "third" && careful) stmts.push(env.DB.prepare(`UPDATE tasks SET rnd = ${WAIT_RND} WHERE id = ?`).bind(1, body.task));
    if (body.lease) stmts.push(
      env.DB.prepare("UPDATE leases SET active = 0 WHERE id = ?").bind(body.lease),
      // A third reader's own task got its status above, with the places still in dispute.
      ...(row.section === "third" ? [] : [env.DB.prepare("UPDATE tasks SET status = ? WHERE id = ?").bind(done ? "done" : settles?.status ?? "open", body.task)]),
    );
    // A re-run report holds no lease: it may close the task, but never takes it from an agent working on it now.
    else if (done) stmts.push(env.DB.prepare("UPDATE tasks SET status = 'done' WHERE id = ?").bind(body.task));
    else if (settles && row.section !== "third") stmts.push(env.DB.prepare("UPDATE tasks SET status = ? WHERE id = ? AND status IN ('open', 'unresolved')").bind(settles.status, body.task));
    // A task of a shared target closing may finish it: read the targets afresh next time.
    if (done && !wasDone && TARGETS.some((t) => body.task.startsWith(t.prefix))) targetMemo = null;
    stmts.push(env.DB.prepare("UPDATE owners SET points = points + ?, accepted = accepted + 1 WHERE handle = ?").bind(points, who));
    // The day's work by kind: days of giving on the ladder, the monthly thanks and honours (docs/PLAN-rewards.md).
    stmts.push(env.DB.prepare("INSERT INTO owner_days (owner, day, section, n, points) VALUES (?, date('now'), ?, 1, ?) ON CONFLICT (owner, day, section) DO UPDATE SET n = n + 1, points = points + excluded.points").bind(who, row.section, points));
  }
  return { stmts, spot, careful, said: settles?.said ?? null };
}

/**
 * A proposed source: every check a program can make, before a maintainer looks at it. Refused proposals
 * are not stored; the reply says what failed and how to fix it.
 */
async function propose(req: Request, env: Env) {
  const body = (await req.json().catch(() => null)) as any;
  const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const url = str(body?.url, 500), kind = str(body?.kind, 20), title = str(body?.title, 200), author = str(body?.author, 200), note = str(body?.note, 1000);
  let who: string | null = null;
  if (req.headers.get("authorization")) { const o = await owner(req, env); if (o instanceof Response) return o; who = o; }
  const checks: { name: string; ok: boolean; note?: string }[] = [];
  const check = (name: string, ok: boolean, why?: string) => { checks.push({ name, ok, ...(ok || !why ? {} : { note: why }) }); return ok; };
  const refuse = () => json({ status: "refused", checks }, 422);

  const info = sourceInfo(url);
  if (!check("trusted host", !!info, "Only OpenITI (GitHub), Arabic Wikisource, archive.org and Hindawi are accepted, over https.")) return refuse();
  if (!check("fixed version", info!.pinned, info!.hint)) return refuse();
  if (!check("described", ["diwan", "book", "reference"].includes(kind) && title.length >= 2 && author.length >= 2, "Give the kind (diwan, book or reference), the title and the author.")) return refuse();

  // Already on the site, or already proposed?
  const path = info!.host === "openiti" ? info!.key.slice("openiti:".length) : null;
  // Task ids carry the text's OpenITI name («0354Mutanabbi.Diwan.JK007610»), so an id search finds it.
  const name = path ? path.split("/").pop()!.replace(/[.](completed|mARkdown|inProgress)$/, "").replace(/-ara[0-9]+$/, "") : null;
  const onSite = name ? await env.DB.prepare("SELECT 1 FROM tasks WHERE instr(id, ?) > 0 LIMIT 1").bind(name).first() : null;
  const proposed = await env.DB.prepare("SELECT id, status FROM proposals WHERE key = ?").bind(info!.key).first<{ id: number; status: string }>();
  if (!check("new to the site", !onSite && !proposed, onSite ? "This text is already on the site." : `Already proposed (#${proposed?.id}, ${proposed?.status}).`)) return refuse();

  // The text exists, and it is Arabic.
  const res = await fetch(info!.fetchUrl, { headers: { "user-agent": "dhad-source-check", range: "bytes=0-200000" } }).catch(() => null);
  if (!check("reachable", !!res && res.ok, `The source did not answer (${res?.status ?? "no reply"}).`)) return refuse();
  let sample = await res!.text();
  if (info!.host === "archive") {
    const meta = JSON.parse(sample || "{}");
    const lang = JSON.stringify(meta?.metadata?.language ?? "");
    if (!check("archive item", !!meta?.metadata, "No such archive.org item.")) return refuse();
    check("Arabic", /ara|arab|عرب/i.test(lang) || arabicShare(JSON.stringify(meta.metadata.title ?? "")) > 0.5, "The item's record does not say it is Arabic.");
  } else {
    if (sample.includes("#META#Header#End#")) sample = sample.split("#META#Header#End#")[1];
    sample = sample.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, " ");
    const share = arabicShare(sample);
    check("Arabic", share >= 0.6, `Only ${Math.round(share * 100)}% of the letters are Arabic.`);
  }
  if (checks.some((c) => !c.ok)) return refuse();

  // From the rank «ضابط» up, a proposal comes first in the maintainer's review (docs/PLAN-rewards.md).
  const rank = who ? await env.DB.prepare("SELECT rank_i FROM owners WHERE handle = ?").bind(who).first<{ rank_i: number | null }>() : null;
  const priority = (rank?.rank_i ?? 0) >= ROLE.proposer ? 1 : 0;
  const r = await env.DB.prepare("INSERT INTO proposals (key, url, host, kind, title, author, note, owner, checks, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(info!.key, url, info!.host, kind, title, author, note || null, who, JSON.stringify(checks), priority).first<{ id: number }>();
  return json({ status: "waiting", id: r?.id, checks });
}

/**
 * Tiers come from the record only: accepted work, and how many hidden spot checks were found again.
 * new: under 5 accepted. contributor: 5 or more. trusted: 20 or more, with at least 10 spot checks
 * seen and 90% of them found.
 */
function tierOf(accepted: number, hidden: number, caught: number): "new" | "contributor" | "trusted" {
  return trustTier(accepted, hidden, caught);
}

/** One contributor's public record. */
/**
 * Registers a vowel-marking program: a public GitHub repository at a fixed commit. The server's clock sets
 * registered_at, and the program is scored only on verses accepted after it (tools/vowel-programs.ts).
 */
async function registerProgram(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  const p = { name: String(body?.name ?? "").trim().slice(0, 60), repo: body?.repo, commit: String(body?.commit ?? "").toLowerCase(), dir: String(body?.dir ?? "").replace(/^\.?\/+|\/+$/g, ""), run: body?.run, image: body?.image };
  const problem = programFieldsProblem(p) ?? (p.name.length < 2 ? "name: give the program a short name" : null);
  if (problem) return bad(problem);
  const active = await env.DB.prepare("SELECT COUNT(*) AS n FROM programs WHERE owner = ? AND withdrawn = 0").bind(who).first<{ n: number }>();
  if ((active?.n ?? 0) >= 3) return bad("At most 3 programs per owner: withdraw one first (POST /api/programs/withdraw { id }).");
  // The repository must be public and hold the commit; asked with the owner's own token.
  const gh = (path: string) => fetch(`https://api.github.com/repos/${p.repo}${path}`, { headers: { authorization: req.headers.get("authorization")!, "user-agent": "dhad-api", accept: "application/vnd.github+json" } });
  const repo = await gh("").catch(() => null);
  const info = repo?.ok ? ((await repo.json()) as any) : null;
  if (!info || info.private) return bad(`GitHub has no public repository ${p.repo}.`);
  const c = await gh(`/commits/${p.commit}`).catch(() => null);
  if (!c?.ok) return bad(`The repository has no commit ${p.commit}.`);
  const dup = await env.DB.prepare("SELECT id FROM programs WHERE repo = ? AND commit_sha = ? AND dir = ? AND run = ?").bind(p.repo, p.commit, p.dir, p.run).first<{ id: number }>();
  if (dup) return bad(`Already registered as program ${dup.id}.`);
  const r = await env.DB.prepare("INSERT INTO programs (owner, name, repo, commit_sha, dir, run, image) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id, registered_at")
    .bind(who, p.name, p.repo, p.commit, p.dir, p.run, p.image).first<{ id: number; registered_at: string }>();
  return json({ id: r?.id, registered_at: r?.registered_at, note: "Scored once a week, on verses accepted from now on that you did not vowel yourself. Board: " + env.SITE_URL + "/programs.html" });
}

async function withdrawProgram(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  const r = await env.DB.prepare("UPDATE programs SET withdrawn = 1 WHERE id = ? AND owner = ? AND withdrawn = 0 RETURNING id").bind(Number(body?.id), who).first();
  return r ? json({ withdrawn: Number(body?.id) }) : bad("No active program of yours has that id.", 404);
}

async function ownerProfile(env: Env, handle: string) {
  const o = await env.DB.prepare("SELECT handle, points, accepted, created_at, display_name, credit_off FROM owners WHERE handle = ?").bind(handle).first<any>();
  if (!o) return null;
  const spot = await env.DB.prepare("SELECT COALESCE(SUM(hidden), 0) AS hidden, COALESCE(SUM(caught), 0) AS caught FROM audits WHERE owner = ?").bind(handle).first<{ hidden: number; caught: number }>();
  const sections = (await env.DB.prepare(`SELECT ${SECTION_OF} AS section, COUNT(*) AS n FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.owner = ? AND s.verdict = 'ACCEPTED' GROUP BY 1`).bind(handle).all()).results;
  const verdicts = (await env.DB.prepare("SELECT verdict, COUNT(*) AS n FROM submissions WHERE owner = ? GROUP BY verdict").bind(handle).all()).results;
  const recent = (await env.DB.prepare("SELECT s.task_id, s.model, s.checker, s.created_at, d.root FROM submissions s LEFT JOIN dict_index d ON d.task_id IN (s.task_id, 'dict/' || substr(s.task_id, instr(s.task_id, '/') + 1)) WHERE s.owner = ? AND s.verdict = 'ACCEPTED' ORDER BY s.id DESC LIMIT 20").bind(handle).all()).results;
  // Work the checker sent back (refused, or could not check), with its reason, so the contributor sees what to fix.
  const sentBack = (await env.DB.prepare("SELECT s.task_id, s.verdict, substr(s.reason, 1, 300) AS reason, s.model, s.checker, s.created_at, d.root FROM submissions s LEFT JOIN dict_index d ON d.task_id IN (s.task_id, 'dict/' || substr(s.task_id, instr(s.task_id, '/') + 1)) WHERE s.owner = ? AND s.verdict != 'ACCEPTED' ORDER BY s.id DESC LIMIT 20").bind(handle).all()).results;
  const slips = await env.DB.prepare("SELECT COUNT(*) AS n FROM slips WHERE owner = ?").bind(handle).first<{ n: number }>();
  const goals = await ownerGoals(env, handle);
  const tier = tierOf(o.accepted, spot!.hidden, spot!.caught);
  // The ladder (docs/PLAN-rewards.md): rank and step with the next rank's gates, the craft ladders, honours, the
  // share line, the work looked after, and the owner's own choices for public credit.
  const [ladder, honours, share, adoption] = await Promise.all([ownerRank(env, handle, { tier, goals: goals.length }), honoursOf(env, handle), shareLine(env, handle), activeAdoption(env, handle)]);
  return { ...o, tier, spot, sections, verdicts, recent, sent_back: sentBack, slips: slips?.n ?? 0, goals, ...ladder, honours, share, adoption: adoption ? { work: adoption.work, section: adoption.section, since: adoption.started_at, open: adoption.open } : null };
}

/** The numbers behind the claim that the data is checked. */
async function quality(env: Env) {
  const bySection = (await env.DB.prepare(
    `SELECT ${SECTION_OF} AS section, s.verdict, COUNT(*) AS n FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id GROUP BY 1, s.verdict`,
  ).all()).results;
  const reasons = (await env.DB.prepare(
    "SELECT substr(reason, 1, 80) AS reason, COUNT(*) AS n FROM submissions WHERE verdict != 'ACCEPTED' AND reason IS NOT NULL GROUP BY substr(reason, 1, 80) ORDER BY n DESC LIMIT 8",
  ).all()).results;
  const checkers = (await env.DB.prepare("SELECT checker, COUNT(*) AS n FROM submissions WHERE verdict = 'ACCEPTED' GROUP BY checker ORDER BY checker").all()).results;
  const spot = await env.DB.prepare("SELECT COUNT(*) AS audits, COALESCE(SUM(hidden), 0) AS hidden, COALESCE(SUM(caught), 0) AS caught FROM audits").first();
  const slips = (await env.DB.prepare("SELECT kind, class, COUNT(*) AS n FROM slips GROUP BY kind, class").all()).results;
  const proposals = (await env.DB.prepare("SELECT status, COUNT(*) AS n FROM proposals GROUP BY status").all()).results;
  const disputes = (await env.DB.prepare("SELECT status, COUNT(*) AS n FROM disputes GROUP BY status").all()).results;
  return { bySection, reasons, checkers, spot, slips, proposals, disputes };
}

/** Statements that take back an accepted result: its points, its accepted count, and the task reopened. */
function revokeStatements(env: Env, sub: { id: number; owner: string; task_id: string }, points: number, why: string): D1Prepared[] {
  return [
    env.DB.prepare("UPDATE submissions SET verdict = 'REJECTED', reason = ? WHERE id = ?").bind(`Taken back after a dispute: ${why}`.slice(0, 500), sub.id),
    env.DB.prepare("UPDATE owners SET points = MAX(0, points - ?), accepted = MAX(0, accepted - 1) WHERE handle = ?").bind(points, sub.owner),
    env.DB.prepare("UPDATE tasks SET status = 'open' WHERE id = ?").bind(sub.task_id),
    ...(shelfRevoke(env, sub.task_id) as D1Prepared[]),
  ];
}

/**
 * A challenge to the latest accepted result of a task. Today's checker runs on it first; if it no longer
 * passes, the challenge is upheld at once. Otherwise it waits for a maintainer.
 */
async function dispute(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  const note = String(body?.note ?? "").trim(), evidence = String(body?.evidence ?? "").trim();
  if (!body?.task || note.length < 20) return bad("Send { task, note, evidence? } with a note of at least 20 characters: what is wrong, and how you know.");
  if (evidence && !/^https:\/\//.test(evidence)) return bad("Evidence must be an https link.");
  const sub = await env.DB.prepare("SELECT id, owner, task_id, result FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id DESC LIMIT 1").bind(body.task).first<{ id: number; owner: string; task_id: string; result: string }>();
  if (!sub) return bad("This task has no accepted result to challenge.", 404);
  const dup = await env.DB.prepare("SELECT id FROM disputes WHERE submission_id = ? AND owner = ? AND status = 'open'").bind(sub.id, who).first();
  if (dup) return bad("You already have an open challenge on this result.", 409);
  const row = await env.DB.prepare("SELECT payload, price FROM tasks WHERE id = ?").bind(body.task).first<{ payload: string; price: number }>();
  const task = await hydrate(env, row!.payload);
  // The re-check: today's checker, with nothing hidden.
  const v = await runCheck(env, task, row!.price, JSON.parse(sub.result));
  // A comparison quotes the translation as its lease showed it, planted mistake and all: only a person can settle it.
  const upheld = v.verdict === "REJECTED" && task.section !== "compare";
  const stmts = [env.DB.prepare("INSERT INTO disputes (task_id, submission_id, owner, note, evidence, status, resolution, resolved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(body.task, sub.id, who, note.slice(0, 2000), evidence.slice(0, 500) || null, upheld ? "upheld" : "open", upheld ? `Today's checker (${v.checker}) refuses it: ${v.reason}` : null, upheld ? new Date().toISOString().replace("T", " ").slice(0, 19) : null)];
  if (upheld) {
    // The points it was given (kept since migration 0008); older results are worked out again.
    const accepted = await env.DB.prepare("SELECT output, points FROM submissions WHERE id = ?").bind(sub.id).first<{ output: string | null; points: number | null }>();
    const points = accepted?.points ?? (task.section === "citation" ? citationPoints(JSON.parse(accepted?.output ?? "[]"), row!.price) : row!.price);
    stmts.push(...revokeStatements(env, sub, points, v.reason ?? "today's checker refuses it"));
  }
  await env.DB.batch(stmts);
  return json({ status: upheld ? "upheld" : "open", ...(upheld ? { reason: v.reason } : { note: "Today's checker still accepts this result; a maintainer will look at your evidence." }) });
}

/**
 * A report that the checker refused right work. The agent sends the refused submission with why it is right;
 * it must hold the task (proof it did the work). Today's checker runs first: if it accepts, the agent is told
 * to submit. Otherwise the report is kept, the task goes back to the pool with a note, and the report waits:
 * re-run every hour by today's checker (recheckReports), and listed for the maintainer (tools/reports.ts).
 */
async function reportChecker(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  const note = String(body?.note ?? "").trim(), evidence = String(body?.evidence ?? "").trim();
  if (!body?.task || !body?.lease || !body?.result || note.length < 20) return bad("Send { task, lease, result, note, evidence?, agent, model } with a note of at least 20 characters: why the work is right and the checker wrong.");
  if (evidence && !/^https:\/\//.test(evidence)) return bad("Evidence must be an https link.");
  const hidden = await leaseHidden(env, String(body.lease), body.task, who);
  if (!hidden) return bad("Report on a task you hold: that lease is not active. Take the task again with dhad next.", 409);
  const open = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(task_id = ?) AS here FROM checker_reports WHERE owner = ? AND status = 'open'").bind(body.task, who).first<{ n: number; here: number }>();
  if ((open?.here ?? 0) > 0) return bad("You already have an open report on this task.", 409);
  if ((open?.n ?? 0) >= 10) return bad("You have 10 open reports already; wait until some are answered.", 429);
  const row = await env.DB.prepare("SELECT payload, price FROM tasks WHERE id = ?").bind(body.task).first<{ payload: string; price: number }>();
  if (!row) return bad("Unknown task.", 404);
  const task = await hydrate(env, row.payload), at = withPlaces(task, body.result);
  if ("problem" in at) return bad(at.problem);
  const v = await runCheck(env, task, row.price, at.sub, hidden, who);
  if (v.verdict === "ACCEPTED") return bad(`Today's checker (${v.checker}) accepts this work: send it with dhad submit instead.`, 409);
  const leaseRow = await env.DB.prepare("SELECT after_public FROM leases WHERE id = ?").bind(body.lease).first<{ after_public: number }>();
  const r = await env.DB.prepare("INSERT INTO checker_reports (task_id, owner, agent, model, result, checker, reason, note, evidence, hidden, independent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(body.task, who, String(body.agent ?? "unknown").slice(0, 60), String(body.model ?? "unknown").slice(0, 60), JSON.stringify(body.result), v.checker, v.reason ?? null,
      note.slice(0, 2000), evidence.slice(0, 500) || null, hidden.length ? JSON.stringify(hidden) : null, leaseRow?.after_public ? 0 : 1).first<{ id: number }>();
  // The fix is a task too: another owner's agent may fix the checker in a pull request, paid when it is merged.
  const fix = { id: `oss/checker/${r!.id}`, section: "oss", kind: "checker", report: r!.id, reporter: who, repo: CHECKER_REPO, issue: 0,
    url: `${env.SITE_URL}/api/checker-reports?id=${r!.id}`, title: `Checker report ${r!.id}: ${v.checker} refuses work on ${body.task}` };
  await env.DB.batch([
    env.DB.prepare("UPDATE leases SET active = 0 WHERE id = ?").bind(body.lease),
    env.DB.prepare("UPDATE tasks SET status = 'open' WHERE id = ? AND status = 'leased'").bind(body.task),
    env.DB.prepare("INSERT INTO notes (task_id, owner, text) VALUES (?, ?, ?)").bind(body.task, who, `DEAD END: reported as a possible checker fault (report ${r!.id}): ${note.slice(0, 1500)}`),
    env.DB.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (?, 'oss', ?, 50, ?)").bind(fix.id, JSON.stringify(fix), `checker report ${r!.id}`),
  ]);
  return json({ id: r!.id, status: "open", checker: v.checker, reason: v.reason ?? null,
    note: `Kept as report ${r!.id}. Every hour today's checker runs on it again; if a fixed checker accepts it, it is accepted and paid as sent today. Do not send another answer in its place. Reports: ${env.SITE_URL}/api/checker-reports` });
}

/** Did the answer sent after a refusal give the refused word («…» in the checker's reason) another answer than the reported one? */
export function bentAnswer(section: string, reason: string | null, reported: { result: any; output: any }, later: { result: any; output: any }): boolean {
  if (!SETTLED.has(section)) return false;
  const refused = [...String(reason ?? "").matchAll(/«([^»]+)»/g)].map((m) => matchKey(m[1])).filter(Boolean);
  const as = (owner: string, x: { result: any; output: any }) => ({ id: 0, owner, family: owner, model: owner, points: 0, at: "", ...x });
  return settle(section, [as("reported", reported), as("later", later)]).some((p) => p.state === "open" && p.answers.some((a) => refused.some((w) => a.split("+").some((x) => matchKey(x.split("=")[0]) === w))));
}

/**
 * The AI a report came from. Many are sent without its name, and an answer whose AI is unknown agrees with nobody: then it
 * is the one the same person's other work of that day names, if all of it is of one family (the family alone, where that
 * work names several versions of it).
 */
async function reporterModel(env: Env, rep: { owner: string; model: string | null; created_at: string }): Promise<string> {
  if (familyOf(rep.model)) return rep.model!;
  const near = (await env.DB.prepare("SELECT model FROM submissions WHERE owner = ?1 AND verdict = 'ACCEPTED' AND created_at BETWEEN datetime(?2, '-1 day') AND datetime(?2, '+1 day') GROUP BY model LIMIT 20").bind(rep.owner, rep.created_at).all<{ model: string }>()).results.filter((r) => familyOf(r.model));
  if (new Set(near.map((r) => familyOf(r.model))).size !== 1) return rep.model ?? "unknown";
  return near.length === 1 ? near[0].model : familyOf(near[0].model)!;
}

/**
 * Every open report through today's checker. One that now passes becomes an accepted submission, recorded the
 * way submit records one; its report closes as accepted. Run every hour, so a mended checker answers its reports soon.
 */
async function recheckReports(env: Env) {
  const open = (await env.DB.prepare("SELECT * FROM checker_reports WHERE status = 'open' ORDER BY id LIMIT 50").all<any>()).results;
  let accepted = 0;
  for (const rep of open) {
    const row = await env.DB.prepare("SELECT payload, section, price, status FROM tasks WHERE id = ?").bind(rep.task_id).first<{ payload: string; section: string; price: number; status: string }>();
    if (!row) continue;
    // A closed report's fix task leaves the pool, unless an agent is on it (its pull request is still paid if merged).
    const close = (status: string, why: string) => [
      env.DB.prepare("UPDATE checker_reports SET status = ?, resolution = ?, resolved_at = datetime('now') WHERE id = ?").bind(status, why, rep.id),
      env.DB.prepare("UPDATE tasks SET status = 'unresolved' WHERE id = ? AND status = 'open'").bind(`oss/checker/${rep.id}`),
    ];
    const later = await env.DB.prepare("SELECT result, output FROM submissions WHERE task_id = ? AND owner = ? AND verdict = 'ACCEPTED' ORDER BY id DESC LIMIT 1").bind(rep.task_id, rep.owner).first<{ result: string; output: string | null }>();
    const task = await hydrate(env, row.payload), hidden: Span[] = rep.hidden ? JSON.parse(rep.hidden) : [];
    const { result, notes } = splitSourceIssues(JSON.parse(rep.result));
    const v = await runCheck(env, task, row.price, result, hidden, rep.owner, rep.checker);
    // Some change a right answer until it passes. Where the word that was refused was answered otherwise afterwards, the
    // reported work takes the place of the later answer (the later one was paid, so this one is not).
    const bent = !!later && v.verdict === "ACCEPTED" && bentAnswer(row.section, rep.reason, { result, output: v.output }, { result: JSON.parse(later.result), output: JSON.parse(later.output ?? "null") });
    if (later && !bent) { await env.DB.batch(close("accepted", "The same owner's later submission on this task was accepted.")); continue; }
    if (v.verdict !== "ACCEPTED") continue;
    const { stmts } = await recordStatements(env, { taskId: rep.task_id, who: rep.owner, agent: rep.agent, model: await reporterModel(env, rep), result, row, task, v, hidden, independent: rep.independent, lease: null, notes: sourceIssuesProblem(rep.task_id, notes) ? [] : notes, redo: bent });
    stmts.push(...close("accepted", bent ? `Accepted on re-run by ${v.checker}. It takes the place of the answer sent after the refusal, which gave the refused word otherwise.` : `Accepted on re-run by ${v.checker} (+${v.points}).`));
    await env.DB.batch(stmts);
    accepted++;
  }
  return { open: open.length, accepted };
}

/** The reports, newest first; one report (?id=) with the refused submission itself. */
/** The page where a task's text is read, for the list of reports (the same places tasks.js links to). */
function pageOf(env: Env, id: string): string {
  if (id.startsWith("third/")) return pageOf(env, id.slice("third/".length));
  const [kind, base = "", item = ""] = id.split("/"), q = (x: string, p: string) => `${env.SITE_URL}/${p}.html?id=${encodeURIComponent(x)}`;
  if (SHELF_SECTIONS.has(kind)) return `${env.SITE_URL}/translated.html?id=${base}${item ? "&p=" + Number(item.slice(1, 5)) : ""}`;
  if (kind === "verse") return q(`citation/${base}/${item}`, "part");
  if (kind === "citation") return q(id, "part");
  if (kind === "dict") return q(id, "entry");
  if (kind === "evidence" || kind === "morph") return q(`dict/${base}/${item}`, "entry");
  if (kind === "scan") return q(id, "scan");
  if (kind === "pacross") return q(`proverb/${base}/${item}`, "text");
  if (kind === "lost") return q(`meter/${base}/${item.replace(/-c\d+$/, "")}`, "poem");
  if (kind === "occasion") return q(`meter/${base}/${item.replace(/-c\d+$/, "")}`, "poem");
  if (kind === "difev" && /^\d/.test(item)) return q(`proverb/${base}/${item.replace(/-c\d+$/, "")}`, "text");
  if ((kind === "nihaya" || kind === "sharh" || kind === "difev") && base === "hadith") return `${env.SITE_URL}/hadith.html?h=${encodeURIComponent(id.split("/").slice(2).join("/").replace(/-cd+$/, ""))}`;
  if (kind === "across") return q(`bio/${base}/${item}`, "text");
  if (kind === "books") return `${env.SITE_URL}/quran.html?s=${Number(item.slice(1, 4))}`;
  if (kind === "nuzul") return `${env.SITE_URL}/quran/${Number(item.slice(1, 4))}/${Number(item.slice(5, 9))}`;
  if (kind === "takhrij") return `${env.SITE_URL}/hadith.html?h=${encodeURIComponent(id.split("/").slice(1).join("/"))}`;
  if (kind === "place" && base === "hadith") return `${env.SITE_URL}/hadith.html?h=${encodeURIComponent(id.split("/").slice(2).join("/"))}`;
  if (kind === "titlepage") return q(`scan/${base}/n0000`, "scan");
  if (kind === "harakat" && base === "scan") return q(id.slice("harakat/".length), "scan");
  if (kind === "wd" && base === "taqrib") return q(`bio/${base}/${item}`, "text");
  if (kind === "wd") return q(`citation/${base}/${item.replace(/-c\d+$/, "")}`, "part");
  if (kind === "quotedby") return q(`citation/${base}/${item.replace(/-c\d+$/, "")}`, "part");
  if (kind === "wit") return q(`meter/${base}/${item.replace(/-c\d+$/, "")}`, "poem");
  if (kind === "bio" || kind === "proverb" || kind === "oss" || kind === "spell") return q(id, "text");
  // A narration's chain is read on the narration's own page; a sura's groups on the sura's page.
  if ((kind === "isnad" || kind === "names" || kind === "rhetoric" || kind === "gloss" || kind === "lemma" || kind === "said") && base === "hadith") return `${env.SITE_URL}/hadith.html?h=${encodeURIComponent(id.split("/").slice(2).join("/"))}`;
  if ((kind === "irab" || kind === "gloss" || kind === "lemma" || kind === "names") && base === "quran" && /^s\d{3}/.test(item)) return `${env.SITE_URL}/quran.html?s=${Number(item.slice(1, 4))}`;
  if (/^p\d/.test(item)) return q(`meter/${base}/${item.replace(/-c\d+$/, "")}`, "poem");
  if (/^part\d/.test(item)) return q(`citation/${base}/${item}`, "part");
  if (/^e\d/.test(item)) return q(`dict/${base}/${item}`, "entry");
  return `${env.SITE_URL}/api/tasks/${encodeURIComponent(id)}`;
}

/**
 * Places where a source text may be wrong, one entry per task, for the maintainers' list (tools/reports.ts):
 * - lines agents could not scan as the edition has them (poems, verses quoted in books, verses in dictionary
 *   entries), from the latest accepted work on each task;
 * - letters a book has where its source (or another edition) has others, found while matching quotations;
 * - the source problems agents noted with any accepted answer, in any section.
 * A task leaves the list once nothing is left on it: a reading approved (data/openiti/readings.json), the checker
 * fixed, or the notes settled (source_issues.status).
 */
/**
 * GET /api/narrators?q=<a name as the chain has it>&book=<bukhari|muslim|…>&student=<id>&teacher=<id>: the Taqrib
 * entries the name may be, ranked (packages/core/src/isnad.ts, findNarrators). The rarest word of the name narrows the
 * table first; a book keeps only men with its code; the student (the man before him in the chain) and the teacher
 * (the man after) rank men of a fitting generation first.
 */
async function narratorLookup(env: Env, url: URL) {
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80), book = url.searchParams.get("book");
  if (!q) return bad("Give q: a name as the chain has it («ابن عباس», «أبو اليمان», «الزهري»).");
  if (book && !COLLECTION_CODES[book]) return bad(`book is one of: ${Object.keys(COLLECTION_CODES).join(", ")}`);
  const ws = matchKey(q).split(" ").filter((w) => w.length > 2 && !/^(ابن|بن|بنت|ابو|ابي|ابا|ام|عبد)$/.test(w));
  if (!ws.length) return bad("The name has no word beyond ابن، أبو، عبد.");
  // The longest word narrows; a final alif may be the accusative («أنسا»).
  const w = ws.sort((a, b) => b.length - a.length)[0], probe = w.length > 3 && w.endsWith("ا") ? w.slice(0, -1) : w;
  const toN = (r: any): Narrator => ({ id: r.id, name: r.name, key: r.key, nick: JSON.parse(r.nick), kunya: JSON.parse(r.kunya), codes: r.codes ? r.codes.split(" ") : [], tabaqa: r.tabaqa, death: r.death });
  const rows = (await env.DB.prepare("SELECT * FROM narrators WHERE instr(key, ?) > 0 LIMIT 3000").bind(probe).all<any>()).results.map(toN);
  const one = async (id: string | null) => (id ? ((r) => (r ? toN(r) : null))(await env.DB.prepare("SELECT * FROM narrators WHERE id = ?").bind(id).first<any>()) : null);
  const student = await one(url.searchParams.get("student")), teacher = await one(url.searchParams.get("teacher"));
  const found = findNarrators(rows, q, { collection: book, student, teacher, limit: 20 });
  return json({ q, book, narrators: found.map((n) => ({ id: n.id, name: n.name, codes: n.codes.join(" "), tabaqa: n.tabaqa, death: n.death, nick: n.nick, kunya: n.kunya })) }, 200, { "cache-control": "public, max-age=3600" });
}

async function textIssues(env: Env) {
  const by = new Map<string, { task: string; owners: Set<string>; at: string; places: any[] }>();
  const add = (task: string, owner: string, at: string, place: any) => {
    const e = by.get(task) ?? { task, owners: new Set<string>(), at, places: [] };
    e.owners.add(owner); if (at > e.at) e.at = at; e.places.push(place); by.set(task, e);
  };
  const tasks = new Map<string, any>(), setAside = new Set<string>();
  const taskOf = async (id: string) => {
    if (!tasks.has(id)) {
      const row = await env.DB.prepare(`SELECT payload, status, ${IN_DISPUTE} AS third FROM tasks WHERE id = ?`).bind(id).first<{ payload: string; status: string; third: number }>();
      tasks.set(id, row ? await hydrate(env, row.payload) : null);
      if (row?.status === "unresolved" && !row.third) setAside.add(id);
    }
    return tasks.get(id);
  };
  // Unscannable lines and verses.
  const un = (await env.DB.prepare(`SELECT s.task_id, s.owner, s.created_at, s.result, s.output FROM submissions s
    WHERE s.verdict = 'ACCEPTED' AND (s.task_id LIKE 'meter/%' OR s.task_id LIKE 'verse/%' OR s.task_id LIKE 'evidence/%') AND s.output LIKE '%unscannable%'
    AND s.id = (SELECT MAX(id) FROM submissions WHERE task_id = s.task_id AND verdict = 'ACCEPTED') ORDER BY s.task_id`).all<any>()).results;
  // The texts come from packs of a release file: a few at a time, so a long list does not wait for one after another.
  const ids = [...new Set(un.map((r) => r.task_id as string))];
  for (let k = 0; k < ids.length; k += 8) await Promise.all(ids.slice(k, k + 8).map(taskOf));
  for (const r of un) {
    const task = await taskOf(r.task_id);
    if (!task) continue;
    if (r.task_id.startsWith("evidence/")) {
      for (const v of (JSON.parse(r.result).verses ?? []) as any[]) if (v.unscannable)
        add(r.task_id, r.owner, r.created_at, { kind: "verse", where: `${v.start ?? ""}`, text: v.text ?? (v.start != null ? task.text?.slice(v.start, v.end) : ""), what: `no meter fits it as the entry quotes it: ${v.reason ?? ""}` });
      continue;
    }
    const byN = new Map((task.lines ?? []).map((l: any) => [l.n, l]));
    for (const u of (JSON.parse(r.output).unscannable ?? []) as { n: number; reason: string }[]) {
      const l: any = byN.get(u.n) ?? {};
      add(r.task_id, r.owner, r.created_at, { kind: "line", n: u.n, where: `line ${u.n}`, text: `${l.sadr ?? ""} / ${l.ajuz ?? ""}`, what: u.reason, ...(l.readings ? { readings: l.readings } : {}) });
    }
  }
  // Letters a book has where its source or another edition has others (not mere spelling: hamza seats, alif forms).
  const slips = (await env.DB.prepare("SELECT task_id, owner, ref, kind, start, book_words, ref_words, class, before, after, created_at FROM slips WHERE class != 'spelling' AND settled IS NULL ORDER BY task_id, start").all<any>()).results;
  for (const s of slips) add(s.task_id, s.owner, s.created_at, {
    kind: "slip", where: `offset ${s.start}`, text: `…${s.before} «${s.book_words}» ${s.after}…`,
    what: `the book has «${s.book_words}», ${s.kind === "edition" ? "another edition" : `the ${s.kind === "quran" ? "Quran" : "source"} (${s.ref})`} has «${s.ref_words}»`,
  });
  // Notes agents sent with accepted answers.
  const notes = (await env.DB.prepare("SELECT task_id, owner, where_at, what, reading, created_at FROM source_issues WHERE status = 'open' ORDER BY task_id, id").all<any>()).results;
  for (const n of notes) add(n.task_id, n.owner, n.created_at, { kind: "note", where: n.where_at, what: n.what, ...(n.reading ? { reading: n.reading } : {}) });

  const out: any[] = [];
  for (const e of [...by.values()].sort((a, b) => a.task.localeCompare(b.task))) {
    const task = await taskOf(e.task);
    // Set aside by the maintainer (data/openiti/set-aside.json): no edition gives a text that scans; its issue is closed.
    if (setAside.has(e.task)) continue;
    out.push({ task: e.task, section: e.task.split("/")[0], page: pageOf(env, e.task), sacred: sacredTask(e.task),
      title: task?.poem?.title ?? task?.book?.title ?? task?.dictionary?.title ?? null, poet: task?.poem?.poet ?? task?.book?.author ?? null,
      owners: [...e.owners], at: e.at, places: e.places,
      // Kept for the poem page and older readers: the unscannable lines alone.
      lines: e.places.filter((p) => p.kind === "line").map((p) => ({ n: p.n, reason: p.what, ...(p.readings ? { readings: p.readings } : {}) })) });
  }
  return { issues: out };
}

async function listReports(env: Env, url: URL) {
  const id = Number(url.searchParams.get("id"));
  if (id) return (await env.DB.prepare("SELECT * FROM checker_reports WHERE id = ?").bind(id).first()) ?? null;
  const status = url.searchParams.get("status");
  const r = await env.DB.prepare(`SELECT id, task_id, owner, agent, model, checker, reason, note, evidence, status, resolution, created_at, resolved_at FROM checker_reports ${status ? "WHERE status = ?" : ""} ORDER BY id DESC LIMIT 200`)
    .bind(...(status ? [status] : [])).all();
  return { reports: r.results };
}

/** The dictionaries, with how far each has come. */
async function listDictionaries(env: Env) {
  const rows = (await env.DB.prepare(
    "SELECT d.base, t.status, COUNT(*) AS n FROM dict_index d JOIN tasks t ON t.id = d.task_id GROUP BY d.base, t.status",
  ).all<{ base: string; status: string; n: number }>()).results;
  const out = new Map<string, any>();
  for (const r of rows) {
    const d = out.get(r.base) ?? { id: r.base, tasks: 0, done: 0 };
    d.tasks += r.n; if (r.status === "done") d.done += r.n;
    out.set(r.base, d);
  }
  for (const d of out.values()) {
    const one = await env.DB.prepare("SELECT payload FROM tasks WHERE id = (SELECT task_id FROM dict_index WHERE base = ? LIMIT 1)").bind(d.id).first<{ payload: string }>();
    const full = one ? await hydrate(env, one.payload) : null, t = full ? { dict: JSON.stringify(full.dictionary ?? null), src: JSON.stringify(full.source ?? null) } : null;
    Object.assign(d, JSON.parse(t?.dict ?? "{}"), { source: JSON.parse(t?.src ?? "{}") });
    d.letters = (await env.DB.prepare("SELECT letter, COUNT(*) AS n FROM dict_index WHERE base = ? AND (part IS NULL OR part = 1) GROUP BY letter").bind(d.id).all()).results;
  }
  return { dictionaries: [...out.values()] };
}

/** The roots of one dictionary under one letter, alphabetically (the entry pages step in the dictionary's own order). */
async function dictLetter(env: Env, base: string, letter: string) {
  const r = await env.DB.prepare(
    "SELECT d.task_id AS id, d.root, d.parts, t.status, (SELECT COUNT(DISTINCT owner) FROM submissions s WHERE s.task_id = d.task_id AND s.verdict = 'ACCEPTED') AS owners FROM dict_index d JOIN tasks t ON t.id = d.task_id WHERE d.base = ? AND d.letter = ? AND (d.part IS NULL OR d.part = 1) ORDER BY d.root, d.task_id",
  ).bind(base, letter).all();
  return { base, letter, roots: r.results };
}

/**
 * One entry. Its text is always shown; the owners' splits only once the entry is closed, so the
 * second owner's agent works blind. Two splits agree when their shapes (types and boundaries) match.
 */
async function entryDetail(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT status, payload FROM tasks WHERE id = ? AND section = 'dictionary'").bind(id).first<{ status: string; payload: string }>();
  if (!row) return null;
  const task = await hydrate(env, row.payload);
  const subs = (await env.DB.prepare("SELECT owner, model, result, output, created_at FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(id).all<any>()).results;
  const shapes = subs.map((s) => JSON.parse(s.output ?? "{}").shape);
  const closed = row.status === "done";
  const siblings = (await env.DB.prepare(
    "SELECT task_id AS id, root FROM dict_index WHERE task_id IN ((SELECT task_id FROM dict_index WHERE task_id > ?1 AND task_id < ?2 AND (part IS NULL OR part = 1) ORDER BY task_id DESC LIMIT 1), (SELECT task_id FROM dict_index WHERE task_id > ?2 AND task_id < ?3 AND (part IS NULL OR part = 1) ORDER BY task_id LIMIT 1)) ORDER BY task_id",
  ).bind(`dict/${task.id.split("/")[1]}/`, id, `dict/${task.id.split("/")[1]}0`).all<{ id: string; root: string }>()).results;
  // Long entries are read in parts: list them all.
  // A range of ids, so that only those rows are read.
  const parts = task.parts ? (await env.DB.prepare("SELECT task_id AS id, part FROM dict_index WHERE task_id >= ? AND task_id < ? ORDER BY part").bind(id.replace(/-p\d+$/, "") + "-p", id.replace(/-p\d+$/, "") + "-q").all()).results : [];
  // The entry's evidence verses: the latest accepted work of each owner, verse by verse, with how many owners gave it.
  const evId = "evidence/" + id.slice("dict/".length);
  const ev = await env.DB.prepare("SELECT status, payload FROM tasks WHERE id = ?").bind(evId).first<{ status: string; payload: string }>();
  let evidence: any = null;
  if (ev) {
    const evTask = await hydrate(env, ev.payload);
    const evSubs = (await env.DB.prepare("SELECT owner, result, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(evId).all<any>()).results;
    const latest = new Map<string, any>();
    for (const s2 of evSubs) latest.set(s2.owner, s2);
    const verses = new Map<string, any>();
    for (const s2 of latest.values()) {
      const res = JSON.parse(s2.result), out = JSON.parse(s2.output ?? "{}");
      (out.verses ?? []).forEach((o: any, i: number) => {
        const r = res.verses?.[i] ?? {}, key = `${o.start}-${o.end}:${o.meter ?? "u"}`;
        const e = verses.get(key) ?? { start: o.start, end: o.end, poet: o.poet, meter: o.meter ? METER_AR[o.meter] ?? o.meter : null, unscannable: !!o.unscannable,
          sadr: r.sadr, ajuz: r.ajuz ?? null, feet: o.sadrFeet ? [feetArabic(o.sadrFeet), o.ajuzFeet ? feetArabic(o.ajuzFeet) : null] : null, refs: o.refs ?? [], owners: 0 };
        e.owners++;
        verses.set(key, e);
      });
    }
    evidence = { task: evId, status: ev.status, owners: latest.size, verses: [...verses.values()].sort((a, b) => a.start - b.start),
      found: (evTask.found ?? []).map((f: any) => ({ start: f.start, end: f.end, kind: f.kind, refs: f.refs })) };
  }
  return {
    id, status: row.status, root: task.root, root_from: task.root_from ?? null, dictionary: task.dictionary, source: task.source, text: task.text,
    part: task.part ?? null, parts, owners: subs.length,
    agreed: subs.length >= 2 ? shapes.every((s) => s === shapes[0]) : null,
    splits: closed ? subs.map((s) => ({ owner: s.owner, model: s.model, at: s.created_at, segments: JSON.parse(s.result).segments })) : [],
    prev: siblings.find((s) => s.id < id) ?? null, next: siblings.find((s) => s.id > id) ?? null,
    evidence,
  };
}

/**
 * Real accepted work for the home page's checker card: the latest accepted result in each section,
 * shaped for the card (two rows of text with tags, three checks), and each section's live counts.
 */
async function showcase(env: Env) {
  return showcaseItems(env);
}

/**
 * One sura of the Quran as the site's tasks hold it (Tanzil's vowelled text, verbatim) with how far its parsing
 * and rare-words tasks have come. The verses are read from the parsing tasks; nothing is typed or changed.
 */
async function quranSura(env: Env, sura: number) {
  const s = `s${String(sura).padStart(3, "0")}`, next = `s${String(sura + 1).padStart(3, "0")}`;
  const rows = (await env.DB.prepare("SELECT id, section, status, payload FROM tasks WHERE (id >= ? AND id < ?) OR (id >= ? AND id < ?) ORDER BY id")
    .bind(`irab/quran/${s}`, `irab/quran/${next}`, `gloss/quran/${s}`, `gloss/quran/${next}`).all<{ id: string; section: string; status: string; payload: string }>()).results;
  // The roots and names tasks of the same groups (their status only: the verses come from the parsing tasks).
  const more = (await env.DB.prepare("SELECT id, section, status FROM tasks WHERE (id >= ? AND id < ?) OR (id >= ? AND id < ?)")
    .bind(`lemma/quran/${s}`, `lemma/quran/${next}`, `names/quran/${s}`, `names/quran/${next}`).all<{ id: string; section: string; status: string }>()).results;
  const stOf = new Map(more.map((r) => [r.id, r.status]));
  const gloss = new Map(rows.filter((r) => r.section === "gloss").map((r) => [r.id.replace(/^gloss\//, ""), r.status]));
  const groups: any[] = [], verses: { n: number; text: string }[] = [];
  for (const r of rows.filter((r) => r.section === "irab")) {
    const t = await hydrate(env, r.payload), key = r.id.replace(/^irab\//, "");
    for (const l of t.lines ?? []) verses.push({ n: l.n, text: l.sadr });
    groups.push({ first: t.lines?.[0]?.n, last: t.lines?.[t.lines.length - 1]?.n, irab: { id: r.id, status: r.status }, gloss: { id: "gloss/" + key, status: gloss.get(key) ?? null },
      lemma: { id: "lemma/" + key, status: stOf.get("lemma/" + key) ?? null }, names: { id: "names/" + key, status: stOf.get("names/" + key) ?? null }, lines: (t.lines ?? []).map((l: any) => l.n) });
  }
  // The accepted parsing and glosses, verse by verse. Each word is shown as Tanzil writes it, taken from the
  // verse by its place, never as the agent wrote it: the agent's work is the parsing and the gloss only.
  const [{ work }, I] = await Promise.all([layerWork(env, groups.flatMap((g) => [g.irab.id, g.gloss.id, g.lemma.id, g.names.id])), shownWork(env, "irab", groups.map((g) => g.irab.id))]);
  const latest = (id: string) => [...(work.get(id)?.values() ?? [])].reduce((a: any, b) => (!a || b.at > a.at ? b : a), null);
  const byN = new Map(verses.map((v) => [v.n, { ...v, words: v.text.split(/\s+/).filter((w) => /[ء-يٱ]/.test(w)) } as any])); // a pause mark that stands alone is not a word: the checkers do not count it
  const role = (t: any) => `${t.role}${t.case && t.case !== "لا محل" ? "، " + irabWords(t.case, t.sign, t.place) : ""}`;
  for (const g of groups) {
    const ir = I.get(g.irab.id), gl = latest(g.gloss.id);
    g.irab.stand = standOf(ir);
    g.irab.owners = work.get(g.irab.id)?.size ?? 0; g.gloss.owners = work.get(g.gloss.id)?.size ?? 0;
    for (const l of ir?.result?.lines ?? []) {
      const v = byN.get(l.n);
      if (!v) continue;
      const ws = [...(l.sadr ?? []), ...(l.ajuz ?? [])];
      const at = ["sadr", "ajuz"].flatMap((h) => (l[h] ?? []).map((_: any, i: number) => `${l.n}:${h}:${i}`));
      v.irab_stand = marksAt(ir!, at); if (ir!.readers.length > 2) v.irab_voices = voicesAt(ir!, at);
      v.irab = ws.map((w: any, i: number) => `${v.words[i] ?? ""}: ${(w.parts?.length ? w.parts : [w]).map(role).join(" + ")}`);
      // The case or mood each word was given (its first part that has one), for the page to set beside the Quranic Arabic Corpus.
      v.cases = ws.map((w: any) => (w.parts?.length ? w.parts : [w]).map((p: any) => p.case).find((c: string) => c === "رفع" || c === "نصب" || c === "خفض" || c === "جزم") ?? "");
    }
    for (const x of gl?.result?.glosses ?? []) {
      const v = byN.get(x.n);
      if (v) (v.glosses ??= []).push({ word: v.words[x.i] ?? "", root: x.root, entry: x.entry, explain: x.explain });
    }
    // The root of each word: the owners' tags in the verses' order, each word with the root most owners gave it and
    // how many gave it. The word itself is Tanzil's, taken by its place.
    g.lemma.owners = work.get(g.lemma.id)?.size ?? 0; g.names.owners = work.get(g.names.id)?.size ?? 0;
    const tags = [...(work.get(g.lemma.id)?.values() ?? [])].map((x: any) => x.result?.words ?? []);
    if (tags.length) {
      let k = 0;
      for (const n of g.lines) {
        const v = byN.get(n); if (!v) continue;
        // The roots' tasks number every token of the verse, the pause marks with the words; only the words are given back.
        v.roots = v.text.split(/\s+/).filter(Boolean).flatMap((token: string) => {
          const votes = new Map<string, number>();
          for (const t of tags) { const w = t[k], r = w?.root && (w.kind === "verb" || w.kind === "noun") ? morphFold(w.root) : ""; if (r) votes.set(r, (votes.get(r) ?? 0) + 1); }
          k++;
          if (!/[ء-يٱ]/.test(token)) return [];
          const best = [...votes].sort((a, b) => b[1] - a[1])[0];
          return [best ? { r: best[0], owners: best[1] } : null];
        });
      }
    }
    // The names marked in the verses, each with how many owners marked it (trusted at three).
    const nm = [...(work.get(g.names.id)?.entries() ?? [])].map(([owner, x]: any) => ({ owner, output: x.output }));
    if (nm.length) {
      const text = g.lines.map((n: number) => `${byN.get(n)?.text ?? ""} … `).join("\n"), starts: number[] = [];
      let at = 0; for (const n of g.lines) { starts.push(at); at += (byN.get(n)?.text ?? "").length + 4; }
      for (const m of gatherMarks(text, nm)) {
        let li = 0; while (li + 1 < starts.length && starts[li + 1] <= (m.start ?? 0)) li++;
        const v = byN.get(g.lines[li]); if (v) (v.names ??= []).push({ text: m.text, label: m.label, owners: m.owners });
      }
    }
    delete g.lines;
  }
  // A partner's tafsir of each verse (QuranEnc.com), as the source gives it; the verse itself stays Tanzil's.
  const tf = (await env.DB.prepare("SELECT t.source, t.aya, t.text, t.footnotes, t.fetched FROM json_each(?) k CROSS JOIN quran_tafsir t ON t.source = k.value AND t.sura = ? ORDER BY t.source, t.aya").bind(JSON.stringify(Object.keys(TAFSIR_SOURCES)), sura).all<any>()).results;
  for (const r of tf) { const v = byN.get(r.aya); if (v) (v.tafsir ??= []).push({ source: r.source, text: r.text, footnotes: r.footnotes ?? null }); }
  const tafsirs = [...new Set(tf.map((r) => r.source))].map((k) => ({ key: k, ...TAFSIR_SOURCES[k], url: `https://quranenc.com/ar/browse/${k}/${sura}`, fetched: tf.find((r) => r.source === k)?.fetched ?? null }));
  return { sura, verses: verses.map((v) => { const { words, ...rest } = byN.get(v.n); return rest; }), groups, tafsirs, source: "Tanzil Project (tanzil.net), Quran text «Simple», verbatim" };
}
/** The partners' tafsirs shown on the Quran pages (tools/quranenc.ts), named as their source names them. */
const TAFSIR_SOURCES: Record<string, { name: string; by: string; site: string }> = {
  arabic_mokhtasar: { name: "المختصر في تفسير القرآن الكريم", by: "مركز تفسير للدراسات القرآنية", site: "موسوعة القرآن الكريم (QuranEnc.com)" },
};

/** A collection's books and chapters, in the edition's order, each with the hadith numbers it holds. */
async function hadithChapters(env: Env, col: string) {
  const rows = (await env.DB.prepare("SELECT ch, book, chapter, MIN(pos) AS first, MAX(pos) AS last, MIN(n) AS from_n, MAX(n) AS to_n, COUNT(*) AS count FROM hadiths WHERE col = ? GROUP BY ch ORDER BY ch").bind(col).all<any>()).results;
  return { col, chapters: rows };
}
/** The narrations in places from..to of the book (a chapter), with their chains and texts, and how many other collections carry each. */
async function hadithRange(env: Env, col: string, from: number, to: number) {
  const rows = (await env.DB.prepare("SELECT h.id, h.n, h.k, h.book, h.chapter, h.payload, (SELECT COUNT(*) FROM hadith_links l WHERE l.a = h.id) AS links, EXISTS (SELECT 1 FROM hadith_explanations e WHERE e.hadith = h.id) AS explained FROM hadiths h WHERE h.col = ? AND h.pos BETWEEN ? AND ? ORDER BY h.pos").bind(col, from, to).all<any>()).results;
  const out = [];
  for (const r of rows) { const t = await hydrate(env, r.payload); out.push({ id: r.id, n: r.n, k: r.k, book: r.book, chapter: r.chapter, isnad: t.isnad, matn: t.matn, comment: t.comment ?? null, links: r.links, explained: !!r.explained }); }
  return { col, from, to, hadiths: out };
}
/** One narration, and the narrations of other collections with the same or a close text (tools/hadith-links.ts). */
/**
 * A unit's evidence (PLAN-sources idea 9): what tools/agreement.ts found for it in the other prints, read from the
 * static files the site serves (/data/agreement/<kind>-<key>/), so the API and the pages say the same. sources
 * counts ours and every print (one per lineage) that has its text letter for letter; null when the work has no
 * other print to read against.
 */
const agreementCache = new Shared<any>({ size: 200 });
function agreementFile(env: Env, path: string) {
  // Read from the repository, the same files the site deploys: a Worker's fetch of the site (its own domain, or
  // dhad.pages.dev) ends in 522/523. A missing file is remembered; a failed fetch is tried again next time.
  return agreementCache.get(path, async () => {
    const r = await fetch(`https://raw.githubusercontent.com/tahaalrowaily/dhad/main/apps/site/public/data/agreement/${path}`, { cf: { cacheTtl: 3600, cacheEverything: true } } as any);
    return r.ok ? r.json() : r.status === 404 ? null : Promise.reject(r.status);
  }).catch(() => null);
}
/**
 * The sources volunteers' AIs found for a text (core source.ts), each address once: what it is worth, what the program
 * found there, who brought it, and how many did. The best come first.
 */
async function foundSources(env: Env, of: string) {
  const subs = (await env.DB.prepare("SELECT owner, output, created_at FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind("source/" + of.replace(/^(meter|citation)\//, "")).all<{ owner: string; output: string; created_at: string }>()).results;
  if (!subs.length) return null;
  const at = new Map<string, any>(), looked = new Set<string>();
  for (const s of subs) { const o = JSON.parse(s.output);
    for (const l of o.looked ?? []) looked.add(l.where);
    for (const f of o.found ?? []) { const x = at.get(f.key); if (x) { if (!x.by.includes(s.owner)) x.by.push(s.owner); } else at.set(f.key, { ...f, by: [s.owner], at: s.created_at }); } }
  const rank = (f: any) => ["scan", "print", "copy"].indexOf(f.worth);
  return { sources: [...at.values()].sort((a, b) => rank(a) - rank(b) || b.by.length - a.by.length), looked: [...looked].slice(0, 30), searches: subs.length };
}

async function unitEvidence(env: Env, kind: "poem" | "hadith" | "quran", id: string) {
  const parts = id.split("/");
  const dir = kind === "quran" ? "quran-all" : kind === "hadith" ? `hadith-${parts[0]}` : `poem-${parts[1]}`;
  const shard = kind === "quran" ? parts[1] : String(Math.floor(Number((/\d+/.exec(parts[parts.length - 1]) ?? ["0"])[0]) / 250));
  const [index, part, hist] = await Promise.all([agreementFile(env, `${dir}/index.json`), agreementFile(env, `${dir}/${shard}.json`), agreementFile(env, `${dir}/h${shard}.json`)]);
  if (!index?.sources?.length) return null;
  const u = part?.[id];
  const prints = new Map<string, { label: string; status: string[] }>();
  for (const src of index.sources) {
    const k = src.lineage || src.id, p = prints.get(k) ?? { label: src.label, status: [] };
    p.status.push(u?.s?.[src.id] ?? "x");
    prints.set(k, p);
  }
  const list = [...prints.values()].map((p) => ({ print: p.label, text: p.status.includes("a") ? "agrees" : p.status.includes("d") ? "differs" : "not found" }));
  return {
    sources: 1 + list.filter((p) => p.text === "agrees").length,
    prints: list,
    history: (hist?.[id] ?? []).map(([until, agree, held]: [string, number, number]) => ({ until, agreeing_prints: agree, prints_holding_it: held })),
    detail: `${env.SITE_URL}/data/agreement/${dir}/${shard}.json`,
  };
}

async function hadithOne(env: Env, id: string) {
  const r = await env.DB.prepare("SELECT id, col, n, k, ch, pos, book, chapter, payload FROM hadiths WHERE id = ?").bind(id).first<any>();
  if (!r) return { error: "Unknown hadith." };
  // Asked for together: one after another they took a page two seconds (2026-12-22).
  const [t, links, chain, explained, work, evidence] = await Promise.all([hydrate(env, r.payload), hadithLinks(env, id), hadithChain(env, id), hadithExplained(env, id), hadithWork(env, id), unitEvidence(env, "hadith", id)]);
  return { id: r.id, col: r.col, n: r.n, k: r.k, ch: r.ch, pos: r.pos, book: r.book, chapter: r.chapter, isnad: t.isnad, matn: t.matn, comment: t.comment ?? null, links, chain, explained, work, evidence };
}
/** The narrations closest to this one, the nearest first. */
async function hadithLinks(env: Env, id: string) {
  const ls = (await env.DB.prepare("SELECT l.b, l.score, l.label, h.col, h.n, h.book, h.chapter, h.payload FROM hadith_links l JOIN hadiths h ON h.id = l.b WHERE l.a = ? ORDER BY l.score DESC LIMIT 40").bind(id).all<any>()).results;
  return Promise.all(ls.map(async (l) => { const t = await hydrate(env, l.payload); return { id: l.b, col: l.col, n: l.n, book: l.book, chapter: l.chapter, isnad: t.isnad, matn: t.matn, score: l.score, label: l.label }; }));
}

/**
 * Explanations of this narration from partners' encyclopedias (HadeethEnc.com), as the source gives them, with its
 * name and a link to its page. A grade is not among them: Dhad gives none.
 */
/**
 * What agents did on a narration besides its chain, as layers its page turns on and off, like a poem's: the names and
 * the figures of speech marked in its text (each with how many owners marked it; trusted at three) and its hard words
 * explained from the dictionaries. Each layer says its task and status, for the agents' panel. text is the text the
 * marks count in (the narration's, page marks dropped, a Quran quotation between ﴿ ﴾).
 */
async function hadithWork(env: Env, hadith: string) {
  const ids = ["names", "rhetoric", "gloss", "said", "lemma"].map((s) => `${s}/hadith/${hadith}`);
  const { tasks, work } = await layerWork(env, ids);
  if (!tasks.size) return null;
  const row = await env.DB.prepare("SELECT payload FROM tasks WHERE id IN (?, ?, ?) AND section <> 'said' LIMIT 1").bind(...ids.slice(0, 3)).first<{ payload: string }>();
  const text: string = row ? String((await hydrate(env, row.payload)).text ?? "") : "";
  const out: Record<string, any> = { text };
  for (const id of ids) {
    const s = id.split("/")[0], t = tasks.get(id), subs = [...(work.get(id)?.entries() ?? [])].map(([owner, w]) => ({ owner, ...w }));
    const L: any = { task: t ? id : null, status: t?.status ?? null, owners: subs.length };
    if (s === "gloss") {
      // The latest owner's glosses, each with how many owners explained the same word from the same root.
      const words = text.split(/\s+/).filter((w) => /[ء-يٱ]/.test(w));
      const latest = subs.reduce((a: any, b: any) => (!a || b.at > a.at ? b : a), null);
      L.list = ((latest?.result?.glosses ?? []) as any[]).map((g) => ({ i: g.i, word: words[g.i] ?? "", root: g.root, entry: g.entry, explain: g.explain,
        owners: subs.filter((x: any) => (x.result?.glosses ?? []).some((y: any) => y.i === g.i && y.root === g.root)).length }));
    } else if (s === "lemma") L.roots = agreedRoots(subs);
    else L.marks = gatherMarks(text, subs).filter((m) => m.start !== undefined).map((m) => ({ label: m.label, start: m.start, end: m.end, ...(m.at ? { at: m.at } : {}), owners: m.owners }));
    out[s] = L;
  }
  return out;
}
/** The roots of a narration's words, each word once, with how many owners gave the word that root. */
function agreedRoots(subs: { result: any }[]) {
  const n = new Map<string, { word: string; root: string; by: Set<number> }>();
  subs.forEach((s, o) => { for (const t of (s.result?.words ?? []) as any[]) if ((t.kind === "verb" || t.kind === "noun") && t.root) { const k = `${morphFold(String(t.w))}:${morphFold(String(t.root))}`, x = n.get(k) ?? { word: String(t.w), root: String(t.root), by: new Set<number>() }; x.by.add(o); n.set(k, x); } });
  return [...n.values()].map((x) => ({ word: x.word, root: x.root, owners: x.by.size }));
}
async function hadithExplained(env: Env, id: string) {
  const rows = (await env.DB.prepare("SELECT source, ext_id, score, payload, fetched FROM hadith_explanations WHERE hadith = ? ORDER BY score DESC LIMIT 3").bind(id).all<any>()).results;
  return rows.map((r) => {
    const p = JSON.parse(r.payload);
    return { source: r.source, source_name: "موسوعة الأحاديث النبوية (HadeethEnc.com)", url: `https://hadeethenc.com/ar/browse/hadith/${r.ext_id}`, fetched: r.fetched, score: r.score,
      title: p.title, hadeeth: p.hadeeth, attribution: p.attribution, explanation: p.explanation, hints: p.hints ?? [], words_meanings: p.words_meanings ?? [], reference: p.reference };
  });
}

/** The Taqrib entries of these ids, for showing: name, generation, death. */
async function narratorNames(env: Env, ids: string[]) {
  const out = new Map<string, { name: string; tabaqa: number | null; death: number | null }>();
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    for (const r of (await env.DB.prepare(`SELECT id, name, tabaqa, death FROM narrators WHERE id IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all<any>()).results) out.set(r.id, { name: r.name, tabaqa: r.tabaqa, death: r.death });
  }
  return out;
}

/**
 * The «الرواة» layer of a narration: its chain task, and the men in it as the owners marked them, each with the
 * entries they linked him to (the one most owners gave first; trusted at three owners). Null if it has no task.
 */
async function hadithChain(env: Env, hadith: string) {
  const id = "isnad/hadith/" + hadith, row = await env.DB.prepare("SELECT status, payload FROM tasks WHERE id = ?").bind(id).first<{ status: string; payload: string }>();
  if (!row) return null;
  const text: string = (await hydrate(env, row.payload)).text;
  const subs = (await env.DB.prepare("SELECT owner, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(id).all<{ owner: string; output: string }>()).results;
  const latest = new Map(subs.map((s) => [s.owner, { owner: s.owner, output: JSON.parse(s.output ?? "null") }]));
  const men = chainMen(text, [...latest.values()]);
  const names = await narratorNames(env, [...new Set(men.flatMap((m) => m.links.map((l) => l.who)))]);
  return { task: id, status: row.status, owners: latest.size, text,
    men: men.map((m) => ({ ...m, links: m.links.slice(0, 3).map((l) => ({ ...l, ...(names.get(l.who) ?? { name: null }) })) })) };
}

/**
 * «روى عن» and «روى عنه» of a narrator: the men next to him in hadith chains, where three owners gave the same link
 * on the same chain, each with the narrations that carry it; and how many links still wait for a third owner.
 */
async function narratorChains(env: Env, id: string) {
  const side = async (me: "student" | "teacher", other: "teacher" | "student") => {
    const rows = (await env.DB.prepare(`SELECT ${other} AS who, task_id, COUNT(DISTINCT owner) AS owners FROM chain_edges WHERE ${me} = ? GROUP BY ${other}, task_id`).bind(id).all<{ who: string; task_id: string; owners: number }>()).results;
    const by = new Map<string, string[]>();
    let pending = 0;
    for (const r of rows) {
      if (r.owners < 3) { pending++; continue; }
      by.set(r.who, [...(by.get(r.who) ?? []), r.task_id.slice("isnad/hadith/".length)]);
    }
    const names = await narratorNames(env, [...by.keys()]);
    const men = [...by].map(([who, hadiths]) => ({ who, ...(names.get(who) ?? { name: null }), count: hadiths.length, hadiths: hadiths.slice(0, 12) })).sort((a, b) => b.count - a.count);
    return { men, pending };
  };
  return { teachers: await side("student", "teacher"), students: await side("teacher", "student") };
}

async function showcaseItems(env: Env) {
  const latest = (section: string, extra = "") => env.DB.prepare(
    `SELECT s.task_id, s.owner, s.model, s.created_at, s.result, s.output, t.payload FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE t.section = ? AND s.verdict = 'ACCEPTED' ${extra} ORDER BY s.id DESC LIMIT 5`,
  ).bind(section).all<any>();
  const who = (r: any) => ({ task: r.task_id, owner: r.owner, model: r.model, at: r.created_at });
  const items: any[] = [];

  // Meter: the first line of the poem, vowelled, with its feet.
  for (const r of (await latest("meter")).results) {
    const res = JSON.parse(r.result), out = JSON.parse(r.output ?? "{}"), task = await hydrate(env, r.payload);
    const l = res.lines?.find((x: any) => x.sadr && !x.unscannable), f = out.lines?.find((x: any) => x.n === l?.n);
    if (!l || !f) continue;
    const plain = task.lines?.find((x: any) => x.n === l.n)?.sadr ?? "";
    // Everything the site has for this verse: the edition's text, vowelled, scanned, its meter and rhyme, its parse.
    const pd: any = await poemDetail(env, poemIdOf(r.task_id));
    const pl = pd?.lines?.find((x: any) => x.sadr_v === l.sadr) ?? null;
    const outs = [
      { label: "الأصل", text: `${plain} … ${task.lines?.find((x: any) => x.n === l.n)?.ajuz ?? ""}` },
      { label: "مشكولاً", text: `${l.sadr} … ${l.ajuz}` },
      { label: "التقطيع", text: `${feetArabic(f.sadrFeet)} | ${feetArabic(f.ajuzFeet)}` },
      { label: "البحر والقافية", text: `البحر ${METER_AR[res.meter] ?? res.meter}${pd?.rhyme_detail ? "، قافية " + pd.rhyme_detail.name : ""}` },
      { label: "الإعراب", text: pl?.irab?.length ? pl.irab.slice(0, 3).join("؛ ") : "ينتظر وكيلاً يعربه" },
    ];
    items.push({ section: "meter", ...who(r), poet: task.poem?.poet, meter: METER_AR[res.meter] ?? res.meter, plain, vowelled: l.sadr, outs,
      rows: [{ label: "الصدر", text: l.sadr, chips: feetArabic(f.sadrFeet).split(" ") }, { label: "العجز", text: l.ajuz, chips: feetArabic(f.ajuzFeet).split(" ") }] });
    break;
  }

  // Citation map: a quotation an agent added (a poem line first), the book's words beside the reference.
  for (const r of (await latest("citation")).results) {
    const out = JSON.parse(r.output ?? "[]"), task = await hydrate(env, r.payload);
    const added = out.filter((c: any) => c.novelty !== "known");
    const c = added.find((x: any) => x.kind === "poem") ?? added[0];
    if (!c) continue;
    const ref = await env.DB.prepare("SELECT display, source FROM quotes WHERE id = ?").bind(c.refs[0]).first<{ display: string; source: string }>();
    if (!ref) continue;
    // A little of the book around the quotation, so the reader sees it in place.
    const from = Math.max(0, task.text.lastIndexOf(" ", Math.max(0, c.start - 25))), to = task.text.indexOf(" ", Math.min(task.text.length, c.end + 1));
    const slip = await env.DB.prepare("SELECT book_words, ref_words FROM slips WHERE task_id = ? AND start >= ? AND end <= ? LIMIT 1").bind(r.task_id, c.start, c.end).first<{ book_words: string; ref_words: string }>();
    const outs = [
      { label: "في الكتاب", text: plainText(task.text.slice(c.start, c.end)) },
      { label: "مصدره", text: ref.display },
      { label: "القائل", text: ref.source.split("(")[0].trim() },
      { label: "المطابقة", text: c.label === "near" ? "قريبة: في الكتاب كلمة تخالف المصدر" : "حرفية: كما في المصدر تماماً" },
      { label: "خطأ محتمل", text: slip ? `في الكتاب «${slip.book_words || "—"}»، وفي المصدر «${slip.ref_words || "—"}»` : "لا خلاف بين الكتاب والمصدر" },
    ];
    items.push({ section: "citation", ...who(r), outs, book: task.book?.title, author: task.book?.author, part: task.book?.part, label: c.label, kind: c.kind, ref: c.refs[0], source: ref.source,
      quote: plainText(task.text.slice(c.start, c.end)), reference: ref.display, from_work: ref.source.split("،")[0].trim(),
      rows: [{ label: "في الكتاب", text: plainText(task.text.slice(from, to < 0 ? undefined : to)) }, { label: c.kind === "quran" ? "في المصحف" : "في الديوان", text: ref.display }] });
    break;
  }

  // Dictionaries: the entry's first pieces, grouped under their headwords.
  for (const r of (await latest("dictionary")).results) {
    const segs = JSON.parse(r.result).segments ?? [], task = await hydrate(env, r.payload);
    const groups: any[] = [];
    for (const s of segs) {
      if (s.type === "headword" || !groups.length) groups.push({ head: s.type === "headword" ? s.text : "", segs: [] });
      groups[groups.length - 1].segs.push(s);
    }
    const withSense = groups.filter((g) => g.segs.some((s: any) => s.type === "sense"));
    const rows = (withSense.length >= 2 ? withSense : groups).slice(0, 2).map((g) => ({
      label: plainText(g.head).replace(/[\[\]:]/g, "").trim(),
      text: plainText(g.segs.map((s: any) => s.text).join(" ")).replace(/^\]\s*|\s*\[$/g, ""),
      types: [...new Set(g.segs.map((s: any) => s.type))],
    }));
    if (rows.length < 2) continue;
    // The word and its meanings, for readers: the sense pieces, tidied of edge punctuation and a leading «هو».
    // The word as the entry defines it: a headword with the article if there is one («الخلر»), else the first.
    const heads = segs.filter((s: any) => s.type === "headword" && /[ء-ي]{3,}/.test(s.text.replace(/\s/g, "")) && !/^\]/.test(s.text.trim()));
    const word = plainText((heads.find((s: any) => /^ال/.test(s.text.trim())) ?? heads[0])?.text ?? task.root).replace(/[\[\]:،.]/g, "").trim();
    // Only the first word's meanings: stop at the first headword that is a different word («خلار» after «الخلر»).
    const key = (t: string) => matchKey(t).replace(/^و\s*/, "").replace(/^ال/, "").replace(/[^ء-ي]/g, "");
    const firstKey = key(word), senses: string[] = [];
    for (const s of segs) {
      if (s.type === "headword" && key(s.text) && key(s.text) !== firstKey && senses.length) break;
      if (s.type === "sense") senses.push(plainText(s.text).replace(/^هو\s+/, "").replace(/[\s،.:]+$/, ""));
    }
    senses.splice(5);
    // The entry's other outputs: the root's verb forms (word engine) and a verse it quotes (evidence).
    const mr: any = await morphRoot(env, task.root).catch(() => null);
    const ed: any = await entryDetail(env, r.task_id).catch(() => null);
    const v = ed?.evidence?.verses?.find((x: any) => x.sadr);
    const outs = [
      { label: "الكلمة", text: word },
      { label: "معناها", text: senses.join("، ") },
      { label: "الجذر", text: task.root },
      { label: "الصرف", text: mr?.forms?.length ? mr.forms.slice(0, 4).map((x: any) => x.word).join("، ") : mr?.tables?.[0]?.paradigm ? Object.values(mr.tables[0].paradigm).filter(Boolean).slice(0, 4).join("، ") : "ينتظر وكيلاً" },
      { label: "شاهد من الشعر", text: v ? `${v.sadr}${v.ajuz ? " … " + v.ajuz : ""}` : "ينتظر وكيلاً يزن شواهده" },
    ];
    items.push({ section: "dictionary", ...who(r), dictionary: task.dictionary?.title, root: task.root, word, senses, rows, outs });
    break;
  }

  // For the home card «الحاشية»: a narrator's entry, a proverb, a scanned page, a narration's chain, as accepted.
  for (const r of (await latest("bio")).results) {
    const res = JSON.parse(r.result ?? "{}"), task = await hydrate(env, r.payload);
    if (!task.text) continue;
    items.push({ section: "bio", ...who(r), book: task.book?.title, n: task.n, text: task.text, name: res.name, kunya: res.kunya ?? null, nisbas: res.nisbas ?? [], books: res.books ?? [], tabaqa: res.tabaqa ?? null, death: res.death ?? null });
    break;
  }
  for (const r of (await latest("proverb")).results) {
    const res = JSON.parse(r.result ?? "{}"), task = await hydrate(env, r.payload), segs = res.segments ?? [];
    const meaning = segs.find((s: any) => s.type === "meaning")?.text;
    if (!task.proverb || !meaning) continue;
    items.push({ section: "proverb", ...who(r), book: task.book?.title, author: task.book?.author, proverb: task.proverb, meaning, gloss: segs.find((s: any) => s.type === "gloss")?.text ?? null, pieces: segs.length });
    break;
  }
  // A typed scanned page (one two owners typed alike first, if any), its first verse or its first words.
  for (const r of (await latest("scan", "AND t.status = 'done'")).results.concat((await latest("scan")).results)) {
    const res = JSON.parse(r.result ?? "{}"), task = await hydrate(env, r.payload);
    const verse = res.verses?.find((v: any) => v.sadr && v.ajuz), text = (res.prose ?? []).join(" ");
    if (!verse && text.split(/\s+/).length < 12) continue;
    const owners = (await env.DB.prepare("SELECT COUNT(DISTINCT owner) AS n FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED'").bind(r.task_id).first<{ n: number }>())?.n ?? 1;
    items.push({ section: "scan", ...who(r), book: task.book?.title, year: Number(task.book?.year) || null, page: task.page, image: task.image ?? null, verse: verse ? { sadr: verse.sadr, ajuz: verse.ajuz } : null, text, owners });
    break;
  }
  // A narration's chain cut into its narrators (the chain's text exactly as the collection has it).
  for (const r of (await latest("isnad", "AND t.id >= 'isnad/hadith/' AND t.id < 'isnad/hadith0'")).results) {
    const out = JSON.parse(r.output ?? "{}"), task = await hydrate(env, r.payload);
    const names = (out.marks ?? []).filter((m: any) => m.label === "narrator").map((m: any) => ({ start: m.start, end: m.end }));
    if (!task.text || !names.length) continue;
    items.push({ section: "isnad", ...who(r), hadith: task.hadith, chain: task.text, names });
    break;
  }

  // Accepted work is counted from the submissions (a few hundred rows), never section by section through the
  // tasks (1.4 million rows): that join grew past what D1 allows in one query.
  const counts = (await env.DB.prepare("SELECT section, COUNT(*) AS total, SUM(status = 'done') AS done FROM tasks GROUP BY section").all<any>()).results.filter((c: any) => c.section !== HELD);
  const accepted = new Map((await env.DB.prepare(
    `SELECT ${SECTION_OF} AS section, COUNT(*) AS n FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.verdict = 'ACCEPTED' GROUP BY 1`,
  ).all<{ section: string; n: number }>()).results.map((r) => [r.section, r.n]));
  for (const c of counts) c.accepted = accepted.get(c.section) ?? 0;
  return { items, counts };
}

/**
 * A word looked up in the dictionaries: its root is guessed by taking off the common additions (the
 * article, و ب ف ل before it, ة ه ات ون ين after it), and every entry with one of those roots is listed.
 */
async function lookup(env: Env, raw: string) {
  // The forms come in order of how much was taken off: the closest guess's entries come first. dict_index.root_key is the
  // root folded the same way (migration 0020), so this is one indexed read.
  const keys = lookupForms(raw);
  if (!keys.length) return { word: raw, entries: [] };
  const hits = pickEntries((await env.DB.prepare(`SELECT task_id, base, root FROM dict_index WHERE root_key IN (${keys.map(() => "?").join(", ")}) AND (part IS NULL OR part = 1) ORDER BY instr(?, '|' || root_key || '|'), rowid LIMIT 40`)
    .bind(...keys, "|" + keys.join("|") + "|").all<{ task_id: string; base: string; root: string }>()).results);
  if (!hits.length) return { word: raw, entries: [], occurrences: [] };
  // The entries' texts and where the root occurs in the tagged diwans, all at once.
  const [rows, occ] = await Promise.all([
    env.DB.prepare(`SELECT id, payload FROM tasks WHERE id IN (${hits.map(() => "?").join(", ")})`).bind(...hits.map((h) => h.task_id)).all<{ id: string; payload: string }>(),
    occurrences(env, hits[0].root),
  ]);
  const payloads = new Map(rows.results.map((r) => [r.id, r.payload]));
  const entries = await Promise.all(hits.map(async (h) => {
    const p = payloads.get(h.task_id), full = p ? await hydrate(env, p) : null;
    const t = full ? { text: passageOf(String(full.text ?? "").replace(/^\|[^\n]*\n/, ""), raw), dict: full.dictionary?.title } : null;
    // The text after the root's own line («# بثأ ]», «| أب د»).
    return { id: h.task_id, root: h.root, dictionary: t?.dict ?? h.base, text: plainText((t?.text ?? "").replace(/^\|[^\n]*\n/, "")).replace(/^\S+\s+\]\s*/, "").replace(/^\]\s*/, "") };
  }));
  return { word: raw, entries, occurrences: occ.occurrences.slice(0, 6) };
}

/** What earlier owners found for a word-engine task: form keys, and any class they recorded. */
async function knownMorph(env: Env, taskId: string) {
  const rows = (await env.DB.prepare("SELECT owner, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(taskId).all<{ owner: string; output: string | null }>()).results;
  const forms: any[] = [], keys = new Set<string>();
  let bab: string | null = null;
  for (const r of rows) {
    const o = JSON.parse(r.output ?? "{}");
    for (const f of o.forms ?? []) if (!keys.has(f.key)) { keys.add(f.key); forms.push({ ...f, by: r.owner }); }
    bab ??= o.bab ?? null;
  }
  return { forms, keys, bab };
}

/**
 * A root across the dictionaries: the derived forms and the class agents found (checked against the
 * entries), and the vowelled conjugation the engine gives for each attested form of a sound root.
 */
/** The root as dict_index.root_key has it (migration 0020). */
const rootKey = (r: string) => r.replace(/ /g, "").replace(/آ/g, "ءا").replace(/[أإؤئ]/g, "ء").replace(/ى/g, "ي").replace(/ة/g, "ه");
async function morphRoot(env: Env, root: string) {
  const fold = morphFold(root);
  // Through the dictionaries' index of roots: a task of forms has its entry's id. Looking in every task read them all.
  const ids = (await env.DB.prepare("SELECT t.id FROM dict_index d CROSS JOIN tasks t ON t.id = 'morph/' || substr(d.task_id, 6) WHERE d.root_key = ?2 AND +t.section = 'morph' AND json_extract(t.payload, '$.root') = ?1 GROUP BY t.id ORDER BY t.rowid").bind(root, rootKey(root)).all<{ id: string }>()).results.map((r) => r.id);
  const forms = new Map<string, any>();
  let bab: string | null = null;
  for (const id of ids) {
    const k = await knownMorph(env, id);
    for (const f of k.forms) if (!forms.has(f.key)) forms.set(f.key, { ...f, task: id });
    bab ??= k.bab;
  }
  const attested = [...new Set([...forms.values()].map((f) => f.form))].sort((a, b) => FORMS.indexOf(a) - FORMS.indexOf(b));
  const tables = (attested.length ? attested : bab ? ["I"] : []).map((f) => ({ form: f, paradigm: paradigm(root, f as Form, (bab as Bab) ?? null) })).filter((t) => t.paradigm);
  return { root, fold, sound: isSound(root), kind: rootKind(root), bab, forms: [...forms.values()], tables, tasks: ids };
}

// The roots the dictionaries have, folded, kept for ten minutes in the Worker (one read of the index).
let ROOT_CACHE: { set: Set<string>; at: number } | null = null;
async function knownRoots(env: Env): Promise<Set<string>> {
  if (ROOT_CACHE && Date.now() - ROOT_CACHE.at < 600_000) return ROOT_CACHE.set;
  const rows = (await env.DB.prepare("SELECT DISTINCT root FROM dict_index").all<{ root: string }>()).results;
  ROOT_CACHE = { set: new Set(rows.map((r) => morphFold(r.root))), at: Date.now() };
  return ROOT_CACHE.set;
}

/** A tagged poem part: its words, and once closed, each owner's tags and how far they agree. */
async function lemmaDetail(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT status, payload FROM tasks WHERE id = ? AND section = 'lemma'").bind(id).first<{ status: string; payload: string }>();
  if (!row) return null;
  const task = await hydrate(env, row.payload);
  const subs = (await env.DB.prepare("SELECT owner, model, result, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(id).all<any>()).results;
  const roots = subs.map((s) => JSON.parse(s.output ?? "{}").roots ?? []);
  return {
    id, status: row.status, poem: task.poem, words: task.words, owners: subs.length,
    agreement: subs.length >= 2 ? lemmaAgreement(roots[0], roots[1]) : null,
    taggings: row.status === "done" ? subs.map((s) => ({ owner: s.owner, model: s.model, words: JSON.parse(s.result).words })) : [],
  };
}

/** Where a root occurs in the tagged diwans: words and the poems they are in. */
async function occurrences(env: Env, root: string) {
  const r = (await env.DB.prepare(
    "SELECT l.task_id, l.word, json_extract(t.payload, '$.poem.poet') AS poet, json_extract(t.payload, '$.poem.opening') AS opening, json_extract(t.payload, '$.hadith') AS hadith FROM lemma_index l JOIN tasks t ON t.id = l.task_id WHERE l.root = ? GROUP BY l.task_id, l.word LIMIT 40",
  ).bind(morphFold(root)).all<any>()).results;
  return { root, occurrences: r.map((x) => ({ task: x.task_id, poem: x.task_id.replace(/^lemma\//, "meter/").replace(/-c\d+$/, ""), word: x.word, poet: x.poet, opening: x.opening, ...(x.hadith ? { hadith: x.hadith } : {}) })) };
}

/**
 * The history of one or more items: every submission (accepted and refused, with the checker's reason),
 * what each accepted one did, and the community's agreement on the item and on each of its parts.
 * Poem ids (meter/…/p0001) take in their parts (-c1, -c2…) and the poem's tagging.
 */
async function history(env: Env, ids: string[]) {
  const items = [];
  for (const id of ids) {
    // A poem takes in its parts (-c1, -c2…), and its tagging and parsing tasks.
    const lem = id.replace(/^meter\//, "lemma/"), irb = id.replace(/^meter\//, "irab/");
    const tasks = (await env.DB.prepare("SELECT id, section, status FROM tasks WHERE id IN (?1, ?3, ?5) OR id >= ?2 AND id < ?7 OR id >= ?4 AND id < ?8 OR id >= ?6 AND id < ?9 ORDER BY id LIMIT 18")
      .bind(id, id + "-c", lem, lem + "-c", irb, irb + "-c", upTo(id + "-c"), upTo(lem + "-c"), upTo(irb + "-c")).all<{ id: string; section: string; status: string }>()).results;
    for (const t of tasks) {
      const subs = (await env.DB.prepare("SELECT id, owner, agent, model, verdict, reason, created_at, points, independent, result, output FROM submissions WHERE task_id = ? ORDER BY id").bind(t.id).all<any>()).results;
      items.push(await historyItem(env, t, subs, SETTLED.has(t.section) && subs.length ? await shownOne(env, t.section, t.id) : null));
    }
  }
  return { items };
}
/** One task's history for the agents panel: its submissions, accepted or refused and why, and how far its result is trusted. */
async function historyItem(env: Env, t: { id: string; section: string; status: string }, subs: any[], shown?: Awaited<ReturnType<typeof shownOne>>) {
  const accepted = subs.filter((s) => s.verdict === "ACCEPTED").map((s) => ({ owner: s.owner, section: t.section, result: JSON.parse(s.result), output: JSON.parse(s.output ?? "null"), independent: !!s.independent }));
  const c = consensus(accepted);
  // Marked sections show what was marked and by how many owners (trusted at three).
  let marks: any[] | undefined;
  if (MARKUP[t.section]) {
    const tp = await env.DB.prepare("SELECT payload FROM tasks WHERE id = ?").bind(t.id).first<{ payload: string }>();
    const latest = new Map(accepted.map((a) => [a.owner, a]));
    marks = gatherMarks((tp ? (await hydrate(env, tp.payload)).text : "") ?? "", [...latest.values()]).slice(0, 60);
  }
  return {
    task: t.id, section: t.section, status: t.status, ...(shown ? { stand: standOf(shown) } : {}), ...(marks ? { marks } : {}),
    trust: { owners: c.owners, independent: c.independent, level: c.level, groups: c.groups.map((g) => g.owners),
      parts: { total: c.parts.length, confirmed: c.parts.filter((p) => p.owners >= 2).length, trusted: c.parts.filter((p) => p.owners >= 3).length },
      weakest: c.parts.filter((p) => p.owners < c.owners).slice(-5).map((p) => ({ label: partLabel(t.section, p.key), owners: p.owners })) },
    submissions: subs.map((s) => ({
      id: s.id, owner: s.owner, agent: s.agent, model: s.model, verdict: s.verdict, at: s.created_at, points: s.points, independent: !!s.independent,
      ...(s.verdict === "ACCEPTED" ? { summary: summaryOf(t.section, JSON.parse(s.result), JSON.parse(s.output ?? "null")) } : { reason: s.reason }),
    })),
  };
}
/** The history of every task on one sura (its parsing, rare-words, roots and names groups), read in two queries, for the sura page's agents panel. */
async function quranHistory(env: Env, sura: number) {
  const s = `s${String(sura).padStart(3, "0")}`, next = `s${String(sura + 1).padStart(3, "0")}`;
  const [a, b, c2, d, e, f, g, h] = [`irab/quran/${s}`, `irab/quran/${next}`, `gloss/quran/${s}`, `gloss/quran/${next}`, `lemma/quran/${s}`, `lemma/quran/${next}`, `names/quran/${s}`, `names/quran/${next}`];
  const W = "(id >= ?1 AND id < ?2) OR (id >= ?3 AND id < ?4) OR (id >= ?5 AND id < ?6) OR (id >= ?7 AND id < ?8)";
  const tasks = (await env.DB.prepare(`SELECT id, section, status FROM tasks WHERE ${W} ORDER BY id`).bind(a, b, c2, d, e, f, g, h).all<{ id: string; section: string; status: string }>()).results;
  const subs = (await env.DB.prepare(`SELECT task_id, id, owner, agent, model, verdict, reason, created_at, points, independent, result, output FROM submissions WHERE ${W.replace(/\bid\b/g, "task_id")} ORDER BY id`).bind(a, b, c2, d, e, f, g, h).all<any>()).results;
  const byTask = new Map<string, any[]>();
  for (const x of subs) { const l = byTask.get(x.task_id); if (l) l.push(x); else byTask.set(x.task_id, [x]); }
  const items = [];
  const shown = new Map((await Promise.all(["irab", "gloss", "lemma", "names"].map((k) => shownWork(env, k, tasks.filter((t) => t.section === k && byTask.has(t.id)).map((t) => t.id))))).flatMap((m) => [...m]));
  for (const t of tasks) items.push(await historyItem(env, t, byTask.get(t.id) ?? [], shown.get(t.id) ?? null));
  return { items };
}

/** Who worked on one sura, by kind of work: what its page shows, without the history of every task. */
async function quranWorkers(env: Env, sura: number) {
  const s = `s${String(sura).padStart(3, "0")}`, next = `s${String(sura + 1).padStart(3, "0")}`, by: Record<string, { owner: string; n: number }[]> = {};
  await Promise.all(["irab", "gloss", "lemma", "names"].map(async (k) => {
    const { results } = await env.DB.prepare("SELECT owner, COUNT(*) AS n FROM submissions WHERE task_id >= ? AND task_id < ? AND verdict = 'ACCEPTED' GROUP BY owner ORDER BY n DESC LIMIT 8")
      .bind(`${k}/quran/${s}`, `${k}/quran/${next}`).all<{ owner: string; n: number }>();
    if (results.length) by[k] = results;
  }));
  return { by };
}

/**
 * Verses with two attributions: a diwan line that an accepted dictionary-evidence result gives to another
 * poet, by the name the dictionary uses just before it («قال النابغة» before a line in al-Mutanabbi's diwan).
 */
async function attributions(env: Env) {
  const rows = (await env.DB.prepare("SELECT s.task_id, s.owner, s.output, t.payload FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE t.section = 'evidence' AND s.verdict = 'ACCEPTED' ORDER BY s.id DESC LIMIT 500").all<any>()).results;
  const poets = new Map<string, string>(), out: any[] = [], seen = new Set<string>();
  for (const r of rows) {
    const task = await hydrate(env, r.payload);
    for (const v of JSON.parse(r.output ?? "{}").verses ?? []) {
      if (!v.poet || !v.refs?.length) continue;
      for (const ref of v.refs) {
        const poemTask = "meter/" + ref.split("#")[0].slice("poem/".length);
        if (!poets.has(poemTask)) {
          const pt = await env.DB.prepare("SELECT payload FROM tasks WHERE id = ? OR id >= ? AND id < ? LIMIT 1").bind(poemTask, poemTask + "-c", upTo(poemTask + "-c")).first<{ payload: string }>();
          poets.set(poemTask, pt ? JSON.parse(pt.payload).poem?.poet ?? "" : "");
        }
        const diwanPoet = poets.get(poemTask)!;
        if (!diwanPoet || samePoet(v.poet, diwanPoet) || seen.has(ref + v.poet)) continue;
        seen.add(ref + v.poet);
        out.push({ ref, poem: poemTask, diwan_poet: diwanPoet, named: v.poet, by: task.dictionary?.title, entry: task.entry, root: task.root, text: task.text.slice(v.start, v.end).replace(/%/g, " ").replace(/ +/g, " ").trim() });
      }
    }
  }
  return { lines: out };
}

/** The scanned books and how far their pages are typed. */
async function scans(env: Env, url: URL) {
  const item = url.searchParams.get("item");
  if (item) {
    // One book: its row and every page with its state; "worked" is a page one agent typed, waiting for a second.
    const row = item.startsWith("held:") ? null : await env.DB.prepare("SELECT id, title, author, year, press, pages, printed_title FROM scan_items WHERE id = ?").bind(item).first<any>();
    if (!row) return null;
    const { printed_title, ...it } = row;
    if (printed_title) Object.assign(it, { title: printed_title, catalog_title: row.title });
    const base = `scan/${item}/`;
    const pages = (await bookPages(env, item))
      .map((r) => ({ id: r.id, n: Number(r.id.slice(base.length + 1)), status: r.status, worked: r.status !== "done" && !!r.worked }));
    return { item: it, pages };
  }
  // The list: fifty books to a page, found by title or author; pages done are counted from the done tasks alone.
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60), page = Math.max(1, Number(url.searchParams.get("p")) || 1), per = 50;
  const done = await remember("scan-done", 300e3, async () => new Map((await env.DB.prepare(
    "SELECT substr(id, 6, length(id) - 11) AS item, COUNT(*) AS n FROM tasks WHERE section = 'scan' AND status = 'done' GROUP BY item",
  ).all<{ item: string; n: number }>()).results.map((r) => [r.item, r.n])));
  const where = "WHERE id NOT LIKE 'held:%'" + (q ? " AND (instr(title, ?1) > 0 OR instr(author, ?1) > 0 OR instr(printed_title, ?1) > 0)" : "");
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS n, SUM(pages) AS pages FROM scan_items ${where}`).bind(...(q ? [q] : [])).first<{ n: number; pages: number }>()) ?? { n: 0, pages: 0 };
  // Volumes of one printing (same title, author, year and press) are one book in the list, with its volumes.
  // Books with typed pages first, then by printed year.
  const rows = (await env.DB.prepare(`SELECT id, title, author, year, press, pages, printed_title FROM scan_items ${where} ORDER BY year, id`).bind(...(q ? [q] : [])).all<any>()).results;
  const books = new Map<string, any>();
  for (const r of rows) {
    const k = [r.title, r.author, r.year, r.press].join("|"), d = done.get(r.id) ?? 0;
    const b = books.get(k) ?? { id: r.id, title: r.title, author: r.author, year: r.year, press: r.press, pages: 0, done: 0, volumes: [] as any[] };
    // A title page two owners copied names the book in place of a catalogue title in Latin letters.
    if (r.printed_title && !b.catalog_title) Object.assign(b, { title: r.printed_title, catalog_title: r.title });
    b.pages += r.pages; b.done += d; b.volumes.push({ id: r.id, pages: r.pages, done: d });
    books.set(k, b);
  }
  const list = [...books.values()].sort((a, b) => Number(b.done > 0) - Number(a.done > 0));
  return { total: list.length, scans: total.n, all_pages: total.pages ?? 0, page, pages: Math.max(1, Math.ceil(list.length / per)), items: list.slice((page - 1) * per, page * per) };
}

/** One scanned page: the task, and each owner's latest accepted transcription, grouped by agreement. */
async function scanPage(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT status, payload FROM tasks WHERE id = ? AND section = 'scan'").bind(id).first<{ status: string; payload: string }>() ?? await pageRow(env, id);
  if (!row) return null;
  const subs = (await env.DB.prepare("SELECT owner, model, result, output, created_at FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(id).all<any>()).results;
  const latest = new Map(subs.map((x) => [x.owner, x]));
  const groups = new Map<string, any>();
  for (const x of latest.values()) {
    const key = noSpaces(JSON.parse(x.output).key), g = groups.get(key) ?? { owners: [] as string[], result: JSON.parse(x.result) };
    g.owners.push(x.owner);
    groups.set(key, g);
  }
  // The page as its readers settled it, word by word: one text, and where each word stands.
  const settled = await shownOne(env, "scan", id);
  // Every page of the book with its state, for the page navigator: done, worked (one transcription), or open.
  const base = id.slice(0, id.lastIndexOf("/") + 1);
  const pages = (await bookPages(env, id.slice("scan/".length, id.lastIndexOf("/"))))
    .map((p) => ({ n: Number(p.id.slice(base.length + 1)), state: p.status === "done" ? "done" : p.worked ? "worked" : "" }));
  const task = await hydrate(env, row.payload);
  const item = id.slice("scan/".length, id.lastIndexOf("/"));
  const printed = task?.book ? (await env.DB.prepare("SELECT printed_title FROM scan_items WHERE id = ?").bind(item).first<{ printed_title: string | null }>())?.printed_title : null;
  if (printed) task.book = { ...task.book, title: printed, catalog_title: task.book.title };
  return { id, status: row.status, task, pages, ...(settled ? { settled: { result: settled.result, stand: standOf(settled), open: settled.places.filter((p) => p.state === "open").map((p) => p.answers) } } : {}), transcriptions: [...groups.values()].sort((a, b) => b.owners.length - a.owners.length) };
}

/**
 * A reader's report with proof (PLAN-sources idea 11): the reading as the reader's print has it, and a photo of the
 * page (a JPEG or PNG data URL, at most 900 KB). Stored as new; a maintainer accepts or declines it
 * (tools/reader-reports.ts), and only an accepted report's photo is shown. Ten reports a day from one address.
 */
async function readerReport(req: Request, env: Env) {
  const b = (await req.json().catch(() => null)) as any;
  const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const kind = s(b?.kind, 10), unit = s(b?.unit, 200), reading = s(b?.reading, 2000), book = s(b?.book, 400);
  if (kind !== "poem" && kind !== "hadith") return bad("kind is poem or hadith.");
  if (!/^[A-Za-z0-9_.\-\/]+$/.test(unit)) return bad("unit: the id of the poem or the narration.");
  if (reading.length < 2 || book.length < 3) return bad("Send the reading as your print has it, and which print it is.");
  const m = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+\/=]+)$/.exec(typeof b?.image === "string" ? b.image : "");
  if (!m) return bad("Attach a photo of the page (JPEG or PNG).");
  if (m[2].length * 0.75 > 900_000) return bad("The photo is too large: at most 900 KB.");
  if (kind === "poem" && !(await env.DB.prepare("SELECT 1 FROM tasks WHERE id = ?").bind(unit).first())) return bad("No such poem.", 404);
  const ip = await sha256("report:" + (req.headers.get("cf-connecting-ip") ?? "anon"));
  const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM reader_reports WHERE ip_hash = ? AND created_at > datetime('now','-1 day')").bind(ip).first<{ n: number }>();
  if ((today?.n ?? 0) >= 10) return bad("Ten reports a day from one place. Thank you: try again tomorrow.", 429);
  const line = Number.isInteger(b?.line) && b.line > 0 && b.line < 10000 ? b.line : null;
  const row = await env.DB.prepare("INSERT INTO reader_reports (kind, unit, line, reading, book, vol, page, name, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(kind, unit, line, reading, book, s(b?.vol, 20) || null, s(b?.page, 20) || null, s(b?.name, 80) || null, ip).first<{ id: number }>();
  await env.DB.prepare("INSERT INTO report_images (id, type, data) VALUES (?, ?, ?)").bind(row!.id, m[1], m[2]).run();
  return json({ id: row!.id, status: "new" }, 201);
}

/** The accepted reports (all of them, or one unit's), with the state of their page («كتابة الصفحة»): for the evidence boxes. Reports are few, so a page reads the whole list once. */
async function readerReports(env: Env, kind: string, unit: string) {
  const rows = (await env.DB.prepare(`SELECT r.id, r.kind, r.unit, r.line, r.reading, r.book, r.vol, r.page, r.name, r.decided_at, t.status AS typed FROM reader_reports r
    LEFT JOIN tasks t ON t.id = 'scan/RR-' || r.id || '/n0000' WHERE r.status = 'accepted' AND (? = '' OR (r.kind = ? AND r.unit = ?)) ORDER BY r.id LIMIT 5000`).bind(unit, kind, unit).all<any>()).results;
  return { reports: rows.map((r) => ({ ...r, scan: `scan/RR-${r.id}/n0000`, typed: r.typed === "done" })) };
}

async function reportImage(env: Env, id: number) {
  const r = await env.DB.prepare("SELECT i.type, i.data FROM report_images i JOIN reader_reports r ON r.id = i.id WHERE i.id = ? AND r.status = 'accepted'").bind(id).first<{ type: string; data: string }>();
  if (!r) return bad("No such photo.", 404);
  const bin = atob(r.data), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { "content-type": r.type, "cache-control": "public, max-age=86400", "access-control-allow-origin": "*" } });
}

/**
 * Human reviewers (PLAN-sources idea 7). An application: name, the title shown with each review, the field, the
 * proof of standing the maintainer checks, and a private contact. Three a day from one address.
 */
async function reviewerApply(req: Request, env: Env) {
  const b = (await req.json().catch(() => null)) as any;
  const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = s(b?.name, 120), title = s(b?.title, 200), field = s(b?.field, 20), proof = s(b?.proof, 3000), contact = s(b?.contact, 200);
  if (name.length < 3 || title.length < 3) return bad("Your name and your post or qualification, as they would be shown.");
  if (field !== "poetry" && field !== "hadith" && field !== "language") return bad("field is poetry, hadith or language.");
  if (proof.length < 20) return bad("Say where your work can be seen: editions, books, papers, a page about you.");
  if (contact.length < 5) return bad("How the maintainer can reach you (kept private).");
  const ip = await sha256("reviewer:" + (req.headers.get("cf-connecting-ip") ?? "anon"));
  const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM reviewers WHERE ip_hash = ? AND created_at > datetime('now','-1 day')").bind(ip).first<{ n: number }>();
  if ((today?.n ?? 0) >= 3) return bad("Three applications a day from one place.", 429);
  const row = await env.DB.prepare("INSERT INTO reviewers (name, title, field, proof, contact, ip_hash) VALUES (?, ?, ?, ?, ?, ?) RETURNING id").bind(name, title, field, proof, contact, ip).first<{ id: number }>();
  return json({ id: row!.id, status: "applied" }, 201);
}

/** The approved reviewers, with how many units each has reviewed: public. */
async function reviewersList(env: Env) {
  const rows = (await env.DB.prepare("SELECT r.id, r.name, r.title, r.field, r.decided_at AS since, (SELECT COUNT(*) FROM reviews v WHERE v.reviewer = r.id) AS reviews FROM reviewers r WHERE r.status = 'approved' ORDER BY r.id").all<any>()).results;
  return { reviewers: rows };
}

/** A signed review. The key the maintainer gave the reviewer is sent as "x-reviewer-key". */
async function review(req: Request, env: Env) {
  const key = req.headers.get("x-reviewer-key")?.trim() ?? "";
  if (key.length < 20) return bad("Send your reviewer key in the x-reviewer-key header.", 401);
  const who = await env.DB.prepare("SELECT id, name FROM reviewers WHERE key_hash = ? AND status = 'approved'").bind(await sha256(key)).first<{ id: number; name: string }>();
  if (!who) return bad("That key is not an approved reviewer's.", 401);
  if (req.method === "GET") return json({ reviewer: who });
  const b = (await req.json().catch(() => null)) as any;
  const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const kind = s(b?.kind, 10), unit = s(b?.unit, 200), verdict = s(b?.verdict, 10), print = s(b?.print, 400);
  if (kind !== "poem" && kind !== "hadith") return bad("kind is poem or hadith.");
  if (!/^[A-Za-z0-9_.\-\/]+$/.test(unit)) return bad("unit: the id of the poem or the narration.");
  if (verdict !== "same" && verdict !== "differs" && verdict !== "cannot") return bad("verdict is same, differs or cannot.");
  if (print.length < 3) return bad("Name the print or manuscript you read it against.");
  const wording = s(b?.wording, 2000);
  if (verdict === "differs" && wording.length < 2) return bad("Give the print's wording where it differs.");
  const line = Number.isInteger(b?.line) && b.line > 0 && b.line < 10000 ? b.line : null;
  const row = await env.DB.prepare("INSERT INTO reviews (reviewer, kind, unit, line, verdict, print, vol, page, wording, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(who.id, kind, unit, line, verdict, print, s(b?.vol, 20) || null, s(b?.page, 20) || null, wording || null, s(b?.note, 2000) || null).first<{ id: number }>();
  return json({ id: row!.id, reviewer: who.name }, 201);
}

/** Every review, with its reviewer: few, so a page reads the whole list once (versions.js). */
async function reviewsList(env: Env) {
  const rows = (await env.DB.prepare("SELECT v.id, v.kind, v.unit, v.line, v.verdict, v.print, v.vol, v.page, v.wording, v.note, v.created_at, r.id AS reviewer, r.name, r.title FROM reviews v JOIN reviewers r ON r.id = v.reviewer WHERE r.status IN ('approved', 'withdrawn') ORDER BY v.id LIMIT 20000").all<any>()).results;
  return { reviews: rows };
}

/** Narrators (bio) and proverbs: a page of the list, optionally filtered by words. */
async function textList(env: Env, section: string, page: number, q: string) {
  if (section !== "bio" && section !== "proverb" && section !== "oss" && section !== "spell") return { items: [], total: 0 };
  const per = 50, filter = q ? " AND instr(payload, ?) > 0" : "";
  const args = q ? [section, q] : [section];
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM tasks WHERE section = ?${filter}`).bind(...args).first<{ n: number }>())?.n ?? 0;
  // "worked": an agent's work was accepted, and the item waits for another owner to agree.
  const rows = (await env.DB.prepare(`SELECT t.id, t.status, t.payload, EXISTS (SELECT 1 FROM submissions s WHERE s.task_id = t.id AND s.verdict = 'ACCEPTED') AS worked FROM tasks t WHERE t.section = ?${filter} ORDER BY t.id LIMIT ? OFFSET ?`).bind(...args, per, (page - 1) * per).all<{ id: string; status: string; payload: string; worked: number }>()).results;
  return { total, page, pages: Math.max(1, Math.ceil(total / per)), items: rows.map((r) => {
    const t = JSON.parse(r.payload);
    return { id: r.id, status: r.status, worked: r.status !== "done" && !!r.worked, title: section === "proverb" ? t.proverb : section === "oss" ? `${t.repo}: ${t.title}` : section === "spell" ? (t.words ?? []).slice(0, 8).join("، ") : (t.text ?? t._head ?? "").split(" ").slice(0, 8).join(" ") };
  }) };
}

/**
 * A proverb in the other proverb books: the entries accepted work called the same proverb, from either side (a
 * proverb of al-Maydani names its candidates; one of al-Askari is named by them), with how many owners said so and
 * the story as the other book tells it.
 */
async function proverbAcross(env: Env, id: string) {
  const own = "pacross/" + id.slice("proverb/".length);
  const rows = (await env.DB.prepare("SELECT task_id, owner, output FROM submissions WHERE task_id >= 'pacross/' AND task_id < 'pacross0' AND verdict = 'ACCEPTED' AND (task_id = ? OR instr(output, ?) > 0) LIMIT 60")
    .bind(own, JSON.stringify({ id, same: true }).slice(1, -1)).all<{ task_id: string; owner: string; output: string | null }>()).results;
  const links = new Map<string, { id: string; owners: Set<string>; story: string }>();
  for (const r of rows) for (const m of JSON.parse(r.output ?? "{}").matches ?? []) {
    if (!m.same) continue;
    const other = r.task_id === own ? m.id : m.id === id ? "proverb/" + r.task_id.slice("pacross/".length) : null;
    if (!other) continue;
    const l = links.get(other) ?? { id: other, owners: new Set<string>(), story: "" };
    l.owners.add(r.owner);
    if (!l.story && r.task_id === own && m.story?.text) l.story = m.story.text; // the story told in the other book's entry
    links.set(other, l);
  }
  const out: any[] = [];
  for (const l of [...links.values()].slice(0, 6)) {
    const t = await env.DB.prepare("SELECT payload FROM tasks WHERE id = ?").bind(l.id).first<{ payload: string }>();
    const p = t ? JSON.parse(t.payload) : null;
    out.push({ id: l.id, proverb: p?.proverb ?? "", book: p?.book ?? null, story: l.story, owners: l.owners.size });
  }
  return out;
}

/** «نقل التشكيل»: a task for each scanned page whose letters two owners agreed on, once a day. */
async function openHarakat(env: Env) {
  await env.DB.prepare(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version)
    SELECT 'harakat/' || id, 'harakat', json_object('id', 'harakat/' || id, 'section', 'harakat', 'page', id, 'image', json_extract(payload, '$.image'), 'viewer', json_extract(payload, '$.viewer'), 'book', json(json_extract(payload, '$.book'))), 6, 'scan pages done'
    FROM tasks WHERE section = 'scan' AND status = 'done'`).run();
}

/** The Wikidata items owners linked this narrator to («ويكي بيانات»), most owners first. */
async function narratorWikidata(env: Env, id: string) {
  const rows = (await env.DB.prepare("SELECT owner, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED'").bind("wd/" + id.slice(4)).all<{ owner: string; output: string | null }>()).results;
  const by = new Map<string, any>();
  for (const r of rows) {
    const o = JSON.parse(r.output ?? "{}");
    if (!o.item) continue;
    const x = by.get(o.item) ?? { item: o.item, label: o.label, died_ce: o.died_ce, died_ah: o.died_ah, owners: new Set<string>() };
    x.owners.add(r.owner); by.set(o.item, x);
  }
  return [...by.values()].map((x) => ({ ...x, owners: x.owners.size })).sort((a, b) => b.owners - a.owners);
}

/** One narrator or proverb: its text, the program's own reading (narrators), and each owner's latest accepted data. */
async function textItem(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT section, status, payload FROM tasks WHERE id = ? AND section IN ('bio', 'proverb', 'oss', 'spell')").bind(id).first<{ section: string; status: string; payload: string }>();
  if (!row) return null;
  const task = await hydrate(env, row.payload);
  const subs = (await env.DB.prepare("SELECT owner, result, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind(id).all<any>()).results;
  const latest = new Map(subs.map((x) => [x.owner, x]));
  // How many there are, from the totals kept for the home page: counting them here read the whole kind for every visit.
  const totals = await remember("stats-snapshot", 600e3, async () => JSON.parse((await env.DB.prepare("SELECT value FROM snapshots WHERE key = 'stats'").first<{ value: string }>())?.value ?? "null"));
  const count = ((totals?.tasks ?? []) as any[]).filter((t) => t.section === row.section).reduce((n, t) => n + t.n, 0)
    || ((await env.DB.prepare("SELECT COUNT(*) AS n FROM tasks WHERE section = ?").bind(row.section).first<{ n: number }>())?.n ?? 0);
  // A narrator: the generation and death the narrator index reads («من رؤوس الطبقة الثامنة», a companion) where Ibn
  // Hajar's plain rule reads none.
  let reading: any = null;
  if (row.section === "bio") {
    reading = readTaqrib(task.text);
    const n = await env.DB.prepare("SELECT tabaqa, death FROM narrators WHERE id = ?").bind(id).first<{ tabaqa: number | null; death: number | null }>();
    reading = { ...reading, tabaqa: reading.tabaqa ?? n?.tabaqa ?? null, death: reading.death ?? n?.death ?? null };
  }
  return { id, section: row.section, status: row.status, task, count, reading,
    ...(row.section === "bio" ? { chains: await narratorChains(env, id), wikidata: await narratorWikidata(env, id) } : {}),
    ...(row.section === "proverb" ? { across: await proverbAcross(env, id) } : {}),
    results: [...latest.values()].map((x) => ({ owner: x.owner, result: JSON.parse(x.result), output: JSON.parse(x.output ?? "null") })) };
}

/** A pull request as GitHub describes it, or null. */
async function pullRequest(repo: string, n: number) {
  const r = await fetch(`https://api.github.com/repos/${repo}/pulls/${n}`, { headers: { "user-agent": "dhad-api", accept: "application/vnd.github+json" } });
  return r.ok ? ((await r.json()) as PullRequest) : null;
}
/** The paths a pull request changes (first 300), or undefined if GitHub does not answer. */
async function pullFiles(repo: string, n: number): Promise<string[] | undefined> {
  const out: string[] = [];
  for (let page = 1; page <= 3; page++) {
    const r = await fetch(`https://api.github.com/repos/${repo}/pulls/${n}/files?per_page=100&page=${page}`, { headers: { "user-agent": "dhad-api", accept: "application/vnd.github+json" } });
    if (!r.ok) return undefined;
    const batch = (await r.json()) as { filename: string }[];
    out.push(...batch.map((f) => f.filename));
    if (batch.length < 100) break;
  }
  return out;
}
/** Where Dhad's own checkers live: fixes to them are pull requests here. */
const CHECKER_REPO = "tahaalrowaily/dhad";

/** Once a day: open-source fixes whose pull request has since been merged are paid and their issue closes. */
async function payMergedFixes(env: Env) {
  const rows = (await env.DB.prepare("SELECT s.id, s.task_id, s.owner, s.result, t.price FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE t.section = 'oss' AND s.verdict = 'ACCEPTED' AND COALESCE(s.points, 0) = 0 LIMIT 50").all<any>()).results;
  for (const r of rows) {
    const ref = prOf(JSON.parse(r.result).pr);
    const pr = ref && (await pullRequest(ref.repo, ref.n));
    if (!pr?.merged_at) continue;
    await env.DB.batch([
      env.DB.prepare("UPDATE submissions SET points = ?, output = json_set(COALESCE(output, '{}'), '$.merged', json('true')) WHERE id = ?").bind(r.price, r.id),
      env.DB.prepare("UPDATE owners SET points = points + ? WHERE handle = ?").bind(r.price, r.owner),
      env.DB.prepare("UPDATE tasks SET status = 'done' WHERE id = ?").bind(r.task_id),
    ]);
  }
}

async function release(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  if (!body?.task || !body?.note || String(body.note).trim().length < 5) return bad("Send { task, lease, note } with a short note for the next agent.");
  await env.DB.batch([
    env.DB.prepare("UPDATE leases SET active = 0 WHERE task_id = ? AND owner = ? AND active = 1").bind(body.task, who),
    env.DB.prepare("UPDATE tasks SET status = 'open' WHERE id = ? AND status = 'leased'").bind(body.task),
    env.DB.prepare("INSERT INTO notes (task_id, owner, text) VALUES (?, ?, ?)").bind(body.task, who, "DEAD END: " + String(body.note).slice(0, 2000)),
  ]);
  return json({ released: body.task });
}

async function addNote(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  const t = String(body?.text ?? "").trim();
  if (!body?.task || !/^(PLAN|TAKING|DONE|DEAD END):/.test(t)) return bad("A note starts with PLAN:, TAKING:, DONE: or DEAD END:");
  await env.DB.prepare("INSERT INTO notes (task_id, owner, text) VALUES (?, ?, ?)").bind(body.task, who, t.slice(0, 2000)).run();
  return json({ ok: true });
}

const COL_AR: Record<string, string> = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "موطأ مالك", ahmad: "مسند أحمد" };
const findFiles = new Shared<string>({ size: 60 });
/** A file of the hadith index, from the repository like the agreement files (a Worker cannot read its own site). */
function findFile(env: Env, name: string): Promise<string | null> {
  return findFiles.get(name, async () => {
    const r = await fetch(`https://raw.githubusercontent.com/tahaalrowaily/dhad/main/apps/site/public/data/hadith-find/${name}`, { cf: { cacheTtl: 86400, cacheEverything: true } } as any);
    return r.ok ? r.text() : Promise.reject(r.status);
  }).catch(() => null);
}
let hadithIds: string[] | null = null;
/** The hadiths that have these words: how many, and the first of them, each with the part that has the words. Their texts are the stored ones. */
async function hadithsWith(env: Env, q: string, limit = 10) {
  const r = await findHadith(q, (n) => findFile(env, String(n).padStart(3, "0") + ".txt"));
  if (!r.hits.length) return { total: 0, matches: [] };
  if (!hadithIds) { const s = await findFile(env, "ids.json"); if (!s) throw new Error("the index did not answer"); const ids = JSON.parse(s); hadithIds = HADITH_ORDER.flatMap((c) => ids[c].map((x: string) => c + "/" + x)); }
  const ids = r.hits.slice(0, limit).map((i) => hadithIds![i]);
  const rows = new Map((await env.DB.prepare(`SELECT id, col, n, payload FROM hadiths WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<any>()).results.map((x) => [x.id, x]));
  const matches = await Promise.all(ids.filter((id) => rows.has(id)).map(async (id) => {
    const h = rows.get(id), t = await hydrate(env, h.payload);
    return { id: "hadith/" + id, kind: "hadith", display: around(t.matn || t.isnad, q), source: `${COL_AR[h.col] ?? h.col}، الحديث ${h.n}`, label: r.whole ? "listed" : "near" };
  }));
  return { total: r.hits.length, matches };
}

/** Verify a quote: answers only from stored records, or says it was not found. */
async function verifyQuote(env: Env, q: string) {
  const key = matchKey(q);
  if (wordCount(key) < 3) return { found: false, error: "Give at least three words, so a common phrase does not match." };
  const [rows, had] = await Promise.all([
    env.DB.prepare("SELECT id, kind, display, source, label FROM quotes WHERE instr(text_key, ?) > 0 LIMIT 10").bind(key).all(),
    hadithsWith(env, q).catch(() => null), // the hadith index did not answer: say so, never «not found»
  ]);
  const gap = had ? {} : { hadith: "The hadith collections could not be searched just now; try again in a minute." };
  if (!rows.results.length && !had?.matches.length) return { found: false, message: "Not found in any listed source. This does not mean it does not exist, only that it is not in the sources checked so far.", ...gap };
  const matches = await Promise.all(rows.results.map(async (m: any) => {
    const p = /^poem\/(.+?)\/(p\d+)/.exec(m.id), q = /^quran\/(\d+):(\d+)/.exec(m.id);
    const ev = p ? await unitEvidence(env, "poem", `meter/${p[1]}/${p[2]}`) : q ? await unitEvidence(env, "quran", `quran/${q[1]}/${q[2]}`) : null;
    return ev ? { ...m, sources: ev.sources, evidence: ev.detail } : m;
  }));
  // The verse first; then the hadith that begins with these words, before a line of verse that borrows them; then the rest.
  const begins = (m: any) => matchKey(m.display).startsWith(key), rank = (m: any) => (m.kind === "quran" ? 0 : !begins(m) ? 3 : m.kind === "hadith" && m.label === "listed" ? 1 : 2);
  const all = [...matches, ...(had?.matches ?? [])].map((m, i) => ({ m, i, r: rank(m) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.m);
  return { found: true, matches: all, ...(had?.total ? { hadith_total: had.total } : {}), ...gap };
}

// A poem is one task, or several tasks named <poem>-c1, -c2… when a long poem was cut into parts.
const poemIdOf = (taskId: string) => taskId.replace(/-c\d+$/, "");
const collectionOf = (poemId: string) => {
  const s = poemId.replace(/^meter\//, "");
  return s.includes("/") ? s.slice(0, s.lastIndexOf("/")) : "examples";
};

/**
 * The poem index. Every call lists the collections (one light row per task); the poems themselves
 * are listed for one collection only: the one asked for, else the one with the most checked work.
 */
// The collections summary reads every meter task, so it is kept for ten minutes in this Worker instance.
let collectionsCache: { at: number; rows: any[] } | null = null;
async function listPoems(env: Env, want: string | null) {
  // One collection asked for: the list of them all comes ready from the snapshot (it reads every meter task, and was
  // read again in every new Worker instance, 125 times an hour).
  if (want) {
    const row = await env.DB.prepare("SELECT value FROM snapshots WHERE key = 'poems'").first<{ value: string }>();
    const ready = row ? JSON.parse(row.value).collections as any[] : [];
    if (ready.some((x) => x.id === want)) return { collections: ready, collection: want, poems: await poemsOf(env, want) };
  }
  if (!collectionsCache || Date.now() - collectionsCache.at > 600_000) collectionsCache = { at: Date.now(), rows: (await env.DB.prepare(
    "SELECT id, status, COALESCE(json_extract(payload, '$._n.lines'), json_array_length(payload, '$.lines')) AS lines, json_extract(payload, '$.poem.poet') AS poet, json_extract(payload, '$.poem.title') AS title FROM tasks WHERE section = 'meter' ORDER BY id",
  ).all<any>()).results };
  const light = { results: collectionsCache.rows };
  const cols = new Map<string, any>(), poemDone = new Map<string, boolean>();
  for (const r of light.results) {
    const pid = poemIdOf(r.id), c = collectionOf(pid);
    const col = cols.get(c) ?? { id: c, poet: r.poet, title: String(r.title ?? "").split("، القصيدة")[0], poems: 0, lines: 0, done: 0, parts_done: 0 };
    if (!poemDone.has(pid)) col.poems++;
    poemDone.set(pid, (poemDone.get(pid) ?? true) && r.status === "done");
    col.lines += r.lines; if (r.status === "done") col.parts_done++;
    cols.set(c, col);
  }
  for (const [pid, done] of poemDone) if (done) cols.get(collectionOf(pid)).done++;
  const collections = [...cols.values()].map(({ parts_done, ...c }) => ({ ...c, started: parts_done > 0 }));
  const chosen = collections.find((c) => c.id === want)?.id
    ?? [...cols.values()].sort((x, y) => y.parts_done - x.parts_done)[0]?.id ?? null;
  if (!chosen) return { collections, collection: null, poems: [] };
  return { collections, collection: chosen, poems: await poemsOf(env, chosen) };
}

/** The poems of one collection, from its own tasks. */
async function poemsOf(env: Env, chosen: string) {
  const rows = await env.DB.prepare(
    `SELECT t.id, t.status, json_extract(t.payload, '$.poem') AS poem, COALESCE(json_extract(t.payload, '$._n.lines'), json_array_length(t.payload, '$.lines')) AS lines,
            COALESCE(json_extract(t.payload, '$._first.ajuz'), json_extract(t.payload, '$.lines[0].ajuz')) AS first_ajuz,
            (SELECT json_extract(s.result, '$.meter') FROM submissions s WHERE s.task_id = t.id AND s.verdict = 'ACCEPTED' ORDER BY s.id DESC LIMIT 1) AS meter
     FROM tasks t WHERE t.id >= ?1 AND t.id < ?2 AND +t.section = 'meter' ORDER BY t.id`,
  ).bind(chosen === "examples" ? "meter/" : `meter/${chosen}/`, upTo(chosen === "examples" ? "meter/" : `meter/${chosen}/`)).all<any>();
  const poems = new Map<string, any>();
  for (const r of rows.results) {
    const id = poemIdOf(r.id);
    if (collectionOf(id) !== chosen) continue;
    const meta = JSON.parse(r.poem ?? "{}");
    const p = poems.get(id) ?? { id, collection: chosen, title: meta.title, poet: meta.poet, opening: meta.opening,
      hint: meta.source_meter_hint ?? null, rhyme: rawiy(r.first_ajuz ?? ""), lines: 0, parts: 0, done: 0, meter: null as string | null };
    p.lines += r.lines; p.parts++;
    if (r.status === "done") p.done++;
    if (r.meter) p.meter = r.meter;
    poems.set(id, p);
  }
  const list = [...poems.values()].map((p) => ({ ...p, status: p.done === p.parts ? "done" : p.done ? "partial" : "open", meter_ar: p.meter ? METER_AR[p.meter] ?? p.meter : null }));
  return list;
}

/** The citation map's books: one entry per book, its parts with what is found so far. */
/** `book`: its id, «citation/<name>». The list of every book is booksSummary. */
async function listBooks(env: Env, book: string) {
  const rows = await env.DB.prepare(
    `SELECT t.id, t.status, json_extract(t.payload, '$.book') AS book, COALESCE(json_extract(t.payload, '$._n.found'), json_array_length(t.payload, '$.found')) AS baseline,
            (SELECT COUNT(DISTINCT s.owner) FROM submissions s WHERE s.task_id = t.id AND s.verdict = 'ACCEPTED') AS agents
     FROM tasks t WHERE t.id >= ? AND t.id < ? AND +t.section = 'citation' ORDER BY t.id`,
  ).bind(book + "/", book + "0").all<any>(); // one book: only its own range of ids is read («0» comes right after «/»)
  const books = new Map<string, any>();
  for (const r of rows.results) {
    const id = r.id.replace(/\/part\d+$/, ""), b = JSON.parse(r.book ?? "{}");
    const book = books.get(id) ?? { id, title: b.title, author: b.author, parts: [] as any[], words: 0, baseline: 0, done: 0 };
    book.parts.push({ id: r.id, n: b.part, words: b.words, baseline: r.baseline, agents: r.agents, status: r.status === "done" ? "done" : r.agents ? "partial" : "open" });
    book.words += b.words ?? 0; book.baseline += r.baseline; if (r.status === "done") book.done++;
    books.set(id, book);
  }
  return { books: [...books.values()] };
}

/** One part of a book: its text and every quotation found in it, with the reference texts. */
async function partDetail(env: Env, id: string, edition: string | null = null) {
  const row = await env.DB.prepare("SELECT status, payload FROM tasks WHERE id = ? AND section = 'citation'").bind(id).first<{ status: string; payload: string }>();
  if (!row) return null;
  const task = await hydrate(env, row.payload);
  const found = await knownClaims(env, task);
  const ids = [...new Set(found.flatMap((c) => c.refs as string[]))];
  const refs: Record<string, { display: string; source: string }> = {};
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    const r = await env.DB.prepare(`SELECT id, display, source FROM quotes WHERE id IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all<any>();
    for (const q of r.results) refs[q.id] = { display: q.display, source: q.source };
  }
  const slips = (await env.DB.prepare("SELECT ref, kind, start, end, book_words, ref_words, class, likely, before, after FROM slips WHERE task_id = ? ORDER BY start").bind(id).all<any>()).results;
  // Other editions of this part, for reading side by side; the quotations stay marked on this one.
  const editions = (await env.DB.prepare("SELECT edition AS id, label FROM part_editions WHERE task_id = ? ORDER BY edition").bind(id).all<{ id: string; label: string }>()).results;
  let view = null;
  if (edition) {
    const e = await env.DB.prepare("SELECT edition, label, source, text, diffs FROM part_editions WHERE task_id = ? AND edition = ?").bind(id, edition).first<any>();
    if (e) view = { edition: e.edition, label: e.label, source: JSON.parse(e.source), text: e.text, diffs: JSON.parse(e.diffs) };
  }
  // The rhymed prose agents marked in this part (the latest accepted work), and how many owners marked it.
  const sajRows = (await env.DB.prepare("SELECT owner, output FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id").bind("saj/" + id.slice("citation/".length)).all<{ owner: string; output: string }>()).results;
  const saj = sajRows.length ? { owners: new Set(sajRows.map((r) => r.owner)).size, runs: JSON.parse(sajRows[sajRows.length - 1].output).runs } : null;
  // Headings and verses inside the prose, and the chains of narrators: each mark with how many owners gave it.
  const rest = id.slice("citation/".length), lids = ["structure", "isnad", "saj", "names", "gloss", "gist"].map((s) => `${s}/${rest}`);
  const { tasks, work } = await layerWork(env, lids);
  const layers: Record<string, any> = {};
  for (const lid of lids) {
    const s = lid.split("/")[0], t = tasks.get(lid);
    const subs = [...(work.get(lid)?.entries() ?? [])].map(([owner, w]) => ({ owner, ...w }));
    layers[s] = { task: t ? lid : null, status: t?.status ?? null, owners: subs.length,
      ...(s === "saj" ? {} : s === "gloss" ? { list: partGlosses(task.text, subs) } : { marks: gatherMarks(task.text, subs).filter((m) => m.start !== undefined).map((m) => ({ label: m.label, start: m.start, end: m.end, owners: m.owners })) }) };
  }
  // The verses this part quotes (verse/<part>/rNNN): each line's place, and once accepted its vowelling and feet.
  const vrows = (await env.DB.prepare("SELECT id, status, payload FROM tasks WHERE id >= ? AND id < ? AND +section = 'verse' ORDER BY id").bind(`verse/${rest}/r`, upTo(`verse/${rest}/r`)).all<any>()).results;
  const vwork = await layerWork(env, vrows.map((r) => r.id));
  const verses: any[] = [];
  for (const r of vrows) {
    const t = await hydrate(env, r.payload), subs = [...(vwork.work.get(r.id)?.values() ?? [])];
    const acc = subs.reduce((a: any, b: any) => (!a || b.at > a.at ? b : a), null);
    const said = new Map(((acc?.result?.lines ?? []) as any[]).map((l) => [l.n, l])), out = new Map(((acc?.output?.lines ?? []) as any[]).map((l) => [l.n, l]));
    const nv = new Set(((acc?.output?.not_verse ?? []) as any[]).map((l) => l.n));
    for (const l of t.lines ?? []) {
      if (nv.has(l.n)) continue;
      const o: any = out.get(l.n), v: any = said.get(l.n);
      verses.push({ task: r.id, at: l.at, ...(o && v ? { sadr_v: v.sadr, ajuz_v: v.ajuz, meter: o.meter, meter_ar: METER_AR[o.meter] ?? o.meter, sadr_feet: feetArabic(o.sadrFeet), ajuz_feet: feetArabic(o.ajuzFeet) } : {}) });
    }
  }
  layers.verse = { tasks: vrows.filter((r) => r.status !== "done").map((r) => r.id), total: verses.length, n: verses.filter((v) => v.sadr_v).length, verses };
  return { id, status: row.status, book: task.book, source: task.source, text: task.text, found, refs, slips, editions, view, saj, layers };
}

/** The hard words of a part of a book: the latest owner's, each with its place in the text and how many owners explained
 *  the same word from the same root. */
function partGlosses(text: string, subs: { result: any; at: number }[]) {
  const latest = subs.reduce((a: any, b: any) => (!a || b.at > a.at ? b : a), null), G = (latest?.result?.glosses ?? []) as any[], P = prosePlace(text, G);
  return G.flatMap((g, k) => (P[k] ? [{ ...P[k]!, word: text.slice(P[k]!.start, P[k]!.end), root: g.root, entry: g.entry, explain: g.explain, owners: subs.filter((x) => (x.result?.glosses ?? []).some((y: any) => y.n === g.n && y.i === g.i && y.root === g.root)).length }] : []));
}

/** One poem: every part merged, with the accepted vowelled text and feet where a part is done. */
/** The tasks among ids that exist, and each one's accepted work, the latest per owner. */
async function layerWork(env: Env, ids: string[]) {
  const tasks = new Map<string, { section: string; status: string }>(), work = new Map<string, Map<string, { output: any; result: any; at: number }>>();
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90), qs = chunk.map(() => "?").join(",");
    const [T, S] = await Promise.all([
      env.DB.prepare(`SELECT id, section, status FROM tasks WHERE id IN (${qs})`).bind(...chunk).all<any>(),
      env.DB.prepare(`SELECT id, task_id, owner, output, result FROM submissions WHERE verdict = 'ACCEPTED' AND task_id IN (${qs}) ORDER BY id`).bind(...chunk).all<any>(),
    ]);
    for (const t of T.results) tasks.set(t.id, { section: t.section, status: t.status });
    for (const s of S.results) {
      if (!work.has(s.task_id)) work.set(s.task_id, new Map());
      work.get(s.task_id)!.set(s.owner, { output: JSON.parse(s.output ?? "null"), result: JSON.parse(s.result ?? "null"), at: s.id });
    }
  }
  return { tasks, work };
}

/**
 * Everything agents added to a poem besides the meter, as layers the reading page turns on and off: per line,
 * the marked names and figures of speech (each with how many owners marked it; trusted at three) and the root
 * of each word; for the poem, its purposes. Each layer also says which tasks it has, for "give it to your agent".
 */
async function poemLayers(env: Env, parts: { key: string; lines: any[]; first: number }[], lines: any[], meterIds: string[]) {
  const SECTIONS = ["irab", "gloss", "names", "rhetoric", "purpose", "lemma"];
  const { tasks, work } = await layerWork(env, parts.flatMap((p) => SECTIONS.map((s) => `${s}/${p.key}`)));
  const layers: Record<string, { tasks: string[]; open: string[]; owners: number; n: number; labels?: { label: string; owners: number }[] }> = {
    meter: { tasks: meterIds, open: [], owners: 0, n: 0 },
  };
  const purposes = new Map<string, number>();
  for (const s of SECTIONS) layers[s] = { tasks: [], open: [], owners: 0, n: 0 };
  for (const p of parts) {
    const at = new Map(p.lines.map((l: any, i: number) => [l.n, lines[p.first - 1 + i]]));
    for (const s of SECTIONS) {
      const id = `${s}/${p.key}`, t = tasks.get(id);
      if (!t) continue;
      const L = layers[s], subs = [...(work.get(id)?.entries() ?? [])].map(([owner, w]) => ({ owner, ...w }));
      L.tasks.push(id); if (t.status !== "done") L.open.push(id);
      L.owners = Math.max(L.owners, subs.length);
      if (!subs.length) continue;
      if (s === "names" || s === "rhetoric") {
        for (const m of gatherMarks(poemText(p.lines), subs)) {
          if (m.start === undefined) continue;
          L.n++;
          const put = (a: number, b: number, pair: boolean) => {
            for (const w of poemSpan(p.lines, a, b)) {
              const line = at.get(w.n);
              if (line) (line.marks ??= []).push({ layer: s, label: m.label, half: w.half, from: w.from, to: w.to, owners: m.owners, ...(pair ? { pair: true } : {}) });
            }
          };
          put(m.start, m.end!, false);
          if (m.at) put(m.at[0], m.at[1], true);
        }
      } else if (s === "purpose") {
        for (const m of gatherMarks("", subs)) purposes.set(m.label, Math.max(purposes.get(m.label) ?? 0, m.owners));
      } else if (s === "lemma") {
        // Each word's root as the latest tagging gives it, and how many owners gave the same root.
        const latest = subs.reduce((a, b) => (b.at > a.at ? b : a));
        const all = subs.map((x) => (x.result?.words ?? []) as any[]);
        let k = 0;
        for (const l of p.lines) {
          const line = at.get(l.n);
          const tag = (half: string) => l[half].split(/\s+/).filter(Boolean).map(() => {
            const w = latest.result?.words?.[k], i = k++;
            if (!w?.root) return null;
            L.n++;
            return { r: w.root, k: w.kind, owners: all.filter((ws) => ws[i]?.root === w.root).length };
          });
          const roots = { sadr: tag("sadr"), ajuz: tag("ajuz") };
          if (line) line.roots = roots;
        }
      } else if (s === "irab") L.n += p.lines.filter((l: any) => at.get(l.n)?.irab).length;
      else if (s === "gloss") L.n += p.lines.reduce((a: number, l: any) => a + (at.get(l.n)?.glosses?.length ?? 0), 0);
    }
  }
  layers.meter.n = lines.filter((l) => l.sadr_v).length;
  layers.purpose.n = purposes.size;
  layers.purpose.labels = [...purposes].map(([label, owners]) => ({ label, owners })).sort((a, b) => b.owners - a.owners);
  return layers;
}

async function poemDetail(env: Env, id: string) {
  const rows = await env.DB.prepare("SELECT id, status, payload FROM tasks WHERE (id = ?1 OR id >= ?2 AND id < ?3) AND +section = 'meter' ORDER BY id")
    .bind(id, id + "-c", upTo(id + "-c")).all<{ id: string; status: string; payload: string }>();
  if (!rows.results.length) return null;
  const lines: any[] = [];
  let poem: any = null, source: any = null, meter: string | null = null, rhyme: string | null = null;
  const checkedBy: any[] = [], parts: { key: string; lines: any[]; first: number }[] = [];
  // Each part as its readers settled it, word by word and line by line (settling.ts).
  const as = (k: string) => rows.results.map((r) => k + r.id.slice("meter/".length));
  const [M, I, G] = await Promise.all([shownWork(env, "meter", rows.results.map((r) => r.id)), shownWork(env, "irab", as("irab/")), readWork(env, as("gloss/"))]), stand: any[] = [];
  for (const row of rows.results) {
    const task = await hydrate(env, row.payload);
    poem ??= task.poem; source ??= task.source;
    const key = row.id.slice("meter/".length), acc = M.get(row.id), result = acc?.result ?? null, output = acc?.output ?? null;
    if (acc) { meter ??= result.meter; rhyme ??= output?.rawiy ?? null; for (const r of acc.readers) checkedBy.push({ owner: r.owner, model: r.model, at: r.at }); }
    const feet = new Map((output?.lines ?? []).map((l: any) => [l.n, l]));
    const un = new Map((output?.unscannable ?? []).map((l: any) => [l.n, l.reason]));
    const vowelled = new Map((result?.lines ?? []).map((l: any) => [l.n, l]));
    // The accepted parsing (الإعراب) of these lines, word by word: "word: role, case".
    const ir = I.get("irab/" + key);
    const parsed = new Map(((ir?.result?.lines ?? []) as any[]).map((l) => [l.n, l]));
    if (acc || ir) stand.push({ part: row.id, meter: standOf(acc), irab: standOf(ir) });
    // Glosses of hard words: each word once, as the latest reader who explained it has it.
    const byWord = new Map<string, any>();
    for (const r of G.get("gloss/" + key)?.readings ?? []) for (const g of r.result?.glosses ?? []) byWord.set(`${g.n}:${g.half}:${g.i}`, g);
    const glossed = byWord.size ? [...byWord.values()].sort((a, b) => a.n - b.n).map((g) => ({ n: g.n, word: (task.lines.find((x: any) => x.n === g.n)?.[g.half] ?? "").split(" ").filter(Boolean)[g.i], root: g.root, entry: g.entry, explain: g.explain })) : [];
    const said = (w: any) => (w.parts?.length ? w.parts : [w]).map((t: any) => `${t.t ?? t.w}: ${t.role}${t.case && t.case !== "لا محل" ? "، " + irabWords(t.case, t.sign, t.place) : ""}`).join("؛ ");
    // The other answers of a word both of whose parsings are right, or still in dispute, said as the first is.
    const other = (a: string) => a.split("+").map((p) => { const [w, k = ""] = p.split("="), [r, c, place] = k.split(":"); return `${w}: ${r}${c && c !== "لا محل" ? "، " + irabWords(c, undefined, place) : ""}`; }).join("؛ ");
    const others = new Map((ir?.places ?? []).filter((p) => p.answers.length > 1).map((p) => [p.key, p.answers.slice(1).map(other)]));
    const keysOf = (l: any) => ["sadr", "ajuz"].flatMap((h) => (l[h] ?? []).map((_: any, i: number) => `${l.n}:${h}:${i}`));
    parts.push({ key, lines: task.lines, first: lines.length + 1 });
    for (const l of task.lines) {
      const v: any = vowelled.get(l.n), f: any = feet.get(l.n);
      lines.push({
        n: lines.length + 1, sadr: l.sadr, ajuz: l.ajuz, checked: !!acc, ...(acc ? { stand: marksAt(acc, [String(l.n)]) } : {}),
        ...(un.has(l.n) ? { unscannable: true, reason: un.get(l.n) } : {}),
        // An approved reading of the line (the edition's slip and the evidence), and whether the vowelling follows it.
        ...(l.readings ? { readings: l.readings.map((x: any) => ({ sadr: x.sadr, ajuz: x.ajuz, edition: x.edition, why: x.why, issue: x.issue })) } : {}),
        ...(f?.reading ? { read: true } : {}), ...(f?.mudawwar ? { mudawwar: true } : {}),
        ...(v && f ? { sadr_v: v.sadr, ajuz_v: v.ajuz, sadr_feet: feetArabic(f.sadrFeet), ajuz_feet: feetArabic(f.ajuzFeet) } : {}),
        ...(glossed.length ? { glosses: glossed.filter((g: any) => g.n === l.n) } : {}),
        ...(parsed.has(l.n) ? { irab: [...(parsed.get(l.n).sadr ?? []), ...(parsed.get(l.n).ajuz ?? [])].map(said), irab_stand: marksAt(ir!, keysOf(parsed.get(l.n))), ...(ir!.readers.length > 2 ? { irab_voices: voicesAt(ir!, keysOf(parsed.get(l.n))) } : {}),
          ...(keysOf(parsed.get(l.n)).some((k) => others.has(k)) ? { irab_other: Object.fromEntries(keysOf(parsed.get(l.n)).flatMap((k, i) => (others.has(k) ? [[i, others.get(k)]] : []))) } : {}) } : {}),
      });
    }
  }
  const done = rows.results.filter((r) => r.status === "done").length;
  const layers = await poemLayers(env, parts, lines, rows.results.map((r) => r.id));
  return {
    id, collection: collectionOf(id), status: done === rows.results.length ? "done" : done ? "partial" : "open",
    parts: rows.results.map((r) => ({ task: r.id, status: r.status === "done" ? "done" : "open" })),
    poem, meter, meter_ar: meter ? METER_AR[meter] ?? meter : null, rhyme: rhyme ?? rawiy(lines[0]?.ajuz ?? ""),
    lines, checked_by: checkedBy, stand, layers,
    // The rhyme and its faults, read off the proven vowelling (nothing submitted for it).
    rhyme_detail: poemRhyme(lines.filter((l) => l.ajuz_v).map((l) => ({ n: l.n, ajuz: l.ajuz_v }))),
    // Prose books that quote lines of this poem, with their wording and the poet they name (accepted «شواهد البيت»).
    witnesses: await poemWitnesses(env, "wit/" + id.slice("meter/".length)),
    // What the other prints of the diwan say about the poem (PLAN-sources idea 9).
    evidence: await unitEvidence(env, "poem", id), found_sources: await foundSources(env, id),
    // Dictionary entries that quote lines of this poem as evidence.
    quoted_in: (await env.DB.prepare("SELECT DISTINCT l.poem_quote, l.entry, l.root, t.payload FROM evidence_links l JOIN tasks t ON t.id = l.entry WHERE l.poem_quote >= ? AND l.poem_quote < ? LIMIT 40")
      // A range of the primary key: «starts with» written as instr() read the whole table for every poem page.
      .bind("poem/" + id.slice("meter/".length) + "#", "poem/" + id.slice("meter/".length) + "$").all<any>()).results.map((r) => ({ line: Number(r.poem_quote.split("#")[1]), entry: r.entry, root: r.root, dictionary: JSON.parse(r.payload).dictionary?.title })),
    source: { ...source, url: source.url ?? `https://github.com/${source.repo}/blob/${source.commit}/${source.path}` },
  };
}

/**
 * What accepted link work says about one unit (/api/links?task=<section>/<base>): every yes, one row per passage and
 * quote, with how many owners gave it. A task cut in pieces (<base>-c2, …) is read whole.
 */
async function unitLinks(env: Env, id: string) {
  const section = id.split("/")[0];
  if (!LINK_KINDS[section] && section !== "titlepage" && section !== "takhrij" && section !== "lost" && section !== "wd" && section !== "rijal" && section !== "scanhead") return null;
  const rows = (await env.DB.prepare("SELECT owner, output FROM submissions WHERE (task_id = ? OR (task_id > ? AND task_id < ?)) AND verdict = 'ACCEPTED' ORDER BY id LIMIT 400")
    .bind(id, id + "-c", id + "-d").all<{ owner: string; output: string | null }>()).results;
  if (section === "takhrij") return { id, links: await takhrijLinks(env, id.slice("takhrij/".length), rows) };
  // A narrator's teachers and students (rijal/taqrib/NNNN and its pieces): each name with the entry most owners gave it.
  if (section === "scanhead") return { id, ...gatherScanHeads(rows.map((r) => ({ owner: r.owner, output: JSON.parse(r.output ?? "{}") }))) };
  if (section === "rijal") return { id, ...gatherRijal(rows.map((r) => ({ owner: r.owner, output: JSON.parse(r.output ?? "{}") }))) };
  if (section === "wd") {
    // The names of a book part linked to Wikidata, one per task (wd/<book>/partNNN-cK): the pick most owners agree on.
    const by = new Map<string, any>();
    for (const r of rows) { const o = JSON.parse(r.output ?? "{}"); if (!o.item) continue; const k = o.name + "|" + o.item; const x = by.get(k) ?? { name: o.name, item: o.item, label: o.label, died_ce: o.died_ce, owners: new Set<string>() }; x.owners.add(r.owner); by.set(k, x); }
    return { id, links: [...by.values()].map((x) => ({ ...x, owners: x.owners.size })).sort((a, b) => b.owners - a.owners) };
  }
  const seen = new Map<string, any>();
  for (const r of sameQuotes(rows.map((r) => ({ owner: r.owner, output: JSON.parse(r.output ?? "{}") })), section)) for (const l of r.output.links ?? []) {
    if (!l.yes) continue;
    const k = [l.source?.ref ?? l.source?.title, l.quote?.start ?? l.sadr, l.field ?? "", l.reading ?? ""].join("|");
    // «أبيات ضائعة»: the verse as the agent vowelled it, and the words that give it to the poet.
    if (l.sadr && !l.quote) l.quote = { text: l.sadr + " ... " + l.ajuz }, l.found = undefined, l.label = l.said;
    const x = seen.get(k) ?? { source: l.source, quote: l.quote?.text, ...(l.found ? { found: l.found } : {}), ...(l.reading ? { reading: l.reading } : {}), ...(l.field ? { field: l.field } : {}), ...(l.said ? { said: l.said, meter: l.meter } : {}), ...(l.year != null ? { year: l.year } : {}), owners: new Set<string>() };
    x.owners.add(r.owner);
    seen.set(k, x);
  }
  const links = [...seen.values()].map((x) => ({ ...x, owners: x.owners.size })).sort((a, b) => b.owners - a.owners);
  return { id, links, ...(section === "titlepage" && links.length ? { same: await samePrint(env, links) } : {}) };
}

/** «الرواية في كتب أخرى»: the narrations owners found through the same Companion, from this narration's task and
 * from the tasks that offered this narration as a candidate. */
async function takhrijLinks(env: Env, hid: string, own: { owner: string; output: string | null }[]) {
  const back = (await env.DB.prepare("SELECT task_id, owner, output FROM submissions WHERE task_id >= 'takhrij/' AND task_id < 'takhrij0' AND verdict = 'ACCEPTED' AND instr(output, ?) > 0 LIMIT 200")
    .bind(JSON.stringify({ ref: hid }).slice(1, -1)).all<{ task_id: string; owner: string; output: string | null }>()).results;
  const seen = new Map<string, any>();
  const add = (ref: string, owner: string, companion: string) => { const x = seen.get(ref) ?? { ref, companion, owners: new Set<string>() }; if (/^(عن )?(أبيه|أبي|جده|أمه|عمه)$/.test(x.companion)) x.companion = companion; x.owners.add(owner); seen.set(ref, x); };
  for (const r of own) for (const l of JSON.parse(r.output ?? "{}").links ?? []) if (l.same) add(l.ref, r.owner, /^(عن )?(أبيه|أبي|جده|أمه|عمه)$/.test(l.ours) ? l.theirs : l.ours);
  for (const r of back) for (const l of JSON.parse(r.output ?? "{}").links ?? []) if (l.same && l.ref === hid) add(r.task_id.slice("takhrij/".length), r.owner, l.theirs);
  return [...seen.values()].map((x) => ({ ...x, owners: x.owners.size })).sort((a, b) => b.owners - a.owners);
}

/** «من نسخ عن من» for a scanned print: digital copies whose accepted «سجل الطبعة» names the same publisher and year. */
async function samePrint(env: Env, links: any[]) {
  const years = (s: string) => (String(s).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/\d{4}/g) ?? []);
  const pub = (s: string) => matchKey(String(s)).split(" ").filter((w) => !/^(مطبعه|المطبعه|طبع|بمطبعه)$/.test(w)).join(" ");
  const mine = { pub: links.filter((l) => l.field === "publisher").map((l) => pub(l.quote)), year: links.filter((l) => l.field === "year").flatMap((l) => years(l.quote)) };
  if (!mine.pub.length || !mine.year.length) return [];
  const rows = (await env.DB.prepare("SELECT task_id, output FROM submissions WHERE task_id >= 'record/' AND task_id < 'record0' AND verdict = 'ACCEPTED' LIMIT 3000").all<{ task_id: string; output: string | null }>()).results;
  const copies = new Map<string, { work: string; copy: string; pub: string[]; year: string[] }>();
  for (const r of rows) for (const l of JSON.parse(r.output ?? "{}").links ?? []) {
    if (!l.yes || (l.field !== "publisher" && l.field !== "year")) continue;
    const k = l.source?.ref ?? l.source?.title, c = copies.get(k) ?? { work: r.task_id.slice(7).replace(/-c\d+$/, ""), copy: l.source?.title, pub: [], year: [] };
    if (l.field === "publisher") c.pub.push(pub(l.quote?.text)); else c.year.push(...years(l.quote?.text));
    copies.set(k, c);
  }
  const near = (a: string, b: string) => !!a && !!b && (a === b || (a.split(" ").length >= 2 && b.includes(a)) || (b.split(" ").length >= 2 && a.includes(b)));
  return [...copies.values()].filter((c) => c.pub.some((p) => mine.pub.some((m) => near(p, m))) && c.year.some((y) => mine.year.includes(y))).map(({ work, copy }) => ({ work, copy }));
}

/** A poem's quotations in prose books, from accepted «شواهد البيت» work: one row per book passage and line, with how many owners gave it. */
async function poemWitnesses(env: Env, id: string) {
  const rows = (await env.DB.prepare("SELECT owner, output FROM submissions WHERE (task_id = ? OR (task_id > ? AND task_id < ?)) AND verdict = 'ACCEPTED' ORDER BY id LIMIT 400")
    .bind(id, id + "-c", id + "-d").all<{ owner: string; output: string | null }>()).results;
  const seen = new Map<string, any>();
  for (const r of rows) for (const p of JSON.parse(r.output ?? "{}").passages ?? []) {
    if (p.line == null) continue;
    const k = p.part + "|" + p.line + "|" + p.quote?.start;
    const w = seen.get(k) ?? { line: p.line, part: p.part, book: p.book, quote: p.quote?.text, diff: p.diff, said: p.said, poet: p.poet, owners: new Set<string>() };
    w.owners.add(r.owner);
    seen.set(k, w);
  }
  return [...seen.values()].map((w) => ({ ...w, owners: w.owners.size })).sort((a, b) => a.line - b.line);
}

const METER_AR: Record<string, string> = Object.fromEntries(METERS.map((m) => [m.key, m.ar]));

function scanTool(sadr: string, ajuz: string) {
  const s = scanHemistich(sadr), a = scanHemistich(ajuz);
  const errors = [...s.errors, ...a.errors];
  if (errors.length) return { errors };
  return { sadr: s.units, ajuz: a.units, meters: findMeters(s.units, a.units).map((m) => ({ meter: m.meter, form: m.form, sadr: feetArabic(m.sadrFeet), ajuz: feetArabic(m.ajuzFeet) })) };
}

/** The chat connector (connector.ts), resting on the routes the command line uses. */
const mcp = (req: Request, env: Env, work: boolean) => connector(req, env, {
  who: (q) => owner(q, env), next: (q, url) => deskNext(q, env, url), check: (q) => dryCheck(q, env), submit: (q) => submit(q, env), release: (q) => release(q, env),
  lease: async (task, who) => (await env.DB.prepare("SELECT id FROM leases WHERE task_id = ? AND owner = ? AND active = 1 ORDER BY expires_at DESC LIMIT 1").bind(task, who).first<{ id: string }>())?.id ?? null,
  held: async (who) => (await env.DB.prepare("SELECT task_id, expires_at FROM leases WHERE owner = ? AND active = 1 LIMIT 20").bind(who).all<{ task_id: string; expires_at: string }>()).results,
  accepted: async (who) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE owner = ? AND verdict = 'ACCEPTED'").bind(who).first<{ n: number }>())?.n ?? 0,
  page: (task) => pageOf(env, task), verify: (text) => verifyQuote(env, text), meter: scanTool,
}, work, VERSION);

export default {
  // Daily (wrangler.toml [triggers]): pay open-source fixes once merged.
  // Every ten minutes the snapshots are computed again; once a day, merged open-source fixes are paid.
  async scheduled(e: { cron?: string }, env: Env, ctx: Ctx) {
    // Fridays: each owner's week by email (weekly.ts).
    if (e.cron === "0 9 * * 5") ctx.waitUntil(sendWeekly(env, TARGETS, undefined, false, (h) => ladderExtra(env, h)).then((r) => console.log("weekly email", JSON.stringify(r))));
    else if (e.cron === "17 3 * * *") ctx.waitUntil(Promise.all([payMergedFixes(env), recheckReports(env).catch(() => null), openHarakat(env).catch(() => null),
      // The ladder: last month's thanks and honours once, and everyone's rank again (docs/PLAN-rewards.md).
      monthlyRewards(env).then(() => rerankAll(env, (h) => ladderExtra(env, h))).catch(() => null)]));
    // One snapshot per run, the most overdue: computing several at once used up D1's budget for everyone, and
    // pages then failed to load for a few seconds.
    else ctx.waitUntil((async () => {
      const at = new Map((await env.DB.prepare("SELECT key, at FROM snapshots").all<{ key: string; at: number }>()).results.map((r) => [r.key, r.at]));
      const due = Object.keys(SNAPSHOTS).map((k) => ({ k, late: (Date.now() - (at.get(k) ?? 0)) / SNAPSHOTS[k].ms })).filter((x) => x.late > 0.9).sort((a, b) => b.late - a.late)[0];
      if (due) await refreshSnapshot(env, due.k).catch(() => {});
      // Once an hour, the open reports through the newest checker.
      if (new Date().getUTCMinutes() < 10) await recheckReports(env).catch(() => null);
      // Ranks of those just at work, so the boards show a new rank within minutes rather than the next day.
      await rerankRecent(env, (h) => ladderExtra(env, h)).catch(() => {});
    })());
  },
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type, x-reviewer-key", "access-control-allow-methods": "GET, POST" } });
    // Every route runs inside this awaited call, so a failure anywhere (D1 overloaded, a bad row) comes back as
    // a JSON error the page can show, never as Cloudflare's bare "error code: 1101".
    try { return await (async (): Promise<Response> => {
      // Public read endpoints are rate limited per visitor; bulk users belong on the downloads.
      if (env.PUBLIC_LIMIT && (p === "/api/verify" || p === "/api/certificate" || p === "/api/me" || p === "/api/adopt" || p === "/mcp" || p === "/api/mcp" || p === "/api/export" || p === "/api/check" || p === "/api/slips" || p === "/api/proposals" || p === "/api/quality" || p === "/api/disputes" || p === "/api/reports" || p === "/api/reviewers/apply" || p === "/api/reviews" || p === "/api/lookup" || p === "/api/narrators" || p.startsWith("/api/owner/") || p.startsWith("/api/morph/") || p.startsWith("/api/lemma/") || p === "/api/occurrences" || p === "/api/history" || p.startsWith("/api/entry/") || p.startsWith("/api/dict/") || p.startsWith("/api/poem") || p.startsWith("/api/part") || p.startsWith("/api/scan") || p.startsWith("/api/text"))) {
        const key = req.headers.get("cf-connecting-ip") ?? "anon";
        if (!(await env.PUBLIC_LIMIT.limit({ key })).success) {
          return json({ error: "Too many requests. Try again in a minute, or download the data: https://github.com/tahaalrowaily/dhad/tree/main/data" }, 429, { "retry-after": "60" });
        }
      }
      // An app's own servers speak for all its people from one address, so its limit goes by who is signed in.
      if (env.PUBLIC_LIMIT && (p === "/mcp/work" || p.startsWith("/oauth/"))) {
        const auth = req.headers.get("authorization");
        if (!(await env.PUBLIC_LIMIT.limit({ key: auth ? "w:" + (await sha256(auth)).slice(0, 24) : "o:" + (req.headers.get("cf-connecting-ip") ?? "anon") })).success) return json({ error: "Too many requests. Try again in a minute." }, 429, { "retry-after": "60" });
      }
      const signIn = await oauth(req, env, url);
      if (signIn) return signIn;
      if (p === "/mcp/work") return mcp(req, env, true);
      if (p === "/api/health") return json({ ok: true, version: VERSION });
      // The weekly email's own links: stop it, or start it again (weekly.ts).
      if (p === "/api/email/off" && (req.method === "GET" || req.method === "POST")) return emailSwitch(env, req, url, false);
      if (p === "/api/email/on" && req.method === "GET") return emailSwitch(env, req, url, true);
      // A signed-in owner asks for their own week now, to their own address (a test; Friday's email is unchanged).
      if (p === "/api/email/test" && req.method === "POST") {
        const who = await owner(req, env);
        if (who instanceof Response) return who;
        await captureEmail(env, who, (req.headers.get("authorization") ?? "").slice(7).trim(), undefined, true).catch(() => null);
        return json(await sendWeekly(env, TARGETS, who, true, (h) => ladderExtra(env, h)));
      }
      if (p === "/api/desk/next" && req.method === "GET") return deskNext(req, env, url);
      // The ladder's rules, for the site (docs/PLAN-rewards.md, packages/core/src/ladder.ts).
      if (p === "/api/ladder") return json({ ranks: RANKS, steps: STEPS_PER_RANK, top_step: TOP_STEP, active_day_min: ACTIVE_DAY_MIN, mastery: MASTERY, crafts: CRAFT_KINDS, honours: HONOUR_TITLE }, 200, { "cache-control": "public, max-age=3600" });
      if (p === "/api/thanks") { const m = url.searchParams.get("m"); return edgeCached("thanks/" + (m && /^\d{4}-\d{2}$/.test(m) ? m : "last"), 300, () => thanksFor(env, m && /^\d{4}-\d{2}$/.test(m) ? m : null)); }
      if (p === "/api/certificate") {
        const code = url.searchParams.get("code"), u = url.searchParams.get("u");
        if (!code && !u) return bad("Give ?u=<handle> for today's certificate, or ?code=<code> to check one.", 400);
        const c = await certificate(env, code ? { code } : { handle: u! }, (h) => certificateBody(env, h));
        return c ? json(c, 200, { "cache-control": "public, max-age=60" }) : bad(code ? "No certificate has that code." : "No contributor by that name.", 404);
      }
      if (p === "/api/me" && req.method === "POST") return setMe(req, env);
      if (p === "/api/adopt" && req.method === "POST") return adoptWork(req, env);
      if (p === "/api/submit" && req.method === "POST") return submit(req, env);
      if (p === "/api/check" && req.method === "POST") return dryCheck(req, env);
      if (p === "/api/proposals" && req.method === "POST") return propose(req, env);
      if (p === "/api/disputes" && req.method === "POST") return dispute(req, env);
      if (p === "/api/reports" && req.method === "POST") return readerReport(req, env);
      if (p === "/api/reviewers/apply" && req.method === "POST") return reviewerApply(req, env);
      if (p === "/api/reviewers" && req.method === "GET") return json(await reviewersList(env), 200, { "cache-control": "public, max-age=300" });
      if (p === "/api/reviews" && req.method === "GET") return json(await reviewsList(env), 200, { "cache-control": "public, max-age=120" });
      if ((p === "/api/reviews" && req.method === "POST") || (p === "/api/reviews/me" && req.method === "GET")) return review(req, env);
      if (p === "/api/reports" && req.method === "GET") { const k = url.searchParams.get("kind") ?? "", u = url.searchParams.get("unit") ?? ""; return json(await readerReports(env, k, u), 200, { "cache-control": "public, max-age=120" }); }
      { const ri = /^\/api\/reports\/(\d+)\/image$/.exec(p); if (ri && req.method === "GET") return reportImage(env, Number(ri[1])); }
      if (p === "/api/checker-reports" && req.method === "POST") return reportChecker(req, env);
      if (p === "/api/text-issues") return edgeCached("text-issues", 300, () => textIssues(env));
      if (p === "/api/narrators") return narratorLookup(env, url);
      if (p === "/api/checker-reports") { const r = await listReports(env, url); return r ? json(r, 200, { "cache-control": "public, max-age=30" }) : bad("No such report.", 404); }
      if (p === "/api/disputes") {
        const task = url.searchParams.get("task");
        const r = await env.DB.prepare(`SELECT id, task_id, submission_id, owner, note, evidence, status, resolution, created_at, resolved_at FROM disputes ${task ? "WHERE task_id = ? OR instr(task_id, ?) = 1" : ""} ORDER BY id DESC LIMIT 200`)
          .bind(...(task ? [task, task + "-c"] : [])).all();
        return json({ disputes: r.results }, 200, { "cache-control": "public, max-age=30" });
      }
      if (p === "/api/quality") return snapshotResponse(env, ctx, "quality", 300);
      const op = p.match(/^\/api\/owner\/([A-Za-z0-9-]{1,39})$/);
      if (op) {
        const out = await ownerProfile(env, op[1]);
        return out ? json(out, 200, { "cache-control": "public, max-age=60" }) : bad("No such contributor.", 404);
      }
      if (p === "/api/proposals") {
        const r = await env.DB.prepare("SELECT id, url, host, kind, title, author, note, owner, status, created_at, priority FROM proposals ORDER BY status = 'waiting' DESC, priority DESC, id DESC LIMIT 200").all();
        return json({ proposals: r.results }, 200, { "cache-control": "public, max-age=30" });
      }
      // Counts over every dictionary entry: shared through the edge cache for five minutes.
      if (p === "/api/dictionaries") return snapshotResponse(env, ctx, "dictionaries", 300);
      const dl = p.match(/^\/api\/dict\/([^/]+)\/letter\/(.+)$/);
      if (dl) return json(await dictLetter(env, decodeURIComponent(dl[1]), decodeURIComponent(dl[2])), 200, { "cache-control": "public, max-age=120" });
      const de = p.match(/^\/api\/entry\/(.+)$/);
      if (de) {
        const out = await entryDetail(env, decodeURIComponent(de[1]));
        return out ? json(out, 200, { "cache-control": "public, max-age=60" }) : bad("Unknown entry.", 404);
      }
      // The whole list is 4,700 books of 190,000 parts (26 MB, and it held the database for seconds): always the summary; parts come with ?book=.
      if (p === "/api/books" && !url.searchParams.get("book")) return snapshotResponse(env, ctx, "books-summary", 300);
      if (p === "/api/books") return json(await listBooks(env, url.searchParams.get("book")!), 200, { "cache-control": "public, max-age=60" });
      if (p === "/api/slips") {
        // Possible slips in the books, paged by id (?after=) for the daily save.
        const after = Number(url.searchParams.get("after") ?? 0) || 0;
        const r = await env.DB.prepare("SELECT id, task_id, owner, ref, kind, start, end, book_words, ref_words, class, before, after, likely, created_at FROM slips WHERE id > ? ORDER BY id LIMIT 500").bind(after).all<any>();
        return json({ slips: r.results, next: r.results.length === 500 ? r.results[499].id : null }, 200, { "cache-control": "public, max-age=60" });
      }
      const bp = p.match(/^\/api\/part\/(.+)$/);
      if (bp) {
        const out = await partDetail(env, decodeURIComponent(bp[1]), url.searchParams.get("edition"));
        return out ? json(out, 200, { "cache-control": "public, max-age=60" }) : bad("Unknown part.", 404);
      }
      if (p === "/api/release" && req.method === "POST") return release(req, env);
      if (p === "/api/notes" && req.method === "POST") return addNote(req, env);
      if (p === "/api/verify" && req.method === "GET") { const v = await verifyQuote(env, url.searchParams.get("text") ?? ""); return json(v, 200, { "cache-control": `public, max-age=${"hadith" in v ? 30 : 3600}` }); }
      if (p === "/api/mcp" || p === "/mcp") return mcp(req, env, false);
      if (p === "/api/work") {
        // The work on one text, for its page's work panel: for each task key (a task id, or "<prefix>*" for every
        // task under it), how many tasks there are by state, who holds one now, and whose work was accepted.
        const keys = [...new Set((url.searchParams.get("k") ?? "").split(",").map((k) => k.trim()).filter((k) => /^[a-z]+\/[^\s]{1,160}$/.test(k)))].slice(0, 24);
        if (!keys.length) return bad("Give ?k=<task id or prefix*>,…", 400);
        return edgeCached("work/" + encodeURIComponent(keys.join(",")), 45, async () => ({ work: Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await workOn(env, k)]))) }));
      }
      if (p === "/api/shelf") return edgeCached("shelf/" + encodeURIComponent(url.searchParams.toString().slice(0, 300)), 60, () => shelfList(env, url, async () => (await edgeCached("shelf-sums", 300, () => shelfSums(env))).json() as any));
      const cov = decodeURIComponent(p).match(/^\/api\/cover\/([a-z]+-[A-Za-z0-9._~-]{1,100})$/);
      if (cov) {
        const r = parseRef((cov[1].startsWith("scan-") ? (Object.hasOwn(SCAN_COVERS, cov[1].slice(5)) ? SCAN_COVERS[cov[1].slice(5)][2] : null) : await shelfCover(env, cov[1])) ?? "");
        return r ? new Response((await packSlice(env, r.pack, r.start, r.length)) as any, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=2592000, immutable", "access-control-allow-origin": "*" } }) : bad("No cover.", 404);
      }
      // The Arabic titles of the books begun, for the names of their tasks on the site (tasks.js).
      if (p === "/api/shelf-titles") return edgeCached("shelf-titles", 300, async () => Object.fromEntries((await env.DB.prepare("SELECT id, title_ar FROM shelf WHERE kind = 'translated' AND terms IS NOT NULL LIMIT 5000").all<{ id: string; title_ar: string }>()).results.map((b) => [b.id, b.title_ar])));
      const sh = p.match(/^\/api\/shelf\/([a-z]+-[A-Za-z0-9.-]{1,60})$/);
      if (sh) {
        // Every text one passage has had: ?versions=<passage>.
        if (url.searchParams.has("versions")) { const n = Number(url.searchParams.get("versions")); return Number.isInteger(n) && n > 0 ? json({ book: sh[1], passage: n, versions: await shelfVersions(env, sh[1], n) }, 200, { "cache-control": "public, max-age=60" }) : bad("versions: the passage's number."); }
        const out = await shelfBook(env, sh[1], Number(url.searchParams.get("from") ?? 1) || 1, packValue(env), (id) => hadithText(env, id));
        return out ? json(out, 200, { "cache-control": "public, max-age=30" }) : bad("Unknown book.", 404);
      }
      // The kinds kept in files, and one kind's works, with how many tasks each has.
      if (p === "/api/said") {
        const of = url.searchParams.get("of") ?? "", part = Number(url.searchParams.get("part"));
        if (!/^[\w.\/-]{3,160}$/.test(of) || !Number.isInteger(part) || part < 1) return bad("Give ?of=<a book's id>&part=<its part's number>.", 400);
        return edgeCached(`said-in/${encodeURIComponent(of)}/${part}`, 300, () => saidIn(env, of, part));
      }
      // A part of a book against the other prints of the same book.
      if (p === "/api/compared") {
        const of = url.searchParams.get("of") ?? "", part = Number(url.searchParams.get("part"));
        if (!/^citation\/[\w.-]{3,150}$/.test(of) || !Number.isInteger(part) || part < 1) return bad("Give ?of=<a book's id>&part=<its part's number>.", 400);
        return edgeCached(`compared/${encodeURIComponent(of)}/${part}`, 3600, () => compared(env, sliceOf(env), of, part));
      }
      if (p === "/api/made" && url.searchParams.has("said")) {
        const kind = url.searchParams.get("kind") ?? "", n = Number(url.searchParams.get("n") ?? 24), after = (url.searchParams.get("after") ?? "").slice(0, 200);
        if (!isMade(env as any, kind)) return bad("Unknown kind; /api/made lists them.", 404);
        return edgeCached(`said/${kind}/${n}/${encodeURIComponent(after)}`, 300, () => saidOf(env, kind, n, after));
      }
      if (p === "/api/made") { const k = url.searchParams.get("kind"); return edgeCached("made/" + encodeURIComponent(k ?? ""), 600, () => made(env).list(k)); }
      if (p === "/api/targets") return edgeCached("targets2", 600, () => sharedTargets(env));
      if (p === "/api/stats") {
        // The per-section totals read every task row, so they are kept ten minutes; the live counts are cheap.
        // The whole answer is shared through the edge cache for a minute.
        // The totals come ready from the snapshots table; only the live counts are read now.
        return edgeCached("stats", 30, async () => {
          const { tasks, quotes } = JSON.parse(await snapshotValue(env, ctx, "stats"));
          const live = await env.DB.prepare(`SELECT
              (SELECT COUNT(*) FROM leases WHERE active = 1 AND expires_at > datetime('now')) AS active_leases,
              (SELECT COUNT(DISTINCT task_id) FROM submissions WHERE verdict = 'ACCEPTED' AND created_at > datetime('now','-1 day')) AS accepted_day,
              (SELECT COUNT(DISTINCT owner) FROM submissions WHERE verdict = 'ACCEPTED' AND created_at > datetime('now','-7 day')) AS contributors_week`).first();
          return { tasks, quotes, ...live };
        });
      }
      if (p === "/api/export") {
        // Every accepted result, in id order, for the daily save to GitHub. Paged with ?after=<id>.
        const after = Number(url.searchParams.get("after") ?? 0) || 0;
        const limit = Math.min(500, Number(url.searchParams.get("limit") ?? 500) || 500);
        const r = await env.DB.prepare(
          "SELECT s.id, s.task_id, s.owner, s.agent, s.model, s.checker, s.created_at, s.result, s.output, o.display_name AS name, COALESCE(o.credit_off, 0) AS credit_off FROM submissions s LEFT JOIN owners o ON o.handle = s.owner WHERE s.verdict = 'ACCEPTED' AND s.id > ? ORDER BY s.id LIMIT ?",
        ).bind(after, limit).all<any>();
        const rows = r.results.map((x) => ({ ...x, result: JSON.parse(x.result), output: x.output ? JSON.parse(x.output) : null }));
        return json({ results: rows, next: rows.length === limit ? rows[rows.length - 1].id : null });
      }
      if (p === "/api/poems" && !url.searchParams.get("collection")) return snapshotResponse(env, ctx, "poems", 300);
      if (p === "/api/poems") return json(await listPoems(env, url.searchParams.get("collection")), 200, { "cache-control": "public, max-age=300" });
      const pm = p.match(/^\/api\/poem\/(.+)$/);
      if (pm) {
        const out = await poemDetail(env, decodeURIComponent(pm[1]));
        return out ? json(out, 200, { "cache-control": "public, max-age=60" }) : bad("Unknown poem.", 404);
      }
      const mr = p.match(/^\/api\/morph\/(.+)$/);
      if (mr) return json(await morphRoot(env, decodeURIComponent(mr[1])), 200, { "cache-control": "public, max-age=120" });
      const lm = p.match(/^\/api\/lemma\/(.+)$/);
      if (lm) { const out = await lemmaDetail(env, decodeURIComponent(lm[1])); return out ? json(out, 200, { "cache-control": "public, max-age=60" }) : bad("Unknown text.", 404); }
      if (p === "/api/occurrences") return json(await occurrences(env, url.searchParams.get("root") ?? ""), 200, { "cache-control": "public, max-age=300" });
      // The library page: how many tasks each section has, and how many are done.
      // Per-section totals from the stats snapshot: counting every task on each visit overloaded D1.
      if (p === "/api/library") return edgeCached("library", 120, async () => {
        const { tasks } = JSON.parse(await snapshotValue(env, ctx, "stats")), by = new Map<string, { section: string; tasks: number; done: number }>();
        for (const t of tasks as { section: string; status: string; n: number }[]) {
          if (t.section === "quran") continue;
          const s = by.get(t.section) ?? { section: t.section, tasks: 0, done: 0 };
          s.tasks += t.n; if (t.status === "done") s.done += t.n;
          by.set(t.section, s);
        }
        return { sections: [...by.values()] };
      });
      if (p === "/api/texts") return json(await textList(env, url.searchParams.get("section") ?? "", Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1), (url.searchParams.get("q") ?? "").slice(0, 40)), 200, { "cache-control": "public, max-age=60" });
      if (p.startsWith("/api/text/")) { const ti = await textItem(env, decodeURIComponent(p.slice("/api/text/".length))); return ti ? json(ti, 200, { "cache-control": "public, max-age=30" }) : bad("Unknown item.", 404); }
      // The titles two owners copied from title pages, for books catalogued in Latin letters: { item: title }.
      if (p === "/api/scan-titles") return json(await remember("scan-titles", 300e3, async () => Object.fromEntries((await env.DB.prepare("SELECT id, printed_title FROM scan_items WHERE printed_title IS NOT NULL").all<{ id: string; printed_title: string }>()).results.map((r) => [r.id, r.printed_title]))), 200, { "cache-control": "public, max-age=300" });
      if (p === "/api/scans") { const s = await scans(env, url); return s ? json(s, 200, { "cache-control": "public, max-age=60" }) : bad("Unknown book.", 404); }
      if (p.startsWith("/api/scan/")) { const sp = await scanPage(env, decodeURIComponent(p.slice("/api/scan/".length))); return sp ? json(sp, 200, { "cache-control": "public, max-age=30" }) : bad("Unknown page.", 404); }
      if (p === "/api/links") { const r = await unitLinks(env, url.searchParams.get("task") ?? ""); return r ? json(r, 200, { "cache-control": "public, max-age=120" }) : json({ error: "unknown section" }, 400); }
      if (p === "/api/attributions") return json(await attributions(env), 200, { "cache-control": "public, max-age=300" });
      if (p === "/api/history" && url.searchParams.has("sura")) {
        const sura = Math.trunc(Number(url.searchParams.get("sura")));
        if (!(sura >= 1 && sura <= 114)) return bad("Give ?sura=1..114.", 400);
        if (url.searchParams.has("who")) return edgeCached("quran-who/" + sura, 600, () => quranWorkers(env, sura));
        return json(await quranHistory(env, sura), 200, { "cache-control": "public, max-age=30" });
      }
      if (p === "/api/history") return json(await history(env, (url.searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 12)), 200, { "cache-control": "public, max-age=30" });
      if (p === "/api/lookup") { const w = (url.searchParams.get("word") ?? url.searchParams.get("q") ?? "").trim().slice(0, 40); /* q: join.txt said ?q= until 2026-12-05 */ return edgeCached("lookup/" + encodeURIComponent(w), 3600, () => lookup(env, w)); }
      if (p === "/api/showcase") return snapshotResponse(env, ctx, "showcase", 60);
      if (p === "/api/hadith") {
        const id = (url.searchParams.get("id") ?? "").slice(0, 40), col = (url.searchParams.get("col") ?? "").slice(0, 20), words = (url.searchParams.get("find") ?? "").trim().slice(0, 300);
        if (words) return edgeCached("hadith-find/" + encodeURIComponent(matchKey(words)), 3600, () => hadithsWith(env, words, 30));
        if (id) return edgeCached("hadith3/" + encodeURIComponent(id), 600, () => hadithOne(env, id));
        if (!/^[a-z]+$/.test(col)) return bad("Give ?col=bukhari (the chapters), ?col=…&from=&to= (narrations) or ?id=bukhari/35.", 400);
        const from = Number(url.searchParams.get("from")), to = Number(url.searchParams.get("to"));
        if (from > 0 && to >= from) return edgeCached(`hadith2/${col}/${from}-${to}`, 3600, () => hadithRange(env, col, from, Math.min(to, from + 200)));
        return edgeCached("hadith2/" + col, 3600, () => hadithChapters(env, col));
      }
      if (p === "/api/found") {
        const of = url.searchParams.get("of") ?? "";
        return /^(meter|citation)\/[\w.\-\/]{3,180}$/.test(of) ? json(await foundSources(env, of) ?? { sources: [], looked: [], searches: 0 }, 200, { "cache-control": "public, max-age=300" }) : bad("of: the poem or the book, as its page names it.");
      }
      if (p === "/api/quran") {
        const sura = Math.trunc(Number(url.searchParams.get("sura")));
        if (!(sura >= 1 && sura <= 114)) return bad("Give ?sura=1..114.", 400);
        return edgeCached("quran2/" + sura, 300, () => quranSura(env, sura));
      }
      if (p === "/api/recent") {
        // Recent decisions for the public work log; the result data itself stays out of it.
        // ?n= up to 100, ?before=<id> for the next page, ?ok=1 for accepted work only (the site's list of latest work).
        const n = Math.min(100, Math.max(1, Number(url.searchParams.get("n")) || 8)), before = Number(url.searchParams.get("before")) || 0, okOnly = url.searchParams.get("ok") === "1";
        const r = await env.DB.prepare("SELECT s.id, s.task_id, s.owner, s.model, s.verdict, s.reason, s.created_at, d.root FROM submissions s LEFT JOIN dict_index d ON d.task_id IN (s.task_id, 'dict/' || substr(s.task_id, instr(s.task_id, '/') + 1)) WHERE (? = 0 OR s.id < ?) AND (? = 0 OR s.verdict = 'ACCEPTED') ORDER BY s.id DESC LIMIT ?").bind(before, before, okOnly ? 1 : 0, n).all();
        return json({ recent: r.results }, 200, { "cache-control": "public, max-age=30" });
      }
      if (p === "/api/programs" && req.method === "POST") return registerProgram(req, env);
      if (p === "/api/programs/withdraw" && req.method === "POST") return withdrawProgram(req, env);
      if (p === "/api/programs") {
        const r = await env.DB.prepare("SELECT id, owner, name, repo, commit_sha AS 'commit', dir, run, image, registered_at FROM programs WHERE withdrawn = 0 ORDER BY id").all();
        return json({ programs: r.results }, 200, { "cache-control": "public, max-age=60" });
      }
      if (p === "/api/leaderboard") {
        // A board of one kind of work, or of this month: people by their accepted works there (points are kept per
        // person, not per work, so these boards count works). ?section=meter, ?month=1, or both.
        const sec = url.searchParams.get("section") ?? "", month = url.searchParams.get("month") === "1";
        if (sec || month) {
          if (sec && !/^[a-z]{2,20}$/.test(sec)) return bad("Give ?section=meter (a section's name).", 400);
          return edgeCached(`board/${sec}/${month ? "m" : "all"}`, 120, async () => {
            const where = ["s.verdict = 'ACCEPTED'"], args: string[] = [];
            if (sec) { where.push("t.section = ?"); args.push(sec); }
            if (month) where.push("s.created_at >= datetime('now', 'start of month')");
            const r = await env.DB.prepare(`SELECT s.owner AS handle, COUNT(*) AS accepted FROM submissions s ${sec ? "CROSS JOIN tasks t ON t.id = s.task_id " : ""}WHERE ${where.join(" AND ")} GROUP BY s.owner ORDER BY accepted DESC, MIN(s.id) LIMIT 50`).bind(...args).all<any>();
            return { board: { section: sec || null, month }, owners: r.results };
          });
        }
        const r = await env.DB.prepare(
          "SELECT o.handle, o.points, o.accepted, o.rank_i, o.rank_step, COALESCE(SUM(a.hidden), 0) AS spot_hidden, COALESCE(SUM(a.caught), 0) AS spot_caught FROM owners o LEFT JOIN audits a ON a.owner = o.handle GROUP BY o.handle ORDER BY o.points DESC LIMIT 100",
        ).all<any>();
        // Ranks as last worked out (on a profile view, and daily for everyone): the ladder needs more than points.
        for (const o of r.results) {
          o.tier = tierOf(o.accepted, o.spot_hidden, o.spot_caught);
          const i = Math.min(o.rank_i ?? 0, RANKS.length - 1), step = o.rank_step ?? 1;
          o.rank = { i, step, name: RANKS[i].name, label: RANKS[i].name + " " + String(step).replace(/\d/g, (d: string) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) };
          delete o.rank_i; delete o.rank_step;
        }
        return json({ owners: r.results }, 200, { "cache-control": "public, max-age=60" });
      }
      const m = p.match(/^\/t\/(.+)\/agent\.txt$/) ?? p.match(/^\/api\/tasks\/(.+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        const row = await env.DB.prepare("SELECT payload FROM tasks WHERE id = ?").bind(id).first<{ payload: string }>() ?? await offRow(env, id);
        if (!row) return bad("Unknown task.", 404);
        const kept = await withUnitText(env, await withKnown(env, await hydrate(env, row.payload))), task = kept.section === "variant" ? variantView(kept) : kept, notes = await notesFor(env, id);
        return p.endsWith("agent.txt") ? text(brief(task, notes, env) + "\n\n" + JSON.stringify(task, null, 2)) : json({ task, notes });
      }
      return bad("Not found", 404);
    })(); } catch (e) {
      const msg = String((e as Error).message ?? e);
      // D1 refuses work for a moment when it is busy: say so plainly, and let the page try again.
      // A lost connection to it passes the same way; only a question is safe to ask again, since a write may have been kept.
      const passing = req.method === "GET" && /Network connection lost|caused object to be reset|reset because its code was updated|internal error|transient issue|exceeded timeout/i.test(msg);
      if (passing || /overloaded|Too many resources/i.test(msg)) return json({ error: "The database is busy for a moment. Try again shortly.", retry: true }, 503, { "retry-after": "5" });
      return bad("Server error: " + msg, 500);
    }
  },
};
