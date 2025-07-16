import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      NODE_ENV: 'test',
    },
    alias: {
      $: path.resolve(__dirname, 'src'),
    },
    setupFiles: ['./test/setup.ts'],
    // Only include integration tests
    include: ['**/*.integration.test.ts', '**/*.integration.test.js'],
    // Longer timeout for API calls
    testTimeout: 60000,
  },
});
