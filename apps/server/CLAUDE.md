# CLAUDE.md - Aery Codebase Quick Reference

> Last updated: January 29, 2025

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

### 1. Define Bindings (`core/app/types.ts`)

```typescript
export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
  cron: CronManager;
  worker: WorkerService;
  llms: LLMs;
  perplexity: PerplexityService;
};
```

### 2. Create Bindings (`core/app/bindings.ts`)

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
// factory.ts exports our typed factory
export const aery = () => factory.createApp();

// Use it everywhere for type safety
// This is a drop-in replacement for using `new Hono()`
const authRouter = aery();
```

## Module Structure

A typical module for a resource like `BusinessProfile` will have the following structure:

- `business-profile.routes.ts`: Defines the API endpoints using Hono. It handles request validation using Zod schemas and calls the appropriate service methods.
- `business-profile.service.ts`: Contains the core business logic. **Services interact directly with the Prisma client for all database operations.** This keeps the logic co-located and simplifies the architecture.
- `business-profile.schemas.ts`: Contains Zod schemas for validating request bodies and defining the shapes of data transferred within the application. These schemas often wrap or extend the auto-generated Prisma Zod types.
- `tests/`: Contains Vitest unit and integration tests for the module.

This "service-oriented" architecture is the standard for this project.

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

Automatically converts errors to consistent JSON.
See `core/errors.ts` for all error classes, or `middlewares/error.ts` for the error handler.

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

### Define Schema (e.g. `auth.schemas.ts`)

```typescript
export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
```

### Use in Route

```typescript
authRouter.post("/login", zValidator("json", LoginRequestSchema), async c => {
  const data = c.req.valid("json"); // Fully typed and validated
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

## Code Quality

Use `pnpm lint`, `pnpm format`, `pnpm typecheck`, and `pnpm check` scripts as needed.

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

## Background Jobs & Scheduling

See [docs/jobs-guide.md](./docs/jobs-guide.md) for creating background jobs, cron jobs, and email integration.

## Prisma

Multi-file schema structure in `prisma/models/`. Client and Zod schemas generate to `src/generated/prisma/`.

```typescript
import { PrismaClient } from "$/generated/prisma/client";
import { UserSchema } from "$/generated/prisma/zod";
```

**Important**: Use `pnpm db:push` for development, not `prisma migrate`.

## Testing

See [test/CLAUDE.md](./test/CLAUDE.md) for testing patterns and guidelines.

## AI SDK Integration

See [docs/ai-sdk-patterns.md](./docs/ai-sdk-patterns.md) for multi-provider LLM usage patterns.
