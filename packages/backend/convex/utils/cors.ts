import { env } from '../lib/env';

/**
 * Parses CLIENT_ORIGIN environment variable.
 * If it contains a comma, treats it as a comma-separated list.
 * Otherwise, treats it as a single origin.
 */
function getAllowedOrigins(): string[] {
  const clientOrigin = env.CLIENT_ORIGIN;
  if (clientOrigin.includes(',')) {
    return clientOrigin.split(',').map(origin => origin.trim());
  }
  return [clientOrigin];
}

/**
 * Gets the allowed origin for a given request.
 * Checks the request's Origin header against the allowed origins list.
 * Returns the matching origin if found, or the first allowed origin if no Origin header is present.
 */
function getAllowedOriginsForRequest(request: Request): string | null {
  const quizOrigin = env.QUIZ_RUNTIME_ORIGIN;
  const allowedOrigins = [...getAllowedOrigins(), quizOrigin];
  const requestOrigin = request.headers.get('Origin');

  // If no Origin header, return first allowed origin (same-origin requests)
  if (!requestOrigin) {
    return allowedOrigins[0] ?? null;
  }

  // Check if request origin matches any allowed origin
  if (allowedOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }

  // Origin not in allowed list - return null (will not set CORS header)
  return null;
}

export function cors(initialHeaders: Headers, request: Request) {
  const headers = new Headers(initialHeaders);
  const allowedOrigin = getAllowedOriginsForRequest(request);

  if (allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', allowedOrigin);
    headers.set('Access-Control-Allow-Credentials', 'true');
  }
  headers.set('Vary', 'origin');
  return headers;
}

export function corsResponse(
  body: BodyInit | null,
  status: number,
  request: Request,
  initialHeaders?: HeadersInit
): Response;
export function corsResponse(options: {
  body: BodyInit | null;
  status: number;
  request: Request;
  initialHeaders?: HeadersInit;
}): Response;
export function corsResponse(
  bodyOrOptions:
    | BodyInit
    | null
    | {
        body: BodyInit | null;
        status: number;
        request: Request;
        initialHeaders?: HeadersInit;
      },
  status?: number,
  request?: Request,
  initialHeaders?: HeadersInit
): Response {
  let body: BodyInit | null;
  let responseStatus: number;
  let headers: HeadersInit | undefined;
  let requestParam: Request;

  if (typeof bodyOrOptions === 'object' && bodyOrOptions !== null && 'body' in bodyOrOptions) {
    // Overloaded version with options object
    body = bodyOrOptions.body;
    responseStatus = bodyOrOptions.status;
    requestParam = bodyOrOptions.request;
    headers = bodyOrOptions.initialHeaders;
  } else {
    // Overloaded version with separate parameters
    // TypeScript ensures request is provided via overload resolution
    if (!request) {
      throw new Error('Request parameter is required');
    }
    body = bodyOrOptions as BodyInit | null;
    responseStatus = status ?? 200;
    requestParam = request;
    headers = initialHeaders;
  }

  const responseHeaders =
    headers instanceof Headers
      ? cors(headers, requestParam)
      : cors(new Headers(headers ?? {}), requestParam);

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
    const allowedOrigin = getAllowedOriginsForRequest(request);

    // If origin is not allowed, return empty response (browser will block)
    if (!allowedOrigin) {
      return new Response();
    }

    const requestedHeaders =
      headers.get('Access-Control-Request-Headers') ?? 'Content-Type, Authorization';
    return new Response(null, {
      headers: new Headers({
        'Access-Control-Allow-Origin': allowedOrigin,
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
