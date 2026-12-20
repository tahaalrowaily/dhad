// Asking the API. A busy database answers 503 for a moment: ask again before giving up.
import { HOST } from "./kit.js";

export class Missing extends Error {}
export class Busy extends Error {}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** env.ip: the reader's address and the page, so the API's limit on heavy questions counts each reader's page alone: a page asks
 * several things at once, and someone (or a search engine) who opens many pages is not turned away.
 * The answer of an API address, or null when there is no such thing. */
export async function api(env, path) {
  for (let i = 0; ; i++) {
    let r = null;
    try { r = await env.API.fetch(new Request(HOST + path, { headers: { accept: "application/json", ...(env.ip ? { "cf-connecting-ip": env.ip } : {}) } })); } catch (e) { if (i >= 3) throw new Busy(path); }
    if (r?.ok) { const d = JSON.parse((await r.text()).replace(/&nbsp;/g, "\u00a0")); return d?.error ? null : d; }
    if (r && (r.status === 404 || r.status === 400)) return null;
    if (i >= 3) throw new Busy(path + " " + (r?.status ?? ""));
    await wait(250 * (i + 1));
  }
}
/** The same, but a page can do without it: numbers beside a text, never the text itself. env.thin: the page lacks something the
 * API was too busy to give, so it is not kept as if it were whole (app.js). */
export const maybe = (env, path) => api(env, path).catch(() => { env.thin = true; return null; });

const kept = new Map();
/** Numbers and lists many pages show, kept for a few minutes; the old answer stands in while the API is busy. */
export async function often(env, path, ms = 300e3) {
  const k = kept.get(path), now = Date.now(); if (k && now - k.at < ms) return k.d;
  try { const d = await api(env, path); kept.delete(path); kept.set(path, { at: now, d }); if (kept.size > 60) kept.delete(kept.keys().next().value); return d; } catch (e) { if (k) return k.d; env.thin = true; return null; }
}
export const enc = (id) => id.split("/").map(encodeURIComponent).join("/");
/** Links an agent confirmed between this unit and a passage of another book, of one kind. */
export const links = async (env, task) => (await maybe(env, "/api/links?task=" + encodeURIComponent(task)))?.links ?? [];
/** How many tasks of each kind wait, and how many are done. */
export async function waiting(env) {
  const s = await often(env, "/api/stats"), open = {}, done = {};
  for (const t of s?.tasks ?? []) { if (t.status === "done") done[t.section] = (done[t.section] ?? 0) + t.n; else open[t.section] = (open[t.section] ?? 0) + t.n; }
  return { open, done, stats: s };
}
