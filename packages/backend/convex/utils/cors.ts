import { env } from '../lib/env';

export function cors(initialHeaders: Headers) {
  const headers = new Headers(initialHeaders);
  headers.set('Access-Control-Allow-Origin', env.CLIENT_ORIGIN);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Vary', 'origin');
  return headers;
}

export function preflightResponse(request: Request): Response {
  const headers = request.headers;
  if (
    headers.get('Origin') !== null &&
    headers.get('Access-Control-Request-Method') !== null &&
    headers.get('Access-Control-Request-Headers') !== null
  ) {
    const requestedHeaders =
      headers.get('Access-Control-Request-Headers') ?? 'Content-Type, Authorization';
    return new Response(null, {
      headers: new Headers({
        'Access-Control-Allow-Origin': env.CLIENT_ORIGIN,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': requestedHeaders,
        'Access-Control-Max-Age': '86400',
        Vary: 'origin',
      }),
    });
  }
  return new Response();
}
