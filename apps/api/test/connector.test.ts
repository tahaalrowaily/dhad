// The chat connector: a person signs in from a chat app, and its AI takes, checks and sends a task, all through the Worker.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../src/index.ts";
import { goodReturn, seal, unseal } from "../src/oauth.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const db = new DatabaseSync(":memory:");
for (const m of readdirSync(here("../migrations/")).sort()) db.exec(readFileSync(here("../migrations/" + m), "utf8"));
const prep = (sql: string, args: unknown[] = []): any => ({ bind: (...v: unknown[]) => prep(sql, v), first: async () => (db.prepare(sql).get(...(args as any[])) as any) ?? null, all: async () => ({ results: db.prepare(sql).all(...(args as any[])) }), run: async () => db.prepare(sql).run(...(args as any[])) });
const base = { DB: { prepare: (sql: string) => prep(sql), batch: async (st: any[]) => { db.exec("BEGIN"); try { for (const s of st) await s.run(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; } } }, SITE_URL: "https://dhad.test", LEASE_HOURS: "6", MAX_OPEN_LEASES: "5" } as any;
const env = { ...base, GITHUB_CLIENT_ID: "gh-app", GITHUB_CLIENT_SECRET: "gh-secret", OAUTH_KEY: "a long random key" };
const PNG = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const u = String(input);
  if (u === "https://api.github.com/user") { const t = new Headers(init?.headers).get("authorization")?.slice(7) ?? ""; return t.startsWith("gho_") ? new Response(JSON.stringify({ login: t.slice(4), id: [...t].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) })) : new Response("{}", { status: 401 }); }
  if (u === "https://github.com/login/oauth/access_token") { const b = JSON.parse(init.body); return new Response(JSON.stringify(b.client_secret === "gh-secret" && b.code === "from-github" ? { access_token: "gho_layla" } : { error: "bad_verification_code" })); }
  if (u === "https://pictures.test/page.png") return new Response(PNG, { headers: { "content-type": "image/png" } });
  return real(input, init);
}) as typeof fetch;
const ctx = { waitUntil: () => {} } as any, call = (path: string, init: any = {}, e = env) => worker.fetch(new Request("https://dhad.test" + path, { redirect: "manual", ...init }), e, ctx);
const say = async (token: string, method: string, params?: unknown, path = "/mcp/work") => call(path, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
const use = async (token: string, name: string, args: unknown) => ((await (await say(token, "tools/call", { name, arguments: args })).json()) as any).result;

const { kinds, bio } = JSON.parse(readFileSync(here("fixtures/kinds.json"), "utf8")) as any;
const put = (t: any, price: number) => db.prepare("INSERT INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, ?, 'v')").run(t.id, t.section, JSON.stringify(t), price);
put(bio, 5);

const verifier = randomBytes(40).toString("base64url"), challenge = createHash("sha256").update(verifier).digest("base64url"), RU = "https://chat.example/callback";
let app = "", token = "";
const form = (o: Record<string, string>) => ({ method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(o).toString() });
const ask = (more: Record<string, string> = {}) => "/oauth/authorize?" + new URLSearchParams({ response_type: "code", client_id: app, redirect_uri: RU, state: "xyz", code_challenge: challenge, code_challenge_method: "S256", ...more });
async function agree() {
  const p = await call(ask()), html = await p.text(), cookie = p.headers.get("set-cookie")!.split(";")[0], box = /name="go" value="([^"]+)"/.exec(html)![1];
  const g = await call("/oauth/authorize", { ...form({ go: box }), headers: { "content-type": "application/x-www-form-urlencoded", cookie } });
  return { p, html, cookie, box, g };
}

test("without its secrets there is no sign-in, and the open tools still answer", async () => {
  assert.equal((await call("/.well-known/oauth-authorization-server", {}, base)).status, 404);
  assert.equal((await call("/oauth/register", { method: "POST", body: "{}" }, base)).status, 404);
  const l = await (await say("", "tools/list", undefined, "/mcp")).json() as any; assert.deepEqual(l.result.tools.map((t: any) => t.name), ["verify_quote", "scan_meter"]);
  assert.match(((await (await say("", "tools/call", { name: "take_task", arguments: { model: "x" } }, "/mcp")).json()) as any).error.message, /Unknown tool/);
});

