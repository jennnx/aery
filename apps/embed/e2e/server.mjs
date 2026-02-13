import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

const host = '127.0.0.1';
const port = 4173;

const root = resolve('.');
const embedBundlePath = resolve(root, 'dist/index.iife.js');

function html(body) {
  return `<!doctype html><html><head><meta charset="utf-8"></head><body>${body}</body></html>`;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${host}:${port}`);

  if (url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }

  if (url.pathname === '/embed.js') {
    try {
      const bundle = await readFile(embedBundlePath);
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundle);
    } catch {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('missing embed bundle');
    }
    return;
  }

  // Return a valid same-origin page for pushState route tests.
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(html(''));
});

server.listen(port, host, () => {
  console.log(`[embed-e2e] http://${host}:${port}`);
});
