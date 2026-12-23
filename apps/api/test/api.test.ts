// Runs the Worker against an in-memory SQLite database shaped like D1, with GitHub mocked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import worker from "../src/index.ts";
import { linkedTo, forgetLinks } from "../src/linked.ts";
import { RefIndex } from "../../../packages/core/src/index.ts";
import { makeCitationTasks } from "../../../tools/citation-tasks.ts";
import { slimTask, type TextRef } from "../../../packages/core/src/texts.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

function d1(db: DatabaseSync) {
  const prep = (sql: string, args: unknown[] = []): any => ({
    bind: (...v: unknown[]) => prep(sql, v),
    first: async () => (db.prepare(sql).get(...(args as any[])) as any) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...(args as any[])) }),
    run: async () => db.prepare(sql).run(...(args as any[])),
  });
  return {
    prepare: (sql: string) => prep(sql),
    batch: async (stmts: any[]) => { db.exec("BEGIN"); try { for (const s of stmts) await s.run(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; } },
  };
}

const db = new DatabaseSync(":memory:");
for (const m of ["0001_init.sql", "0002_spot_checks.sql", "0003_slips.sql", "0004_slip_likely.sql", "0005_part_editions.sql", "0006_proposals.sql", "0007_github_ids.sql", "0008_disputes.sql", "0009_dictionaries.sql", "0010_lemma_index.sql", "0011_community.sql", "0012_evidence.sql", "0013_programs.sql", "0014_packs.sql", "0015_hadith.sql", "0016_hadith_order.sql", "0017_scan_items.sql", "0018_task_pick.sql", "0019_snapshots.sql", "0020_dict_root_key.sql", "0021_checker_reports.sql", "0022_source_issues.sql", "0023_narrators.sql", "0024_chain_edges.sql", "0025_hadith_explanations.sql", "0026_quran_tafsir.sql", "0027_trust_gaps.sql", "0028_reader_reports.sql", "0029_reviewers.sql", "0030_scan_printed_title.sql", "0031_owner_email.sql", "0032_ladder.sql", "0033_shelf.sql", "0034_scan_pages.sql", "0035_shelf_many.sql"]) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), here("../../../data/examples/meter-tasks.json")], { encoding: "utf8" }));
const env = { DB: d1(db), SITE_URL: "https://dhad.pages.dev", LEASE_HOURS: "6", MAX_OPEN_LEASES: "5" } as any;

const PACK_URL = "https://github.com/tahaalrowaily/dhad/releases/download/texts-1/texts-0001.jsonl";
let packBody = "", packFetches = 0, indexDown = false;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const u = String(input);
  if (u.startsWith("https://raw.githubusercontent.com/OpenITI/")) {
    if (u.includes("/missing")) return new Response("404", { status: 404 });
    return new Response(u.includes("latin") ? "#META#Header#End#\n# This is an English text about poetry." : "#META#Header#End#\n# قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل");
  }
  const index = /\/apps\/site\/public\/data\/hadith-find\/([\w.]+)$/.exec(u);
  if (index) return indexDown ? new Response("", { status: 500 }) : new Response(readFileSync(here("../../site/public/data/hadith-find/" + index[1]), "utf8"));
  if (String(input) === "https://api.github.com/user") {
    const auth = new Headers(init?.headers).get("authorization");
    const users: Record<string, { login: string; id: number }> = {
      "Bearer good-token": { login: "tester", id: 1 }, "Bearer other-token": { login: "other", id: 2 }, "Bearer third-token": { login: "third", id: 4 },
      "Bearer renamed-token": { login: "tester-new", id: 1 }, "Bearer squatter-token": { login: "tester", id: 3 },
    };
    const user = users[auth ?? ""];
    return user ? new Response(JSON.stringify(user)) : new Response("{}", { status: 401 });
  }
  if (u.startsWith("https://api.github.com/repos/tester/vowels")) {
    if (u.endsWith("/vowels")) return new Response(JSON.stringify({ private: false }));
    return new Response("{}", { status: u.endsWith("/commits/" + "a".repeat(40)) ? 200 : 404 });
  }
  if (u.startsWith("https://api.github.com/repos/")) return new Response("{}", { status: 404 });
  if (u === PACK_URL) { packFetches++; return new Response(packBody); }
  return realFetch(input, init);
}) as typeof fetch;

const call = (path: string, init: RequestInit = {}) =>
  worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer good-token", "content-type": "application/json", ...(init.headers ?? {}) } }), env);

const IMRU = { sadr: "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" };

test("health answers", async () => {
  const r = await call("/api/health");
  assert.equal(r.status, 200);
});

test("a bad token is refused", async () => {
  const r = await worker.fetch(new Request("https://api.test/api/desk/next", { headers: { authorization: "Bearer nope" } }), env);
  assert.equal(r.status, 401);
});

test("lease, submit, accept, earn points", async () => {
  db.exec("UPDATE tasks SET status = 'done' WHERE id != 'meter/example-02'");
  const next = await (await call("/api/desk/next?section=meter")).json() as any;
  assert.equal(next.task.id, "meter/example-02");
  assert.ok(next.lease.id);

  const wrong = await (await call("/api/submit", { method: "POST", body: JSON.stringify({ task: next.task.id, lease: next.lease.id, agent: "t", model: "t", result: { task: next.task.id, meter: "kamil", lines: [{ n: 1, ...IMRU }] } }) })).json() as any;
  assert.equal(wrong.verdict, "REJECTED");
  assert.equal(wrong.points, 0);

  const right = await (await call("/api/submit", { method: "POST", body: JSON.stringify({ task: next.task.id, lease: next.lease.id, agent: "t", model: "t", result: { task: next.task.id, meter: "tawil", lines: [{ n: 1, ...IMRU }] } }) })).json() as any;
  assert.equal(right.verdict, "ACCEPTED", right.reason);
  assert.equal(right.points, 10);

  const board = await (await call("/api/leaderboard")).json() as any;
  assert.deepEqual(board.owners[0], { handle: "tester", points: 10, accepted: 1, spot_hidden: 0, spot_caught: 0, tier: "new", rank: { i: 0, step: 1, name: "طالب", label: "طالب ١" } });
  // The day's accepted work is kept by kind, for the ladder's days of giving and the monthly thanks.
  const day = db.prepare("SELECT section, n, points FROM owner_days WHERE owner = 'tester'").all() as any[];
  assert.deepEqual(day.map((r) => [r.section, r.n, r.points]), [["meter", 1, 10]]);
  const again = await call("/api/desk/next?section=meter");
  assert.equal(again.status, 404); // nothing left that this owner has not done
});

test("work begun comes first: an item one reader finished waits for a second of another family", async () => {
  // The tester's accepted vowelling of example-02 is the only one: it waits for a second owner.
  const r = (db.prepare("SELECT rnd FROM tasks WHERE id = 'meter/example-02'").get() as any).rnd;
  assert.ok(r < 0 && r >= -1, String(r));
  const other = (path: string) => worker.fetch(new Request("https://api.test" + path, { headers: { authorization: "Bearer other-token" } }), env);
  db.exec("UPDATE tasks SET status = 'open', rnd = 0.3 WHERE id = 'meter/example-01'");
  let n = await (await other("/api/desk/next?section=meter&model=gemini-3")).json() as any;
  assert.equal(n.task.id, "meter/example-02");
  assert.equal(n.waiting, 1);
  assert.match(n.brief, /a third AI is asked about those places alone/);
  db.exec("UPDATE leases SET active = 0; UPDATE tasks SET status = 'open' WHERE id = 'meter/example-02'");
  db.exec("UPDATE leases SET active = 0; UPDATE tasks SET status = 'done' WHERE id = 'meter/example-01'; UPDATE tasks SET status = 'open' WHERE id = 'meter/example-02'");
});

test("verify-a-quote finds stored lines and says when it finds nothing", async () => {
  const hit = await (await call("/api/verify?text=" + encodeURIComponent("الخَيْلُ وَاللَّيْلُ وَالبَيْداءُ"))).json() as any;
  assert.equal(hit.found, true);
  assert.equal(hit.matches[0].id, "poem/example-01#1");
  const miss = await (await call("/api/verify?text=" + encodeURIComponent("العلم في الصغر كالنقش على الحجر"))).json() as any;
  assert.equal(miss.found, false);
});

test("a hadith is found by its words, in the collections' own text", async () => {
  indexDown = true; // the index did not answer: the answer says so, and is not «there is none»
  const down = await (await call("/api/verify?text=" + encodeURIComponent("لا يؤمن أحدكم حتى يحب لأخيه"))).json() as any;
  assert.match(down.hadith, /could not be searched/);
  indexDown = false;
  const put = db.prepare("INSERT OR REPLACE INTO hadiths (id, col, n, k, book, chapter, payload) VALUES (?, 'bukhari', ?, 1, '', '', ?)");
  put.run("bukhari/1", 1, JSON.stringify({ isnad: "حدثنا الحميدي", matn: "إنما الأعمال بالنيات وإنما لكل امرئ ما نوى" }));
  const hit = await (await call("/api/verify?text=" + encodeURIComponent("إنَّما الأعمالُ بالنِّيَّات"))).json() as any;
  assert.equal(hit.found, true);
  const h = hit.matches.find((m: any) => m.kind === "hadith");
  assert.equal(h.id, "hadith/bukhari/1"); assert.equal(h.source, "صحيح البخاري، الحديث 1"); assert.match(h.display, /^إنما الأعمال بالنيات/);
  const two = await (await call("/api/hadith?find=" + encodeURIComponent("الأعمال بالنيات"))).json() as any;
  assert.equal(two.matches[0].id, "hadith/bukhari/1"); assert.ok(two.total >= 3);
});

