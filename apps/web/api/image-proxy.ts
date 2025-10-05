export const config = { runtime: 'edge' } as const;

const ONE_YEAR = 60 * 60 * 24 * 365;
const ONE_WEEK = 60 * 60 * 24 * 7;

function isAllowedConvexUrl(url: URL): boolean {
  const hostOk = url.hostname.endsWith('.convex.cloud');
  const pathOk = url.pathname.startsWith('/api/storage/');
  return hostOk && pathOk;
}

export default async function handler(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const upstreamParam = url.searchParams.get('u');
    if (!upstreamParam) {
      return new Response('Missing u param', { status: 400 });
    }
    let upstreamUrl: URL;
    try {
      upstreamUrl = new URL(upstreamParam);
    } catch {
      return new Response('Invalid URL', { status: 400 });
    }

    if (!isAllowedConvexUrl(upstreamUrl)) {
      return new Response('Upstream not allowed', { status: 400 });
    }

    const upstreamResp = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: { Accept: '*/*' },
      cache: 'no-store',
    });

    if (!upstreamResp.ok || !upstreamResp.body) {
      return new Response('Upstream fetch failed', {
        status: upstreamResp.status || 502,
      });
    }

    // Pass through content type/length when available
    const contentType =
      upstreamResp.headers.get('content-type') ?? 'application/octet-stream';
    const etag = upstreamResp.headers.get('etag');

    const headers = new Headers();
    headers.set('Content-Type', contentType);
    if (etag) headers.set('ETag', etag);
    // Strong CDN caching on Vercel
    headers.set(
      'Cache-Control',
      `public, max-age=0, s-maxage=${ONE_YEAR}, stale-while-revalidate=${ONE_WEEK}, immutable`
    );
    headers.set(
      'Vercel-CDN-Cache-Control',
      `public, max-age=${ONE_YEAR}, immutable`
    );
    headers.set('CDN-Cache-Control', `public, max-age=${ONE_YEAR}, immutable`);

    return new Response(upstreamResp.body, {
      status: 200,
      headers,
    });
  } catch {
    return new Response('Proxy error', { status: 500 });
  }
}
