# CLAUDE.md - Aery Codebase Quick Reference

## Overview

Aery is a modern TypeScript Hono server with first-class type safety, dependency injection, and a feature-based module structure.

## Architecture Principles

- **Type Safety First**: Every request/response is validated with Zod
- **Dependency Injection**: All services injected via Hono context
- **Feature Modules**: Code organized by business domain, not technical layers
- **Skinny Routes**: Routes contain minimal logic, delegate to services
- **Repository Pattern**: All database queries isolated in repository files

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

Each feature module contains:

```
modules/auth/
├── auth.routes.ts      # Routes with inline handlers
├── auth.service.ts     # Business logic
├── auth.repository.ts  # Database queries
├── auth.schemas.ts     # Zod schemas + TypeScript types
├── auth.mail.ts        # Email templates
├── jobs/               # Background jobs
└── tests/              # Module tests
```

## Request/Response Flow

1. **Route** receives request
2. **Zod Validator** validates input
3. **Handler** extracts dependencies from context
4. **Service** executes business logic
5. **Repository** handles database operations
6. **Response** formatted as `{ ok: true, data: T }` or `{ ok: false, error: {...} }`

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

Uses **Rspack** for fast development and production builds:

```bash
pnpm dev    # Start dev server with hot reload
pnpm build  # Build for production
```

Configuration in `rspack.config.mjs`:

- **SWC** for TypeScript compilation targeting Node 22
- **Path alias** `$` maps to `src/` directory
- **Module resolution** via `tsconfig.json` integration
- **ES modules** output with externalized Node.js dependencies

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

Using BullMQ with Redis:

```typescript
// modules/auth/jobs/sync-user.job.ts
export const syncUserJob = {
  name: "sync-user",
  async process(job: Job<SyncUserData>) {
    // Job logic
  },
};
```

## Cron Jobs

Cron jobs are registered during app initialization in `core/cron-jobs.ts`:

```typescript
// core/cron-jobs.ts
export function registerCronJobs(cron: CronManager, bindings: AppBindings): void {
  cron.register({
    name: "cleanup-sessions",
    schedule: "0 0 * * *", // Standard cron syntax
    handler: async () => {
      // Job logic with full access to bindings
    },
  });
  
  cron.start(); // Start all jobs
}
```

The `CronManager` is available via context if needed:

```typescript
const cron = c.get("cron");
cron.getJobs(); // Monitor job status
```

## Email System

Resend wrapper in `core/mail.ts`, feature-specific templates in modules:

```typescript
// modules/auth/auth.mail.ts
export async function sendWelcomeEmail(user: User) {
  await mail.send({
    to: user.email,
    subject: "Welcome to Aery",
    html: welcomeTemplate(user),
  });
}
```

## Prisma Multi-Schema

```
prisma/
├── schema.prisma   # Generator & datasource config
└── models/
    ├── auth.prisma # User, Session models
    └── quiz.prisma # Quiz, Question models
```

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

## Creating new models, services, modules, jobs, factories, and mails

### The Aery CLI

The `aery` CLI tool is a convenient tool built for LLMs.

One of the biggest problems with LLMs is hallucination: they're prone to return patterns that they've seen in training data, not necessarily what's relevant to the user's specific codebase.

When creating a new model, service, etc. the `aery` CLI will give you step-by-step instructions on how to do so the 'aery way'.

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

## Common Patterns

### Service Pattern

```typescript
export class AuthService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {}

  async login(data: LoginRequest): Promise<LoginResponse> {
    const repo = new AuthRepository(this.prisma);
    // Business logic here
  }
}
```

### Repository Pattern

```typescript
export class AuthRepository {
  constructor(private prisma: PrismaClient) {}

  async findUserByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }
}
```

### Skinny Routes

```typescript
authRouter.post("/login", zValidator("json", LoginRequestSchema), async c => {
  // 1. Get dependencies
  const service = new AuthService(c.get("prisma"), c.get("logger"));

  // 2. Call service
  const result = await service.login(c.req.valid("json"));

  // 3. Return response
  return c.json({ ok: true, data: result });
});
```

## Quick Tips

- Always use `aery()` to create routers for type safety
- Only throw `AppError` subclasses
- Keep all DB queries in repository files
- Export Zod inferred types for frontend consumption
- Use `c.get()` to access injected dependencies
- Test at service/repository level, not routes
