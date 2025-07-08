# CLAUDE.md - Aery Zen Codebase Master Reference

## THE MOST IMPORTANT RULE

This is a typescript codebase.

Never -- and I mean _truly_, **NEVER** -- use the `any` type when defining a type.
If you are having trouble, stop and ask the user for help. If an `any` is ever committed to the codebase, you are risking a significant threat to the user's job security. Keep this in mind.

## Project Overview

Aery (codename: Zen) is a B2B AI SaaS platform that helps businesses create high-conversion lead magnets with just a few clicks. The platform enables businesses to automatically generate intelligent quizzes that capture and qualify leads through AI-powered dynamic responses and scoring.

### Key Features

- Create lead magnets automatically via AI that understands your business and audience
- Edit lead magnets effortlessly with a natural chat-based workflow
- Deploy lead magnets to your website with a simple JS embed or hosted solution
- Automatic lead scoring to prioritize the most qualified prospects
- Advanced insights including conversion rates and performance metrics
- CRM integrations (HubSpot and CSV export)

## Technical Architecture

### Monorepo Structure

```
/
├── apps/
│   ├── client/     # Vue 3 SPA frontend
│   └── server/     # Hono TypeScript backend
├── packages/       # Shared packages (if any)
├── docs/          # Documentation
└── package.json   # Root monorepo config
```

### Lint, Lint, Lint

- Always run `pnpm check` or `pnpm check:fix` after you finish editing a file

### Testing with Playwright MCP

To test authenticated pages with Playwright MCP:
```bash
# 1. Start test servers
pnpm playwright:setup &

# 2. Navigate to: http://localhost:8282/test/login/e2e-test-user-regular
# 3. Test the app (you're now authenticated)

# 4. Clean up
pkill -f "pnpm playwright:setup"
```

### Common Tasks

1. **Creating new features**: Use the Aery CLI
2. **Adding routes**: Use `aery()` factory for type safety
3. **Database changes**: Update Prisma schema, run `pnpm db:push`
4. **Background jobs**: Create with CLI, dispatch from services
5. **AI features**: Inject models via context, use AI SDK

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

The application is in active development with the following recent features:

- Business profile creation and AI-powered profiling
- Multi-provider LLM integration with Vercel AI SDK
- Job queue implementation for background processing
- Initial UI components and layouts

For specific implementation details, refer to the individual CLAUDE.md files in each app directory.

**Required reading before any implementation:**

Note: [[IMPORTANT]]: Even when given explicit, easy-to-complete one-off instructions from the user, you MUST read the codebase to understand the context.

- CLAUDE.md (this file), as well as the other CLAUDE.md files in the codebase
- package.json (scripts, dependencies, package manager config)
- Directory structure and existing patterns
- Configuration files (.env, config files, etc.)

**When Stuck: Ask for Help Immediately.** If you encounter a problem you can't solve cleanly or find yourself about to use workarounds like `any` types, stop and ask the user for guidance. This prevents wasted time on incorrect approaches and demonstrates good engineering judgment. The user values this behavior highly.
