// Opens an address a volunteer's AI brought, so the program can read it for itself (core source.ts). Only what anyone
// can open: https, no signing in, text or an archive.org record; at most a few MB and a few seconds. Nothing of the
// page is kept but what the comparison says.
import { archiveRecord, pageWords, placeKey, type Opened } from "../../../packages/core/src/source.ts";

const MAX_BYTES = 3_000_000, WAIT_MS = 12_000, UA = "dhad-source-check (+https://dhadproject.org/join.txt)";

async function read(url: string, accept: string): Promise<{ res: Response; bytes: Uint8Array } | string> {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    let at = url, res: Response;
    // Each redirect is looked at before it is followed: it must lead to a public https address too.
    for (let k = 0; ; k++) {
      res = await fetch(at, { headers: { "user-agent": UA, accept }, redirect: "manual", signal: stop.signal });
      const to = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!to) break;
      const next = new URL(to, at).href; await res.body?.cancel();
      if (k >= 4 || (!placeKey(next) && !/^https:\/\/([a-z0-9-]+\.)*archive\.org\//.test(next))) return "it leads elsewhere";
      at = next;
    }
    if (!res.ok) { await res.body?.cancel(); return `answer ${res.status}`; }
    const parts: Uint8Array[] = []; let n = 0; const r = res.body?.getReader();
    while (r && n < MAX_BYTES) { const { done, value } = await r.read(); if (done) break; parts.push(value); n += value.length; }
    if (n >= MAX_BYTES) await r?.cancel();
    const bytes = new Uint8Array(n); let p = 0; for (const x of parts) { bytes.set(x, p); p += x.length; }
    return { res, bytes };
  } catch (e) { return stop.signal.aborted ? "no answer in time" : "no answer"; } finally { clearTimeout(t); }
}
/** The page's letters: old Arabic pages are not all UTF-8, and say so in their header or their first lines. */
function decode(bytes: Uint8Array, type: string): string {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 2048)), cs = (/charset=["']?([\w-]+)/i.exec(type) ?? /charset=["']?([\w-]+)/i.exec(head))?.[1] ?? "utf-8";
  try { return new TextDecoder(cs).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}

export async function openPage(url: string): Promise<Opened> {
  const key = placeKey(url);
  if (!key) return { ok: false, why: "not a public https address" };
  if (key.startsWith("archive:")) {
    const got = await read(`https://archive.org/metadata/${encodeURIComponent(key.slice(8))}`, "application/json");
    if (typeof got === "string") return { ok: false, why: got };
    try { return archiveRecord(key.slice(8), JSON.parse(new TextDecoder().decode(got.bytes))); } catch { return { ok: false, why: "its record could not be read" }; }
  }
  const kinds = "text/html,text/plain,application/json;q=0.8,*/*;q=0.1";
  let got = await read(url.trim(), kinds);
  // A small site that drops one call often answers the next.
  if (got === "no answer" || (typeof got === "string" && /^answer 5/.test(got))) { await new Promise((r) => setTimeout(r, 1500)); got = await read(url.trim(), kinds); }
  if (typeof got === "string") return { ok: false, why: got };
  const type = got.res.headers.get("content-type") ?? "";
  if (!/^(text\/|application\/(xhtml|xml|json|tei))/i.test(type)) return { ok: false, ...(/^application\/pdf/i.test(type) ? { file: true as const } : {}), why: `it is a file (${type.split(";")[0] || "unknown"}), not a page of text` };
  const raw = decode(got.bytes, type);
  return { ok: true, text: /^text\/plain|json/i.test(type) ? raw : pageWords(raw) };
}
