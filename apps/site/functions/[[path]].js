// Every address that is not a file or one of the older functions: the site's pages, drawn here (apps/site/src).
import { handle } from "../src/app.js";

// The chat connector's signed-in address and its sign-in (apps/api/src/connector.ts, oauth.ts) are the API's.
const API = /^\/(?:mcp\/|oauth\/|\.well-known\/oauth-)/;

export const onRequest = async ({ request, env, next, waitUntil }) => API.test(new URL(request.url).pathname) ? env.API.fetch(request) : (await handle(request, env, { cache: caches.default, waitUntil })) ?? next();
