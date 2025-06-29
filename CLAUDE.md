# CLAUDE.md - Aery Zen Codebase Master Reference

## THE MOST IMPORTANT RULE

Before you make a git commit, create a sub agent and ask it to run:

```bash
pnpm check
pnpm test
pnpm test:e2e
```

This will run the code quality scripts.
You MUST instruct it to make sure it runs this at the project ROOT.
Additionally, instruct the subagent to attempt to fix issues if it has over 95% confidence in doing so.
If it doesn't, tell it to report back to you, and make a decision.

Run this procedure again until it reports that there are no issues, then run `claude-helper precommit`

## SECOND MOST IMPORTANT RULE

When creating "sub agents" to offload tasks to, you MUST include in their directions to read every CLAUDE.md file in the codebase. Otherwise, while _you_ may remember the important rules, the sub agent will not.

## THIRD MOST IMPORTANT RULE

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

### Tech Stack Overview

**Frontend (`apps/client/`)**

- Vue 3 with Composition API and TypeScript
- Pinia for state management
- Pinia Colada for data fetching
- Hono RPC for type-safe API communication
- Vue Router for routing
- Tailwind CSS v4 (without config file - styles in main.css)
- Vite for bundling
- Reka UI components (built on Radix Vue)
- Lucide Vue Next for icons

**Backend (`apps/server/`)**

- Node.js 22+ with TypeScript
- Hono framework with dependency injection
- PostgreSQL with Prisma ORM
- Redis for caching (ioredis)
- BullMQ for job queues
- WorkOS for authentication
- Resend for email
- Vercel AI SDK for multi-provider LLM support
- Rspack for production builds

**DevOps & Infrastructure**

- pnpm monorepo management
- Biome for code quality (monorepo-wide)
- GitHub for source control
- Frontend deployment: Cloudflare Workers
- Backend deployment: VPS (Hostinger) with Nginx

## Core Development Guidelines

### General Principles

1. **Type Safety First**: Every request/response validated with Zod
2. **Dependency Injection**: All services injected via Hono context
3. **Feature Modules**: Code organized by business domain
4. **Skinny Routes**: Routes contain minimal logic, delegate to services
5. **No Type Casting**: NEVER use `as` to cast to arbitrary types. TypeScript errors indicate real type mismatches that should be properly resolved through correct schema definitions and proper typing.

### Lint, Lint, Lint

- After 'completing' the user's task, make sure to lint/format/typecheck the codebase. You may not be done afterall.

### Monetization Model

- **Paid Tiers**: Launch, Pro, Teams with increased limits
- **AI Credits**: Consumed for quiz creation and AI-assisted editing
- **Leads per Month**: Covers AI processing for end-user interactions

### Getting Started

```bash
# Install dependencies
pnpm install

# Run development servers
pnpm dev

# Build for production
pnpm build

# Type checking
pnpm typecheck

# Code quality
pnpm check:fix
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

## Codebase Exploration Guidelines

**CRITICAL**: Making assumptions about the codebase configuration can break builds, corrupt databases, or create incompatible code. These are not "preferences" - they are critical architectural decisions that define how the entire system operates.

Before implementing anything, you MUST explore the codebase to understand its configuration. Examples include (but are not limited to):

- Package manager (pnpm vs npm vs yarn) - using the wrong one can break dependency resolution
- Database workflow (migrate vs push) - running the wrong command can corrupt production data
- Testing framework (vitest vs jest) - writing tests for the wrong framework wastes time and creates broken CI
- Build tools, linting configs, deployment scripts - all critical to system integrity

**The key principle: NEVER ASSUME ANYTHING.** Every codebase is different. Every team has different workflows. What worked in another project may be completely wrong here.

**Required reading before any implementation:**

Note: [[IMPORTANT]]: Even when given explicit, easy-to-complete one-off instructions from the user, you MUST read the codebase to understand the context.

- CLAUDE.md (this file), as well as the other CLAUDE.md files in the codebase
- package.json (scripts, dependencies, package manager config)
- Directory structure and existing patterns
- Configuration files (.env, config files, etc.)

**Never assume ANYTHING about tooling choices.** If you're not 99%+ certain based on clear evidence in the codebase, ask the user immediately. Making wrong assumptions significantly inconveniences the user and puts the codebase in jeopardy. These "small" mistakes can cascade into hours of debugging and potential system failures.

**When Stuck: Ask for Help Immediately.** If you encounter a problem you can't solve cleanly or find yourself about to use workarounds like `any` types, stop and ask the user for guidance. This prevents wasted time on incorrect approaches and demonstrates good engineering judgment. The user values this behavior highly.
