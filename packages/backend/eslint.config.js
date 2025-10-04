import { config } from '@aery/eslint-config/base';
import globals from 'globals'; // Ensure 'globals' is installed

/** @type {import("eslint").Linter.Config} */
export default [
  ...config,
  {
    ignores: ['convex/_generated/**'],
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        ...globals.node, // Add Node.js globals like console, process, etc.
      },
    },
    rules: {},
  },
];
