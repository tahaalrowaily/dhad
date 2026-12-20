// Every address that is not a file or one of the older functions: the site's pages, drawn here (apps/site/src).
import { handle } from "../src/app.js";

export const onRequest = async ({ request, env, next, waitUntil }) => (await handle(request, env, { cache: caches.default, waitUntil })) ?? next();
