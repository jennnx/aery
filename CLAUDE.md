# CLAUDE.md - Aery Zen Codebase Master Reference

> Last updated: January 29, 2025

## Technical Architecture

### Monorepo Structure

```
/
├── apps/
│   ├── client/     # Vue 3 SPA frontend
│   │   └── CLAUDE.md  # Client-specific information
│   └── server/     # Hono TypeScript backend
│       └── CLAUDE.md  # Server-specific information
├── packages/       # Shared packages (if any)
├── docs/          # Documentation
└── package.json   # Root monorepo config
```

### Lint, Lint, Lint

- Always run `pnpm check:fix` after you finish editing a file

### Testing with Playwright MCP

You can use the Playwright MCP tool to get a browser context for testing and viewing UI changes.
However, the tool requires some special setup. Please refer to the [Playwright MCP documentation](./docs/playwright-mcp-tools.md) for more details.

### Code Quality Scripts

**Development (applies fixes):**

- `pnpm lint` - Lint and fix code issues
- `pnpm format` - Format code
- `pnpm check:fix` - Run all checks with fixes

**Validation (no fixes, for CI):**

- `pnpm typecheck` - Type checking only
- `pnpm check` - All checks without fixes

### Testing

- Frontend: Vitest for unit tests, Playwright for E2E
- Backend: Vitest with test factories and helpers
- Mock AI SDK functions in tests
- Integration tests available for real API calls

## Current Development Status

- Still in development. Things are subject to change and will break as we continue to build.
