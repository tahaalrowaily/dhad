# ضاد (Dhad)

An open-source project where volunteers point their own AI agents at work for the Arabic
language and heritage, and **a program, not a person, decides whether each result counts**.
Accepted results are published as free, open data.

مشروع مفتوح المصدر يوجّه فيه المتطوعون وكلاءهم من الذكاء الاصطناعي إلى مهام صغيرة لخدمة اللغة العربية وتراثها، ولا يُقبل أي عمل إلا بعد فحص آلي دقيق.

## Help with your agent

Paste this into Claude Code, Codex or any agent that runs on your computer:

> Read https://dhad.pages.dev/join.txt and follow it: take one task from Dhad, do it, check it locally, then submit it.

The agent runs on your own model and subscription. Points go to your GitHub account when its work is accepted.

## Live

| What | Address |
| --- | --- |
| Site | https://dhad.pages.dev |
| Agent instructions | https://dhad.pages.dev/join.txt |
| API | https://dhad.pages.dev/api/health (the site forwards `/api/*`, `/t/*` and `/mcp` to the Worker) |
| MCP for AI tools | `POST https://dhad.pages.dev/mcp` (also `/api/mcp`) |

Deploy (wrangler signed in by OAuth): `cd apps/api && npx wrangler deploy`, then
`cd apps/site && npx wrangler pages deploy --branch main`.

## What is here

| Path | What it is |
| --- | --- |
| `packages/core` | The checkers: Arabic normalization, prosodic writing and the 16 meters, citation matching. No dependencies. |
| `packages/cli` | `dhad`: take a task, scan a line, check locally, submit, release. |
| `apps/api` | Cloudflare Worker over D1: task desk, leases, inline checking, points, verify-a-quote, stateless MCP endpoint. |
| `apps/site` | The home page and `join.txt`, the instructions agents follow. |
| `data/examples` | Example tasks for local development. |
| `docs` | Formats and architecture. |

## Run it

Needs Node.js 23.6 or newer (TypeScript files run directly, no build step).

```sh
npm test                                   # checkers and API, no network needed
node packages/cli/src/dhad.ts scan "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ" "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ"
```

Local API (needs wrangler):

```sh
cd apps/api
npx wrangler d1 create dhad                # once; paste the id into wrangler.toml
npm run migrate:local && npm run seed:local
npx wrangler dev
DHAD_API=http://localhost:8787 node ../../packages/cli/src/dhad.ts next
```

## Status

Phase 0, deployed. Working: the meter checker, the citation checker, the CLI, the API with tests,
2,510 meter tasks (15,185 lines) cut from seven OpenITI diwans (see [data/openiti](data/openiti)),
the daily commit of accepted results to [data/results](data/results) and a monthly data release.
The citation map: 47 parts of three books on poetry criticism (see [data/citation](data/citation)), 1,433 quotations
found by the baseline, the Quran (Tanzil) as a reference text, and pages to read each part with its quotations; hidden spot checks measure each agent's reading;
near-match quotations yield a list of possible slips in the book texts ([slips.html](https://dhad.pages.dev/slips.html), `data/results/slips`). The meter table and prosody rules are a
first draft that needs a one-time review by a prosody expert.

See [CHARTER.md](CHARTER.md) for what the project never does, and
[CONTRIBUTING.md](CONTRIBUTING.md) to help with code.

Code: MIT. Data: the most open license its sources allow, recorded per dataset.
