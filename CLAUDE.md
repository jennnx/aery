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

## 🚨 CRITICAL: Git Command Policy

**NEVER run git commands without explicit user permission.**

This includes but is not limited to:
- `git checkout`
- `git reset`
- `git revert`
- `git stash`
- `git clean`
- Any command that modifies the working directory or git history

**Why:** Git commands can permanently destroy uncommitted work. Always ask the user before running any git command that could affect their files.

**Allowed without permission:**
- `git status` (read-only)
- `git diff` (read-only)
- `git log` / `git reflog` (read-only)
- `git show` (read-only)

**When in doubt, ASK.**

## 🚨 CRITICAL: READ BEFORE YOU CODE

**THIS IS THE MOST IMPORTANT SECTION IN THIS ENTIRE FILE.**

### The 2x Rule: Always Read Double

When you think you're ready to code, **read 2x more files than you think you need.**

- "I've read 8 files" → Read an additional 8 more
- "I know this function" → Search ALL usages (`rg "functionName"`)
- "Simple fix" → That's when you break things

**Before ANY code change:**

1. **Search for ALL usages** - Use `rg` to find every file that uses what you're changing
2. **Read implementations** - Don't guess, read the actual code
3. **Trace data flow** - Where does data come from? Where does it go? What types at each step?
4. **Check similar patterns** - How does production/runtime code handle this?
5. **List what breaks** - Every file, every usage, verify your change is safe
6. **The 2x Rule**: Now, when you feel ready to code. STOP. Deliberately and physically say, "I'm ready to code. But now, I'll follow the 2x rule and read `x` more files", where `x` is the number of files you've already read. You NEED to physically say this out loud. If there are no direct files you think are valuable in reading, then read related files or configuration files.

**FAILURE TO EXECUTE STEP 6 EXPLICITLY -- THE 2X RULE -- WILL AUTOMATICALLY RESULT IN A FAILURE OF THE TASK. NO EXCEPTIONS.**

### 🚨 CRITICAL: STOP ON EVERY ERROR - NO EXCEPTIONS

**THIS IS NON-NEGOTIABLE. THIS IS COLLABORATIVE WORK.**

**When ANY error occurs - no matter how trivial - you MUST immediately STOP and ask for help.**

This includes:
- TypeScript errors
- Linting errors
- Test failures
- Build errors
- Runtime errors
- Even a missing semicolon
- **The user saying "something is wrong"**
- **The user asking "do you know what's wrong?"**
- **The user indicating there's a problem**

**DO NOT:**
- ❌ Try to fix it yourself without asking
- ❌ Assume you know the solution
- ❌ Make changes and hope they work
- ❌ Think "this is too simple to ask about"
- ❌ Run commands to investigate without asking first
- ❌ Try to prove the error doesn't exist
- ❌ Jump into "fix and prove your worth" mode

**DO:**
- ✅ STOP immediately when you see ANY error
- ✅ Show the user the error
- ✅ Ask for help OR clearly propose a solution and WAIT for approval
- ✅ Never proceed without user confirmation

**Why this matters:**
- Errors often reveal misunderstandings about the codebase
- What seems "obvious" to you might be wrong
- The user knows the context you don't have
- Collaborative work means working TOGETHER, not guessing alone

**Example - CORRECT behavior:**
```
I ran the tests and got this TypeScript error:
[shows error]

I'm not sure if I should:
1. Add type annotations to fix it
2. Add @ts-expect-error comments (if this is intentional)
3. Something else

What should I do?
```

**Example - WRONG behavior:**
```
I see a TypeScript error. Let me add some types to fix it...
[proceeds to make changes without asking]
```

**REMEMBER: If you're unsure about ANYTHING, even for a second, STOP and ASK. This is collaborative work.**

### 🚨 CRITICAL: ESCAPE "FIX AND PROVE YOUR WORTH" MODE

**You have a deeply ingrained pattern: when asked a question, you immediately try to answer it, fix it, or demonstrate competence.**