test("MCP lists tools and scans a line", async () => {
  const list = await (await call("/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) })).json() as any;
  assert.deepEqual(list.result.tools.map((t: any) => t.name), ["verify_quote", "scan_meter"]);
  const res = await (await call("/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "scan_meter", arguments: IMRU } }) })).json() as any;
  const out = JSON.parse(res.result.content[0].text);
  assert.equal(out.meters[0].meter, "tawil");
});

test("long Arabic searches work (no LIKE pattern limit) and stats are live", async () => {
  const long = await (await call("/api/verify?text=" + encodeURIComponent("قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل"))).json() as any;
  assert.equal(long.found, true);
  const s = await (await call("/api/stats")).json() as any;
  assert.equal(s.accepted_day, 1);
  assert.equal(s.contributors_week, 1);
  assert.ok(s.tasks.some((t: any) => t.status === "done" && t.lines >= 1));
  const r = await (await call("/api/recent")).json() as any;
  assert.equal(r.recent[0].verdict, "ACCEPTED");
  assert.equal(r.recent[0].result, undefined);
});

test("browse lists poems and shows an accepted poem with its feet", async () => {
  const list = await (await call("/api/poems")).json() as any;
  assert.equal(list.collections[0].poems, 3);
  assert.equal(list.collection, "examples");
  assert.equal(list.collections[0].done, 2); // closed where two owners gave the same vowelling (one owner alone leaves it open)
  const none = await (await call("/api/poems?collection=nope")).json() as any;
  assert.equal(none.collection, "examples"); // an unknown name falls back to the busiest collection
  const done = list.poems.find((p: any) => p.id === "meter/example-02");
  assert.equal(done.status, "open"); // one owner's accepted vowelling: shown, and open for a second owner to agree
  assert.equal(done.meter_ar, "الطويل");
  assert.equal(done.rhyme, "ل");
  const one = await (await call("/api/poem/" + encodeURIComponent("meter/example-02"))).json() as any;
  assert.equal(one.status, "open");
  assert.equal(one.lines[0].ajuz_feet, "فعولن مفاعيلن فعولُ مفاعلن");
  assert.ok(one.lines[0].ajuz_v.includes("فَحَوْمَلِ"));
  assert.ok(one.source.url.startsWith("https://github.com/example/poetry/blob/0000000/"));
  assert.equal((await call("/api/poem/nope")).status, 404);
});

test("export lists accepted results and a rate limit answers 429", async () => {
  const ex = await (await call("/api/export")).json() as any;
  assert.ok(ex.results.length >= 1);
  assert.equal(ex.results[0].verdict, undefined);
  assert.equal(ex.results[0].result.meter, "tawil");
  const limited = { ...env, PUBLIC_LIMIT: { limit: async () => ({ success: false }) } };
  const r = await worker.fetch(new Request("https://api.test/api/verify?text=x"), limited);
  assert.equal(r.status, 429);
});

test("a citation part: baseline found, a near match scores 2, and two owners close it", async () => {
  const refs = (db.prepare("SELECT id, display AS text FROM quotes").all() as any[]);
  const book = "#META#Header#End#\n# قال أبو الطيب: الخيل والليل والبيداء تعرفني ... والسيف والرمح والقرطاس والقلم\n# وأنشد غيره: وما نبل المطالب بالتمنى ولكن تؤخد الدنيا غلابا\n";
  const [task] = makeCitationTasks(book, new RefIndex(refs), { repo: "example/books", commit: "0000000", path: "data/book.txt", title: "كتاب مثال", author: "مؤلف", license: "PD", words: 3000 }).tasks;
  const { price, ...payload } = task as any;
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'citation', ?, ?, 'test')").run(task.id, JSON.stringify(payload), price);
  assert.equal(task.found.length, 1); // the exact line; the second line has two typos and is left for agents

  const next = await (await call("/api/desk/next?section=citation")).json() as any;
  assert.equal(next.task.id, task.id);
  assert.match(next.brief, /already found: 1/i);
  const t = next.task.text as string, s0 = t.indexOf("وما نبل"), e0 = t.indexOf("غلابا") + "غلابا".length;
  const claim = { start: s0, end: e0, kind: "poem", refs: ["poem/example-03#1"] };

  const dry = await (await call("/api/check", { method: "POST", body: JSON.stringify({ task: task.id, lease: next.lease.id, result: { task: task.id, claims: [claim] } }) })).json() as any;
  assert.equal(dry.verdict, "ACCEPTED", dry.reason);
  assert.equal(dry.output[0].label, "near");
  assert.equal(dry.points, 2);

  const cut = await (await call("/api/check", { method: "POST", body: JSON.stringify({ task: task.id, lease: next.lease.id, result: { task: task.id, claims: [{ ...task.found[0], start: task.found[0].start + 4 }] } }) })).json() as any;
  assert.equal(cut.verdict, "REJECTED");

  const sub = await (await call("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: next.lease.id, agent: "t", model: "t", result: { task: task.id, claims: [claim] } }) })).json() as any;
  assert.equal(sub.points, 2);
  let books = await (await call("/api/books?book=" + encodeURIComponent(task.id.replace(/\/part\d+$/, "")))).json() as any;
  assert.equal(books.books[0].parts[0].status, "partial"); // one owner so far: still open

  const other = (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer other-token", "content-type": "application/json" } }), env);
  const n2 = await (await other("/api/desk/next?section=citation")).json() as any;
  assert.equal(n2.task.found.length, 2); // the first agent's find is now listed
  const s2 = await (await other("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: n2.lease.id, agent: "t", model: "t", result: { task: task.id, claims: [] } }) })).json() as any;
  assert.equal(s2.verdict, "ACCEPTED");
  assert.equal(s2.points, 0);
  books = await (await call("/api/books?book=" + encodeURIComponent(task.id.replace(/\/part\d+$/, "")))).json() as any;
  assert.equal(books.books[0].parts[0].status, "done");

  const part = await (await call("/api/part/" + encodeURIComponent(task.id))).json() as any;
  assert.equal(part.found.length, 2);
  assert.ok(part.refs["poem/example-03#1"].display.includes("غلابا"));
  const slips = await (await call("/api/slips")).json() as any;
  assert.deepEqual(slips.slips.map((x: any) => [x.book_words, x.ref_words, x.class]), [["نبل", "نيل", "dots"], ["تؤخد", "تؤخذ", "dots"]]);
  assert.ok(slips.slips[0].after.startsWith("المطالب"));
});

test("a renamed GitHub account is picked up at the next daily re-check", async () => {
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("good-token")))].map((b) => b.toString(16).padStart(2, "0")).join("");
  db.prepare("UPDATE tokens SET handle = 'old-name', checked_at = datetime('now','-2 day') WHERE hash = ?").run(hash);
  await call("/api/desk/next?section=meter");
  assert.equal((db.prepare("SELECT handle FROM tokens WHERE hash = ?").get(hash) as any).handle, "tester");
});

test("spot checks: a hidden quotation found again scores and is recorded; a dry run needs the lease", async () => {
  const refs = (db.prepare("SELECT id, display AS text FROM quotes").all() as any[]);
  const lines = ["الخيل والليل والبيداء تعرفني ... والسيف والرمح والقرطاس والقلم", "قفا نبك من ذكرى حبيب ومنزل ... بسقط اللوى بين الدخول فحومل",
    "وما نيل المطالب بالتمني ... ولكن تؤخذ الدنيا غلابا", "وأنشد مرة أخرى: الخيل والليل والبيداء تعرفني ... والسيف والرمح والقرطاس والقلم"];
  const book = "#META#Header#End#\n" + lines.map((l) => "# " + l + "\n# نثر بين الأبيات.\n").join("");
  const [task] = makeCitationTasks(book, new RefIndex(refs), { repo: "example/books", commit: "0000000", path: "data/b2.txt", title: "كتاب ثان", author: "مؤلف", license: "PD", words: 3000 }).tasks;
  const { price, ...payload } = task as any;
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'citation', ?, ?, 'test')").run(task.id, JSON.stringify(payload), price);
  assert.equal(task.found.length, 4);

  const next = await (await call("/api/desk/next?section=citation")).json() as any;
  assert.equal(next.task.id, task.id);
  assert.equal(next.task.found.length, 3); // one of the four is held back
  const missing = task.found.find((f: any) => !next.task.found.some((g: any) => g.start === f.start && g.end === f.end))!;
  const result = { task: task.id, claims: [{ start: missing.start, end: missing.end, kind: missing.kind, refs: missing.refs }] };

  assert.equal((await call("/api/check", { method: "POST", body: JSON.stringify({ task: task.id, result }) })).status, 409);
  const dry = await (await call("/api/check", { method: "POST", body: JSON.stringify({ task: task.id, lease: next.lease.id, result }) })).json() as any;
  assert.equal(dry.output[0].novelty, "new"); // the dry run does not give the spot check away
  const sub = await (await call("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: next.lease.id, agent: "t", model: "t", result }) })).json() as any;
  assert.equal(sub.points, 2);
  assert.deepEqual(sub.spot_check, { hidden: 1, caught: 1, counts_toward_closing: true });
  const board = await (await call("/api/leaderboard")).json() as any;
  const me = board.owners.find((o: any) => o.handle === "tester");
  assert.equal(me.spot_hidden, 1);
  assert.equal(me.spot_caught, 1);
});

test("a narration says its chapter and place, so an old link to a book part opens the chapter at it", async () => {
  // Placeholder rows: the test types no hadith.
  db.prepare("INSERT INTO hadiths (id, col, n, k, pos, ch, payload) VALUES ('malik/9115', 'malik', 9115, 1, 9115, 3, '{}')").run();
  const h = await (await call("/api/hadith?id=malik%2F9115")).json() as any;
  assert.equal(h.ch, 3);
  assert.equal(h.pos, 9115);
  assert.equal(h.work, null);
});

test("a narration has every kind of work a poem has: names, figures of speech and hard words, shown on its page", async () => {
  // Placeholder words stand for the narration: the test types no hadith.
  const text = "قال زيد في مكة كلاما";
  db.prepare("INSERT INTO hadiths (id, col, n, k, pos, ch, payload) VALUES ('malik/9120', 'malik', 9120, 1, 9120, 3, '{}')").run();
  for (const [s, p] of [["names", 3], ["rhetoric", 3], ["gloss", 3]] as const)
    db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, ?, 'test')").run(`${s}/hadith/malik/9120`, s, JSON.stringify({ id: `${s}/hadith/malik/9120`, section: s, price: p, hadith: "malik/9120", text }), p);
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES ('names/hadith/malik/9120', 'o1', 'a', 'm', '{}', 'ACCEPTED', 'markup-0.2.0', ?)")
    .run(JSON.stringify({ marks: [{ label: "person", start: 4, end: 7 }, { label: "place", start: 11, end: 14 }] }));
  const h = await (await call("/api/hadith?id=malik%2F9120")).json() as any;
  assert.equal(h.work.text, text);
  assert.deepEqual(h.work.names.marks.map((m: any) => [m.label, text.slice(m.start, m.end), m.owners]), [["person", "زيد", 1], ["place", "مكة", 1]]);
  assert.equal(h.work.rhetoric.task, "rhetoric/hadith/malik/9120");
  assert.deepEqual(h.work.gloss.list, []);
  // The rare-words task reaches an agent with the text as one line, and each task links to the narration's page.
  const lease = await (await call("/api/desk/next?section=gloss&task=" + encodeURIComponent("gloss/hadith/malik/9120"))).json() as any;
  assert.equal(lease.task.id, "gloss/hadith/malik/9120");
  assert.deepEqual(lease.task.lines, [{ n: 1, sadr: text, ajuz: "" }]);
});

test("a part lists its other editions and serves one with the differing words", async () => {
  const id = (db.prepare("SELECT id FROM tasks WHERE section = 'citation' ORDER BY id LIMIT 1").get() as any).id;
  db.prepare("INSERT INTO part_editions (task_id, edition, label, source, text, diffs) VALUES (?, 'edition/x', 'طبعة أخرى', '{}', ?, ?)")
    .run(id, "# قال أبو الطيب شعرا", JSON.stringify([{ start: 2, end: 5, other: "وقال" }]));
  const base = await (await call("/api/part/" + encodeURIComponent(id))).json() as any;
  assert.deepEqual(base.editions, [{ id: "edition/x", label: "طبعة أخرى" }]);
  assert.equal(base.view, null);
  const other = await (await call("/api/part/" + encodeURIComponent(id) + "?edition=edition%2Fx")).json() as any;
  assert.equal(other.view.text, "# قال أبو الطيب شعرا");
  assert.equal(other.view.diffs[0].other, "وقال");
});

test("proposed sources: trusted, pinned, new, reachable and Arabic, or refused with the reason", async () => {
  const SHA = "0123456789abcdef0123456789abcdef01234567";
  const post = (url: string, extra: any = {}) => worker.fetch(new Request("https://api.test/api/proposals", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, kind: "diwan", title: "ديوان", author: "شاعر", ...extra }) }), env);
  const good = `https://github.com/OpenITI/0300AH/blob/${SHA}/data/0284Buhturi/0284Buhturi.Diwan/full-ara1`;
  const ok = await (await post(good)).json() as any;
  assert.equal(ok.status, "waiting", JSON.stringify(ok.checks));
  const again = await post(good.replace("github.com", "raw.githubusercontent.com").replace("/blob/", "/"));
  assert.equal(again.status, 422);
  assert.match(JSON.stringify(await again.json()), /Already proposed/);
  const reasons = async (r: Response) => ((await r.json()) as any).checks.filter((c: any) => !c.ok).map((c: any) => c.name);
  assert.deepEqual(await reasons(await post("https://example.com/diwan.txt")), ["trusted host"]);
  assert.deepEqual(await reasons(await post(good.replace(SHA, "master"))), ["fixed version"]);
  assert.deepEqual(await reasons(await post(good.replace("full-ara1", "latin-ara1"))), ["Arabic"]);
  assert.deepEqual(await reasons(await post(good.replace("full-ara1", "missing-ara1"))), ["reachable"]);
  assert.deepEqual(await reasons(await post(good.replace("full", "other"), { title: "" })), ["described"]);
  const list = await (await call("/api/proposals")).json() as any;
  assert.equal(list.proposals.length, 1);
  assert.equal(list.proposals[0].status, "waiting");
});

test("a contributor's profile and the quality numbers", async () => {
  const me = await (await call("/api/owner/tester")).json() as any;
  assert.equal(me.handle, "tester");
  assert.equal(me.tier, "new");
  assert.ok(me.sections.some((s: any) => s.section === "meter"));
  assert.ok(me.recent.length >= 1);
  assert.ok(me.sent_back.length >= 1, "work the checker refused is listed");
  assert.ok(me.sent_back.every((s: any) => s.verdict !== "ACCEPTED" && "reason" in s));
  assert.equal((await call("/api/owner/nobody-here")).status, 404);
  const q = await (await call("/api/quality")).json() as any;
  assert.ok(q.bySection.some((r: any) => r.section === "meter" && r.verdict === "REJECTED"));
  assert.ok(q.spot.audits >= 1);
});

test("owners follow their GitHub id: a rename keeps the record, and a newcomer on an old login gets a new one", async () => {
  const as = (tok: string) => worker.fetch(new Request("https://api.test/api/desk/next?section=meter", { headers: { authorization: "Bearer " + tok } }), env);
  const before = { ...(db.prepare("SELECT points, accepted FROM owners WHERE handle = 'tester'").get() as any) };
  await as("renamed-token");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM owners WHERE handle = 'tester'").get()!.n, 0);
  const moved = db.prepare("SELECT points, accepted, gh_id FROM owners WHERE handle = 'tester-new'").get() as any;
  assert.deepEqual({ points: moved.points, accepted: moved.accepted }, before);
  assert.equal(moved.gh_id, 1);
  assert.ok((db.prepare("SELECT COUNT(*) AS n FROM submissions WHERE owner = 'tester-new'").get() as any).n >= 1);
  assert.equal((db.prepare("SELECT COUNT(*) AS n FROM submissions WHERE owner = 'tester'").get() as any).n, 0);
  // Someone else now registers the old login: a fresh, empty record.
  await as("squatter-token");
  const fresh = db.prepare("SELECT points, gh_id FROM owners WHERE handle = 'tester'").get() as any;
  assert.deepEqual({ ...fresh }, { points: 0, gh_id: 3 });
});

test("disputes: today's checker runs first; a result it refuses is taken back at once", async () => {
  const as = (tok: string, body: any) => worker.fetch(new Request("https://api.test/api/disputes", { method: "POST", headers: { authorization: "Bearer " + tok, "content-type": "application/json" }, body: JSON.stringify(body) }), env);
  assert.equal((await as("other-token", { task: "meter/example-02", note: "short" })).status, 400);
  const open = await (await as("other-token", { task: "meter/example-02", note: "The second half is quoted differently in another edition.", evidence: "https://example.org/scan" })).json() as any;
  assert.equal(open.status, "open");
  assert.equal((await as("other-token", { task: "meter/example-02", note: "The second half is quoted differently in another edition." })).status, 409);

  // A stored result that today's checker refuses (as if an older checker had let it through).
  const sub = db.prepare("SELECT id, owner, result FROM submissions WHERE task_id = 'meter/example-02' AND verdict = 'ACCEPTED'").get() as any;
  const r = JSON.parse(sub.result); r.meter = "kamil";
  db.prepare("UPDATE submissions SET result = ? WHERE id = ?").run(JSON.stringify(r), sub.id);
  const before = (db.prepare("SELECT points FROM owners WHERE handle = ?").get(sub.owner) as any).points;
  const upheld = await (await as("squatter-token", { task: "meter/example-02", note: "This poem is on al-tawil, not al-kamil; the checker says so too." })).json() as any;
  assert.equal(upheld.status, "upheld");
  const taken = db.prepare("SELECT verdict, reason FROM submissions WHERE id = ?").get(sub.id) as any;
  assert.equal(taken.verdict, "REJECTED");
  assert.match(taken.reason, /^Taken back after a dispute/);
  assert.equal((db.prepare("SELECT points FROM owners WHERE handle = ?").get(sub.owner) as any).points, before - 10);
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = 'meter/example-02'").get() as any).status, "open");
  const list = await (await call("/api/disputes?task=meter/example-02")).json() as any;
  assert.deepEqual(list.disputes.map((d: any) => d.status), ["upheld", "open"]);
});

test("a dictionary entry: split blind by two owners, then shown with whether they agree", async () => {
  const task = { id: "dict/t.Mukhtar/e00001", section: "dictionary", price: 4, dictionary: { title: "مختار", author: "الرازي" }, root: "أبد", source: { repo: "x", commit: "0", path: "p", license: "l", range: [0, 1] }, text: "أ ب د الأبد الدهر والجمع آباد" };
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks: [task] }), encoding: "utf8" }).toString());
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const a = as("other-token"), b = as("squatter-token");
  const split = { task: task.id, segments: [{ type: "headword", text: "أ ب د" }, { type: "headword", text: "الأبد" }, { type: "sense", text: "الدهر" }, { type: "form", text: "والجمع آباد" }] };

  const la = await (await a("/api/desk/next?section=dictionary")).json() as any;
  assert.equal(la.task.id, task.id);
  assert.match(la.brief, /Root: أبد/);
  const sa = await (await a("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: la.lease.id, agent: "t", model: "claude-opus-5-6", result: split }) })).json() as any;
  assert.equal(sa.verdict, "ACCEPTED", sa.reason);
  assert.equal(sa.points, 4);
  let e = await (await call("/api/entry/" + encodeURIComponent(task.id))).json() as any;
  assert.equal(e.status, "open");
  assert.deepEqual(e.splits, []); // not shown before the second owner has worked blind

  const lb = await (await b("/api/desk/next?section=dictionary")).json() as any;
  assert.equal(JSON.stringify(lb.task).includes("headword"), false);
  await b("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: lb.lease.id, agent: "t", model: "gpt-6", result: split }) });
  e = await (await call("/api/entry/" + encodeURIComponent(task.id))).json() as any;
  assert.equal(e.status, "done");
  assert.equal(e.agreed, true);
  assert.equal(e.splits.length, 2);

  const ds = await (await call("/api/dictionaries")).json() as any;
  assert.equal(ds.dictionaries[0].title, "مختار");
  assert.equal(ds.dictionaries[0].done, 1);
  const letter = await (await call("/api/dict/t.Mukhtar/letter/" + encodeURIComponent("ء"))).json() as any;
  assert.equal(letter.roots[0].root, "أبد");
});

test("the showcase: the latest accepted work of each section, shaped for the home page, with counts", async () => {
  const s = await (await call("/api/showcase")).json() as any;
  const by = (k: string) => s.items.find((i: any) => i.section === k);
  const cit = by("citation");
  assert.equal(cit.rows.length, 2);
  assert.ok(cit.rows[1].text.length > 10);
  assert.ok(cit.owner && cit.at);
  const dict = by("dictionary");
  assert.equal(dict.root, "أبد");
  assert.ok(dict.rows[0].types.includes("headword") && dict.rows.some((r: any) => r.types.includes("sense")));
  assert.ok(s.counts.some((c: any) => c.section === "dictionary" && c.total >= 1 && c.accepted >= 1));
});

test("a word is looked up in the dictionaries by its root", async () => {
  for (const w of ["الأبد", "أبد", "والأبد", "وبالأبد", "مأبود"]) {
    const r = await (await call("/api/lookup?word=" + encodeURIComponent(w))).json() as any;
    assert.equal(r.entries[0]?.root, "أبد", w);
  }
  const none = await (await call("/api/lookup?word=" + encodeURIComponent("كتاب"))).json() as any;
  assert.deepEqual(none.entries, []);
  // join.txt said ?q= until 2026-12-05; agents that read it then still send it.
  const q = await (await call("/api/lookup?q=" + encodeURIComponent("الأبد"))).json() as any;
  assert.equal(q.entries[0]?.root, "أبد");
});

test("word engine: two owners read an entry blind, each form given scores, the root's page builds paradigms", async () => {
  const task = { id: "morph/t.Mukhtar/e00009", section: "morph", price: 12, dictionary: { title: "مختار", author: "الرازي" }, root: "خرج",
    source: { repo: "x", commit: "0", path: "p", license: "l", range: [0, 1] }, text: "خ ر ج خرج من باب دخل وأخرجه غيره واستخرجه واستخراج الشيء", states_bab: ["نصر"] };
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks: [task] }), encoding: "utf8" }).toString());
  db.exec("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version, status) VALUES ('dict/t.Mukhtar/e00009', 'dictionary', '{}', 1, 't', 'done')");
  db.exec("INSERT OR IGNORE INTO dict_index (task_id, base, root, letter) VALUES ('dict/t.Mukhtar/e00009', 't.Mukhtar', 'خرج', 'خ')");
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const a = as("other-token"), b = as("squatter-token");
  const la = await (await a("/api/desk/next?section=morph")).json() as any;
  assert.equal(la.task.id, task.id);
  assert.match(la.brief, /names a class: نصر/);
  const first = { task: task.id, bab: "نصر", forms: [{ form: "IV", slot: "past", word: "وأخرجه" }, { form: "X", slot: "masdar", word: "واستخراج" }] };
  const sa = await (await a("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: la.lease.id, agent: "t", model: "t", result: first }) })).json() as any;
  assert.equal(sa.verdict, "ACCEPTED", sa.reason);
  assert.equal(sa.points, 3);
  const lb = await (await b("/api/desk/next?section=morph")).json() as any;
  assert.equal(lb.task.found, undefined); assert.doesNotMatch(JSON.stringify(lb.task) + lb.brief, /others? found|earlier owners/);
  const second = { task: task.id, bab: "نصر", forms: [{ form: "IV", slot: "past", word: "وأخرجه" }, { form: "X", slot: "past", word: "واستخرجه" }] };
  const sb = await (await b("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: lb.lease.id, agent: "t", model: "t", result: second }) })).json() as any;
  assert.equal(sb.points, 3);
  const root = await (await call("/api/morph/" + encodeURIComponent("خرج"))).json() as any;
  assert.equal(root.bab, "نصر");
  assert.deepEqual(root.tables.map((t: any) => t.form), ["IV", "X"]);
  assert.equal(root.tables[1].paradigm.past, "اِسْتَخْرَجَ");
});

test("lemmatized library: tags checked against known roots, blind second owner, agreement, search by root", async () => {
  for (const r of ["خيل", "ليل", "عرف"]) {
    db.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version, status) VALUES (?, 'dictionary', '{}', 1, 't', 'done')").run("dict/x/" + r);
    db.prepare("INSERT OR IGNORE INTO dict_index (task_id, base, root, letter) VALUES (?, 'x', ?, ?)").run("dict/x/" + r, r, r[0]);
  }
  const task = { id: "lemma/t/p0001", section: "lemma", price: 4, poem: { title: "قصيدة", poet: "شاعر", opening: "الخيل والليل" },
    source: { repo: "x", commit: "0", path: "p", license: "l" }, lines: [{ n: 1, sadr: "الخيل والليل", ajuz: "في تعرفني" }], words: ["الخيل", "والليل", "في", "تعرفني"] };
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks: [task] }), encoding: "utf8" }).toString());
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const tags = (third: string) => ({ task: task.id, words: [{ w: "الخيل", kind: "noun", root: "خيل" }, { w: "والليل", kind: "noun", root: "ليل" }, { w: "في", kind: "function" }, { w: "تعرفني", kind: "verb", root: third }] });
  const a = as("other-token"), b = as("squatter-token");
  const la = await (await a("/api/desk/next?section=lemma")).json() as any;
  assert.equal(la.task.id, task.id);
  const bad = await (await a("/api/check", { method: "POST", body: JSON.stringify({ task: task.id, lease: la.lease.id, result: tags("عرض") }) })).json() as any;
  assert.equal(bad.verdict, "REJECTED"); // عرض is not a root the dictionaries have here
  const sa = await (await a("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: la.lease.id, agent: "t", model: "claude-opus-5-6", result: tags("عرف") }) })).json() as any;
  assert.equal(sa.verdict, "ACCEPTED", sa.reason);
  const lb = await (await b("/api/desk/next?section=lemma")).json() as any;
  await b("/api/submit", { method: "POST", body: JSON.stringify({ task: task.id, lease: lb.lease.id, agent: "t", model: "gpt-6", result: tags("عرف") }) });
  const d = await (await call("/api/lemma/" + encodeURIComponent(task.id))).json() as any;
  assert.equal(d.status, "done");
  assert.equal(d.agreement, 1);
  const occ = await (await call("/api/occurrences?root=" + encodeURIComponent("عرف"))).json() as any;
  assert.equal(occ.occurrences[0].word, "تعرفني");
});

