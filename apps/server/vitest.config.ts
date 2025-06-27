import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    alias: {
      $: path.resolve(__dirname, 'src'),
    },
    setupFiles: ['./test/setup.ts'],
    // Exclude integration tests by default
    exclude: [
      'node_modules',
      'dist',
      '**/*.integration.test.ts',
      '**/*.integration.test.js',
    ],
  },
});
