import { readFileSync, writeFileSync } from 'node:fs';

const bundlePath = './dist/index.iife.js';
const manifestPath = './dist/manifest.json';

const content = readFileSync(bundlePath, 'utf8');

// Use Web Crypto API (available in Node.js 16+)
const encoder = new TextEncoder();
const data = encoder.encode(content);
const hashBuffer = await crypto.subtle.digest('SHA-256', data);
const hashArray = Array.from(new Uint8Array(hashBuffer));
const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
const hash = hashHex.substring(0, 8);

const manifest = {
  hash,
  size: content.length,
  buildTime: new Date().toISOString(),
};

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`✓ Generated embed manifest: v1-${hash}.js`);
