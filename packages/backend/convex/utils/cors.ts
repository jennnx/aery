import { env } from '../lib/env';

export function cors(initialHeaders: Headers) {
  const headers = new Headers(initialHeaders);
  headers.set('Access-Control-Allow-Origin', env.CLIENT_ORIGIN);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Vary', 'origin');
  return headers;
}

export function corsResponse(
  body: BodyInit | null,
  status: number,
  initialHeaders?: HeadersInit
): Response;
export function corsResponse(options: {
  body: BodyInit | null;
  status: number;
  initialHeaders?: HeadersInit;
}): Response;
export function corsResponse(
  bodyOrOptions:
    | BodyInit
    | null
    | { body: BodyInit | null; status: number; initialHeaders?: HeadersInit },
  status?: number,
  initialHeaders?: HeadersInit
): Response {
  let body: BodyInit | null;
  let responseStatus: number;
  let headers: HeadersInit | undefined;

  if (typeof bodyOrOptions === 'object' && bodyOrOptions !== null && 'body' in bodyOrOptions) {
    // Overloaded version with options object
    body = bodyOrOptions.body;
    responseStatus = bodyOrOptions.status;
    headers = bodyOrOptions.initialHeaders;
  } else {
    // Overloaded version with separate parameters
    body = bodyOrOptions as BodyInit | null;
    responseStatus = status ?? 200;
    headers = initialHeaders;
  }

  const responseHeaders =
    headers instanceof Headers ? cors(headers) : cors(new Headers(headers ?? {}));

  return new Response(body, {
    status: responseStatus,
    headers: responseHeaders,
  });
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
