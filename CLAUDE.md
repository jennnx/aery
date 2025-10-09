# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Aery** is a B2B SaaS platform for AI-driven marketing automation. It generates fully branded, high-converting lead-gen quizzes from company URLs using AI agents trained on industry best practices. Features include:
- AI-powered quiz generation with intelligent brainstorming and editor agents
- Canva-style editor with conversational AI for quick iterations
- Dynamic personalized results via LLM synthesis
- One-click publishing to embeddable widget or hosted page
- CRM/ESP integrations (HubSpot, Salesforce, Pipedrive, Klaviyo, Mailchimp)
- Built-in lead qualification and analytics platform

**Target:** SMB and mid-market marketing teams in SaaS companies. MVP launching September 30, 2025.

## Common Commands

All commands should be run from the repository root:

```bash
pnpm -w dev              # Start all dev processes (Vite, Convex)
pnpm -w build            # Compile all packages
pnpm -w lint             # Run Biome linter
pnpm -w format           # Run Biome formatter
pnpm -w types            # Typecheck via Turborepo
pnpm -w check-fix        # Lint with auto-fix, format, then typecheck
pnpm -w test             # Run all tests
```

**Critical:** Always run `pnpm -w check-fix` before committing to ensure linters and formatters pass.

### Running Single Tests

```bash
# In apps/web
cd apps/web
pnpm test              # Run all tests
pnpm test:watch        # Watch mode
pnpm test:ui           # Vitest UI

# In packages/backend
cd packages/backend
pnpm test
```

## Architecture Overview

### Stack
- **Backend:** Convex (deployed on Convex)
- **Frontend:** React 19 + Vite + React Router v7 (deployed on Vercel)
- **Monorepo:** pnpm workspaces + Turborepo
- **Auth:** WorkOS with custom RS256 JWT
- **Styling:** Tailwind CSS v4 + shadcn/ui components
- **AI:** Vercel AI SDK v5 with OpenRouter
- **Linting/Formatting:** Biome (replaces ESLint + Prettier)

### Workspace Structure

```
apps/
  web/          Main SaaS editor app (React Router, WorkOS auth)
  hosted/       Public quiz runtime (quiz.tryaery.com)
  embed/        Embeddable widget runtime (cdn.tryaery.com)
  marketing/    Marketing site

packages/
  backend/      Convex backend functions, schema, and types
  ui/           Shared shadcn/ui components
  quiz-ui/      Quiz-specific UI components
  ai/           AI client wrapper and tools
  email/        Email templates (Resend)
  types/        Shared TypeScript types
  typescript-config/  Shared tsconfig
```

### Key Architectural Patterns

**Auth:** WorkOS subject is the canonical `userId` across all tables. The `users` table stores only config/preferences with a `workosUserId` field.

**Quiz Immutability:** Each quiz has exactly one mutable draft (1:1 via unique index) and append-only immutable releases. Publishing requires a version guard with `expectedUpdatedAt` to prevent races with autosave. Canonical JSON equality prevents duplicate releases.

**Runtime Delivery:** Quizzes are served via:
- Hosted page: `quiz.tryaery.com`
- Embeddable iframe: `cdn.tryaery.com`

Both are Vercel-deployed React apps that read from immutable `quizReleases` table.

## Convex Backend Guidelines

### Critical Patterns

**Function Syntax:** ALWAYS use new Convex function syntax with validators:

```typescript
import { query } from './_generated/server';
import { v } from 'convex/values';

export const myQuery = query({
  args: { userId: v.string() },
  returns: v.array(v.object({ name: v.string() })),
  handler: async (ctx, args) => {
    // Implementation
  },
});
```

**Function Types:**
- Public API: `query`, `mutation`, `action`
- Internal/private: `internalQuery`, `internalMutation`, `internalAction`

**Validators:** Always include both `args` and `returns`. Use `v.null()` if no return value.

**Calling Functions:**
- Use function references from `api` (public) or `internal` (private) objects
- Example: `await ctx.runQuery(api.quizzes.get, { id })`
- When calling within same file, add type annotation: `const result: string = await ctx.runQuery(...)`

**Queries:**
- Do NOT use `.filter()` — define indexes and use `.withIndex()` instead
- Use `.unique()` for single document (throws if multiple)
- Do NOT use `.delete()` on queries — use `.collect()` then iterate

**Schema:**
- Define in `convex/schema.ts`
- System fields `_id` and `_creationTime` are auto-added
- Name indexes descriptively: `by_field1_and_field2` for `['field1', 'field2']`

**HTTP Endpoints:**
- Defined in `convex/http.ts` with `httpRouter()` and `httpAction()`
- Paths are exact as specified (e.g., `/api/someRoute`)

### Type Safety

```typescript
import type { Id, Doc } from './_generated/dataModel';

// Strict ID types
function getUser(userId: Id<'users'>) { ... }

// Record types with IDs
const idToName: Record<Id<'users'>, string> = {};
```

## AI/LLM Integration

### AI Client Setup

```typescript
import { AIClient } from '@aery/ai';

const ai = new AIClient({
  apiKey: process.env.OPENROUTER_API_KEY!,
  defaultModel: 'GROK_4_FAST',
});
```