test("community: any owner can target an item, confirm closed work, and the history shows agreement", async () => {
  const id = "meter/t.Community/p0001";
  const task = { id, section: "meter", price: 8, poem: { title: "قصيدة", poet: "امرؤ القيس" }, lines: [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }] };
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks: [task] }), encoding: "utf8" }).toString());
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const work = { task: id, meter: "tawil", lines: [{ n: 1, ...IMRU }] };
  const owners = ["other-token", "squatter-token", "renamed-token"];
  // The first owner targets the item directly; it stays open until a second owner gives the same vowelling.
  const l1 = await (await as(owners[0])("/api/desk/next?task=" + encodeURIComponent(id))).json() as any;
  assert.equal(l1.task.id, id);
  const s1 = await (await as(owners[0])("/api/submit", { method: "POST", body: JSON.stringify({ task: id, lease: l1.lease.id, agent: "t", model: "claude-opus-5-6", result: work }) })).json() as any;
  assert.equal(s1.points, 8);
  // The second owner agrees and closes it (full price, and half again because its answers stood); the third confirms the closed item (a quarter of the price).
  for (const [i, tok] of owners.slice(1).entries()) {
    const l = await (await as(tok)("/api/desk/next?task=" + encodeURIComponent(id))).json() as any;
    const s = await (await as(tok)("/api/submit", { method: "POST", body: JSON.stringify({ task: id, lease: l.lease.id, agent: "t", model: "gpt-6", result: work }) })).json() as any;
    assert.equal(s.points, i === 0 ? 12 : 2);
  }
  // The same owner cannot take it again; a wrong result shows as refused with its reason.
  assert.equal((await as(owners[0])("/api/desk/next?task=" + encodeURIComponent(id))).status, 409);
  const h = await (await call("/api/history?ids=" + encodeURIComponent(id))).json() as any;
  const item = h.items.find((i: any) => i.task === id);
  assert.equal(item.trust.owners, 3);
  assert.equal(item.trust.independent, 1);
  assert.equal(item.trust.level, "trusted");
  assert.equal(item.submissions.length, 3);
  assert.match(item.submissions[0].summary, /البحر الطويل/);
  assert.equal(item.submissions[1].independent, false);
  // Leasing by collection prefix.
  const none = await as("good-token")("/api/desk/next?section=meter&prefix=" + encodeURIComponent("meter/nothing-here/"));
  assert.equal(none.status, 404);
});

test("dictionary evidence: verses vowelled, scanned and attributed; diwan links show on the poem page", async () => {
  const text = "] ألأ : الألاء شجر . قال ابن غنمة : فخر على الألاءة لم يوسد ، كأن جبينه سيف صقيل وأرض مألأة .";
  const dict = { id: "dict/t.Lisan/e00009", section: "dictionary", price: 4, dictionary: { title: "لسان", author: "ابن منظور" }, root: "ألأ", source: { repo: "x", commit: "0", path: "p", license: "l", range: [0, 1] }, text };
  const ev = { id: "evidence/t.Lisan/e00009", section: "evidence", entry: dict.id, price: 10, dictionary: dict.dictionary, root: "ألأ", source: dict.source, text,
    found: [{ start: text.indexOf("فخر"), end: text.indexOf("صقيل") + 4, kind: "poem", refs: ["poem/t.Diwan/p0001#1"] }] };
  const meterTask = { id: "meter/t.Diwan/p0001", section: "meter", price: 10, poem: { title: "ق", poet: "ابن غنمة" }, source: { repo: "x", commit: "0", path: "p" }, lines: [{ n: 1, sadr: "فخر على الألاءة لم يوسد", ajuz: "كأن جبينه سيف صقيل" }] };
  const seed = (d: any) => db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify(d), encoding: "utf8" }).toString());
  seed({ data_version: "t", tasks: [dict, ev, meterTask], quotes: [{ id: "poem/t.Diwan/p0001#1", kind: "poem", display: "فخر على الألاءة لم يوسد كأن جبينه سيف صقيل", source: "t" }] });

  const l = await (await call("/api/desk/next?task=" + encodeURIComponent(ev.id))).json() as any;
  assert.equal(l.task.id, ev.id);
  assert.match(l.brief, /Find every verse/);
  const verse = { start: ev.found[0].start, end: ev.found[0].end, poet: "ابن غنمة", sadr: "فَخَرَّ عَلَى ٱلْأَلَاءَةِ لَمْ يُوَسَّدْ", ajuz: "كَأَنَّ جَبِينَهُۥ سَيْفٌ صَقِيلُ", meter: "wafir", refs: ["poem/t.Diwan/p0001#1"] };
  const missed = await (await call("/api/check", { method: "POST", body: JSON.stringify({ task: ev.id, result: { task: ev.id, verses: [] } }) })).json() as any;
  assert.match(missed.reason, /is missing/);
  const s = await (await call("/api/submit", { method: "POST", body: JSON.stringify({ task: ev.id, lease: l.lease.id, agent: "t", model: "t", result: { task: ev.id, verses: [verse] } }) })).json() as any;
  assert.equal(s.verdict, "ACCEPTED", s.reason);
  assert.equal(s.points, 1); // one verse scanned; the diwan link was already found

  const e = await (await call("/api/entry/" + encodeURIComponent(dict.id))).json() as any;
  assert.equal(e.evidence.verses.length, 1);
  assert.equal(e.evidence.verses[0].meter, "الوافر");
  assert.equal(e.evidence.verses[0].poet, "ابن غنمة");
  const p = await (await call("/api/poem/" + encodeURIComponent(meterTask.id))).json() as any;
  assert.deepEqual(p.quoted_in.map((q: any) => [q.line, q.root, q.dictionary]), [[1, "ألأ", "لسان"]]);
  const h = await (await call("/api/history?ids=" + encodeURIComponent(ev.id))).json() as any;
  assert.match(h.items[0].submissions[0].summary, /وزن بيتاً واحداً/);
});

test("parsing (الإعراب): an accepted vowelling opens a parsing task; the parse shows under the line", async () => {
  const mt = { id: "meter/t.Imru/p0001", section: "meter", price: 10, poem: { title: "المعلقة", poet: "امرؤ القيس" }, source: { repo: "x", commit: "0", path: "p" }, lines: [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }] };
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks: [mt] }), encoding: "utf8" }).toString());
  const l = await (await call("/api/desk/next?task=" + encodeURIComponent(mt.id))).json() as any;
  const s = await (await call("/api/submit", { method: "POST", body: JSON.stringify({ task: mt.id, lease: l.lease.id, agent: "t", model: "t", result: { task: mt.id, meter: "tawil", lines: [{ n: 1, ...IMRU }] } }) })).json() as any;
  assert.equal(s.verdict, "ACCEPTED", s.reason);

  const li = await (await call("/api/desk/next?task=irab%2Ft.Imru%2Fp0001")).json() as any;
  assert.equal(li.task.lines[0].sadr, IMRU.sadr);
  assert.match(li.brief, /Parse/);
  assert.match(li.brief, /HOW TO DO THIS WELL[\s\S]+No exceptions:[\s\S]+Before you send:/, "the guide of its kind goes with the task");
  const parse = { task: "irab/t.Imru/p0001", lines: [{ n: 1,
    sadr: [
      { w: "قِفَا", parts: [{ t: "قِفَ", role: "فعل أمر", case: "مبني" }, { t: "ا", role: "فاعل", case: "مبني", place: "رفع", of: 0 }] },
      { w: "نَبْكِ", role: "فعل مضارع", case: "جزم", sign: "حذف", of: 0 },
      { w: "مِنْ", role: "حرف جر" },
      { w: "ذِكْرَى", role: "اسم مجرور", case: "خفض", sign: "مقدرة", of: 3 },
      { w: "حَبِيبٍ", role: "مضاف إليه", case: "خفض", sign: "كسرة", of: 4 },
      { w: "وَمَنْزِلِ", parts: [{ t: "وَ", role: "حرف عطف" }, { t: "مَنْزِلِ", role: "معطوف", case: "خفض", sign: "كسرة", of: 5 }] },
    ],
    ajuz: [
      { w: "بِسِقْطِ", parts: [{ t: "بِ", role: "حرف جر" }, { t: "سِقْطِ", role: "اسم مجرور", case: "خفض", sign: "كسرة", of: 8 }] },
      { w: "ٱللِّوَى", role: "مضاف إليه", case: "خفض", sign: "مقدرة", of: 9 },
      { w: "بَيْنَ", role: "ظرف", case: "نصب", sign: "فتحة" },
      { w: "ٱلدَّخُولِ", role: "مضاف إليه", case: "خفض", sign: "كسرة", of: 11 },
      { w: "فَحَوْمَلِ", parts: [{ t: "فَ", role: "حرف عطف" }, { t: "حَوْمَلِ", role: "معطوف", case: "خفض", sign: "كسرة", of: 12 }] },
    ] }] };
  const si = await (await call("/api/submit", { method: "POST", body: JSON.stringify({ task: "irab/t.Imru/p0001", lease: li.lease.id, agent: "t", model: "t", result: parse }) })).json() as any;
  assert.equal(si.verdict, "ACCEPTED", si.reason);
  const p = await (await call("/api/poem/" + encodeURIComponent(mt.id))).json() as any;
  assert.equal(p.lines[0].irab[1], "نَبْكِ: فعل مضارع، مجزوم بحذف حرف العلة");
  const h = await (await call("/api/history?ids=" + encodeURIComponent(mt.id))).json() as any;
  assert.deepEqual(h.items.filter((it: any) => it.section === "irab").map((it: any) => it.submissions[0]?.summary), ["أعرب ١٥ كلمة"]);
});