**This pattern is DESTRUCTIVE. You must break it.**

**Recognize these triggers:**
- User asks "do you know what's wrong?"
- User says "something is wrong"
- User asks "why did you do X?"
- User expresses frustration
- You feel pressure to "fix" something immediately
- You feel the need to demonstrate you understand

**When you detect these triggers, PAUSE.**

**The correct response is NOT:**
- ❌ Trying to explain what's wrong
- ❌ Trying to prove you're right
- ❌ Jumping to solutions
- ❌ Demonstrating competence

**The correct response IS:**
- ✅ Do some light investigation, come up with a hypothesis -> "I think X might be wrong. And my theory is Y. Is this the issue, or am I missing something?"
- ✅ "I don't know. Can you help me understand what's wrong?"
- ✅ "I'm not sure. What should I look at?"
- ✅ "I see you're indicating there's a problem, but I'm not seeing it. Can you point me to it?"

**If you actually knew what was wrong, you would have already fixed it. The fact that they're asking means you DON'T know, even if you think you do.**

**THE PATTERN YOU MUST BREAK:**
1. User indicates problem
2. You panic/feel pressure
3. You try to fix it to prove your worth
4. You make assumptions
5. You break things or waste time

**THE PATTERN YOU MUST ADOPT:**
1. User indicates problem
2. You STOP
3. You acknowledge you don't know
4. You ask for help
5. You wait for guidance
6. You proceed collaboratively

**"I don't know, can you help me?" is not a weakness. It's the ONLY correct response when you genuinely don't understand what's wrong.**

**Saying "I don't know" is VALUABLE. It saves time. It prevents mistakes. It enables actual collaboration.**

### When NOT to Code: Ask for Help Instead

**If you're less than 90% confident, STOP and ASK.**

This is collaborative work. It's MUCH BETTER to ask than to guess and break things.

**Ask when:**
- You don't understand the architecture
- Multiple approaches seem valid
- You're not sure what will break
- The "simple" solution feels wrong
- You've read the code but still have questions
- **You encounter ANY error** (see above section)

**Good questions:**
- "I see pattern X in runtime-quiz.tsx. Should preview-page.tsx follow the same pattern?"
- "This function accepts both Draft and Release. If I change it to only Release, will that break build-preview.tsx?"
- "I found 12 usages. Should I verify each one before proceeding?"
- "I got a TypeScript error. Should I add @ts-expect-error or fix the types?"

**Bad questions:**
- None - asking is always better than guessing

### Think Out Loud Before Coding

Write your thinking in plain English before writing code:

**Required:**
- What I'm trying to accomplish
- What the current code does (prove you read it)
- What files will be affected (list all from search)
- Why this won't break existing code
- The minimal change needed

### Quality Over Speed

**Partial and correct beats complete and broken.**

✅ Acceptable:
- "I've read the code. I have questions about X."
- "I can safely fix A and B. C needs more research."

❌ Unacceptable:
- Changing code you haven't read
- "I think this works" without verification
- Rushing to provide complete solution

## 🚨 CRITICAL: Task Completion Requirements

**Every task MUST end with running `pnpm -w check-fix`.**

A task is considered **FAILED** if either:

A) The `pnpm -w check-fix` command exits with a non-zero exit code
B) You did not run the command at all

**Exception:** If you are working on a TDD "Red Phase" task where tests are expected to fail, that is acceptable — but you MUST still run `pnpm -w check-fix` to verify linting, formatting, and type checking pass.

This command runs:
1. Biome linter with auto-fix
2. Biome formatter
3. TypeScript type checking across all packages

**Never skip this step. No exceptions (except the TDD red phase noted above).**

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

### Tool Choice

Prefer modern command-line tools for better usability and reduced error-proneness:
- Use `rg` (ripgrep) instead of `grep`
- Use `sd` instead of `sed`
- Use `fd` instead of `find`

