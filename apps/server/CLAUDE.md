# CLAUDE.md - Aery Codebase Quick Reference

## Overview

Aery is a modern TypeScript Hono server with first-class type safety, dependency injection, and a feature-based module structure.

## Architecture Principles

- **Type Safety First**: Every request/response is validated with Zod
- **Dependency Injection**: All services injected via Hono context
- **Feature Modules**: Code organized by business domain, not technical layers
- **Skinny Routes**: Routes contain minimal logic, delegate to services

## Project Structure

```
src/
├── generated/      # Generated Prisma client & Zod schemas
│   └── prisma/     # Prisma client types
│       └── zod/    # Zod schemas from Prisma models
├── app.ts          # Main app composition
├── server.ts       # Minimal entry point
├── core/           # Infrastructure (DI, errors, clients, factory)
├── middlewares/    # Global middleware
└── modules/        # Feature modules (auth, webhooks, as well as their specific tests, etc.)
prisma/             # Multi-file Prisma schemas
test/               # Test utilities & configuration
```

## Dependency Injection Pattern

### 1. Define Bindings (`core/types.ts`)

```typescript
export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  queue: Queue;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
};
```

### 2. Create Bindings (`core/bindings.ts`)

```typescript
export function createBindings(overrides?: Partial<AppBindings>): AppBindings {
  // Returns all app dependencies (useful for testing with stubs)
}
```

### 3. Inject via Context Middleware

```typescript
// In app.ts
app.use("*", contextMiddleware(bindings)); // Makes c.get('prisma') available everywhere
```

### 4. Use in Routes

```typescript
authRouter.post("/login", async c => {
  const prisma = c.get("prisma"); // Fully typed!
  const logger = c.get("logger");
  // ...
});
```

## Type Safety with Hono Factory

### The `aery()` Function

```typescript
// app.ts exports our typed factory
export const aery = () => factory.createApp<AppContext>();

// Use it everywhere for type safety
const authRouter = aery();
```

## Module Structure

A typical module for a resource like `BusinessProfile` will have the following structure:

- `business-profile.routes.ts`: Defines the API endpoints using Hono. It handles request validation using Zod schemas and calls the appropriate service methods.
- `business-profile.service.ts`: Contains the core business logic. **Services interact directly with the Prisma client for all database operations.** This keeps the logic co-located and simplifies the architecture.
- `business-profile.schemas.ts`: Contains Zod schemas for validating request bodies and defining the shapes of data transferred within the application. These schemas often wrap or extend the auto-generated Prisma Zod types.
- `tests/`: Contains Vitest unit and integration tests for the module.

This "service-oriented" architecture (without a repository layer) is the standard for this project.

## Request/Response Flow

1. **Route** receives request
2. **Zod Validator** validates input
3. **Handler** extracts dependencies from context
4. **Service** executes business logic and database operations
5. **Response** formatted as `{ ok: true, data: T }` or `{ ok: false, error: {...} }`

## Error Handling

### Safe Error Handling Pattern

Always use the `safe()` function instead of try/catch (unless technically infeasible):

```typescript
type Safe<T> = [true, T] | [false, AppError];
```

```typescript
// Sync: parse JSON safely
const [ok, data] = safe(() => JSON.parse(jsonString));

// Async: database query safely
const [ok, user] = await safe(prisma.user.findFirst());
```

See `test/core/safe.test.ts` for more examples.

### Throwing Errors

```typescript
// Only throw AppError subclasses
throw new AuthError("Invalid credentials");
throw new NotFoundError("User");
throw new ValidationError("Invalid input");
```

### Global Error Handler

Automatically converts errors to consistent JSON:

```json
{
  "ok": false,
  "error": {
    "code": "AUTH_ERROR",
    "message": "Invalid credentials"
  }
}
```

## Validation Pattern

### Define Schema (`auth.schemas.ts`)

```typescript
export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

// Export type for frontend
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
```

### Use in Route

```typescript
authRouter.post("/login", zValidator("json", LoginRequestSchema), async c => {
  const data = c.req.valid("json"); // Fully typed!
});
```

## Middleware Organization

### Global Middleware (Applied to all routes)

- `contextMiddleware`: Injects dependencies
- `loggerMiddleware`: Request logging with Pino
- `errorHandler`: Converts throws to JSON responses

### Route-Specific Middleware

- `authGuard`: Protects `/api/*` routes
- Custom middleware using `factory.createMiddleware()`

## Build System

Uses **Rspack** for production builds:

```bash
pnpm dev    # Development with tsx watch
pnpm build  # Build for production
```

## Code Quality Scripts

**Development (applies fixes):**
- `pnpm lint` - Biome lint with fixes
- `pnpm format` - Biome format with fixes
- `pnpm check:fix` - Biome check + typecheck

