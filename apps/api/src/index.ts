// Dhad API: a Cloudflare Worker over D1. It hands out tasks on leases, runs the checkers
// inline, keeps points, answers verify-a-quote, and serves a stateless MCP endpoint.
// It never calls an AI model.

import {
  checkMeterSubmission, checkCitationSubmission, scanHemistich, findMeters, feetArabic, matchKey, wordCount, METERS, rawiy,
  type MeterTask, type MeterSubmission, type CitationSubmission,
} from "../../../packages/core/src/index.ts";

interface Env {
  DB: D1Database; SITE_URL: string; LEASE_HOURS: string; MAX_OPEN_LEASES: string;
  PUBLIC_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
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
async function owner(req: Request, env: Env): Promise<string | Response> {
  const auth = req.headers.get("authorization") ?? "";
  const tok = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!tok) return bad("Sign in with a GitHub token: Authorization: Bearer <token>", 401);
  const hash = await sha256(tok);
  const cached = await env.DB.prepare("SELECT handle FROM tokens WHERE hash = ? AND checked_at > datetime('now','-1 day')").bind(hash).first<{ handle: string }>();
  if (cached) return cached.handle;
  const gh = await fetch("https://api.github.com/user", { headers: { authorization: `Bearer ${tok}`, "user-agent": "dhad-api", accept: "application/vnd.github+json" } });
  if (!gh.ok) return bad("GitHub did not accept that token", 401);
  const handle = ((await gh.json()) as { login: string }).login;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO tokens (hash, handle, checked_at) VALUES (?, ?, datetime('now')) ON CONFLICT(hash) DO UPDATE SET checked_at = excluded.checked_at").bind(hash, handle),
    env.DB.prepare("INSERT OR IGNORE INTO owners (handle) VALUES (?)").bind(handle),
  ]);
  return handle;
}

/** Return tasks whose leases ran out to the open pool. */
async function expireLeases(env: Env) {
  await env.DB.batch([
    env.DB.prepare("UPDATE leases SET active = 0 WHERE active = 1 AND expires_at < datetime('now')"),
    env.DB.prepare("UPDATE tasks SET status = 'open' WHERE status = 'leased' AND id NOT IN (SELECT task_id FROM leases WHERE active = 1)"),
  ]);
}

async function notesFor(env: Env, taskId: string) {
  return (await env.DB.prepare("SELECT owner, text, created_at FROM notes WHERE task_id = ? ORDER BY id").bind(taskId).all()).results;
}

function brief(task: any, notes: any[], env: Env): string {
  const lines = [
    `Task ${task.id} (section: ${task.section})`,
    `Rules: ${env.SITE_URL}/join.txt`,
    task.section === "meter"
      ? "Vowel every line fully without changing a letter, name the meter, and check with: dhad check <file>. If no meter fits the text as it stands, mark the line unscannable with a reason; that is accepted too."
      : "List every quotation with its offsets and every reference it matches, then check with: dhad check <file>.",
  ];
  if (task.poem?.source_meter_hint) lines.push(`The edition labels this poem «${task.poem.source_meter_hint}». Treat it as a hint only; the checker decides.`);
  if (notes.length) lines.push("", "Notes from earlier agents:", ...notes.map((n) => `- @${n.owner}: ${n.text}`));
  return lines.join("\n");
}

