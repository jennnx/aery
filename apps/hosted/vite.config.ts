import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type PluginOption } from 'vite';
import ogHandler, { getSlug as getOgSlug } from './api/og';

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

// Dev-only metadata injector to mirror Vercel rewrite for /q/:slug -> /api/og
// so Open Graph previews can be tested locally.
const devOgProxy = (): PluginOption => ({
  name: 'dev-og-proxy',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url) return next();

      const requestUrl = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
      const isOgRequest =
        requestUrl.pathname === '/api/og' || requestUrl.pathname.startsWith('/q/');
      if (!isOgRequest) return next();

      if (!requestUrl.searchParams.get('slug')) {
        const slugFromPath = getOgSlug(requestUrl);
        if (slugFromPath) requestUrl.searchParams.set('slug', slugFromPath);
      }

      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') headers.set(key, value);
        else if (Array.isArray(value)) {
          for (const v of value) headers.append(key, v);
        }
      }

      try {
        const response = await ogHandler(
          new Request(requestUrl.toString(), {
            method: req.method ?? 'GET',
            headers,
          })
        );

        res.statusCode = response.status;
        for (const [key, value] of response.headers.entries()) {
          res.setHeader(key, value);
        }

        const buffer = Buffer.from(await response.arrayBuffer());
        res.end(buffer);
        return;
      } catch (error) {
        console.error('OG proxy failed', error);
        res.statusCode = 500;
        res.end('OG proxy failed');
        return;
      }
    });
  },
});

export default defineConfig(({ mode }) => {
  // LOAD ENV VARS: This ensures the Node process (and your middleware)
  // can see VITE_CONVEX_URL from your .env file.
  const env = loadEnv(mode, process.cwd(), '');
  process.env.VITE_CONVEX_URL = env.VITE_CONVEX_URL;
  process.env.CONVEX_URL = env.CONVEX_URL;

  return {
    plugins: [tw, react(), devImageProxy(), devOgProxy()],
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
  };
});