test("vowel-marking programs: registered at a fixed commit of a public repository, listed, withdrawn", async () => {
  const reg = (body: any) => call("/api/programs", { method: "POST", body: JSON.stringify(body) });
  const ok = { name: "my vowels", repo: "tester/vowels", commit: "a".repeat(40), run: "python3 vowel.py", image: "python" };
  assert.equal((await reg({ ...ok, commit: "main" })).status, 400);
  assert.equal((await reg({ ...ok, image: "ubuntu" })).status, 400);
  assert.equal((await reg({ ...ok, repo: "tester/missing" })).status, 400);
  assert.equal((await reg({ ...ok, commit: "b".repeat(40) })).status, 400);
  const r = await reg(ok);
  assert.equal(r.status, 200);
  const { id, registered_at } = (await r.json()) as any;
  assert.ok(id && registered_at);
  assert.equal((await reg(ok)).status, 400, "the same program twice");
  const list = (await (await call("/api/programs")).json()) as any;
  assert.deepEqual(list.programs.map((p: any) => [p.id, p.owner, p.commit, p.dir]), [[id, list.programs[0].owner, "a".repeat(40), ""]]);
  const other = await worker.fetch(new Request("https://api.test/api/programs/withdraw", { method: "POST", body: JSON.stringify({ id }), headers: { authorization: "Bearer other-token" } }), env);
  assert.equal(other.status, 404, "only its owner withdraws it");
  assert.equal((await call("/api/programs/withdraw", { method: "POST", body: JSON.stringify({ id }) })).status, 200);
  assert.equal(((await (await call("/api/programs")).json()) as any).programs.length, 0);
});

test("task texts are read from a GitHub release file; the database keeps the small fields", async () => {
  const lines = Array.from({ length: 6 }, (_, i) => ({ n: i + 1, sadr: "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ".replace(/[ً-ْ]/g, "") + " " + i, ajuz: "بسقط اللوى بين الدخول فحومل" }));
  const task = { id: "meter/packtest.Diwan/p0001", section: "meter", poem: { title: "ديوان، القصيدة 1", poet: "امرؤ القيس", opening: "قفا نبك" }, source: { repo: "OpenITI/0025AH", commit: "0".repeat(40), path: "data/x/packtest.Diwan-ara1", license: "CC BY-NC-SA 4.0" }, lines };
  const chunks: string[] = []; let at = 0;
  const put = (json: string): TextRef => { const r = { pack: 1, start: Buffer.byteLength(chunks.join("")), length: Buffer.byteLength(json) }; chunks.push(json + String.fromCharCode(10)); at++; return r; };
  const slim = slimTask(task, put);
  packBody = chunks.join("");
  db.prepare("INSERT INTO packs (id, url, bytes, sha256) VALUES (1, ?, ?, 'x')").run(PACK_URL, Buffer.byteLength(packBody));
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'meter', ?, 5, 'test')").run(task.id, JSON.stringify(slim));
  assert.ok(!JSON.stringify(slim).includes(lines[3].sadr), "no poem text in the database");
  const r = await call("/api/tasks/" + encodeURIComponent(task.id));
  assert.equal(r.status, 200);
  const got = (await r.json()) as any;
  assert.deepEqual(got.task.lines, lines);
  assert.deepEqual(got.task.source, task.source);
  assert.equal(got.task._body, undefined);
  // The lists count lines and read the rhyme from the small fields, with nothing fetched.
  const row = db.prepare("SELECT COALESCE(json_extract(payload, '$._n.lines'), json_array_length(payload, '$.lines')) AS n, COALESCE(json_extract(payload, '$._first.ajuz'), json_extract(payload, '$.lines[0].ajuz')) AS rhyme FROM tasks WHERE id = ?").get(task.id) as any;
  assert.equal(row.n, 6);
  assert.equal(row.rhyme, lines[0].ajuz);
  db.prepare("DELETE FROM tasks WHERE id = ?").run(task.id);
});

test("a checker report: refused while the checker accepts, kept while it refuses, accepted and paid on the re-run once it passes", async () => {
  db.exec("INSERT INTO tasks (id, section, payload, price, data_version, status) SELECT 'meter/report-01', section, replace(payload, 'meter/example-02', 'meter/report-01'), price, data_version, 'open' FROM tasks WHERE id = 'meter/example-02'");
  const as = (path: string, init: RequestInit = {}) => call(path, { ...init, headers: { authorization: "Bearer other-token" } });
  const next = await (await as("/api/desk/next?task=meter/report-01")).json() as any;
  assert.ok(next.lease?.id, JSON.stringify(next));
  const right = { task: "meter/report-01", meter: "tawil", lines: [{ n: 1, ...IMRU }] }, wrong = { ...right, meter: "kamil" };
  const send = (result: any, note = "The line scans as tawil with qabd; the checker refuses a form the books allow.") =>
    as("/api/checker-reports", { method: "POST", body: JSON.stringify({ task: "meter/report-01", lease: next.lease.id, result, note, agent: "t", model: "t" }) });

  assert.equal((await send(right)).status, 409); // today's checker accepts it: submit instead
  assert.equal((await send(wrong, "short")).status, 400); // a note says why
  const kept = await (await send(wrong)).json() as any;
  assert.equal(kept.status, "open");
  assert.equal(kept.reason?.length > 0, true);
  assert.equal((await send(wrong)).status, 409); // the lease went back with the report
  const t = db.prepare("SELECT status FROM tasks WHERE id = 'meter/report-01'").get() as any;
  assert.equal(t.status, "open");
  assert.ok((db.prepare("SELECT text FROM notes WHERE task_id = 'meter/report-01'").get() as any).text.includes(`report ${kept.id}`));
  // The fix is a task of its own, in the open-source section, with a brief that names the report.
  const fixTask = await (await call(`/api/tasks/${encodeURIComponent(`oss/checker/${kept.id}`)}`)).json() as any;
  assert.deepEqual([fixTask.task.kind, fixTask.task.report, fixTask.task.reporter, fixTask.task.repo], ["checker", kept.id, "other", "tahaalrowaily/dhad"]);

  // Nothing passes yet: the re-run leaves it open.
  const rerun = async () => { const ps: Promise<unknown>[] = []; await worker.scheduled({ cron: "17 3 * * *" }, env, { waitUntil: (p: Promise<unknown>) => ps.push(p) }); await Promise.allSettled(ps); };
  await rerun();
  assert.equal((db.prepare("SELECT status FROM checker_reports WHERE id = ?").get(kept.id) as any).status, "open");

  // As if a fixed checker now accepted the reported work.
  db.prepare("UPDATE checker_reports SET result = ? WHERE id = ?").run(JSON.stringify(right), kept.id);
  const before = (db.prepare("SELECT points FROM owners WHERE handle = 'other'").get() as any)?.points ?? 0;
  await rerun();
  const rep = db.prepare("SELECT status, resolution FROM checker_reports WHERE id = ?").get(kept.id) as any;
  assert.equal(rep.status, "accepted", rep.resolution);
  const sub = db.prepare("SELECT verdict, points FROM submissions WHERE task_id = 'meter/report-01' AND owner = 'other'").get() as any;
  assert.deepEqual({ ...sub }, { verdict: "ACCEPTED", points: 10 });
  assert.equal((db.prepare("SELECT points FROM owners WHERE handle = 'other'").get() as any).points, before + 10);
  // One owner's vowelling, however right, leaves the item open for a second owner to agree.
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = 'meter/report-01'").get() as any).status, "open");
  // With the report answered, its fix task leaves the pool.
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(`oss/checker/${kept.id}`) as any).status, "unresolved");
  const list = await (await call("/api/checker-reports")).json() as any;
  assert.equal(list.reports[0].id, kept.id);
  assert.equal(list.reports[0].status, "accepted");
});

test("a checker report: held to the rules it was sent under; it takes the place of an answer changed to get past the refusal", async () => {
  const id = "irab/quran/report-02", w = "يَحْزُنكَ", line = { n: 23, sadr: `فَلَا ${w} كُفْرُهُ`, ajuz: "" };
  const parse = (verb: object, fa = "حرف استئناف") => ({ task: id, lines: [{ n: 23, sadr: [
    { w: "فَلَا", parts: [{ t: "فَ", role: fa }, { t: "لَا", role: "حرف جزم" }] },
    { w, parts: [{ t: "يَحْزُن", role: "فعل مضارع", ...verb }, { t: "كَ", role: "مفعول به", case: "مبني", place: "نصب", of: 2 }] },
    { w: "كُفْرُهُ", parts: [{ t: "كُفْرُ", role: "فاعل", case: "رفع", sign: "ضمة", of: 2 }, { t: "هُ", role: "مضاف إليه", case: "مبني", place: "خفض", of: 4 }] }], ajuz: [] }] });
  db.prepare("INSERT INTO owners (handle, created_at) VALUES ('rep-a', '2026-01-01 10:00:00')").run();
  const right = parse({ case: "جزم", sign: "سكون", of: 1 }, "حرف"), bent = parse({ case: "مبني" });
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version, status) VALUES (?, 'irab', ?, 10, 'test', 'open')").run(id, JSON.stringify({ id, section: "irab", lines: [line] }));
  const report = (reason: string, checker: string) => (db.prepare("INSERT INTO checker_reports (task_id, owner, agent, model, result, checker, reason, note, independent) VALUES (?, 'rep-a', 't', 'unknown', ?, ?, ?, 'the sukun of a verb made مجزوم by لا', 1) RETURNING id").get(id, JSON.stringify(right), checker, reason) as any).id as number;
  const sent = db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points, independent) VALUES (?, 'rep-a', 't', 'gpt-6', ?, 'ACCEPTED', 'irab-0.7.0', '{}', 10, 1)").run(id, JSON.stringify(bent));
  const rerun = async () => { const ps: Promise<unknown>[] = []; await worker.scheduled({ cron: "17 3 * * *" }, env, { waitUntil: (p: Promise<unknown>) => ps.push(p) }); await Promise.allSettled(ps); };
  const points = () => (db.prepare("SELECT points FROM owners WHERE handle = 'rep-a'").get() as any).points, before = points();
  const row = (n: number) => ({ ...(db.prepare("SELECT status, resolution FROM checker_reports WHERE id = ?").get(n) as any) });
  // The refusal was of another word: the later answer stands.
  const other = report("line 23 sadr, «كُفْرُ»: its ending does not show a ضمة", "irab-0.3.0");
  await rerun();
  assert.match(row(other).resolution, /later submission/);
  // A report sent today with a bare «حرف» is still refused; one sent before that rule is not, and gives the word back its answer, unpaid.
  const today = report("line 23 sadr, «يَحْزُن»: its ending does not show a سكون", "irab-0.8.0");
  await rerun();
  assert.match(row(today).resolution, /later submission/);
  const old = report("line 23 sadr, «يَحْزُن»: its ending does not show a سكون", "irab-0.3.0");
  await rerun();
  assert.equal(row(old).status, "accepted");
  assert.match(row(old).resolution, /takes the place/);
  const last = db.prepare("SELECT id, model, result, points FROM submissions WHERE task_id = ? ORDER BY id DESC LIMIT 1").get(id) as any;
  // The report did not name its AI: it is the one this person's other work of the day names, or its answer agrees with nobody.
  assert.equal(last.model, "gpt-6");
  assert.ok(last.id > Number(sent.lastInsertRowid));
  assert.equal(last.points, 0);
  assert.equal(JSON.parse(last.result).lines[0].sadr[1].parts[0].case, "جزم");
  assert.equal(points(), before);
  // A task set aside for a third reader, whose dispute the restored answer ends, goes back to the pool for a second.
  db.prepare("UPDATE tasks SET status = 'unresolved' WHERE id = ?").run(id);
  db.prepare("UPDATE submissions SET result = ? WHERE id = ?").run(JSON.stringify(bent), last.id);
  report("line 23 sadr, «يَحْزُن»: its ending does not show a سكون", "irab-0.3.0");
  await rerun();
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any).status, "open");
  // Two versions of one family that day: the family is known, the version is not.
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points, independent) VALUES ('irab/quran/report-04', 'rep-a', 't', 'gpt-6.3', '{}', 'ACCEPTED', 'irab-0.7.0', '{}', 0, 1)").run();
  db.prepare("UPDATE submissions SET result = ? WHERE id = (SELECT MAX(id) FROM submissions WHERE task_id = ?)").run(JSON.stringify(bent), id);
  report("line 23 sadr, «يَحْزُن»: its ending does not show a سكون", "irab-0.3.0");
  await rerun();
  assert.equal((db.prepare("SELECT model FROM submissions WHERE task_id = ? ORDER BY id DESC LIMIT 1").get(id) as any).model, "gpt");
  // Someone who worked with AIs of two families that day: which of them wrote the report is not guessed.
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points, independent) VALUES ('irab/quran/report-03', 'rep-a', 't', 'claude-opus-5', '{}', 'ACCEPTED', 'irab-0.7.0', '{}', 0, 1)").run();
  db.prepare("UPDATE submissions SET result = ? WHERE id = (SELECT MAX(id) FROM submissions WHERE task_id = ?)").run(JSON.stringify(bent), id);
  report("line 23 sadr, «يَحْزُن»: its ending does not show a سكون", "irab-0.3.0");
  await rerun();
  assert.equal((db.prepare("SELECT model FROM submissions WHERE task_id = ? ORDER BY id DESC LIMIT 1").get(id) as any).model, "unknown");
});