**Validation (no fixes, for CI):**
- `pnpm typecheck` - TypeScript checking only
- `pnpm check` - Biome check + typecheck without fixes

## Environment Variables

Type-safe with Zod (`core/env.ts`):

```typescript
const EnvSchema = z.object({
  DATABASE_URL: z.string(),
  REDIS_URL: z.string(),
  // ...
});

export const loadEnv = () => EnvSchema.parse(process.env);
```

## Background Jobs

Use the CLI to create a new job file inside a module. Jobs must be registered in the job registry to work in production.

**1. Generate the Job**

```bash
# Creates a job named 'SyncInventory' in the 'product' module
cd apps/server && ./bin/aery make:job product SyncInventory
```

**2. Implement the Job Handler**

The CLI generates `src/modules/product/jobs/sync-inventory.job.ts`. Fill in your job's logic in the `handle` method.

```typescript
// src/modules/product/jobs/sync-inventory.job.ts
import { Job, type JobPayload } from "$/core/job";
import type { Job as BullJob } from "bullmq";

export type SyncInventoryPayload = { productId: string };

export default class SyncInventoryJob extends Job<SyncInventoryPayload> {
  constructor() {
    super("sync-inventory");
  }

  async handle(job: BullJob<JobPayload<SyncInventoryPayload>>): Promise<void> {
    const { productId } = job.data.payload;
    // Your business logic here...
  }
}
```

**3. Register the Job (REQUIRED)**

Add your job to the job registry in `src/core/job-registry.ts`:

```typescript
import SyncInventoryJob from '$/modules/product/jobs/sync-inventory.job';

export const jobClasses = [
  // ... existing jobs
  SyncInventoryJob,
];
```

This step is **critical** for production deployments. Without it, your job won't be included in the bundle and will fail at runtime.

**4. Dispatch the Job**

Instantiate your job class and call `.dispatch()` from anywhere in your app (e.g., in a service).

```typescript
// e.g., in product.service.ts
import SyncInventoryJob from "../jobs/sync-inventory.job";

const job = new SyncInventoryJob();
await job.dispatch({ productId: "some-product-id" });
```

## Cron Jobs

Cron infrastructure exists but no jobs registered yet. To add cron jobs, use the CronManager in `core/cron-jobs.ts`.

## Email System

Email infrastructure configured in `core/mail.ts`. To send emails, use the mail client directly in services.

## Prisma Multi-Schema

```
prisma/
├── schema.prisma   # Generator & datasource config
└── models/
    ├── auth.prisma # User, Session models
    └── quiz.prisma # Quiz, Question models
```

**Important**: We use `pnpm db:push` for development, not `prisma migrate`.

## Prisma Client (Early Access)

We use the new `prisma-client` generator for better control and visibility:

```typescript
// PrismaClient comes from generated directory
import { PrismaClient } from "$/generated/prisma/client";

// Types and Zod schemas come from zod-prisma-types generator
import {
  User,
  UserSchema,
  UserCreateInputSchema,
} from "$/generated/prisma/zod";

// Usage remains the same
const prisma = new PrismaClient();

// IMPORTANT: Schemas are real Zod schemas with runtime validation!
const result = UserSchema.safeParse(data); // Runtime type checking
if (result.success) {
  // result.data is fully typed as User
}
```

Key differences:

- Client generates into `src/generated/prisma/client/`
- Types/Zod schemas in `src/generated/prisma/zod/`
- Schemas provide both TypeScript types AND runtime validation
- Full TypeScript source visibility
- Excluded from version control via `.gitignore`
- Will become default in Prisma v7

## Testing

See [TESTING.md](./docs/testing.md) for complete testing documentation.

### Test Organization

Tests are separated into two categories:

1. **Unit Tests** (default, fast):
   - Run with `pnpm test`
   - Mock external dependencies
   - Quick feedback during development
   - Files named `*.test.ts`

2. **Integration Tests** (slow, expensive):
   - Run with `pnpm test:integration`
   - Make real API calls (LLMs, Perplexity, WorkOS, etc.)
   - Files named `*.integration.test.ts`
   - Excluded from default test runs to save time and money

### Test Commands

```bash
# Run only unit tests (fast, default)
pnpm test

# Run only integration tests (slow, uses real APIs)
pnpm test:integration

# Run all tests (unit + integration)
pnpm test:all

# Watch mode for unit tests
pnpm test:watch

# Watch mode for integration tests
pnpm test:watch:integration
```

### Converting Tests to Integration Tests

To mark a test as an integration test, simply rename the file from `*.test.ts` to `*.integration.test.ts`. The test will automatically be excluded from default runs and only run with `pnpm test:integration`.

