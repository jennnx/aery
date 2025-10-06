import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
// Cast tailwindcss plugin to PluginOption to avoid TS type mismatches across Vite versions
const tw = tailwindcss() satisfies PluginOption;

// Dev-only image proxy to mirror Vercel rewrite for /_image
const devImageProxy = (): PluginOption => ({
  name: 'dev-image-proxy',
  configureServer(server) {
    server.middlewares.use('/_image', async (req, res) => {
      try {
        const url = new URL(req.url ?? '/_image', 'http://localhost');
        const upstreamParam = url.searchParams.get('u');
        if (!upstreamParam) {
          res.statusCode = 400;
          res.end('Missing u param');
          return;
        }

        let upstream: URL;
        try {
          upstream = new URL(upstreamParam);
        } catch {
          res.statusCode = 400;
          res.end('Invalid URL');
          return;
        }

        const hostOk = upstream.hostname.endsWith('.convex.cloud');
        const pathOk = upstream.pathname.startsWith('/api/storage/');
        if (!hostOk || !pathOk) {
          res.statusCode = 400;
          res.end('Upstream not allowed');
          return;
        }

        const upstreamResp = await fetch(upstream.toString(), {
          method: 'GET',
          headers: { Accept: '*/*' },
          cache: 'no-store',
        });

        if (!upstreamResp.ok || !upstreamResp.body) {
          res.statusCode = upstreamResp.status || 502;
          res.end('Upstream fetch failed');
          return;
        }

        const contentType =
          upstreamResp.headers.get('content-type') ??
          'application/octet-stream';
        const etag = upstreamResp.headers.get('etag');
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        if (etag) res.setHeader('ETag', etag);

        const buffer = Buffer.from(await upstreamResp.arrayBuffer());
        res.end(buffer);
      } catch {
        res.statusCode = 500;
        res.end('Proxy error');
      }
    });
  },
});

export default defineConfig({
  plugins: [tw, react(), devImageProxy()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@aery/ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@aery/types': path.resolve(__dirname, '../../packages/types/src'),
      '@aery/backend': path.resolve(__dirname, '../../packages/backend/convex'),
    },
  },
  server: {
    port: 5174,
  },
});
