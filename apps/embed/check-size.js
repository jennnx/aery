import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MAX_SIZE_KB = 8; // 8 KB budget as specified in embed architecture docs

const filePath = join(__dirname, 'dist/index.iife.js');
const stats = statSync(filePath);
const sizeKB = (stats.size / 1024).toFixed(2);

console.log(`📦 Bundle size: ${sizeKB} KB (budget: ${MAX_SIZE_KB} KB)`);

if (stats.size > MAX_SIZE_KB * 1024) {
  console.error(
    `❌ Bundle exceeds size budget by ${(sizeKB - MAX_SIZE_KB).toFixed(2)} KB`
  );
  process.exit(1);
}

console.log('✅ Bundle size within budget');