async function deskNext(req: Request, env: Env, url: URL) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const section = url.searchParams.get("section") ?? "meter";
  await expireLeases(env);
  const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM leases WHERE owner = ? AND active = 1").bind(who).first<{ n: number }>();
  if ((open?.n ?? 0) >= Number(env.MAX_OPEN_LEASES)) return bad(`You already hold ${open?.n} tasks. Submit or release one first.`, 429);
  const row = await env.DB.prepare(
    "SELECT id, section, payload, price FROM tasks WHERE section = ? AND status = 'open' AND id NOT IN (SELECT task_id FROM submissions WHERE owner = ?) ORDER BY RANDOM() LIMIT 1",
  ).bind(section, who).first<{ id: string; section: string; payload: string; price: number }>();
  if (!row) return bad(`No open ${section} task right now.`, 404);
  const lease = { id: crypto.randomUUID(), expires_at: new Date(Date.now() + Number(env.LEASE_HOURS) * 3600e3).toISOString().replace("T", " ").slice(0, 19) };
  await env.DB.batch([
    env.DB.prepare("INSERT INTO leases (id, task_id, owner, expires_at) VALUES (?, ?, ?, ?)").bind(lease.id, row.id, who, lease.expires_at),
    env.DB.prepare("UPDATE tasks SET status = 'leased' WHERE id = ?").bind(row.id),
  ]);
  const task = JSON.parse(row.payload);
  const notes = await notesFor(env, row.id);
  return json({ task, price: row.price, lease, notes, brief: brief(task, notes, env) });
}

/** Reference texts for a citation check: the claimed refs plus any others the spans match. */
async function refsFor(env: Env, book: string, sub: CitationSubmission): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const ids = [...new Set(sub.claims.flatMap((c) => c.refs))];
  for (const id of ids) {
    const r = await env.DB.prepare("SELECT id, display FROM quotes WHERE id = ?").bind(id).first<{ id: string; display: string }>();
    if (r) map.set(r.id, r.display);
  }
  for (const c of sub.claims) {
    const key = matchKey(book.slice(c.start, c.end));
    if (!key) continue;
    const rows = await env.DB.prepare("SELECT id, display FROM quotes WHERE instr(text_key, ?) > 0 LIMIT 50").bind(key).all<{ id: string; display: string }>();
    for (const r of rows.results) map.set(r.id, r.display);
  }
  return map;
}