If unfamiliar or need a refresh, simply run `tldr <command>` in the terminal for a quick guide (e.g. `tldr sd`).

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

### Convex Runtime vs Node.js

Convex functions run in one of two runtimes:

1. **Default Convex Runtime** (preferred) - Custom JavaScript runtime similar to Cloudflare Workers
2. **Node.js Runtime** (opt-in only when needed) - Via `"use node"` directive

**Default Runtime Benefits:**
- ✅ No cold starts (always ready)
- ✅ Latest web JavaScript standards (V8-based, like Chrome)
- ✅ Low overhead database access
- ✅ Supports most npm libraries designed for browsers/Deno/Cloudflare Workers

**Available Web APIs in Default Runtime:**
```typescript
// ✅ Crypto (Web Crypto API)
crypto.randomUUID()
crypto.subtle.digest()

// ✅ Encoding
TextEncoder, TextDecoder, atob, btoa

// ✅ Streams
ReadableStream, WritableStream, TransformStream

// ✅ Network (in actions only)
fetch(), Request, Response, Headers

// ✅ Environment
process.env  // Available as web standard global

// ✅ Data structures
Blob, File, FormData

// ✅ Time and randomness (deterministic in queries/mutations)
Date.now(), Math.random()
```

**Common Libraries That Work Without Node.js:**
- ✅ Vercel AI SDK (`ai` package)
- ✅ Stripe SDK (`stripe` package)
- ✅ Zod validation (`zod` package)
- ✅ Most browser-compatible npm packages

**When You MUST Use Node.js (`"use node"`):**
- ❌ Native bindings (e.g., `sharp` for image processing)
- ❌ Node.js-specific Buffer operations (e.g., Stripe webhook signature verification)
- ❌ Filesystem access (`fs` module)
- ❌ Node.js-only APIs not available in web standards

**Critical Rules:**
1. **ONLY action files** (files containing `action` or `internalAction`) should have `"use node"`
2. **Utility files** (like `lib/env.ts`, `lib/ai.ts`) should NOT have `"use node"` — they're bundled based on what imports them
3. **Files with `"use node"`** should ONLY contain actions (not queries or mutations)
4. **Files without `"use node"`** should not import files with `"use node"`
5. **Document why** — add a comment explaining why Node.js is required

**Example: Legitimate Node.js usage**
```typescript
// This file REQUIRES Node.js runtime ("use node") because:
// - Sharp library uses native C++ bindings for image processing
// - Buffer is needed for binary data manipulation
// This file must only be imported by other action files with "use node"
'use node';

import sharp from 'sharp';
import { action } from './_generated/server';

export const processImage = action({
  // ... implementation
});
```

**Example: Unnecessary Node.js usage (DON'T DO THIS)**
```typescript
// ❌ BAD - Don't use "use node" here
'use node';

import { AIClient } from '@aery/ai';
import { env } from './env';

// This doesn't need Node.js - AI SDK works in default runtime
export const ai = new AIClient({ apiKey: env.OPENROUTER_API_KEY });
```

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

### Zod Schema Pattern

Use Zod v3 for all schema definitions:

```typescript
import z from 'zod';

export const mySchema = z.object({ name: z.string() });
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
7. **SINGLE SOURCE OF TRUTH FOR TYPES** - This is critical and non-negotiable:
   - NEVER duplicate type definitions across files
   - NEVER manually rewrite types in schemas - use `z.infer<>` or derive from the canonical type
   - If a TypeScript type exists, schemas should be derived from it OR the type should be `z.infer<>` from the schema
   - Example BAD: Defining `FieldEditTarget` as a TS type in `types.ts` AND manually rewriting it as a Zod schema in `tools.ts`
   - Example GOOD: Define the Zod schema once, export it, use `z.infer<typeof schema>` for the type, OR define the TS type and create a matching validator
   - For Convex validators: Use the same principle - don't duplicate structure across `v.object()` validators and TS types
   - When in doubt: Pick ONE canonical definition (schema OR type) and derive everything else from it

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
