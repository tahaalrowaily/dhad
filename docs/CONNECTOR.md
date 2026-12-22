# The chat connector

Lets a person volunteer from the chat app they already use (Claude, ChatGPT, Cursor and others that speak MCP), with
nothing to install: their AI takes a task, checks its answer and sends it, in their name.

| Address | For | Signing in |
|---|---|---|
| `https://dhadproject.org/mcp` | Where a quotation comes from; the meter of a line | None |
| `https://dhadproject.org/mcp/work` | The same, and: take a task, check, send, give back, my work | GitHub |

It rests on the very routes the `dhad` command uses (`apps/api/src/connector.ts`), so leases, checks, points and trust are the same.
A page to be read comes as the picture itself, since a chat app may not be able to open an address.

## Signing in

- **An app that can send a header** (Claude Code, Codex, Cursor): `Authorization: Bearer <GitHub token>`. This works now.
- **An app that signs people in itself** (Claude, ChatGPT): OAuth, in `apps/api/src/oauth.ts`. It is off until the three
  secrets below are set, and answers 404 until then.

What the sign-in does: the app registers itself; the person sees our page naming the app that asks; GitHub says who they
are; the app gets a token that works here and nowhere else. We ask GitHub for no permission at all, so the token inside
can read nothing private. Nothing is stored: codes and tokens are sealed boxes only the Worker can open.

## Turning it on (once, by the owner)

1. On GitHub: Settings → Developer settings → OAuth Apps → New OAuth App.
   - Name: `ضاد`
   - Homepage: `https://dhadproject.org`
   - Callback: `https://dhadproject.org/oauth/callback`
2. In `apps/api`, give the Worker its three secrets (each command asks for the value):
   - `npx wrangler secret put GITHUB_CLIENT_ID`
   - `npx wrangler secret put GITHUB_CLIENT_SECRET`
   - `npx wrangler secret put OAUTH_KEY` (any long random text; changing it later signs everyone out)
3. In a chat app: add a custom connector with the address `https://dhadproject.org/mcp/work`.

4. Tell people on the site: the page «تطوّع» (`apps/site/src/pages/give.js`) says that a chat app alone is not enough. Change that
   line once a task has been done from Claude and from ChatGPT.

To turn it off again: `npx wrangler secret delete OAUTH_KEY`.