### Invocation Methods

1. **`generateText()`** - Unstructured text output
2. **`generateObject()`** - Type-safe structured output with Zod schema
3. **`Agent.stream()`** - Conversational agents with tools and streaming

### Zod Multi-Version Pattern (Critical)

Convex uses Zod v3, AI SDK uses Zod v4. Define schemas for both:

```typescript
import z from 'zod/v4';
import * as z3 from 'zod/v3';

// V4 for AI SDK
export const mySchema = z.object({ name: z.string() });

// V3 for Convex
export const mySchemaV3 = z3.object({ name: z3.string() });
```

### Prompt Engineering

Always use `aeryPrompt()` helper from `packages/backend/convex/utils/aeryprompt.ts`:

```typescript
const myPrompt = `${aeryPrompt(true)}

<context>Your role and goals</context>

<workflow>
1. Step one
2. Step two
</workflow>
`;
```

Pass `true` when conversing with user, `false` for batch operations.

### Tool Calling

**Server-side tools** (auto-execute): Include `execute` function
**Client-side tools** (manual): No `execute`, handled via `onToolCall` in `useChat`

Client-side tool execution patterns:
- **Immediate:** Execute in `onToolCall`, call `addToolResult()` immediately
- **Deferred:** Store tool call, wait for user interaction (button click), then call `addToolResult()`

## Frontend (apps/web)

### Routing

React Router v7 with file-based routing. Auth gate checks `isOnboarded` before allowing access.

### Design System

**North Star:** Stripe's calm, invisible UI. Prioritize clarity, speed, trust through simplicity, whitespace, crisp hierarchy.

**Theme Variables:** NEVER hard-code colors/fonts/spacing. Use CSS variables from `globals.css`.

**Components:** Create and reuse shadcn components in `packages/ui`.

**Adding shadcn components:**
```bash
pnpm dlx shadcn@latest add button -c apps/web
```

Components go to `packages/ui/src/components` and are imported as:
```typescript
import { Button } from '@aery/ui/components/button';
```

### Design Principles (Critical)

- Generous whitespace (avoid clutter)
- Clear visual hierarchy (size, weight, contrast)
- High contrast for readability (soft dark on light)
- Minimal, cohesive color palette (neutrals + one accent)
- Consistent design system (spacing, fonts, alignment)
- Familiar UI patterns (don't reinvent)
- Subtle microinteractions (transitions, hover states)
- Iterative refinement (not perfect in one shot)

**Avoid:** Deep shadows, thick borders, saturated backgrounds, cramped content, generic Bootstrap look.

## Git Workflow (Graphite)

We use Graphite (`gt` CLI) for stack-based development. **This workflow is non-negotiable.** See `docs/development_workflow.md`.

### Common Workflows

**Single small feature:**
```bash
gt checkout main && gt sync    # Get latest
# Make changes
gt c -am "Descriptive message"  # Stage + commit + new branch
gt submit                       # Submit PR
```

**Larger feature (stacks):**
```bash
# First commit
gt c -am "Part 1"
# More changes on top
gt c -am "Part 2"
gt ss                           # Submit entire stack
```

**Addressing feedback:**
```bash
gt checkout branch-name         # Or use gt up/down
# Make fixes
gt m -a                         # Amend commit (auto-restacks)
gt submit                       # Update PR
```

**Key commands:**
- `gt ls` - List stacks
- `gt c -am "msg"` - Create branch + commit
- `gt ss` - Submit stack
- `gt ss -u` - Update existing PRs only
- `gt m -a` - Amend commit
- `gt sync -f` - Pull trunk, clean merged branches
- `gt u/d/t/b` - Navigate up/down/top/bottom

**Rule of thumb:** Each PR should be independently reviewable and take ~10 minutes or less to review.

## Code Quality Standards

### Critical Rules

1. **Never use `any` type** - If unsure, ask or try different approach
2. **Never cast to `unknown`** - Indicates a type system workaround
3. **Refactor aggressively** - Files shouldn't exceed 500 lines without good reason
4. **Keep it DRY** - Extract repeated code/types to shared files
5. **Prefer kebab-case** for all `.ts` and `.tsx` filenames
6. **Remove stranded comments** - No "moved to another file" comments

### Development Philosophy

App is in MVP with zero users. Prioritize:
- **Speed over perfection** - Don't over-engineer
- **No backwards compatibility** - Breaking changes are fine
- **Move fast** - No legacy users to support

## Environment Variables

Managed via Turborepo's `globalEnv` in `turbo.json`. Set variables on:
- **Vercel** for frontend apps
- **Convex Dashboard** for backend

## Testing

```bash
# Web app tests
cd apps/web
pnpm test                # Run once
pnpm test:watch          # Watch mode
pnpm test:ui             # Vitest UI

# Backend tests
cd packages/backend
pnpm test
```

Uses Vitest with jsdom for React components.

## Additional Resources

- Full AI/LLM patterns: `docs/ai.md`
- Design guidelines: `docs/design.md`
- Git workflow details: `docs/development_workflow.md`
- Agent instructions: `AGENTS.md`
- Email setup: `email.md`
- Logging patterns: `logging.md`
