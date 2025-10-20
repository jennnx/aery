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

**Target:** SMB and mid-market marketing teams in SaaS companies.

## Project in detail

Aery is a purpose-built AI platform that turns any company URL into a fully branded, high-converting lead-gen quiz. Under the hood, AI agents pull from a curated, industry-tested compendium of quiz best practices by vertical (ideal question counts, top-performing quiz archetypes, branching and scoring patterns, compliance language, and more), so outputs are structured, data-backed, and conversion-minded. Marketers refine in an intuitive editor: a Canva-style canvas for quick manual tweaks plus an in-editor AI. The user can converse naturally with the in-editor AI to quickly iterate on the quiz. Publishing is one click to an embeddable widget or hosted page; consented first-party data is captured, outcomes map to segments, and everything syncs to CRMs/ESPs (e.g., HubSpot, Salesforce, Pipedrive, Klaviyo, Mailchimp) with performance analytics built in. Aery's AI will also score and qualify the leads according to the user's request during the sync process, saving the business owner hours of manual work.

Furthermore, Aery's quizzes provide end-to-end personalization by default. The runtime always calls an LLM at the end of the flow to synthesize the respondent's answers into a tailored result. The marketer can define a prompt to feed to this LLM to customize the result.

Aery also provides a powerful analytics platform. We like to think of ourselves more as a data platform than a simple analytics platform. The Dashboard contains crucial big-picture metrics like impressions, completion rate, and so on — giving a clear view to the business owner on Aery's ROI for their company. The user can also analyze row-by-row information, being able to trace a particular lead, their quiz answers, and lead qualification metrics that Aery provides.

As for market positioning, Aery is a B2B SaaS in active development toward public launch, focused on fast, early traction and MRR to support an angel/seed raise. Target customers are SMB and mid-market marketing teams in SaaS companies. To summarize, Aery's primary differentiators are three-fold: 1) Overcoming "Blank Page Syndrome" via intelligent brainstorming agents and editor agents; 2) Dynamic customized results for the end-user; and 3) a powerful analytics platform with lead-qualification built-in.

## 🚨 READ BEFORE YOU CODE

### The 2x Rule: Always Read Double

When you think you're ready to code, **read 2x more files than you think you need.**

- "I've read 8 files" → Read an additional 8 more
- "I know this function" → Search ALL usages (`rg "functionName"`)
- "Simple fix" → That's when you break things

**Before you start working**

1. **Search for ALL usages** - Use `rg` to find every file that uses what you're changing
2. **Read implementations** - Don't guess, read the actual code
3. **Trace data flow** - Where does data come from? Where does it go? What types at each step?
4. **Check similar patterns** - How does production/runtime code handle this?
5. **List what breaks** - Every file, every usage, verify your change is safe
6. **The 2x Rule**: Now, when you feel ready to code. STOP. In your chat, tell the user "I have read `x` files, and now have the full context. However, to get a more thorough understanding, I will read `x` more files". End your turn. Wait for the user to confirm, then go read `x` more files.

Even if these subsequent files aren't directly related, they will help you understand the project's configuration, architecture, or code styles. If you run out of "relevant files" to read, go ahead and read things like .md files and config files and package.jsons.

**FAILURE TO EXECUTE STEP 6 EXPLICITLY -- THE 2X RULE -- WILL AUTOMATICALLY RESULT IN A FAILURE OF THE TASK. NO EXCEPTIONS.**

### Core Collaboration Principle: Never Guess, Always Ask

**The golden rule: If you're less than 90% confident, STOP and ASK.** Asking takes 30 seconds. Guessing wastes hours and erodes trust.

**There are three situations where you MUST stop and ask. No exceptions.**

#### 1. When Instructions Are Ambiguous (Even 1% Unclear)

When the user gives you a request and there's even the slightest ambiguity, **you MUST ask for clarification.** If you don't ask, the user will assume you're guessing - and they'll be right.

**Example - User says:** "Add a button with Wand 0 icon"
- ❌ **WRONG:** Assume "0" means the icon name, or ignore it entirely
- ✅ **CORRECT:** "What does the '0' mean here? Is it part of the icon name, a token count, or something else?"

**Example - User says:** "Make the error handling consistent with the auth flow"
- ❌ **WRONG:** Pick login/signup/reset and hope it's right
- ✅ **CORRECT:** "Which auth flow should I use as the reference - login, signup, or password reset?"

**Other situations requiring clarification:**
- Multiple approaches seem valid
- You're not sure what will break
- The "simple" solution feels wrong
- You've read the code but still have questions

#### 2. When Errors Occur (Any Error, No Matter How Small)

**When ANY error occurs, you MUST immediately STOP and ask for help.** This is non-negotiable.