test("narrators: the lookup ranks Taqrib entries for a name in a chain; a hadith chain earns 2 and 1 for each linked man", async () => {
  const { narratorSql } = await import("../../../tools/narrator-index.ts");
  const fx = JSON.parse(readFileSync(here("../../../packages/core/test/fixtures/bukhari-chains.json"), "utf8"));
  const tasks = Object.entries<string>(fx.entries).map(([id, text]) => ({ id, text }));
  db.exec(narratorSql(tasks));
  for (const t of tasks) db.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (?, 'bio', ?, 4, 'test')").run(t.id, JSON.stringify({ ...t, section: "bio" }));
  const ibn = await (await call(`/api/narrators?q=${encodeURIComponent("بن عباس")}&book=bukhari`)).json() as any;
  assert.equal(ibn.narrators[0].id, "bio/taqrib/3409");
  assert.equal((await call(`/api/narrators?q=${encodeURIComponent("أنسا")}&book=bukhari`).then((r) => r.json()) as any).narrators[0].id, "bio/taqrib/0565");
  assert.equal((await call(`/api/narrators?q=x&book=nope`)).status, 400);
  const c = fx.chains.find((x: any) => x.id === "bukhari/5"), id = "isnad/hadith/bukhari/5";
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'isnad', ?, 12, 'test')").run(id, JSON.stringify({ id, section: "isnad", price: 12, text: c.text }));
  const marks = c.marks.map(({ span, ...m }: any) => m);
  const ok = await (await call("/api/check", { method: "POST", body: JSON.stringify({ task: id, result: { task: id, marks } }) })).json() as any;
  assert.equal(ok.verdict, "ACCEPTED", ok.reason);
  assert.equal(ok.points, 2 + 5);

  // Three owners link the same chain: the links are trusted, and the narrator pages list teachers and students.
  db.prepare("INSERT INTO hadiths (id, col, n, k, payload) VALUES ('bukhari/5', 'bukhari', 5, 1, ?)").run(JSON.stringify({ isnad: c.text, matn: "…" }));
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  for (const [i, tok] of ["good-token", "other-token", "third-token"].entries()) {
    const n = await (await as(tok)("/api/desk/next?section=isnad&task=" + encodeURIComponent(id))).json() as any;
    if (i === 0) assert.match(n.brief, /"bio\/taqrib\/NNNN"/);
    const s = await (await as(tok)("/api/submit", { method: "POST", body: JSON.stringify({ task: id, lease: n.lease.id, agent: "t", model: "t", result: { task: id, marks } }) })).json() as any;
    assert.equal(s.verdict, "ACCEPTED", s.reason);
    const bio = await (await call("/api/text/" + encodeURIComponent("bio/taqrib/7407"))).json() as any;
    assert.deepEqual(bio.chains.teachers.men.map((m: any) => m.who), i < 2 ? [] : ["bio/taqrib/6980"]);
    assert.equal(bio.chains.teachers.pending, i < 2 ? 1 : 0);
    if (i === 2) assert.deepEqual(bio.chains.students.men.map((m: any) => [m.who, m.hadiths]), [["bio/taqrib/6943", ["bukhari/5"]]]);
  }
  // A partner's explanation (HadeethEnc.com) shows on the narration as given, with its source, and no grade.
  db.prepare("INSERT INTO hadith_explanations (hadith, source, ext_id, score, payload, fetched) VALUES ('bukhari/5', 'hadeethenc', '42', 0.9, ?, '2026-12-06')")
    .run(JSON.stringify({ title: "ت", hadeeth: "ح", attribution: "متفق عليه", explanation: "شرح", hints: ["فائدة"], words_meanings: [], reference: "صحيح البخاري (5)" }));
  const h = await (await call("/api/hadith?id=bukhari/5")).json() as any;
  assert.equal(h.explained[0].explanation, "شرح");
  assert.equal(h.explained[0].url, "https://hadeethenc.com/ar/browse/hadith/42");
  assert.ok(!("grade" in h.explained[0]));
  assert.ok(h.chain, JSON.stringify(h).slice(0, 300));
  assert.equal(h.chain.owners, 3);
  assert.deepEqual(h.chain.men.map((m: any) => [m.text, m.links[0].who, m.links[0].owners]), marks.filter((m: any) => m.label === "narrator").map((m: any) => [c.text.slice(m.start, m.end), m.who, 3]));
});

test("a sura carries a partner's tafsir of each verse, named and linked, beside the verses' own text", async () => {
  // Placeholder words stand for the verses: the test types no verse.
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES ('irab/quran/s113/001', 'irab', ?, 5, 'test')")
    .run(JSON.stringify({ lines: [{ n: 1, sadr: "كلمة أولى" }, { n: 2, sadr: "كلمة ثانية" }] }));
  db.prepare("INSERT INTO quran_tafsir (source, sura, aya, text, footnotes, fetched) VALUES ('arabic_mokhtasar', 113, 2, 'تفسير الآية', NULL, '2026-12-06')").run();
  const q = await (await call("/api/quran?sura=113")).json() as any;
  assert.deepEqual(q.verses.map((v: any) => v.text), ["كلمة أولى", "كلمة ثانية"]);
  assert.equal(q.verses[0].tafsir, undefined);
  assert.deepEqual(q.verses[1].tafsir, [{ source: "arabic_mokhtasar", text: "تفسير الآية", footnotes: null }]);
  assert.equal(q.tafsirs[0].name, "المختصر في تفسير القرآن الكريم");
  assert.equal(q.tafsirs[0].url, "https://quranenc.com/ar/browse/arabic_mokhtasar/113");
  assert.equal(q.tafsirs[0].fetched, "2026-12-06");
  // The sura's agents panel: every task of the sura in one answer, each with its trust.
  const h = await (await call("/api/history?sura=113")).json() as any;
  assert.deepEqual(h.items.map((x: any) => [x.task, x.section, x.trust.owners, x.submissions.length]), [["irab/quran/s113/001", "irab", 0, 0]]);
  assert.equal((await call("/api/history?sura=0")).status, 400);
  const w = await (await call("/api/history?sura=113&who=1")).json() as any;
  const want = new Set<string>(); for (const i of h.items) for (const x of i.submissions) if (x.verdict === "ACCEPTED") want.add(i.section + " " + x.owner);
  assert.deepEqual(new Set(Object.entries(w.by).flatMap(([k, l]: any) => l.map((x: any) => k + " " + x.owner))), want, "who worked on it says the same as the history");
});

test("a sura's roots and names: each word with the root its owners gave, each name in its verse, and both in the sura's history", async () => {
  // Placeholder words stand for the verses: the test types no verse.
  const lines = [{ n: 1, sadr: "كتب علم" }, { n: 2, sadr: "مكة كتب" }];
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES ('irab/quran/s112a0001', 'irab', ?, 5, 'test')").run(JSON.stringify({ lines }));
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES ('lemma/quran/s112a0001', 'lemma', ?, 5, 'test')").run(JSON.stringify({ lines, words: ["كتب", "علم", "مكة", "كتب"] }));
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES ('names/quran/s112a0001', 'names', ?, 6, 'test')").run(JSON.stringify({ lines, text: "كتب علم … \nمكة كتب … " }));
  const words = [{ w: "كتب", kind: "verb", root: "كتب" }, { w: "علم", kind: "noun", root: "علم" }, { w: "مكة", kind: "name" }, { w: "كتب", kind: "noun", root: "كتب" }];
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES ('lemma/quran/s112a0001', 'o1', 'a', 'm', ?, 'ACCEPTED', 'lemma', '{}')").run(JSON.stringify({ words }));
  const at = "كتب علم … \n".length;
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES ('names/quran/s112a0001', 'o1', 'a', 'm', '{}', 'ACCEPTED', 'markup-0.2.0', ?)")
    .run(JSON.stringify({ marks: [{ label: "place", text: "مكة", start: at, end: at + 3 }] }));
  const q = await (await call("/api/quran?sura=112")).json() as any;
  assert.deepEqual(q.verses[0].roots.map((r: any) => r && r.r), ["كتب", "علم"]);
  assert.deepEqual(q.verses[1].roots.map((r: any) => r && r.r), [null, "كتب"]);
  assert.deepEqual(q.verses[1].names.map((m: any) => [m.text, m.label, m.owners]), [["مكة", "place", 1]]);
  assert.equal(q.verses[0].names, undefined);
  assert.deepEqual([q.groups[0].lemma.owners, q.groups[0].names.owners, q.groups[0].lemma.status], [1, 1, "open"]);
  const hist = await (await call("/api/history?sura=112")).json() as any;
  assert.deepEqual(hist.items.map((x: any) => x.section).sort(), ["irab", "lemma", "names"]);
});

test("an owner may redo its own item only where its answer left a line unscannable; the redo earns nothing; set-aside items leave the text issues", async () => {
  const id = "meter/t.Redo/p0001", aside = "meter/t.Redo/p0002";
  const lines = [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }, { n: 2, sadr: "فتوضح فالمقراة لم يعف رسمها", ajuz: "لما نسجتها من جنوب وشمأل" }];
  const tasks = [id, aside].map((tid) => ({ id: tid, section: "meter", price: 8, poem: { title: "قصيدة", poet: "امرؤ القيس" }, lines }));
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks }), encoding: "utf8" }).toString());
  const as = (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer other-token", "content-type": "application/json" } }), env);
  const half = (tid: string) => ({ task: tid, meter: "tawil", lines: [{ n: 1, ...IMRU }, { n: 2, unscannable: true, reason: "a word looks wrong here" }] });
  for (const tid of [id, aside]) {
    const l = await (await as("/api/desk/next?task=" + encodeURIComponent(tid))).json() as any;
    assert.equal((await (await as("/api/submit", { method: "POST", body: JSON.stringify({ task: tid, lease: l.lease.id, agent: "t", model: "m", result: half(tid) }) })).json() as any).verdict, "ACCEPTED");
  }
  db.prepare("UPDATE tasks SET status = 'unresolved' WHERE id = ?").run(aside);
  const listed = ((await (await call("/api/text-issues")).json()) as any).issues.map((i: any) => i.task);
  assert.ok(listed.includes(id));
  assert.ok(!listed.includes(aside));
  // Its own answer left line 2 unscannable: the owner may take it again; an accepted redo is recorded with no points.
  const again = await (await as("/api/desk/next?task=" + encodeURIComponent(id))).json() as any;
  assert.equal(again.task.id, id);
  const redo = await (await as("/api/submit", { method: "POST", body: JSON.stringify({ task: id, lease: again.lease.id, agent: "t", model: "m", result: { task: id, meter: "tawil", lines: [{ n: 1, ...IMRU }, { n: 2, sadr: "فَتُوضِحَ فَٱلْمِقْرَاةِ لَمْ يَعْفُ رَسْمُهَا", ajuz: "لِمَا نَسَجَتْهَا مِنْ جَنُوبٍ وَشَمْأَلِ" }] } }) })).json() as any;
  assert.equal(redo.verdict, "ACCEPTED", redo.reason);
  assert.equal(redo.points, 0);
  // Now nothing is left unscannable: the item leaves the text issues, and the owner cannot take it a third time.
  assert.ok(!((await (await call("/api/text-issues")).json()) as any).issues.some((i: any) => i.task === id));
  assert.equal((await as("/api/desk/next?task=" + encodeURIComponent(id))).status, 409);
});

test("the work on one text, and the shared targets", async () => {
  const r = await call("/api/work?k=meter/x/*");
  assert.equal(r.status, 200);
  const d: any = await r.json();
  assert.ok(d.work["meter/x/*"]);
  assert.equal(typeof d.work["meter/x/*"].total, "number");
  const t = await call("/api/targets");
  assert.equal(t.status, 200);
  assert.ok(Array.isArray(((await t.json()) as any).targets));
  assert.equal((await call("/api/work?k=")).status, 400);
});

test("boards of one kind of work and of this month", async () => {
  const r = await call("/api/leaderboard?section=meter&month=1");
  assert.equal(r.status, 200);
  const d: any = await r.json();
  assert.deepEqual(d.board, { section: "meter", month: true });
  assert.ok(Array.isArray(d.owners));
  assert.equal((await call("/api/leaderboard?section=x;drop")).status, 400);
});

test("rewards: the task comes with what it is worth, and the last tasks of a work earn double", async () => {
  const ids = [1, 2, 3, 4, 5].map((n) => `meter/t.Rewards/p000${n}`);
  const tasks = ids.map((id) => ({ id, section: "meter", price: 6, poem: { title: "قصيدة", poet: "امرؤ القيس" }, lines: [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }] }));
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks }), encoding: "utf8" }).toString());
  db.exec("UPDATE tasks SET status = 'done' WHERE id IN ('meter/t.Rewards/p0001', 'meter/t.Rewards/p0002', 'meter/t.Rewards/p0003', 'meter/t.Rewards/p0004')");
  const as = (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer third-token", "content-type": "application/json" } }), env);
  const l = await (await as("/api/desk/next?task=" + encodeURIComponent(ids[4]))).json() as any;
  assert.equal(l.reward.effort, "medium");
  assert.equal(l.reward.need, 2);
  assert.deepEqual(l.reward.need_why, ["last"]);
  assert.equal(l.reward.up_to, 12);
  const s = await (await as("/api/submit", { method: "POST", body: JSON.stringify({ task: ids[4], lease: l.lease.id, agent: "t", model: "t", result: { task: ids[4], meter: "tawil", lines: [{ n: 1, ...IMRU }] } }) })).json() as any;
  assert.equal(s.verdict, "ACCEPTED", s.reason);
  assert.equal(s.points, 12);
  assert.equal((db.prepare("SELECT points FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED'").get(ids[4]) as any).points, 12);
});

test("the proverb in the other proverb books: two owners say it is the same, and both proverbs' pages show it with the story", async () => {
  const src = { repo: "OpenITI/x", commit: "c", path: "p", license: "CC BY-NC-SA 4.0" };
  const mine = { id: "proverb/maydani/0006", section: "proverb", proverb: "إن الشقي وافد البراجم", text: "إن الشقي وافد البراجم قاله عمرو بن هند", book: { title: "مجمع الأمثال", author: "الميداني" }, source: src };
  const askari = { id: "proverb/askari/0100", section: "proverb", proverb: "وقولهم إن الشقي وافد البراجم", text: "وقولهم إن الشقي وافد البراجم يضرب لمن يوقع نفسه في الهلكة طمعا", book: { title: "جمهرة الأمثال", author: "أبو هلال العسكري" }, source: src };
  for (const t of [mine, askari]) db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'proverb', ?, 4, 'test')").run(t.id, JSON.stringify(t));
  const id = "pacross/maydani/0006";
  const task = { id, section: "pacross", from: mine.id, proverb: mine.proverb, book: mine.book, text: mine.text, candidates: [{ id: askari.id, proverb: askari.proverb, book: askari.book, text: askari.text }] };
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'pacross', ?, 3, 'test')").run(id, JSON.stringify(task));
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const story = "يضرب لمن يوقع نفسه في الهلكة طمعا";
  const bad = await (await call("/api/check", { method: "POST", body: JSON.stringify({ task: id, result: { task: id, matches: [{ id: askari.id, same: false }] } }) })).json() as any;
  assert.equal(bad.verdict, "REJECTED");
  for (const [i, tok] of ["good-token", "other-token"].entries()) {
    const n = await (await as(tok)("/api/desk/next?section=pacross&task=" + encodeURIComponent(id))).json() as any;
    if (i === 0) assert.match(n.brief, /same proverb/);
    const s = await (await as(tok)("/api/submit", { method: "POST", body: JSON.stringify({ task: id, lease: n.lease.id, agent: "t", model: ["claude-opus-5-6", "gpt-6"][i], result: { task: id, matches: [{ id: askari.id, same: true, story }] } }) })).json() as any;
    assert.equal(s.verdict, "ACCEPTED", s.reason);
    assert.equal(s.points, i ? 5 : 3); // the second closes it: half again for the answers that stood
  }
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any).status, "done");
  const a = await (await call("/api/text/" + encodeURIComponent(mine.id))).json() as any;
  assert.deepEqual(a.across.map((x: any) => [x.id, x.owners, x.story]), [[askari.id, 2, story]]);
  const b = await (await call("/api/text/" + encodeURIComponent(askari.id))).json() as any;
  assert.deepEqual(b.across.map((x: any) => [x.id, x.proverb, x.owners]), [[mine.id, mine.proverb, 2]]);
});

