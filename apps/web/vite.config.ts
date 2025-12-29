import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type PluginOption } from 'vite';

/**
 * Reads embed manifest hash for script URL versioning.
 * In production builds, the manifest exists from the build pipeline.
 * In dev, falls back to 'dev' since embed may not be built.
 */
function getEmbedHash(): string {
  try {
    const manifestPath = path.resolve(__dirname, '../../apps/embed/dist/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    return manifest.hash ?? 'dev';
  } catch {
    return 'dev';
  }
}

// https://vite.dev/config/
const tw = tailwindcss() satisfies PluginOption;

// Dev-only image proxy to mirror Vercel rewrite for /_image
// Rewrites /_image/{storageId} to Convex HTTP endpoint
const devImageProxy = (): PluginOption => ({
  name: 'dev-image-proxy',
  configureServer(server) {
    server.middlewares.use('/_image', async (req, res) => {
      try {
        // Extract storageId from path (e.g., /xyzz222... after middleware strips /_image prefix)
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
        // Stream the image back to the browser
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
  define: {
    __EMBED_HASH__: JSON.stringify(getEmbedHash()),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@aery/ui': path.resolve(__dirname, '../../packages/ui/src'),
    },
  },
});
