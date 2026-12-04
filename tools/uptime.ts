// Is the site up? Each check must answer 200, with what it should hold, within 20 seconds. A failing check is
// tried again twice, a minute apart, before the site counts as down (a busy moment is not an outage).
//   node tools/uptime.ts [--out report.md]      exit 0 = up, 1 = down
// Run every 15 minutes by .github/workflows/uptime.yml, which opens an issue when the site is down.
import { writeFileSync } from "node:fs";

const SITE = process.env.SITE_URL ?? "https://dhadproject.org";
const ENTRY = "dict/0711IbnManzurIfriqi.LisanCarab.JK000880/e02771";
const checks: { name: string; path: string; ok: (body: string) => boolean }[] = [
  { name: "home page", path: "/", ok: (b) => b.includes("ضاد") },
  { name: "API", path: "/api/health", ok: (b) => JSON.parse(b).ok === true },
  { name: "database (live counts)", path: "/api/stats", ok: (b) => Array.isArray(JSON.parse(b).tasks) },
  { name: "texts on GitHub (a dictionary entry)", path: "/api/entry/" + encodeURIComponent(ENTRY), ok: (b) => String(JSON.parse(b).text ?? "").length > 20 },
];

async function once(c: (typeof checks)[number]): Promise<string | null> {
  const started = Date.now();
  try {
    const r = await fetch(SITE + c.path, { headers: { "user-agent": "dhad-uptime (github actions)" }, signal: AbortSignal.timeout(20_000) });
    const body = await r.text();
    if (r.status !== 200) return `answered ${r.status}: ${body.slice(0, 200)}`;
    if (!c.ok(body)) return `answered 200 but not with what it should hold: ${body.slice(0, 200)}`;
    return null;
  } catch (e) {
    return `${(e as Error).name === "TimeoutError" ? "no answer in 20 s" : String((e as Error).message ?? e)} (after ${Date.now() - started} ms)`;
  }
}

const out = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : null;
const failures: string[] = [];
for (const c of checks) {
  let why = await once(c);
  for (let i = 0; why && i < 2; i++) {
    console.log(`${c.name}: ${why}; trying again in a minute`);
    await new Promise((ok) => setTimeout(ok, Number(process.env.UPTIME_RETRY_MS ?? 60_000)));
    why = await once(c);
  }
  console.log(`${c.name}: ${why ?? "ok"}`);
  if (why) failures.push(`- **${c.name}** (${SITE}${c.path}): ${why}`);
}
const when = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";
const report = failures.length
  ? `The uptime check found the site down at ${when}. Each check below failed three times, a minute apart.\n\n${failures.join("\n")}\n\n` +
    `Where to look: the Cloudflare dashboard (Workers: dhad-api, Pages: dhad, D1: dhad), and \`npx wrangler tail dhad-api\`.\n` +
    `This issue closes by itself once every check passes again.`
  : `Every check passed at ${when}.`;
if (out) writeFileSync(out, report + "\n");
process.exit(failures.length ? 1 : 0);