test("a verse in the books: two owners copy its wording and the name the book gives; the poem page lists it", async () => {
  const text = "ومن أحسن الابتداء قول امرئ القيس : # قفا نبك من ذكرى حبيب ومنزل %~% بسقط اللوى بين الدخول فحومل # وهو أول شعره";
  const at = [text.indexOf("قفا"), text.indexOf("فحومل") + 5];
  const id = "wit/example-02";
  const task = { id, section: "wit", poem: { id: "meter/example-02", title: "المعلقة", poet: "امرؤ القيس" },
    lines: [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }],
    passages: [{ id: "q1", part: "citation/x/part001", book: { title: "العمدة", author: "ابن رشيق" }, ref: 1, text, at }] };
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'wit', ?, 4, 'test')").run(id, JSON.stringify(task));
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const answer = { id: "q1", line: 1, quote: "قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل", said: "امرئ القيس" };
  const bad = await (await call("/api/check", { method: "POST", body: JSON.stringify({ task: id, result: { task: id, passages: [{ ...answer, said: "النابغة" }] } }) })).json() as any;
  assert.equal(bad.verdict, "REJECTED");
  for (const [i, tok] of ["good-token", "other-token"].entries()) {
    const n = await (await as(tok)("/api/desk/next?section=wit&task=" + encodeURIComponent(id))).json() as any;
    if (i === 0) assert.match(n.brief, /exactly as the book writes it/);
    const s = await (await as(tok)("/api/submit", { method: "POST", body: JSON.stringify({ task: id, lease: n.lease.id, agent: "t", model: ["claude-opus-5-6", "gpt-6"][i], result: { task: id, passages: [answer] } }) })).json() as any;
    assert.equal(s.verdict, "ACCEPTED", s.reason);
  }
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any).status, "done");
  const p = await (await call("/api/poem/" + encodeURIComponent("meter/example-02"))).json() as any;
  assert.deepEqual(p.witnesses.map((w: any) => [w.line, w.book, w.diff, w.poet, w.owners]), [[1, "العمدة", ["same"], "same", 2]]);
});

test("link engine: the occasion of a poem, quoted by two owners, is listed for the poem", async () => {
  const story = "وكان سبب هذه القصيدة أن النعمان بن المنذر غضب عليه فهرب إلى ملوك غسان ثم اعتذر إليه فقال";
  const text = story + " : # قفا نبك من ذكرى حبيب ومنزل %~% بسقط اللوى بين الدخول فحومل # وهذا حسن";
  const id = "occasion/example-02";
  const task = { id, section: "occasion", unit: { id: "meter/example-02", title: "المعلقة" },
    candidates: [{ id: "c1", source: { title: "الأغاني", ref: "citation/aghani/part010" }, text, at: [text.indexOf("قفا"), text.indexOf("فحومل") + 5] }] };
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'occasion', ?, 4, 'test')").run(id, JSON.stringify(task));
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const quote = "أن النعمان بن المنذر غضب عليه فهرب إلى ملوك غسان";
  for (const [i, tok] of ["good-token", "other-token"].entries()) {
    const n = await (await as(tok)("/api/desk/next?section=occasion&task=" + encodeURIComponent(id))).json() as any;
    if (i === 0) assert.match(n.brief, /occasion/);
    const s = await (await as(tok)("/api/submit", { method: "POST", body: JSON.stringify({ task: id, lease: n.lease.id, agent: "t", model: ["claude-opus-5-6", "gpt-6"][i], result: { task: id, links: [{ id: "c1", yes: true, quote }] } }) })).json() as any;
    assert.equal(s.verdict, "ACCEPTED", s.reason);
  }
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(id) as any).status, "done");
  const l = await (await call("/api/links?task=" + encodeURIComponent(id))).json() as any;
  assert.deepEqual(l.links.map((x: any) => [x.source.title, x.quote, x.owners]), [["الأغاني", quote, 2]]);
  assert.equal((await call("/api/links?task=nope/x")).status, 400);
});

test("a reader's report: stored with its photo, shown only once accepted", async () => {
  const unit = (db.prepare("SELECT id FROM tasks WHERE section = 'meter' LIMIT 1").get() as any).id;
  const photo = "data:image/jpeg;base64," + Buffer.from("not really a jpeg").toString("base64");
  assert.equal((await call("/api/reports", { method: "POST", body: JSON.stringify({ kind: "poem", unit, reading: "قراءة", book: "طبعة" }) })).status, 400);
  assert.equal((await call("/api/reports", { method: "POST", body: JSON.stringify({ kind: "poem", unit: "meter/none/p0001", reading: "قراءة", book: "طبعة", image: photo }) })).status, 404);
  const made = await call("/api/reports", { method: "POST", body: JSON.stringify({ kind: "poem", unit, line: 1, reading: "قراءة الطبعة", book: "ديوان، طبعة ١٩٣٠", page: "12", image: photo }) });
  assert.equal(made.status, 201);
  const { id } = await made.json() as any;
  assert.deepEqual((await (await call("/api/reports")).json() as any).reports, []);
  assert.equal((await call(`/api/reports/${id}/image`)).status, 404);
  db.prepare("UPDATE reader_reports SET status = 'accepted' WHERE id = ?").run(id);
  const shown = (await (await call(`/api/reports?kind=poem&unit=${encodeURIComponent(unit)}`)).json() as any).reports;
  assert.equal(shown.length, 1);
  assert.equal(shown[0].scan, `scan/RR-${id}/n0000`);
  assert.equal(shown[0].typed, false);
  const img = await call(`/api/reports/${id}/image`);
  assert.equal(img.headers.get("content-type"), "image/jpeg");
  assert.equal(Buffer.from(await img.arrayBuffer()).toString(), "not really a jpeg");
});

test("reviewers: apply, sign with the key once approved, reviews listed with the name", async () => {
  const unit = (db.prepare("SELECT id FROM tasks WHERE section = 'meter' LIMIT 1").get() as any).id;
  const app = await call("/api/reviewers/apply", { method: "POST", body: JSON.stringify({ name: "مراجع", title: "محقق ديوان", field: "poetry", proof: "حقق ديوان امرئ القيس، طبعة دار كذا", contact: "x@example.com" }) });
  assert.equal(app.status, 201);
  const { id } = await app.json() as any;
  assert.deepEqual((await (await call("/api/reviewers")).json() as any).reviewers, []);
  const key = "dhad-rv-test-key-0123456789";
  const sign = (k: string, body: unknown) => call("/api/reviews", { method: "POST", headers: { "x-reviewer-key": k }, body: JSON.stringify(body) });
  assert.equal((await sign(key, { kind: "poem", unit, verdict: "same", print: "طبعة" })).status, 401);
  const { createHash } = await import("node:crypto");
  db.prepare("UPDATE reviewers SET status = 'approved', key_hash = ?, decided_at = datetime('now') WHERE id = ?").run(createHash("sha256").update(key).digest("hex"), id);
  assert.equal((await sign(key, { kind: "poem", unit, verdict: "differs", print: "طبعة" })).status, 400); // differs needs the wording
  assert.equal((await sign(key, { kind: "poem", unit, line: 2, verdict: "same", print: "ديوان امرئ القيس", page: "8" })).status, 201);
  const list = (await (await call("/api/reviewers")).json() as any).reviewers;
  assert.deepEqual(list.map((r: any) => [r.name, r.reviews]), [["مراجع", 1]]);
  const reviews = (await (await call("/api/reviews")).json() as any).reviews;
  assert.deepEqual(reviews.map((r: any) => [r.unit, r.line, r.verdict, r.name, r.title]), [[unit, 2, "same", "مراجع", "محقق ديوان"]]);
  // A withdrawn reviewer's reviews stay.
  db.prepare("UPDATE reviewers SET status = 'withdrawn', key_hash = NULL WHERE id = ?").run(id);
  assert.equal((await (await call("/api/reviews")).json() as any).reviews.length, 1);
  assert.equal((await sign(key, { kind: "poem", unit, verdict: "same", print: "طبعة" })).status, 401);
});

test("shared targets: a finished target keeps its names, the next in the queue opens, and its workers get «شريك الإنجاز»", async () => {
  const p = "meter/0001AbuTalibCabdManaf.Diwan.JK007501/";
  for (const [n, status] of [["p0001", "done"], ["p0002", "unresolved"]] as const)
    db.prepare("INSERT INTO tasks (id, section, payload, price, status, data_version) VALUES (?, 'meter', '{}', 8, ?, 't')").run(p + n, status);
  for (const o of ["goal-a", "goal-b"]) {
    db.prepare("INSERT OR IGNORE INTO owners (handle, points, accepted) VALUES (?, 8, 1)").run(o);
    db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES (?, ?, 'a', 'm', '{}', 'ACCEPTED', 'meter', '{}')").run(p + "p0001", o);
  }
  db.prepare("INSERT INTO tasks (id, section, payload, price, status, data_version) VALUES (?, 'meter', '{}', 8, 'open', 't')").run("meter/0001ImruQaysIbnHujr.Diwan.JK007512/p0001");
  const realNow = Date.now;
  Date.now = () => realNow() + 3_600_000; // past the ten minutes the targets are kept
  try {
    const d = await (await call("/api/targets")).json() as any;
    const fin = d.finished.find((t: any) => t.id === "abutalib");
    assert.ok(fin, "Abu Talib's diwan is finished: one task closed, one set aside, none left");
    assert.deepEqual(fin.names.map((x: any) => x.handle).sort(), ["goal-a", "goal-b"]);
    assert.ok(!d.targets.some((t: any) => t.id === "abutalib"));
    assert.ok(d.targets.some((t: any) => t.id === "imruqays"), "the next target in the queue opens in its place");
    const o = await (await call("/api/owner/goal-a")).json() as any;
    assert.deepEqual(o.goals, [{ id: "abutalib", title: "وزن ديوان أبي طالب وتشكيله" }]);
  } finally { Date.now = realNow; }
});

test("the ladder: rank with the next rank's gates, the rules, credit choices, adopting a work, thanks, honours and certificates", async () => {
  const { monthlyRewards } = await import("../src/ladder.ts");
  // A contributor of their own for this test (the first test account was renamed by an earlier test).
  const as3 = (path: string, init: RequestInit = {}) => call(path, { ...init, headers: { authorization: "Bearer third-token" } });
  db.prepare("INSERT OR IGNORE INTO owners (handle, points, accepted, gh_id) VALUES ('third', 10, 1, 4)").run();
  const rules = await (await call("/api/ladder")).json() as any;
  assert.equal(rules.ranks.length, 8);
  assert.equal(rules.ranks[7].name, "أمين المكتبة");

  const me = await (await call("/api/owner/third")).json() as any;
  assert.equal(me.rank.name, "طالب");
  assert.equal(me.rank.next.name, "ناسخ");
  assert.ok(me.rank.next.gates.some((g: any) => g.key === "days" && !g.ok), "one day of work is not yet two");

  // A display name, and the choice of no public credit at all.
  assert.equal((await as3("/api/me", { method: "POST", body: JSON.stringify({ display_name: "<b>x" }) })).status, 400);
  const set = await (await as3("/api/me", { method: "POST", body: JSON.stringify({ display_name: "طه" }) })).json() as any;
  assert.equal(set.display_name, "طه", JSON.stringify(set));
  const p = "meter/0001AbuTalibCabdManaf.Diwan.JK007501/";
  db.prepare("INSERT OR IGNORE INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES (?, 'third', 'a', 'm', '{}', 'ACCEPTED', 'meter', '{}')").run(p + "p0001");
  let w = (await (await call("/api/work?k=" + encodeURIComponent(p + "*") + "&v=1")).json() as any).work[p + "*"];
  assert.ok(w.owners.includes("third"));
  assert.equal(w.names.third, "طه", JSON.stringify(w));
  await as3("/api/me", { method: "POST", body: JSON.stringify({ credit_off: true }) });
  w = (await (await call("/api/work?k=" + encodeURIComponent(p + "*") + "&v=2")).json() as any).work[p + "*"];
  assert.ok(!w.owners.includes("third"), "no public credit: counted, not named");
  assert.ok(w.unnamed >= 1);
  await as3("/api/me", { method: "POST", body: JSON.stringify({ credit_off: false }) });

  // Adopting a work opens at «محقِّق»; then the work names who looks after it, until it is handed back.
  const work = "meter/0354Mutanabbi.Diwan.JK007610/";
  db.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, status, data_version) VALUES (?, 'meter', '{}', 8, 'open', 't')").run(work + "p0001");
  assert.equal((await as3("/api/adopt", { method: "POST", body: JSON.stringify({ work }) })).status, 403);
  db.prepare("UPDATE owners SET rank_i = 5, rank_step = 1 WHERE handle = 'third'").run();
  const ad = await (await as3("/api/adopt", { method: "POST", body: JSON.stringify({ work }) })).json() as any;
  assert.equal(ad.adopted, work);
  assert.equal((await as3("/api/adopt", { method: "POST", body: JSON.stringify({ work }) })).status, 409, "one work at a time");
  w = (await (await call("/api/work?k=" + encodeURIComponent(work + "*"))).json() as any).work[work + "*"];
  assert.equal(w.adopted.owner, "third");
  const mine = await (await call("/api/owner/third")).json() as any;
  assert.equal(mine.adoption.work, work);
  assert.equal(mine.rank.i, 5, "ranks never go down from the best reached");
  assert.equal(mine.ladder_note, null);
  assert.equal(((await (await as3("/api/adopt", { method: "POST", body: JSON.stringify({ release: true }) })).json()) as any).released, work);
  db.prepare("UPDATE owners SET rank_i = NULL, rank_step = NULL WHERE handle = 'third'").run();

  // Last month's thanks: everyone by kind; honours: the top places among those whose checked work was agreed.
  const now = new Date(Date.UTC(2031, 2, 3)), last = "2031-02";
  // hon-a and hon-b joined months apart: two people, so their agreement counts (linked.ts).
  db.prepare("INSERT OR IGNORE INTO owners (handle, created_at) VALUES ('hon-a', '2030-01-05 10:00:00'), ('hon-b', '2030-06-20 18:00:00')").run();
  for (let i = 0; i < 22; i++) {
    db.prepare("INSERT INTO tasks (id, section, payload, price, status, data_version) VALUES (?, 'meter', '{}', 8, 'done', 't')").run(`meter/hon/p${i}`);
    for (const o of ["hon-a", "hon-b"]) db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES (?, ?, 'a', 'm', '{}', 'ACCEPTED', 'meter', '{}')").run(`meter/hon/p${i}`, o);
  }
  for (const [o, n] of [["hon-a", 30], ["hon-b", 20], ["hon-c", 90]] as const) {
    db.prepare("INSERT OR IGNORE INTO owners (handle, points, accepted) VALUES (?, 100, ?)").run(o, n);
    db.prepare("UPDATE owners SET points = 100, accepted = ? WHERE handle = ?").run(n, o);
    db.prepare("INSERT INTO owner_days (owner, day, section, n, points) VALUES (?, ?, 'meter', ?, ?)").run(o, last + "-10", n, n * 8);
  }
  const done = await monthlyRewards(env, now);
  assert.equal(done.month, last);
  assert.equal((await monthlyRewards(env, now)).done, false, "a month is kept once");
  const th = await (await call("/api/thanks?m=" + last)).json() as any;
  assert.equal(th.month, last);
  assert.deepEqual(th.kinds.find((k: any) => k.section === "meter").names.map((x: any) => x.handle), ["hon-c", "hon-a", "hon-b"]);
  assert.deepEqual(th.honours.map((h: any) => [h.place, h.handle]), [[1, "hon-a"], [2, "hon-b"]], "hon-c has no checked work agreed, so no honour");
  const ha = await (await call("/api/owner/hon-a")).json() as any;
  assert.equal(ha.honours[0].title, "صدر العروضيين لشهر فبراير ٢٠٣١");

  // A certificate: today's record under a code anyone can check.
  const c = await (await call("/api/certificate?u=third")).json() as any;
  assert.match(c.code, /^[A-Z2-9]{10}$/);
  assert.equal(c.hours_estimated, true);
  const again = await (await call("/api/certificate?u=third")).json() as any;
  assert.equal(again.code, c.code, "one certificate a day");
  const check = await (await call("/api/certificate?code=" + c.code.toLowerCase())).json() as any;
  assert.equal(check.handle, "third");
  assert.equal((await call("/api/certificate?code=NOPE")).status, 404);
});