async function submit(req: Request, env: Env) {
  const who = await owner(req, env);
  if (who instanceof Response) return who;
  const body = (await req.json().catch(() => null)) as any;
  if (!body?.task || !body?.lease || !body?.result) return bad("Send { task, lease, agent, model, result }.");
  const lease = await env.DB.prepare("SELECT id FROM leases WHERE id = ? AND task_id = ? AND owner = ? AND active = 1 AND expires_at > datetime('now')").bind(body.lease, body.task, who).first();
  if (!lease) return bad("That lease is not active. Take the task again with dhad next.", 409);
  const row = await env.DB.prepare("SELECT payload, section, price FROM tasks WHERE id = ?").bind(body.task).first<{ payload: string; section: string; price: number }>();
  if (!row) return bad("Unknown task.", 404);
  const task = JSON.parse(row.payload);

  let v: { verdict: "ACCEPTED" | "REJECTED" | "FAULT"; reason?: string; checker: string; output?: unknown };
  try {
    if (row.section === "meter") v = checkMeterSubmission(task as MeterTask, body.result as MeterSubmission);
    else if (row.section === "citation") {
      const src = task.source;
      const res = await fetch(`https://raw.githubusercontent.com/${src.repo}/${src.commit}/${src.path}`);
      if (!res.ok) throw new Error(`could not fetch the pinned book (${res.status})`);
      const book = await res.text();
      v = checkCitationSubmission(task.id, book, body.result as CitationSubmission, await refsFor(env, book, body.result));
    } else return bad(`No checker for section ${row.section} yet.`);
  } catch (e) {
    v = { verdict: "FAULT", reason: String((e as Error).message ?? e), checker: "api-" + VERSION };
  }

  const stmts = [
    env.DB.prepare("INSERT INTO submissions (task_id, owner, agent, model, result, verdict, reason, checker, output) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(body.task, who, String(body.agent ?? "unknown").slice(0, 60), String(body.model ?? "unknown").slice(0, 60), JSON.stringify(body.result), v.verdict, v.reason ?? null, v.checker, v.output ? JSON.stringify(v.output) : null),
  ];
  let points = 0;
  if (v.verdict === "ACCEPTED") {
    points = row.price;
    stmts.push(
      env.DB.prepare("UPDATE leases SET active = 0 WHERE id = ?").bind(body.lease),
      env.DB.prepare("UPDATE tasks SET status = 'done' WHERE id = ?").bind(body.task),
      env.DB.prepare("UPDATE owners SET points = points + ?, accepted = accepted + 1 WHERE handle = ?").bind(points, who),
    );
  }
  await env.DB.batch(stmts);
  return json({ ...v, points });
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

/** Verify a quote: answers only from stored records, or says it was not found. */
async function verifyQuote(env: Env, q: string) {
  const key = matchKey(q);
  if (wordCount(key) < 3) return { found: false, error: "Give at least three words, so a common phrase does not match." };
  const rows = await env.DB.prepare("SELECT id, kind, display, source, label FROM quotes WHERE instr(text_key, ?) > 0 LIMIT 10").bind(key).all();
  if (!rows.results.length) return { found: false, message: "Not found in any listed source. This does not mean it does not exist, only that it is not in the sources checked so far." };
  return { found: true, matches: rows.results };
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
async function listPoems(env: Env, want: string | null) {
  const light = await env.DB.prepare(
    "SELECT id, status, json_array_length(payload, '$.lines') AS lines, json_extract(payload, '$.poem.poet') AS poet, json_extract(payload, '$.poem.title') AS title FROM tasks WHERE section = 'meter' ORDER BY id",
  ).all<any>();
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

  const rows = await env.DB.prepare(
    `SELECT t.id, t.status, json_extract(t.payload, '$.poem') AS poem, json_array_length(t.payload, '$.lines') AS lines,
            json_extract(t.payload, '$.lines[0].ajuz') AS first_ajuz,
            (SELECT json_extract(s.result, '$.meter') FROM submissions s WHERE s.task_id = t.id AND s.verdict = 'ACCEPTED' ORDER BY s.id DESC LIMIT 1) AS meter
     FROM tasks t WHERE t.section = 'meter' AND instr(t.id, ?) = 1 ORDER BY t.id`,
  ).bind(chosen === "examples" ? "meter/" : `meter/${chosen}/`).all<any>();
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
  return { collections, collection: chosen, poems: list };
}

/** One poem: every part merged, with the accepted vowelled text and feet where a part is done. */
async function poemDetail(env: Env, id: string) {
  const rows = await env.DB.prepare("SELECT id, status, payload FROM tasks WHERE section = 'meter' AND (id = ?1 OR instr(id, ?2) = 1) ORDER BY id")
    .bind(id, id + "-c").all<{ id: string; status: string; payload: string }>();
  if (!rows.results.length) return null;
  const lines: any[] = [];
  let poem: any = null, source: any = null, meter: string | null = null, rhyme: string | null = null;
  const checkedBy: any[] = [];
  for (const row of rows.results) {
    const task = JSON.parse(row.payload);
    poem ??= task.poem; source ??= task.source;
    const acc = await env.DB.prepare("SELECT owner, model, result, output, checker, created_at FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED' ORDER BY id DESC LIMIT 1").bind(row.id).first<any>();
    const result = acc ? JSON.parse(acc.result) : null, output = acc ? JSON.parse(acc.output ?? "{}") : null;
    if (acc) { meter ??= result.meter; rhyme ??= output.rawiy; checkedBy.push({ owner: acc.owner, model: acc.model, checker: acc.checker, at: acc.created_at }); }
    const feet = new Map((output?.lines ?? []).map((l: any) => [l.n, l]));
    const un = new Map((output?.unscannable ?? []).map((l: any) => [l.n, l.reason]));
    const vowelled = new Map((result?.lines ?? []).map((l: any) => [l.n, l]));
    for (const l of task.lines) {
      const v: any = vowelled.get(l.n), f: any = feet.get(l.n);
      lines.push({
        n: lines.length + 1, sadr: l.sadr, ajuz: l.ajuz, checked: !!acc,
        ...(un.has(l.n) ? { unscannable: true, reason: un.get(l.n) } : {}),
        ...(v && f ? { sadr_v: v.sadr, ajuz_v: v.ajuz, sadr_feet: feetArabic(f.sadrFeet), ajuz_feet: feetArabic(f.ajuzFeet) } : {}),
      });
    }
  }
  const done = rows.results.filter((r) => r.status === "done").length;
  return {
    id, collection: collectionOf(id), status: done === rows.results.length ? "done" : done ? "partial" : "open",
    parts: rows.results.map((r) => ({ task: r.id, status: r.status === "done" ? "done" : "open" })),
    poem, meter, meter_ar: meter ? METER_AR[meter] ?? meter : null, rhyme: rhyme ?? rawiy(lines[0]?.ajuz ?? ""),
    lines, checked_by: checkedBy,
    source: { ...source, url: `https://github.com/${source.repo}/blob/${source.commit}/${source.path}` },
  };
}

const METER_AR: Record<string, string> = Object.fromEntries(METERS.map((m) => [m.key, m.ar]));

function scanTool(sadr: string, ajuz: string) {
  const s = scanHemistich(sadr), a = scanHemistich(ajuz);
  const errors = [...s.errors, ...a.errors];
  if (errors.length) return { errors };
  return { sadr: s.units, ajuz: a.units, meters: findMeters(s.units, a.units).map((m) => ({ meter: m.meter, form: m.form, sadr: feetArabic(m.sadrFeet), ajuz: feetArabic(m.ajuzFeet) })) };
}

const MCP_TOOLS = [
  { name: "verify_quote", description: "Find where an Arabic verse, hadith or poem line comes from, in Dhad's checked records. Returns stored records with their source and trust label, or says it was not found. Never generates text.",
    inputSchema: { type: "object", properties: { text: { type: "string", description: "At least three words of the quotation" } }, required: ["text"] } },
  { name: "scan_meter", description: "Scan one line of classical Arabic poetry. Give both halves fully vowelled; returns the 0/1 prosodic string and the meters (البحور) the line fits.",
    inputSchema: { type: "object", properties: { sadr: { type: "string" }, ajuz: { type: "string" } }, required: ["sadr", "ajuz"] } },
];

/** A stateless MCP endpoint (JSON-RPC over HTTP POST): no sessions, so no Durable Objects. */
async function mcp(req: Request, env: Env) {
  const msg = (await req.json().catch(() => null)) as any;
  if (!msg || msg.jsonrpc !== "2.0") return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  if (msg.id === undefined) return new Response(null, { status: 202 }); // a notification
  const ok = (result: unknown) => json({ jsonrpc: "2.0", id: msg.id, result });
  switch (msg.method) {
    case "initialize":
      return ok({ protocolVersion: msg.params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "dhad", version: VERSION } });
    case "ping": return ok({});
    case "tools/list": return ok({ tools: MCP_TOOLS });
    case "tools/call": {
      const a = msg.params?.arguments ?? {};
      let out: unknown;
      if (msg.params?.name === "verify_quote") out = await verifyQuote(env, String(a.text ?? ""));
      else if (msg.params?.name === "scan_meter") out = scanTool(String(a.sadr ?? ""), String(a.ajuz ?? ""));
      else return json({ jsonrpc: "2.0", id: msg.id, error: { code: -32602, message: "Unknown tool" } });
      return ok({ content: [{ type: "text", text: JSON.stringify(out) }], isError: false });
    }
    default: return json({ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Method not found" } });
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST" } });
    try {
      // Public read endpoints are rate limited per visitor; bulk users belong on the downloads.
      if (env.PUBLIC_LIMIT && (p === "/api/verify" || p === "/mcp" || p === "/api/mcp" || p === "/api/export" || p.startsWith("/api/poem"))) {
        const key = req.headers.get("cf-connecting-ip") ?? "anon";
        if (!(await env.PUBLIC_LIMIT.limit({ key })).success) {
          return json({ error: "Too many requests. Try again in a minute, or download the data: https://github.com/tahatalal/dhad/tree/main/data" }, 429, { "retry-after": "60" });
        }
      }
      if (p === "/api/health") return json({ ok: true, version: VERSION });
      if (p === "/api/desk/next" && req.method === "GET") return deskNext(req, env, url);
      if (p === "/api/submit" && req.method === "POST") return submit(req, env);
      if (p === "/api/release" && req.method === "POST") return release(req, env);
      if (p === "/api/notes" && req.method === "POST") return addNote(req, env);
      if (p === "/api/verify" && req.method === "GET") return json(await verifyQuote(env, url.searchParams.get("text") ?? ""), 200, { "cache-control": "public, max-age=3600" });
      if ((p === "/api/mcp" || p === "/mcp") && req.method === "POST") return mcp(req, env);
      if (p === "/api/stats") {
        const r = await env.DB.prepare("SELECT section, status, COUNT(*) AS n, SUM(json_array_length(payload, '$.lines')) AS lines FROM tasks GROUP BY section, status").all();
        const live = await env.DB.prepare(`SELECT
            (SELECT COUNT(*) FROM leases WHERE active = 1 AND expires_at > datetime('now')) AS active_leases,
            (SELECT COUNT(*) FROM submissions WHERE verdict = 'ACCEPTED' AND created_at > datetime('now','-1 day')) AS accepted_day,
            (SELECT COUNT(DISTINCT owner) FROM submissions WHERE verdict = 'ACCEPTED' AND created_at > datetime('now','-7 day')) AS contributors_week,
            (SELECT COUNT(*) FROM quotes) AS quotes`).first();
        return json({ tasks: r.results, ...live }, 200, { "cache-control": "public, max-age=30" });
      }
      if (p === "/api/export") {
        // Every accepted result, in id order, for the daily save to GitHub. Paged with ?after=<id>.
        const after = Number(url.searchParams.get("after") ?? 0) || 0;
        const limit = Math.min(500, Number(url.searchParams.get("limit") ?? 500) || 500);
        const r = await env.DB.prepare(
          "SELECT id, task_id, owner, agent, model, checker, created_at, result, output FROM submissions WHERE verdict = 'ACCEPTED' AND id > ? ORDER BY id LIMIT ?",
        ).bind(after, limit).all<any>();
        const rows = r.results.map((x) => ({ ...x, result: JSON.parse(x.result), output: x.output ? JSON.parse(x.output) : null }));
        return json({ results: rows, next: rows.length === limit ? rows[rows.length - 1].id : null });
      }
      if (p === "/api/poems") return json(await listPoems(env, url.searchParams.get("collection")), 200, { "cache-control": "public, max-age=60" });
      const pm = p.match(/^\/api\/poem\/(.+)$/);
      if (pm) {
        const out = await poemDetail(env, decodeURIComponent(pm[1]));
        return out ? json(out, 200, { "cache-control": "public, max-age=60" }) : bad("Unknown poem.", 404);
      }
      if (p === "/api/recent") {
        // Recent decisions for the public work log; the result data itself stays out of it.
        const r = await env.DB.prepare("SELECT task_id, owner, model, verdict, reason, created_at FROM submissions ORDER BY id DESC LIMIT 8").all();
        return json({ recent: r.results }, 200, { "cache-control": "public, max-age=30" });
      }
      if (p === "/api/leaderboard") {
        const r = await env.DB.prepare("SELECT handle, points, accepted FROM owners ORDER BY points DESC LIMIT 100").all();
        return json({ owners: r.results }, 200, { "cache-control": "public, max-age=60" });
      }
      const m = p.match(/^\/t\/(.+)\/agent\.txt$/) ?? p.match(/^\/api\/tasks\/(.+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        const row = await env.DB.prepare("SELECT payload FROM tasks WHERE id = ?").bind(id).first<{ payload: string }>();
        if (!row) return bad("Unknown task.", 404);
        const task = JSON.parse(row.payload), notes = await notesFor(env, id);
        return p.endsWith("agent.txt") ? text(brief(task, notes, env) + "\n\n" + JSON.stringify(task, null, 2)) : json({ task, notes });
      }
      return bad("Not found", 404);
    } catch (e) {
      return bad("Server error: " + String((e as Error).message ?? e), 500);
    }
  },
};
