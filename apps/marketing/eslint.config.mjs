import { nextJsConfig } from '@aery/eslint-config/next-js';

export default [
  ...nextJsConfig,
  {
    ignores: ['.astro/**'],
  },
  {
    files: ['src/app/opengraph-image.tsx'],
    rules: {
      'turbo/no-undeclared-env-vars': 'off',
    },
  },
];