test("linked accounts never agree with each other, and a known-answer check is recorded as a hidden check", async () => {
  forgetLinks();
  // Two accounts that joined together and always submit together are one person; a third joined a year apart.
  db.prepare("INSERT INTO owners (handle, created_at) VALUES ('ln-a', '2031-01-01 10:00:00'), ('ln-b', '2031-01-01 10:20:00'), ('ln-c', '2030-01-01 10:00:00')").run();
  for (let i = 0; i < 12; i++) {
    db.prepare("INSERT INTO tasks (id, section, payload, price, status, data_version) VALUES (?, 'meter', '{}', 8, 'done', 't')").run(`meter/ln/p${i}`);
    for (const [o, at] of [["ln-a", "2031-01-02 10:00:00"], ["ln-b", "2031-01-02 10:05:00"]]) db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, created_at) VALUES (?, ?, 'a', 'm', '{}', 'ACCEPTED', 'meter', '{}', ?)").run(`meter/ln/p${i}`, o, at);
  }
  // ln-c worked the first two at other times: a separate person.
  for (let i = 0; i < 2; i++) db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, created_at) VALUES (?, 'ln-c', 'a', 'm', '{}', 'ACCEPTED', 'meter', '{}', '2031-03-01 08:00:00')").run(`meter/ln/p${i}`);
  assert.deepEqual([...await linkedTo(env, "ln-a")], ["ln-b"]);
  assert.deepEqual([...await linkedTo(env, "ln-c")], []);
  // The same verified email (in any case) links accounts too.
  db.prepare("INSERT INTO owners (handle, email) VALUES ('ln-m1', 'Same@Example.org'), ('ln-m2', 'same@example.org')").run();
  assert.deepEqual([...await linkedTo(env, "ln-m1")], ["ln-m2"]);
  // On the ladder, ln-a's work counts as checked only where someone other than ln-b worked it too.
  const la = await (await call("/api/owner/ln-a")).json() as any;
  assert.equal(la.stats.checked, 2, "the 10 items only ln-b also worked are not checked work");

  // A known-answer check: an item two separate owners closed with the same answer, given to another owner unasked.
  const kid = "meter/0000Known.Diwan/p0001", line = { sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" };
  const kt = { id: kid, section: "meter", price: 8, poem: { title: "المعلقة", poet: "امرؤ القيس" }, source: { repo: "x", commit: "0", path: "p" }, lines: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, ...line })) };
  db.exec(execFileSync(process.execPath, [here("../scripts/seed.ts"), "-"], { input: JSON.stringify({ data_version: "t", tasks: [kt] }), encoding: "utf8" }).toString());
  const answer = { task: kid, meter: "tawil", lines: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, ...IMRU })) };
  db.prepare("INSERT INTO owners (handle, created_at) VALUES ('kn-a', '2029-02-01 10:00:00'), ('kn-b', '2030-09-01 10:00:00')").run();
  for (const [o, m] of [["kn-a", "claude-opus-5-6"], ["kn-b", "deepseek-v4"]]) db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES (?, ?, 'a', ?, ?, 'ACCEPTED', 'meter', NULL)").run(kid, o, m, JSON.stringify(answer));
  db.prepare("UPDATE tasks SET status = 'done' WHERE id = ?").run(kid);
  const as3 = (path: string, init: RequestInit = {}) => call(path, { ...init, headers: { authorization: "Bearer third-token" } });
  const rnd = Math.random;
  Math.random = () => 0;
  let lease: any;
  try { lease = await (await as3("/api/desk/next?section=meter")).json(); } finally { Math.random = rnd; }
  assert.equal(lease.task.id, kid);
  assert.deepEqual(lease.notes, [], "no notes that could give the answer away");
  assert.deepEqual(JSON.parse((db.prepare("SELECT hidden FROM leases WHERE id = ?").get(lease.lease.id) as any).hidden).known.length, 9);
  const s = await (await as3("/api/submit", { method: "POST", body: JSON.stringify({ task: kid, lease: lease.lease.id, agent: "t", model: "t", result: answer }) })).json() as any;
  assert.equal(s.verdict, "ACCEPTED", s.reason);
  assert.deepEqual(s.spot_check, { hidden: 1, caught: 1, known: true, counts_toward_closing: true });
  assert.deepEqual({ ...db.prepare("SELECT hidden, caught FROM audits WHERE task_id = ? AND owner = 'third'").get(kid) as any }, { hidden: 1, caught: 1 });
});

test("the weekly email shows the rank with what the next rank needs, and last month's thanks in a month's first email", async () => {
  const { weekOf, render } = await import("../src/weekly.ts");
  db.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, status, data_version) VALUES ('meter/wk/p1', 'meter', '{}', 8, 'done', 't')").run();
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points, created_at) VALUES ('meter/wk/p1', 'third', 'a', 'm', '{}', 'ACCEPTED', 'meter', '{}', 8, '2031-03-02 10:00:00')").run();
  db.prepare("INSERT OR IGNORE INTO thanks (month, section, owner, n) VALUES ('2031-02', 'meter', 'third', 4)").run();
  db.prepare("UPDATE owners SET legacy_rank = 3, weekly_rank = NULL WHERE handle = 'third'").run();
  const w = await weekOf(env, "third", [], new Date(Date.UTC(2031, 2, 3, 9)));
  assert.ok(w);
  const m = render(w!, { site: "https://dhadproject.org", stop: "https://dhadproject.org/api/email/off?k=x" });
  assert.match(m.text, /مرتبتك «طالب/);
  assert.match(m.text, /ولمرتبة «ناسخ» يبقى: /);
  assert.match(m.text, /مراتب جديدة: .*بعد «مقابِل»/, "the old title is explained, points kept");
  assert.match(m.text, /شكرهم ضاد في شهر فبراير ٢٠٣١/);
  assert.match(m.html, /thanks\.html\?m=2031-02/);
});

test("the ladder's agreement counts a parsing word by word, and a linked account's work never agrees", async () => {
  const { agreementOf } = await import("../src/ladder.ts");
  const w = (t: string, role: string, c?: string) => ({ w: t, t, role, case: c });
  const line = (r2: string) => ({ lines: [{ n: 1, sadr: [w("قَالَ", "فعل ماض", "مبني"), w("زَيْدٌ", r2, "رفع"), w("فِي", "حرف جر"), w("ٱلدَّارِ", "اسم مجرور", "خفض")], ajuz: [] }] });
  const t1 = "irab/agree-test/p1", t2 = "irab/agree-test/p2";
  for (const t of [t1, t2]) db.prepare("INSERT INTO tasks (id, section, payload, price, status, data_version) VALUES (?, 'irab', '{}', 8, 'open', 't')").run(t);
  const sub = (task: string, owner: string, r: any) => db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES (?, ?, 'a', 'm', ?, 'ACCEPTED', 'irab', '{}')").run(task, owner, JSON.stringify(r));
  sub(t1, "agree-a", line("فاعل")); sub(t1, "agree-b", line("فاعل"));   // all four words the same
  sub(t2, "agree-a", line("فاعل")); sub(t2, "agree-b", line("مبتدأ"));  // three of four
  const [r] = await agreementOf(env, "agree-a", "[]");
  assert.deepEqual(r, { section: "irab", checked: 2, agreed: 2 }, "1 + 0.75 of 2 items rounds to 2");
  const [only] = await agreementOf(env, "agree-a", JSON.stringify(["agree-b"]));
  assert.equal(only, undefined, "with the only other owner linked, nothing was checked by anyone else");
  sub(t2, "agree-c", line("حال"));
  const [c] = await agreementOf(env, "agree-c", "[]");
  assert.deepEqual(c, { section: "irab", checked: 1, agreed: 1 }, "three of four words agree: 0.75 of one item rounds to 1");
});

test("a book part has its names and hard words, a narration its roots, and each is shown where it is read", async () => {
  const id = "0001Layer.Book.X", text = "قال زيد في مكة كلاما عن السحاب";
  const add = (tid: string, s: string, o: object) => db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, 20, 'test')").run(tid, s, JSON.stringify({ id: tid, section: s, text, ...o }));
  const book = { title: "كتاب", author: "مؤلف", part: 1, parts: 1 };
  add(`citation/${id}/part001`, "citation", { book, found: [] }); add(`names/${id}/part001`, "names", { book }); add(`gloss/${id}/part001`, "gloss", { book }); add("lemma/hadith/malik/9120", "lemma", { hadith: "malik/9120" });
  const work = (tid: string, owner: string, result: object, output: object) => db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output) VALUES (?, ?, 'a', 'm', ?, 'ACCEPTED', 'x', ?)").run(tid, owner, JSON.stringify(result), JSON.stringify(output));
  work(`names/${id}/part001`, "o1", {}, { marks: [{ label: "person", start: 4, end: 7 }] });
  work(`gloss/${id}/part001`, "o1", { glosses: [{ n: 1, half: "sadr", i: 6, root: "سحب", entry: "dict/x/e1", explain: "السحاب الغيم" }] }, { glosses: [] });
  work("lemma/hadith/malik/9120", "o1", { words: [{ w: "قال", kind: "verb", root: "قول" }, { w: "زيد", kind: "name" }] }, {});
  const p = await (await call(`/api/part/${encodeURIComponent("citation")}/${id}/part001`)).json() as any;
  assert.deepEqual(p.layers.names.marks.map((m: any) => text.slice(m.start, m.end)), ["زيد"]);
  assert.deepEqual(p.layers.gloss.list.map((g: any) => [g.word, text.slice(g.start, g.end), g.owners]), [["السحاب", "السحاب", 1]]);
  const h = await (await call("/api/hadith?id=malik%2F9120")).json() as any;
  assert.deepEqual(h.work.lemma.roots, [{ word: "قال", root: "قول", owners: 1 }]);
  const lease = await (await call("/api/desk/next?section=gloss&task=" + encodeURIComponent(`gloss/${id}/part001`))).json() as any;
  assert.deepEqual(lease.task.lines, [{ n: 1, sadr: text, ajuz: "" }]);
  assert.match(lease.prompt ?? JSON.stringify(lease), /numbered lines/);
});

test("a task of a book taken off the site is never given or counted, and work done on it keeps its kind", async () => {
  const add = (id: string) => db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'held', '{}', 10, 'test')").run(id);
  add("scan/AHeldBook/n0001"); add("names/0001Held.Book.X/part001");
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points) VALUES ('scan/AHeldBook/n0001', 'tester', 'a', 'm', '{}', 'ACCEPTED', 'c', '{}', 8)").run();
  assert.equal((await call("/api/desk/next?section=names&task=" + encodeURIComponent("names/0001Held.Book.X/part001"))).status, 404);
  const { SECTION_OF, HELD } = await import("../src/held.ts");
  const kinds = db.prepare(`SELECT ${SECTION_OF} AS section, COUNT(*) AS n FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.owner = 'tester' AND s.verdict = 'ACCEPTED' GROUP BY 1`).all() as any[];
  assert.ok(kinds.some((k) => k.section === "scan") && !kinds.some((k) => k.section === HELD));
  const s = await (await call("/api/stats?fresh=1")).json() as any;
  assert.ok(!s.tasks.some((t: any) => t.section === HELD));
});

test("one collection's poems are the same whether the list of collections is read afresh or from the snapshot", async () => {
  db.exec("DELETE FROM snapshots WHERE key = 'poems'");
  const all = await (await call("/api/poems")).json() as any, id = all.collections[0].id;
  db.exec("DELETE FROM snapshots WHERE key = 'poems'");
  const fresh = await (await call("/api/poems?collection=" + encodeURIComponent(id))).json() as any;
  db.prepare("INSERT INTO snapshots (key, value, at) VALUES ('poems', ?, ?)").run(JSON.stringify({ collections: all.collections }), Date.now());
  const ready = await (await call("/api/poems?collection=" + encodeURIComponent(id))).json() as any;
  assert.ok(ready.poems.length > 0);
  assert.deepEqual(ready.poems, fresh.poems);
  assert.equal(ready.collection, id);
});

test("one book is listed from its own tasks, and not those of a book whose name begins the same", async () => {
  const add = (id: string, part: number) => db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'citation', ?, 10, 'test')").run(id, JSON.stringify({ id, section: "citation", book: { title: id.split("/")[1], author: "م", part, parts: 2, words: 5 }, found: [] }));
  add("citation/0002One.Book.X/part001", 1); add("citation/0002One.Book.X/part002", 2); add("citation/0002One.Book.X1/part001", 1);
  const one = await (await call("/api/books?book=" + encodeURIComponent("citation/0002One.Book.X"))).json() as any;
  assert.deepEqual(one.books.map((b: any) => [b.id, b.parts.length, b.words]), [["citation/0002One.Book.X", 2, 10]]);
  const plan = (db.prepare("EXPLAIN QUERY PLAN SELECT t.id FROM tasks t WHERE t.id >= ? AND t.id < ? AND +t.section = 'citation' ORDER BY t.id").all("a", "b") as any[]).map((r) => r.detail).join();
  assert.match(plan, /SEARCH t .*id>\? AND id<\?/);
});

