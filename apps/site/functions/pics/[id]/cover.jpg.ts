// A translated book's cover: a file of the site for the first books, else the one kept in a pack on GitHub, which the
// API Worker reads (tens of thousands of pictures do not fit in a site).
export const onRequest = async ({ request, env, params, next }: { request: Request; env: { API: { fetch(r: Request): Promise<Response> } }; params: { id: string }; next(): Promise<Response> }) => {
  const own = await next();
  if (own.ok && (own.headers.get("content-type") ?? "").startsWith("image/")) return own;
  return env.API.fetch(new Request(new URL("/api/cover/" + encodeURIComponent(params.id), request.url), { headers: { accept: "image/jpeg" } }));
};
