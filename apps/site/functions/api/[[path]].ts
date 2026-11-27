// Pass the request to the API Worker through the service binding.
export const onRequest = ({ request, env }: { request: Request; env: { API: { fetch(r: Request): Promise<Response> } } }) =>
  env.API.fetch(request);
