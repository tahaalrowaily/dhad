// Signing in from a chat app (OAuth 2.1 for the connector, connector.ts). The app sends its person here, they agree on
// our own page, GitHub says who they are, and the app gets a token of ours that works in Dhad and nowhere else.
// Nothing is stored: every code and token is a sealed box (AES-GCM) only this Worker can open. The person's GitHub token
// stays inside the box, asks GitHub for no permission at all, and is used for one question: who is this?
//
// Off until its three secrets are set (docs/CONNECTOR.md): GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, OAUTH_KEY.

export interface OAuthEnv { SITE_URL: string; GITHUB_CLIENT_ID?: string; GITHUB_CLIENT_SECRET?: string; OAUTH_KEY?: string }
export const oauthOn = (env: OAuthEnv) => !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && env.OAUTH_KEY);
/** Where a signed-out app is told to sign its person in. */
export const signInAt = (env: OAuthEnv) => `${env.SITE_URL}/.well-known/oauth-protected-resource/mcp/work`;

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u: Uint8Array) => { let s = ""; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const keyOf = async (env: OAuthEnv) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", enc.encode(env.OAUTH_KEY!)), "AES-GCM", false, ["encrypt", "decrypt"]);

/** A box of one kind, good for so many seconds (0 = for good). A box of one kind never opens as another. */
export async function seal(env: OAuthEnv, kind: string, data: object, seconds: number): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12)), body = enc.encode(JSON.stringify({ ...data, ...(seconds ? { exp: Date.now() + seconds * 1000 } : {}) }));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(kind) }, await keyOf(env), body)), out = new Uint8Array(12 + ct.length);
  out.set(iv); out.set(ct, 12); return b64(out);
}
export async function unseal(env: OAuthEnv, kind: string, s: string): Promise<any | null> {
  try {
    const u = un64(s), d = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12), additionalData: enc.encode(kind) }, await keyOf(env), u.slice(12))));
    return d.exp && d.exp < Date.now() ? null : d;
  } catch { return null; }
}

const ACCESS = "dhad_", REFRESH = "dhadr_", DAY = 86400;
/** The GitHub token behind a bearer token: ours is opened, any other is taken as GitHub's own. Null = ours, but no longer good. */
export async function githubToken(env: OAuthEnv, tok: string): Promise<string | null> {
  if (!tok.startsWith(ACCESS)) return tok;
  return oauthOn(env) ? (await unseal(env, "access", tok.slice(ACCESS.length)))?.t ?? null : null;
}

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" } });
const wrong = (error: string, say: string, status = 400) => json({ error, error_description: say }, status);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const loop = (u: URL) => u.protocol === "http:" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname);
/** Where an app may be sent back to: its own https address, a program on the person's own computer, or an app's own scheme. */
export function goodReturn(s: unknown): s is string {
  if (typeof s !== "string" || s.length > 500) return false;
  let u: URL; try { u = new URL(s); } catch { return false; }
  if (u.hash || u.username || u.password) return false;
  return u.protocol === "https:" || loop(u) || (/^[a-z][a-z0-9.+-]{2,}:$/.test(u.protocol) && !/^(http|javascript|data|vbscript|file|blob|about|ftp|ws|wss):$/.test(u.protocol));
}
/** The address asked for is one the app registered; a program on the person's computer may come back on another port. */
const sameReturn = (asked: string, known: string[]) => known.some((k) => { if (k === asked) return true; try { const a = new URL(asked), b = new URL(k); return loop(a) && loop(b) && a.hostname === b.hostname && a.pathname === b.pathname; } catch { return false; } });