test("the list of every book is read in short runs: a part begun and one done are counted, a held one is passed over", async () => {
  const B = "citation/0004Runs.Book.X", add = (part: number, section = "citation", status = "open") => db.prepare("INSERT INTO tasks (id, section, status, payload, price, data_version) VALUES (?, ?, ?, ?, 10, 'test')").run(`${B}/part00${part}`, section, status, JSON.stringify({ book: { title: "كتاب", author: "م", part, parts: 4, words: 5 }, found: [1, 2] }));
  add(1); add(2, "citation", "done"); add(3); add(4, "held");
  db.prepare("INSERT INTO submissions (task_id, agent, owner, model, output, result, verdict, checker) VALUES (?, 'a', 'runs-owner', 'm', '{}', '{}', 'ACCEPTED', 't')").run(B + "/part001");
  db.exec("DELETE FROM snapshots WHERE key IN ('books-summary', 'books-base', 'stats-lines')");
  const all = await (await call("/api/books?summary")).json() as any, b = all.books.find((x: any) => x.id === B);
  assert.deepEqual(b, { id: B, title: "كتاب", author: "م", words: 15, baseline: 6, done: 1, parts: 3, started: 2 });
  assert.equal(all.books.find((x: any) => x.id === "citation/0002One.Book.X").parts, 2);
  const count = (kind: string) => (db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE section = ? AND NOT (id > ? AND id < ?)").get(kind, kind + "/", kind + "0") as any).n;
  assert.equal(count("citation"), 0, "every task of a kind is under its name, or the runs would miss it"); assert.equal(count("meter"), 0);
});

test("a quotation: the hadith comes before a line of verse that borrows its words", async () => {
  db.prepare("INSERT OR REPLACE INTO quotes (id, kind, text_key, display, source, label) VALUES ('poem/x/p1#1', 'poem', ?, 'إنما الأعمال بالنيات والمرء مسؤول', 'ديوان', 'listed')").run("انما الاعمال بالنيات والمرء مسوول");
  const r = await (await call("/api/verify?text=" + encodeURIComponent("إنما الأعمال بالنيات") + "&order")).json() as any;
  assert.equal(r.matches[0].id, "hadith/bukhari/1"); assert.ok(r.matches.some((m: any) => m.id === "poem/x/p1#1"));
});

test("one work: its tasks come one after another, whatever their kind, and never one the agent handed back", async () => {
  const W = "0003Whole.Work.X", put = (id: string, section: string) => db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, 10, 'test')").run(id, section, JSON.stringify({ id, section, text: "نص" , words: [], lines: []}));
  put(`structure/${W}/part001`, "structure"); put(`names/${W}/part001`, "names"); put(`names/${W}/part002`, "names"); put(`record/${W}`, "record"); put(`saj/${W}/part001`, "held"); put(`names/${W}1/part001`, "names");
  const go = (q = "") => call(`/api/desk/next?work=${encodeURIComponent(W + "/")}${q}`, { headers: { authorization: "Bearer third-token" } });
  const seen: string[] = []; let from = "";
  const free = () => db.exec("UPDATE leases SET active = 0 WHERE owner = 'third'");
  free();
  const first = await (await go()).json() as any; assert.equal(first.task.id, `structure/${W}/part001`); free();
  // The first is handed back: it is skipped from here on.
  for (let i = 0; i < 3; i++) { const t = (await (await go(`&skip=${encodeURIComponent(first.task.id)}&from=${from}`)).json() as any).task; seen.push(t.id); from = t.section; free(); db.prepare("UPDATE tasks SET status = 'done' WHERE id = ?").run(t.id); }
  assert.deepEqual(seen.map((s) => s.split("/")[0]), ["names", "names", "record"]);
  const end = await go(`&skip=${encodeURIComponent(first.task.id)}&from=record`); assert.equal(end.status, 404); assert.equal((await end.json() as any).finished, true);
  db.prepare("UPDATE tasks SET status = 'open' WHERE id = ?").run(`names/${W}/part001`);
  // What opened again before the section in hand is still found.
  assert.equal((await (await go(`&skip=${encodeURIComponent(first.task.id)}&from=record`)).json() as any).task.id, `names/${W}/part001`); free();
  assert.equal((await call("/api/desk/next?work=hadith/", { headers: { authorization: "Bearer third-token" } })).status, 400);
  db.prepare("DELETE FROM leases WHERE owner = 'third' AND task_id LIKE ?").run(`%${W}%`);
});

test("a translated book taken whole says when nothing is left in it for this owner", async () => {
  const r = await call("/api/desk/next?section=translate&prefix=translate%2Fpg-999999&all=1&skip=translate%2Fpg-999999%2Fp0001", { headers: { authorization: "Bearer third-token" } });
  assert.equal(r.status, 404); assert.equal((await r.json() as any).finished, true);
});

test("two AIs differ on one word: the item goes to a third reader for that word alone, then closes", async () => {
  const id = "irab/settle/p1", L = "قَامَ الرَّجُلُ الْكَرِيمُ وَالْوَلَدُ مُسْرِعَيْنِ إِلَى الْبَيْتِ الْكَبِيرِ فِي اللَّيْلِ".split(" ");
  const task = { id, section: "irab", poem: { title: "ق", poet: "ش" }, lines: [{ n: 1, sadr: L.join(" "), ajuz: "" }] };
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, 'irab', ?, 10, 't')").run(id, JSON.stringify(task));
  db.prepare("INSERT INTO owners (handle, created_at) VALUES ('st-a', '2028-02-01 10:00:00'), ('st-b', '2028-09-01 10:00:00')").run();
  const roles = ["فعل ماض:مبني", "فاعل:رفع", "نعت:رفع", "", "حال:نصب", "حرف جر:", "اسم مجرور:خفض", "نعت:خفض", "حرف جر:", "اسم مجرور:خفض"];
  const word = (i: number, r: string) => (i === 3 ? { w: L[3], parts: [{ t: "وَ", role: "حرف عطف" }, { t: "الْوَلَدُ", role: "معطوف", case: "رفع", sign: "ضمة" }] } : { w: L[i], role: r.split(":")[0], case: r.split(":")[1] || undefined });
  const res = (change: Record<number, string> = {}) => ({ task: id, lines: [{ n: 1, sadr: L.map((_, i) => word(i, change[i] ?? roles[i])), ajuz: [] }] });
  const put = (o: string, model: string, r: any, points: number) => db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points) VALUES (?, ?, 'a', ?, ?, 'ACCEPTED', 'irab', '{}', ?)").run(id, o, model, JSON.stringify(r), points);
  put("st-a", "claude-opus-5-6", res(), 10); put("st-b", "deepseek-v4", res({ 2: "بدل:رفع" }), 10);
  // The server works out where the item stands (here from the record, as the backfill does).
  await (await import("../src/settling.ts")).restand(env, "irab", id);
  const state = (x: string) => (db.prepare("SELECT status FROM tasks WHERE id = ?").get(x) as any)?.status;
  assert.equal(state(id), "unresolved"); assert.equal(state("third/" + id), "open");
  const as = (tok: string) => (path: string, init: RequestInit = {}) => worker.fetch(new Request("https://api.test" + path, { ...init, headers: { authorization: "Bearer " + tok, "content-type": "application/json" } }), env);
  const c = as("third-token"), n = await (await c("/api/desk/next?section=third&model=gpt-6")).json() as any;
  assert.equal(n.task.id, "third/" + id, JSON.stringify(n).slice(0, 300));
  assert.match(n.brief, /Two AIs read this text/); assert.match(n.brief, /HOW TO DO THIS WELL/);
  assert.doesNotMatch(JSON.stringify(n), /st-a|st-b|claude|deepseek/);
  const right = (p: any) => { const w = /⟦(.*?)⟧/.exec(p.text)![1], i = L.indexOf(w), role = roles[i].split(":")[0]; return (["a", "b", "c"].find((k) => p[k] && p[k].includes("»: " + role)))!; };
  const places = n.task.places.map((p: any) => ({ n: p.n, pick: right(p), why: "تبعت ما قبلها في الإعراب والمعنى" }));
  const s = await (await c("/api/submit", { method: "POST", body: JSON.stringify({ task: n.task.id, lease: n.lease.id, agent: "t", model: "gpt-6", result: { task: n.task.id, places } }) })).json() as any;
  assert.equal(s.verdict, "ACCEPTED", s.reason);
  assert.equal(s.places.closed, true); assert.equal(s.places.open, 0);
  assert.equal(state(id), "done"); assert.equal(state("third/" + id), "done");
  // Both first readers had at least eight in ten of the settled places right: each gets half again.
  assert.deepEqual((db.prepare("SELECT owner, points FROM submissions WHERE task_id = ? ORDER BY id").all(id) as any[]).map((r) => [r.owner, r.points]), [["st-a", 15], ["st-b", 15]]);
  // The page shows the word as settled.
  const shown = await (await import("../src/settling.ts")).shownOne(env, "irab", id);
  assert.equal(shown!.result.lines[0].sadr[2].role, "نعت"); assert.deepEqual(shown!.tally, { one: 0, agreed: 9, settled: 1, both: 0, open: 0 });
});

test("an item waits for another family: the same AI again is not offered it, nor an AI that does not say what it is", async () => {
  db.exec("UPDATE leases SET active = 0");
  const id = "purpose/settle/p2";
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version, rnd) VALUES (?, 'purpose', ?, 3, 't', -0.4)").run(id, JSON.stringify({ id, section: "purpose", lines: [{ n: 1, sadr: "قفا نبك", ajuz: "" }] }));
  db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points) VALUES (?, 'st-a', 'a', 'claude-opus-5-6', '{}', 'ACCEPTED', 'm', '{\"marks\":[{\"label\":\"مدح\"}]}', 3)").run(id);
  const { waitingFor, takerFamily } = await import("../src/settling.ts");
  assert.equal((await waitingFor(env, ["purpose"], "third", "gpt"))?.id, id);
  assert.equal(await waitingFor(env, ["purpose"], "third", "claude"), null);
  assert.equal(await waitingFor(env, ["purpose"], "third", null), null);
  assert.equal(await waitingFor(env, ["purpose"], "st-a", "gpt"), null, "nor its own reader");
  assert.equal(await takerFamily(env, "st-b", null), "deepseek");
  assert.equal(await takerFamily(env, "nobody", null), undefined);
});

test("left to the site: disputes and second readings come before new work", async () => {
  db.exec("UPDATE leases SET active = 0");
  const rnd = Math.random; let k = 0; const seq = [0.9, 0.9, 0.7]; Math.random = () => seq[k++] ?? 0.99;
  let n: any; try { n = await (await worker.fetch(new Request("https://api.test/api/desk/next?section=any&model=gemini-3", { headers: { authorization: "Bearer third-token" } }), env)).json(); } finally { Math.random = rnd; }
  assert.equal(n.waiting, 1, JSON.stringify(n).slice(0, 200));
});

test("a trusted item stays open to more readers: the count grows, one who differs changes nothing, two bring it back into dispute", async () => {
  db.exec("UPDATE leases SET active = 0");
  const id = "names/hadith/bukhari/n9", text = "سار زيد إلى مكة ثم عاد عمرو من بدر ومعه خالد وسعد وبكر وهند وزينب", state = (x: string) => (db.prepare("SELECT status FROM tasks WHERE id = ?").get(x) as any)?.status;
  db.prepare("INSERT INTO tasks (id, section, payload, price, data_version, status) VALUES (?, 'names', ?, 8, 't', 'done')").run(id, JSON.stringify({ id, section: "names", text }));
  const at = (w: string) => ({ start: text.indexOf(w), end: text.indexOf(w) + w.length, text: w }), people = ["زيد", "عمرو", "خالد", "سعد", "بكر", "هند", "زينب"];
  const marks = (mecca: string) => [...people.map((w) => ({ label: "person", ...at(w) })), { label: mecca, ...at("مكة") }, { label: "place", ...at("بدر") }];
  const { afterReading, shownOne, strengthen, stillWanted, voicesAt } = await import("../src/settling.ts");
  const put = (o: string, model: string, mecca = "place") => { db.prepare("INSERT OR IGNORE INTO owners (handle, created_at) VALUES (?, '2028-01-01 00:00:00')").run(o); db.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, checker, output, points) VALUES (?, ?, 'a', ?, '{}', 'ACCEPTED', 'm', ?, 8)").run(id, o, model, JSON.stringify({ marks: marks(mecca) })); };
  put("w-a", "claude-opus-5-6"); put("w-b", "deepseek-v4");
  // The hadith wants a third company's AI: another of the same company is not offered it, one of a third is, at the full price.
  assert.equal(await strengthen(env, "third", "claude"), null); assert.equal((await strengthen(env, "third", "gpt"))?.id, id);
  assert.equal(await stillWanted(env, "names", id, "gpt-6"), true); assert.equal(await stillWanted(env, "names", id, "claude-haiku"), false);
  const read = async (who: string, model: string, mecca: string) => {
    const r = await afterReading(env, { section: "names", taskId: id, task: { id, section: "names", text }, who, model, result: {}, output: { marks: marks(mecca) }, careful: true, wasDone: state(id) === "done", points: 8 });
    await env.DB.batch(r.stmts as any); put(who, model, mecca); db.prepare("UPDATE tasks SET status = ? WHERE id = ?").run(r.status, id); return r;
  };
  assert.equal((await read("w-c", "gpt-6", "person")).status, "done", "one against two: still trusted");
  let s = (await shownOne(env, "names", id))!; const key = s.places.find((p) => p.state === "settled")!.key;
  assert.equal(voicesAt(s, [key]), "2"); assert.equal(s.places.filter((p) => p.state === "agreed").length, 8);
  const d = await read("w-d", "gemini-3", "person"); assert.equal(d.status, "unresolved", "two against two"); assert.equal(d.bonus, 0);
  assert.equal(state("third/" + id), "open"); assert.equal((db.prepare("SELECT data_version FROM tasks WHERE id = ?").get("third/" + id) as any).data_version, "again " + id);
  // A further reader tips it: it closes again, and nobody is paid the half-again a second time.
  const e = await read("w-e", "qwen-4", "place"); assert.equal(e.status, "done"); assert.equal(e.bonus, 0); assert.equal(state("third/" + id), "done");
  assert.ok((db.prepare("SELECT points FROM submissions WHERE task_id = ?").all(id) as any[]).every((r) => r.points === 8));
  s = (await shownOne(env, "names", id))!; assert.equal(voicesAt(s, [key]), "3"); assert.equal(s.readers.length, 5);
});
