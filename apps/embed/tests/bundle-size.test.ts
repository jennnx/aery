import { describe, expect, it } from 'vitest';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const MAX_SIZE_BYTES = 8 * 1024;

function resolveBundlePath(): string {
  return join(__dirname, '..', 'dist', 'index.iife.js');
}

describe('embed bundle size budget', () => {
  it('does not exceed the 8KB budget', () => {
    const stats = statSync(resolveBundlePath());
    expect(stats.size).toBeLessThanOrEqual(MAX_SIZE_BYTES);
  });
});