## Creating new models, services, modules, jobs, factories, and mails

### The Aery CLI

The `aery` CLI tool is a convenient tool built for LLMs. It provides up-to-date, copy-and-pasteable instructions for scaffolding new application features.

One of the biggest problems with LLMs is hallucination: they're prone to return patterns that they've seen in training data, not necessarily what's relevant to the user's specific codebase.

When creating a new model, service, etc. the `aery` CLI will give you step-by-step instructions on how to do so the 'aery way'. **The CLI provides instructions and boilerplate to copy; it does not write files for you.**

Thus, you are REQUIRED to use the CLI when bootstrapping new code.

### Usage

```bash
./bin/aery make:model User
```

This will give you step-by-step instructions on how to create a new model called User.

```bash
./bin/aery make:module Post -r
```

This will give you step-by-step instructions on how to create a new module called Post with "full resources" like Laravel (routes, controllers, services, repositories, etc.).

Run `./bin/aery` to see all available commands.

### Improving the CLI

If you find yourself needing to add a new command, **very eagerly suggest it to the user**.
This is one place where being proactive and going above-and-beyond is very much appreciated.
For example, if you see yourself needing to manually write new classes but don't see a command for it, suggest it to the user.

## AI SDK Integration

The Vercel AI SDK is integrated for multi-provider LLM support with a clean dependency injection pattern.

### Available Models

Models are configured in `core/llms.ts` and available via dependency injection:

```typescript
{
  openai: {
    'o4-mini': openaiProvider('o4-mini')
  },
  google: {
    'gemini-2.0-flash-lite': googleProvider('gemini-2.0-flash-lite'),
    'gemini-2.0-flash': googleProvider('gemini-2.0-flash'),
    'gemini-2.5-flash-preview-05-20': googleProvider('gemini-2.5-flash-preview-05-20'),
    'gemini-2.5-pro-preview-06-05': googleProvider('gemini-2.5-pro-preview-06-05')
  },
  claude: {
    'claude-4-opus': anthropicProvider('claude-4-opus-20250514'),
    'claude-4-sonnet': anthropicProvider('claude-4-sonnet-20250514')
  }
}
```

### Using AI Models in Services

Services receive models via constructor injection:

```typescript
import type { LanguageModel } from "ai";
import { generateObject, generateText } from "ai";

export class MyAIService {
  constructor(
    private model: LanguageModel,
    private logger: Logger
  ) {}

  // Structured output with Zod schema
  async analyzeData(input: string) {
    const { object } = await generateObject({
      model: this.model,
      schema: MyResponseSchema, // Zod schema
      prompt: `Analyze: ${input}`,
    });
    return object;
  }

  // Simple text generation
  async generateDescription(item: string) {
    const { text } = await generateText({
      model: this.model,
      prompt: `Describe ${item} concisely`,
    });
    return text;
  }
}
```

### Using AI Models in Routes

Access models via the injected `llms` binding:

```typescript
router.post("/analyze", async c => {
  const llms = c.get("llms");
  const logger = c.get("logger");

  // Create service with preferred model
  const service = new MyAIService(llms.claude["claude-4-sonnet"], logger);

  const result = await service.analyzeData(c.req.body);
  return c.json({ ok: true, data: result });
});
```

### Direct Model Usage in Routes

For simple cases, use models directly:

```typescript
router.post("/quick-summary", async c => {
  const llms = c.get("llms");
  const { text } = c.req.json();

  const { text: summary } = await generateText({
    model: llms.openai["o4-mini"],
    prompt: `Summarize in one sentence: ${text}`,
  });

  return c.json({ ok: true, data: { summary } });
});
```

### Testing AI-Powered Code

Mock AI SDK functions in tests:

```typescript
import { vi } from "vitest";
import { generateObject } from "ai";

// Mock the AI SDK
vi.mock("ai", () => ({
  generateObject: vi.fn(),
  generateText: vi.fn(),
}));

// In your test
it("should analyze data", async () => {
  const mockResponse = { isValid: true, score: 0.9 };

  vi.mocked(generateObject).mockResolvedValue({
    object: mockResponse,
  } as any);

  const result = await service.analyzeData("test input");
  expect(result).toEqual(mockResponse);
});
```

### Integration Tests with Real APIs

For integration tests that make real API calls:

```typescript
describe("AI Integration Tests", () => {
  let llms: LLMs;

  beforeAll(() => {
    const env = {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
      // ... other keys
    } as any;

    llms = createLLMs(env);
  });

  it("should generate text with OpenAI", async () => {
    const { text } = await generateText({
      model: llms.openai["o4-mini"],
      prompt: "Say hello",
    });

    expect(text).toBeTruthy();
  }, 30000); // 30s timeout for API calls
});
```
