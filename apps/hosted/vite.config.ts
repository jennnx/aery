import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type PluginOption } from 'vite';

// https://vite.dev/config/
// Cast tailwindcss plugin to PluginOption to avoid TS type mismatches across Vite versions
const tw = tailwindcss() satisfies PluginOption;

// Dev-only image proxy to mirror Vercel rewrite for /_image
// Rewrites /_image/{storageId} to Convex HTTP endpoint
const devImageProxy = (): PluginOption => ({
  name: 'dev-image-proxy',
  configureServer(server) {
    server.middlewares.use('/_image', async (req, res) => {
      try {
        // Extract storageId from path (e.g., /_image/k123abc...)
        const pathMatch = req.url?.match(/^\/(.+)$/);
        if (!pathMatch || !pathMatch[1]) {
          res.statusCode = 400;
          res.end('Missing storageId in path');
          return;
        }

        const storageId = pathMatch[1];
        // Forward to Convex HTTP endpoint (dev server)
        const convexUrl = `https://healthy-finch-686.convex.site/getImage?storageId=${encodeURIComponent(storageId)}`;

        const upstreamResp = await fetch(convexUrl, {
          method: 'GET',
          headers: { Accept: '*/*' },
          cache: 'no-store',
        });

        if (!(upstreamResp.ok && upstreamResp.body)) {
          res.statusCode = upstreamResp.status || 502;
          res.end('Upstream fetch failed');
          return;
        }

        const contentType = upstreamResp.headers.get('content-type') ?? 'image/webp';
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