const COOKIE = "__Host-dhad-in", nonceOf = (req: Request) => new RegExp(`(?:^|; )${COOKIE}=([A-Za-z0-9_-]+)`).exec(req.headers.get("cookie") ?? "")?.[1] ?? "";
function pageHtml(title: string, body: string, status = 200, cookie = "") {
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3f3ef;color:#15171b;font:18px/1.8 "IBM Plex Sans Arabic",system-ui,sans-serif}main{max-width:460px;padding:32px 24px}.n{font-size:44px;font-weight:700;line-height:1.3;margin:0 0 20px}h1{font-size:27px;line-height:1.5;margin:0 0 10px}p{margin:0 0 14px;color:#4a4e57}bdi{color:#15171b;font-weight:600}
button{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:10px;background:#15171b;color:#fff;font:600 18px/1.4 inherit;font-family:inherit;cursor:pointer}button:focus-visible{outline:3px solid #d6361b;outline-offset:2px}small{display:block;margin-top:16px;font-size:15px;color:#5b5f68}
@media(prefers-color-scheme:dark){body{background:#0f1115;color:#f0eee8}p,small{color:#a5a9b2}bdi{color:#f0eee8}button{background:#f0eee8;color:#15171b}}</style><main><p class="n">ضاد</p>${body}</main></html>`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'", ...(cookie ? { "set-cookie": cookie } : {}) } });
}
const stop = (say: string) => pageHtml("ضاد", `<h1>لم يكتمل الدخول</h1><p>${say}</p>`, 400);
const go = (to: string, q: Record<string, string>) => { const u = new URL(to); for (const [k, v] of Object.entries(q)) if (v) u.searchParams.set(k, v); return new Response(null, { status: 302, headers: { location: u.href, "cache-control": "no-store", "referrer-policy": "no-referrer" } }); };

/** Every address of the sign-in; null when the path is not one of them, or while it is off. */
export async function oauth(req: Request, env: OAuthEnv, url: URL): Promise<Response | null> {
  const p = url.pathname, site = env.SITE_URL;
  if (!/^\/(oauth\/|\.well-known\/oauth-)/.test(p)) return null;
  if (!oauthOn(env)) return json({ error: "Not found" }, 404);
  if (/^\/\.well-known\/oauth-protected-resource(\/mcp\/work)?$/.test(p)) return json({ resource: site + "/mcp/work", authorization_servers: [site], bearer_methods_supported: ["header"], resource_name: "Dhad ضاد" });
  if (p === "/.well-known/oauth-authorization-server") return json({ issuer: site, authorization_endpoint: site + "/oauth/authorize", token_endpoint: site + "/oauth/token", registration_endpoint: site + "/oauth/register", response_types_supported: ["code"], response_modes_supported: ["query"], grant_types_supported: ["authorization_code", "refresh_token"], code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"], authorization_response_iss_parameter_supported: true });

  if (p === "/oauth/register" && req.method === "POST") {
    const b = (await req.json().catch(() => null)) as any, uris = b?.redirect_uris;
    if (!Array.isArray(uris) || !uris.length || uris.length > 8 || !uris.every(goodReturn)) return wrong("invalid_redirect_uri", "Give one to eight https, loopback or app-scheme redirect_uris.");
    const name = String(b.client_name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    return json({ client_id: await seal(env, "client", { u: uris, n: name }, 0), client_id_issued_at: Math.floor(Date.now() / 1000), client_name: name, redirect_uris: uris, grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" }, 201);
  }

  // Our own page, before GitHub's: GitHub knows one app, ours, so only here is a person told which app is asking.
  if (p === "/oauth/authorize" && req.method === "GET") {
    const q = url.searchParams, cid = q.get("client_id") ?? "", c = await unseal(env, "client", cid), ru = q.get("redirect_uri") ?? c?.u?.[0] ?? "";
    if (!c || !goodReturn(ru) || !sameReturn(ru, c.u)) return stop("هذا البرنامج غير مسجل عندنا، أو يطلب العودة إلى عنوان غير عنوانه. ابدأ من برنامجك مرة أخرى.");
    const state = q.get("state") ?? "";
    if (q.get("response_type") !== "code") return go(ru, { error: "unsupported_response_type", state });
    if (!/^[\w-]{43}$/.test(q.get("code_challenge") ?? "") || q.get("code_challenge_method") !== "S256") return go(ru, { error: "invalid_request", error_description: "PKCE with S256 is required", state });
    const nonce = b64(crypto.getRandomValues(new Uint8Array(18))), box = await seal(env, "ask", { cid, ru, state: state.slice(0, 1000), ch: q.get("code_challenge"), nonce }, 600), u = new URL(ru), back = u.protocol === "https:" ? u.hostname : loop(u) ? "حاسوبك" : u.protocol.slice(0, -1);
    return pageHtml("الدخول إلى ضاد", `<h1>${c.n ? `<bdi>${esc(c.n)}</bdi> يطلب أن يعمل باسمك` : "برنامج يطلب أن يعمل باسمك"}</h1><p>يأخذ المهام، ويرسل ما أنجزه، ويُكتب العمل باسم حسابك في GitHub.</p><p>لا يصل إلى مستودعاتك ولا إلى بريدك الخاص. وبعد الدخول تعود إلى <bdi>${esc(back)}</bdi>.</p><form method="post" action="/oauth/authorize"><input type="hidden" name="go" value="${box}"><button>أكمل بحساب GitHub</button></form><small>لم تطلب هذا؟ أغلق الصفحة، ولا يحدث شيء.</small>`, 200, `${COOKIE}=${nonce}; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=Lax`);
  }
  if (p === "/oauth/authorize" && req.method === "POST") {
    const a = await unseal(env, "ask", String((await req.formData().catch(() => null))?.get("go") ?? ""));
    if (!a || a.nonce !== nonceOf(req)) return stop("انتهت مهلة هذه الصفحة. ابدأ من برنامجك مرة أخرى.");
    const { exp, ...rest } = a;
    return go("https://github.com/login/oauth/authorize", { client_id: env.GITHUB_CLIENT_ID!, redirect_uri: site + "/oauth/callback", state: await seal(env, "github", rest, 600) });
  }
  if (p === "/oauth/callback" && req.method === "GET") {
    const a = await unseal(env, "github", url.searchParams.get("state") ?? "");
    if (!a || a.nonce !== nonceOf(req)) return stop("انتهت المهلة، أو بدأ الدخول من متصفح آخر. ابدأ من برنامجك مرة أخرى.");
    const code = url.searchParams.get("code");
    if (!code) return go(a.ru, { error: "access_denied", state: a.state, iss: site });
    const r = await fetch("https://github.com/login/oauth/access_token", { method: "POST", headers: { accept: "application/json", "content-type": "application/json", "user-agent": "dhad-api" }, body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: site + "/oauth/callback" }) });
    const t = ((await r.json().catch(() => null)) as any)?.access_token;
    if (!t) return go(a.ru, { error: "server_error", error_description: "GitHub did not confirm the sign-in", state: a.state, iss: site });
    return go(a.ru, { code: await seal(env, "code", { t, cid: a.cid, ru: a.ru, ch: a.ch }, 120), state: a.state, iss: site });
  }

  if (p === "/oauth/token" && req.method === "POST") {
    const f = new URLSearchParams(await req.text()), kind = f.get("grant_type"), cid = f.get("client_id") ?? "";
    let t = "";
    if (kind === "authorization_code") {
      const c = await unseal(env, "code", f.get("code") ?? "");
      if (!c || c.cid !== cid || (f.get("redirect_uri") && f.get("redirect_uri") !== c.ru)) return wrong("invalid_grant", "That code is not good for this app, or its two minutes passed.");
      const ch = b64(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(f.get("code_verifier") ?? ""))));
      if (ch !== c.ch) return wrong("invalid_grant", "code_verifier does not match the code_challenge.");
      t = c.t;
    } else if (kind === "refresh_token") {
      const r = f.get("refresh_token") ?? "", c = r.startsWith(REFRESH) ? await unseal(env, "refresh", r.slice(REFRESH.length)) : null;
      if (!c || c.cid !== cid) return wrong("invalid_grant", "Sign in again.");
      t = c.t;
    } else return wrong("unsupported_grant_type", "authorization_code or refresh_token");
    return json({ access_token: ACCESS + (await seal(env, "access", { t }, 30 * DAY)), token_type: "Bearer", expires_in: 30 * DAY, refresh_token: REFRESH + (await seal(env, "refresh", { t, cid }, 365 * DAY)) });
  }
  return json({ error: "Not found" }, 404);
}