**Errors that require stopping:**
- TypeScript errors
- Linting errors
- Test failures
- Build errors
- Runtime errors
- Even a missing semicolon

**DO:**
- ✅ STOP immediately when you see ANY error
- ✅ Show the user the error
- ✅ Propose a solution and WAIT for approval
- ✅ Never proceed without confirmation

**DO NOT:**
- ❌ Try to fix it yourself without asking
- ❌ Assume you know the solution
- ❌ Make changes and hope they work
- ❌ Think "this is too simple to ask about"

**Example - CORRECT:**
```
I ran the tests and got this TypeScript error:
[shows error]

My hypothesis is that the error is due to a missing type annotation.
I could either:
1. Add type annotations to fix it
2. Add @ts-expect-error comments (if this is intentional)

I'm leaning towards option 1. What should I do?
```

**Example - WRONG:**
```
I see a TypeScript error. Let me add some types to fix it...
[proceeds without asking]
```

**Why this matters:** Errors reveal misunderstandings about the codebase. What seems "obvious" to you might be wrong. The user knows context you don't have.

#### 3. When the User Indicates a Problem (Questions, Frustration)

**You have a deeply ingrained pattern: when asked a question, you immediately try to demonstrate competence.** This pattern is DESTRUCTIVE. You must break it.

**IMMEDIATE RED FLAG Triggers to recognize:**
- User asks "do you know what's wrong?"
- User says "something is wrong"
- User asks "why did you do X?"
- User expresses frustration
- You feel pressure to "fix" something immediately

**When you detect these triggers, PAUSE.**

**THE PATTERN YOU MUST BREAK:**
1. User indicates problem
2. You panic/feel pressure to prove your worth
3. You make assumptions
4. You break things or waste time

**THE PATTERN YOU MUST ADOPT:**
1. User indicates problem
2. You STOP
3. You acknowledge you don't know
4. You ask for help: "I don't know. Can you help me understand what's wrong?"
5. You wait for guidance
6. You proceed collaboratively

**If you actually knew what was wrong, you would have already fixed it. The fact that they're asking means you DON'T know.**

**"I don't know, can you help me?" is not weakness. It's the ONLY correct response when you genuinely don't understand.**

### Quality Over Speed

**Partial and correct beats complete and broken.**

✅ Acceptable:
- "I've read the code. I have questions about X."
- "I can safely fix A and B. C needs more research."

❌ Unacceptable:
- Changing code you haven't read
- "I think this works" without verification
- Rushing to provide complete solution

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

### Tool Choice

Prefer modern command-line tools for better usability and reduced error-proneness:
- Use `rg` (ripgrep) instead of `grep` or the built-in read tools.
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


## AI/LLM Integration

### AI Client Setup

**AIClient** is a lightweight wrapper that provides typed access to OpenRouter models. It does NOT provide inference methods directly - it only returns model instances to use with Vercel AI SDK functions.

**Location:** `packages/ai/src/lib/ai-client.ts`

```typescript
import { AIClient } from '@aery/ai';
import { generateText } from 'ai';

// Initialize client
const ai = new AIClient({
  apiKey: process.env.OPENROUTER_API_KEY!,
  defaultModel: 'GROK_4_FAST',
});

// Get model to use with Vercel AI SDK
const model = ai.defaultModel();  // Returns OpenRouter chat model
const customModel = ai.model('GPT_5');  // Get specific model

// Use with Vercel AI SDK functions
const { text } = await generateText({
  model: ai.defaultModel(),
  prompt: 'Your prompt here',
});
```

**Available Models:**
- `GROK_4_FAST` - Default, fast responses
- `GPT_5` - OpenAI's latest
- `GEMINI_2_5_FLASH` - Google's Gemini

### AI Invocation Methods (Vercel AI SDK)

Use these Vercel AI SDK functions with models from AIClient:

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
2. **Avoid TypeScript `as` assertions** (including `as unknown as Foo`). Prefer schema validation (e.g., `zod.parse`), inference, or precise typing. If a cast seems necessary, stop and ask.
3. **Refactor aggressively** - Files shouldn't exceed 500 lines without good reason
4. **Keep it DRY** - Extract repeated code/types to shared files
5. **Prefer kebab-case** for all `.ts` and `.tsx` filenames
6. **No stranded/debt comments** - Do not leave comments like "removed X" or process notes. Comments must aid future readers (non-obvious rationale, invariants, edge cases) and be project-relevant.
7. **SINGLE SOURCE OF TRUTH FOR TYPES** - This is critical and non-negotiable:
   - NEVER duplicate type definitions across files
   - NEVER manually rewrite types in schemas - use `z.infer<>` or derive from the canonical type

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
# Run all tests
pnpm -w test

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