test("a signed-out app is told where to sign in", async () => {
  const r = await say("", "initialize"); assert.equal(r.status, 401);
  assert.equal(r.headers.get("www-authenticate"), 'Bearer resource_metadata="https://dhad.test/.well-known/oauth-protected-resource/mcp/work"');
  const m = await (await call("/.well-known/oauth-protected-resource/mcp/work")).json() as any; assert.equal(m.resource, "https://dhad.test/mcp/work");
  const s = await (await call("/.well-known/oauth-authorization-server")).json() as any; assert.deepEqual(s.code_challenge_methods_supported, ["S256"]); assert.equal(s.issuer, m.authorization_servers[0]);
  assert.equal((await say("dhad_nonsense", "initialize")).status, 401); assert.equal((await say("wrong", "initialize")).status, 401);
});

test("an app may only send people back to its own address", async () => {
  for (const [u, ok] of [["https://a.example/cb", true], ["http://localhost:9000/cb", true], ["http://127.0.0.1/cb", true], ["cursor://anysphere.cursor-mcp/oauth/callback", true], ["http://a.example/cb", false], ["javascript:alert(1)", false], ["data:text/html,x", false], ["https://u:p@a.example/", false], ["https://a.example/#x", false], ["nothing", false]] as [string, boolean][]) assert.equal(goodReturn(u), ok, u);
  assert.equal((await call("/oauth/register", { method: "POST", body: JSON.stringify({ redirect_uris: ["http://a.example/cb"] }) })).status, 400);
  const r = await call("/oauth/register", { method: "POST", body: JSON.stringify({ client_name: "Chat <b>App</b>", redirect_uris: [RU, "http://127.0.0.1/cb"] }) }); assert.equal(r.status, 201); app = ((await r.json()) as any).client_id;
  const far = await call(ask({ redirect_uri: "https://evil.example/callback" })); assert.equal(far.status, 400); assert.equal(far.headers.get("location"), null);
  assert.equal((await call(ask({ client_id: "made-up" }))).status, 400);
  assert.equal((await call(ask({ redirect_uri: "http://127.0.0.1:53211/cb" }))).status, 200); // another port of the same computer
  assert.match((await call(ask({ code_challenge: "" }))).headers.get("location")!, /error=invalid_request/);
});

