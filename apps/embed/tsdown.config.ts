import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['./src/index.ts'],
  format: ['iife'],
  platform: 'browser',
  target: 'es2015',
  dts: false,
  minify: true,
  sourcemap: false,
  clean: true,
  outDir: './dist',
  globalName: 'AeryEmbed',
  onSuccess: 'node scripts/generate-manifest.mjs',
});
