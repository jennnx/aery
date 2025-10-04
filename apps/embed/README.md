# Aery Embed Loader

This package builds the embed loader script that customers paste into their websites to display Aery quizzes.

## Architecture

- **Loader**: Vanilla TypeScript compiled to ES2015 IIFE for maximum compatibility
- **Bundler**: tsdown 0.15.6 (Rust-based, blazing fast)
- **Output**: `dist/index.global.js` (minified, single file)
- **Config**: `tsdown.config.ts` for build settings

## Scripts

- `pnpm dev`: Watch mode with minification
- `pnpm build`: Production build
- `pnpm check-size`: Validate bundle size against 8 KB budget
- `pnpm lint`: Run ESLint
- `pnpm check-types`: TypeScript type checking

## Usage

The built script will be deployed to `cdn.tryaery.com/embed/v1.js` and customers will include it like:

```html
<div
  class="aery-embed"
  data-aery-slug="my-quiz-slug"
  data-aery-mode="inline"
></div>
<script async src="https://cdn.tryaery.com/embed/v1.js"></script>
```

## Implementation Status

- [x] Package scaffold
- [ ] Container scanning
- [ ] Iframe injection
- [ ] postMessage height protocol
- [ ] Event callbacks
- [ ] Security (origin validation)