test("the person agrees on our page, GitHub says who they are, and the app gets a token of ours", async () => {
  const { p, html, cookie, box, g } = await agree();
  assert.equal(p.headers.get("x-frame-options"), "DENY"); assert.match(html, /Chat &#60;b&#62;App/); assert.doesNotMatch(html, /<b>App/); assert.match(html, /chat\.example/);
  assert.equal((await call("/oauth/authorize", form({ go: box }))).status, 400); // another browser
  const to = new URL(g.headers.get("location")!); assert.equal(to.origin + to.pathname, "https://github.com/login/oauth/authorize"); assert.equal(to.searchParams.get("scope"), null);
  const state = to.searchParams.get("state")!;
  assert.equal((await call(`/oauth/callback?code=from-github&state=${state}`)).status, 400);
  assert.match((await call(`/oauth/callback?error=access_denied&state=${state}`, { headers: { cookie } })).headers.get("location")!, /error=access_denied/);
  const back = new URL((await call(`/oauth/callback?code=from-github&state=${state}`, { headers: { cookie } })).headers.get("location")!);
  assert.equal(back.origin + back.pathname, RU); assert.equal(back.searchParams.get("state"), "xyz"); const code = back.searchParams.get("code")!; assert.doesNotMatch(code, /gho_/);
  const trade = (more: Record<string, string>) => call("/oauth/token", form({ grant_type: "authorization_code", code, client_id: app, redirect_uri: RU, code_verifier: verifier, ...more }));
  assert.equal((await trade({ code_verifier: "wrong" })).status, 400); assert.equal((await trade({ client_id: "other" })).status, 400); assert.equal((await trade({ redirect_uri: "https://evil.example/" })).status, 400);
  const t = await (await trade({})).json() as any; assert.match(t.access_token, /^dhad_/); assert.doesNotMatch(JSON.stringify(t), /gho_|layla/); token = t.access_token;
  const again = await (await call("/oauth/token", form({ grant_type: "refresh_token", refresh_token: t.refresh_token, client_id: app }))).json() as any; assert.match(again.access_token, /^dhad_/);
  assert.equal((await call("/oauth/token", form({ grant_type: "refresh_token", refresh_token: t.access_token, client_id: app }))).status, 400);
  assert.equal(((await (await say(again.access_token, "tools/call", { name: "my_work", arguments: {} })).json()) as any).result.content[0].text.includes('"layla"'), true);
});

test("a box of one kind never opens as another, nor after its time", async () => {
  const b = await seal(env, "code", { t: "x" }, 60); assert.equal((await unseal(env, "code", b)).t, "x"); assert.equal(await unseal(env, "access", b), null);
  assert.equal(await unseal(env, "code", await seal(env, "code", { t: "x" }, -1)), null); assert.equal(await unseal({ ...env, OAUTH_KEY: "another" }, "code", b), null);
});

test("a task from taking to acceptance, with no file and no lease to carry", async () => {
  const k = kinds.gist, t = { ...k.task, image: "https://pictures.test/page.png" }; put(t, k.price);
  const hello = await (await say(token, "initialize", { protocolVersion: "2025-06-18" })).json() as any; assert.match(hello.result.instructions, /never write Quran or hadith from memory/);
  const list = await (await say(token, "tools/list")).json() as any; assert.equal(list.result.tools.length, 7); for (const x of list.result.tools) { assert.ok(x.description.length > 30); assert.equal(x.inputSchema.type, "object"); }
  assert.match((await use(token, "check_answer", { task: t.id, answer: k.right })).content[0].text, /do not hold this task/);
  const got = await use(token, "take_task", { task: t.id, model: "claude-opus-5" }); assert.equal(got.isError, false, got.content[0].text);
  assert.match(got.content[0].text, /check_answer/); assert.ok(got.content[1].text.length > 300); assert.equal(JSON.parse(got.content[2].text).task.id, t.id); assert.deepEqual(got.content[3], { type: "image", data: Buffer.from(PNG).toString("base64"), mimeType: "image/png" });
  assert.match((await use(token, "my_work", {})).content[0].text, new RegExp(t.id));
  const no = JSON.parse((await use(token, "check_answer", { task: t.id, answer: k.wrong })).content[0].text); assert.equal(no.verdict, "REJECTED");
  const yes = JSON.parse((await use(token, "submit_answer", { task: t.id, answer: JSON.stringify(k.right), model: "claude-opus-5" })).content[0].text); assert.equal(yes.verdict, "ACCEPTED", yes.reason); assert.match(yes.page, /^https:\/\/dhad\.test\//);
  assert.equal((db.prepare("SELECT owner, agent FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED'").get(t.id) as any).owner, "layla");
});

test("a door is asked for by name, and a task is given back with a reason", async () => {
  const k = kinds.takhrij; put(k.task, k.price);
  const got = await use(token, "take_task", { door: "hadith", model: "claude-opus-5" }); assert.equal(got.isError, false, got.content[0].text); assert.equal(JSON.parse(got.content[2].text).task.id, k.task.id);
  assert.equal((await use(token, "take_task", { door: "garden", model: "x" })).isError, true);
  assert.equal((await use(token, "release_task", { task: k.task.id, note: "" })).isError, true);
  assert.equal((await use(token, "release_task", { task: k.task.id, note: "The other books are not in my reach." })).isError, false);
  assert.equal((db.prepare("SELECT status FROM tasks WHERE id = ?").get(k.task.id) as any).status, "open");
});
