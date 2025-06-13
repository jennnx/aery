# Modern Hono TypeScript Architecture (2025)

## Build System

**Rspack** with SWC for fast bundling:

- **Dev**: `pnpm dev` - Hot reload dev server
- **Build**: `pnpm build` - Production ES modules
- **Target**: Node.js 22 with modern ECMAScript features
- **Alias**: `$` → `src/` for clean imports

## Folder Structure

```
├── src/
│   ├── app.ts                    # Hono app factory with typed context
│   ├── server.ts                 # Entry point - minimal, just starts server
│   │
│   ├── core/                     # Shared infrastructure
│   │   ├── bindings.ts          # Build app dependencies (DI)
│   │   ├── env.ts               # Type-safe env with Zod validation
│   │   ├── errors.ts            # Global error types (AppError hierarchy)
│   │   ├── factory.ts           # Hono factory and aery() function
│   │   ├── job.ts               # Abstract base class for background jobs
│   │   ├── logger.ts            # Lightweight pino wrapper
│   │   ├── mail.ts              # Resend wrapper with templates
│   │   ├── prisma.ts            # Prisma client singleton
│   │   ├── queue.ts             # Factory for creating BullMQ queue instances
│   │   ├── redis.ts             # Redis client with typed operations
│   │   ├── types.ts             # Global types (AppContext, AppBindings)
│   │   └── worker.ts            # Service to discover and run BullMQ workers
│   │
│   ├── middlewares/              # Global middleware
│   │   ├── auth.ts              # Auth guard middleware
│   │   ├── context.ts           # Dependency injection middleware
│   │   ├── error.ts             # Global error handler
│   │   └── logger.ts            # Request logging middleware, Pino wrapper
│   │
│   └── modules/                  # Feature modules
│       ├── auth/
│       │   ├── auth.routes.ts          # Routes with inline handlers
│       │   ├── auth.service.ts         # Business logic
│       │   ├── auth.repository.ts      # Data access layer
│       │   ├── auth.schemas.ts         # Zod schemas + exported types
│       │   ├── auth.mail.ts            # Auth-specific emails
│       │   ├── jobs/                   # Auth-related background jobs
│       │   │   └── sync-user.job.ts
│       │   └── tests/                  # Feature tests
│       │       ├── auth.routes.test.ts
│       │       └── auth.service.test.ts
│       │
│       ├── webhooks/
│       │   ├── webhooks.routes.ts
│       │   ├── webhooks.processor.ts
│       │   ├── webhooks.schemas.ts
│       │   └── tests/
│       │
│       └── [other-modules]/
│
├── src/
│   ├── generated/              # Generated code
│   │   └── prisma/             # Prisma client types
│   │       └── zod/            # Zod schemas from Prisma models
│
├── prisma/
│   ├── schema.prisma       # Generator & datasource config
│   ├── models/             # Multi-file schema models
│   │   ├── auth.prisma     # Auth-related models
│   │   └── [module].prisma
│   └── migrations/
│
└── test/
    ├── factories/           # Test data factories
    ├── fixtures/            # Test fixtures
    └── setup.ts            # Test configuration
```

## Key Files

### `src/core/types.ts`

```typescript
import type { PrismaClient } from "$/generated/prisma/client";
import type { Redis } from "ioredis";
import type { WorkerService } from "./worker";
import type { Logger } from "pino";
import type { loadEnv } from "./env";

export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  worker: WorkerService;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
};

export type AppVariables = {
  user?: User;
  requestId: string;
};

export type AppContext = {
  Bindings: AppBindings;
  Variables: AppVariables;
};
```

### `src/core/bindings.ts`

```typescript
import { PrismaClient } from "$/generated/prisma/client";
import Redis from "ioredis";
import pino from "pino";
import { loadEnv } from "./env";
import type { AppBindings } from "./types";
import { WorkerService } from "./worker";

export function createBindings(overrides?: Partial<AppBindings>): AppBindings {
  const env = loadEnv();
  const redis = new Redis(env.REDIS_URL);
  const logger = pino({ level: env.LOG_LEVEL });

  return {
    prisma: new PrismaClient(),
    redis,
    logger,
    worker: new WorkerService(redis, logger),
    env,
    ...overrides,
  };
}
```

### `src/core/factory.ts`

```typescript
import { createFactory } from "hono/factory";
import type { AppContext } from "./types";

export const factory = createFactory<AppContext>();
export const aery = () => factory.createApp();
```

### `src/app.ts`

```typescript
import { contextMiddleware } from "./middlewares/context";
import { loggerMiddleware } from "./middlewares/logger";
import { errorHandler } from "./middlewares/error";
import { authGuard } from "./middlewares/auth";
import { aery } from "./core/factory";
import type { AppBindings } from "./core/types";

// Auth module
import { authRouter } from "./modules/auth/auth.routes";
// Webhooks module
import { webhooksRouter } from "./modules/webhooks/webhooks.routes";

export function createApp(bindings: AppBindings) {
  const app = aery();

  // Global middleware
  app.use("*", contextMiddleware(bindings)); // Inject dependencies
  app.use("*", loggerMiddleware()); // Request logging
  app.use("*", errorHandler()); // Error handling

  // Protected routes
  app.use("/api/*", authGuard());

  // Mount feature routers
  app.route("/auth", authRouter);
  app.route("/webhooks", webhooksRouter);
  app.route("/api", apiRouter);

  return app;
}
```

### `src/middlewares/context.ts`

```typescript
import type { MiddlewareHandler } from "hono";
import type { AppBindings, AppContext } from "../core/types";

export const contextMiddleware = (
  bindings: AppBindings
): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
    // Inject all bindings into context
    Object.entries(bindings).forEach(([key, value]) => {
      c.set(key as keyof AppBindings, value);
    });

    await next();
  };
};
```

### `src/core/errors.ts`

```typescript
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class AuthError extends AppError {
  constructor(message: string) {
    super("AUTH_ERROR", message, 401);
    this.name = "AuthError";
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super("VALIDATION_ERROR", message, 400);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super("NOT_FOUND", `${resource} not found`, 404);
    this.name = "NotFoundError";
  }
}
```

### `src/middlewares/error.ts`

```typescript
import { factory } from "../core/factory";
import { AppError } from "../core/errors";
import { ZodError } from "zod";

export const errorHandler = factory.createMiddleware(async (c, next) => {
  try {
    await next();
  } catch (error) {
    const logger = c.get("logger");

    if (error instanceof AppError) {
      logger.warn({ error }, "App error");
      return c.json(
        {
          ok: false,
          error: {
            code: error.code,
            message: error.message,
          },
        },
        error.statusCode
      );
    }

    if (error instanceof ZodError) {
      logger.warn({ error }, "Validation error");
      return c.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid request data",
            details: error.errors,
          },
        },
        400
      );
    }

    // Unknown errors
    logger.error({ error }, "Unhandled error");
    return c.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected error occurred",
        },
      },
      500
    );
  }
});
```

### `src/modules/auth/auth.schemas.ts`

```typescript
import { z } from "zod";
// Import generated Zod schemas for Prisma models
import { UserSchema, UserCreateInputSchema } from "$/generated/prisma/zod";

// Request/Response schemas
export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const LoginResponseSchema = z.object({
  token: z.string(),
  user: UserSchema, // Use generated schema for consistency
});

// Export types for frontend consumption
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

// Re-export the generated User type
export type { User } from "$/generated/prisma/zod";

// Custom schemas can extend generated ones
export const CreateUserRequestSchema = UserCreateInputSchema.extend({
  // Add custom validations
  password: z.string().min(8),
});
```

### `src/modules/auth/auth.routes.ts`

```typescript
import { zValidator } from "@hono/zod-validator";
import { aery } from "../../core/factory";
import { AuthService } from "./auth.service";
import { AuthError } from "../../core/errors";
import {
  LoginRequestSchema,
  LogoutRequestSchema,
  CallbackQuerySchema,
} from "./auth.schemas";

export const authRouter = aery();

// POST /auth/login
authRouter.post("/login", zValidator("json", LoginRequestSchema), async c => {
  const data = c.req.valid("json");
  const prisma = c.get("prisma");
  const logger = c.get("logger");

  const authService = new AuthService(prisma, logger);
  const result = await authService.login(data);

  if (!result) {
    throw new AuthError("Invalid credentials");
  }

  return c.json({ ok: true, data: result });
});

// POST /auth/logout
authRouter.post("/logout", async c => {
  const user = c.get("user");
  const authService = new AuthService(c.get("prisma"), c.get("logger"));

  await authService.logout(user.id);

  return c.json({ ok: true });
});

// GET /auth/callback (WorkOS callback)
authRouter.get(
  "/callback",
  zValidator("query", CallbackQuerySchema),
  async c => {
    const { code, state } = c.req.valid("query");
    const authService = new AuthService(c.get("prisma"), c.get("logger"));

    const result = await authService.handleWorkOSCallback(code, state);

    return c.redirect(result.redirectUrl);
  }
);
```

### `src/modules/auth/auth.repository.ts`

```typescript
import type { PrismaClient } from "@prisma/client";
import type { User } from "./auth.schemas";

export class AuthRepository {
  constructor(private prisma: PrismaClient) {}

  async findUserByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async createUser(data: {
    email: string;
    name: string;
    passwordHash: string;
  }): Promise<User> {
    return this.prisma.user.create({ data });
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }
}
```

## Full Module Structure

A complete feature module includes:

```
modules/[feature]/
├── [feature].routes.ts      # Routes with inline handlers
├── [feature].service.ts     # Business logic
├── [feature].repository.ts  # Data access
├── [feature].schemas.ts     # Zod schemas + types
├── [feature].mail.ts        # Email templates
├── jobs/                    # Background jobs
│   ├── process-x.job.ts
│   └── cleanup-y.job.ts
└── tests/                   # Feature tests
    ├── routes.test.ts
    ├── service.test.ts
    └── repository.test.ts
```

## Background Job System

The application uses BullMQ to handle background jobs, orchestrated by a custom `Job` and `WorkerService` architecture. This design provides a structured and scalable way to handle asynchronous tasks.

### Core Components

- **`Job` (`core/job.ts`)**: An abstract base class that defines the contract for all jobs. It handles the connection to a specific BullMQ queue (a job name maps to a queue name) and provides a `dispatch` method to add new jobs to that queue. Each job implementation must extend this class.

- **`WorkerService` (`core/worker.ts`)**: This is a singleton service, initialized at server startup. Its primary responsibility is to scan the `src/modules` directory for any files matching the `*.job.ts` pattern. For each file found, it dynamically imports the job definition, instantiates the job class, and starts a BullMQ `Worker`. This worker listens on the queue associated with the job and executes its `handle` method for incoming jobs.

- **`queue.ts` (`core/queue.ts`)**: A simple factory function for creating configured BullMQ `Queue` instances. It ensures all queues are created with consistent default options (e.g., retry attempts, backoff strategy). The `Job` class uses this factory internally.

### Workflow

1.  **Server Start**: `server.ts` creates all application bindings, which includes instantiating the `WorkerService`.
2.  **Worker Initialization**: The `worker.start()` method is called. It scans for all `*.job.ts` files.
3.  **Worker Registration**: For each job file, a `Worker` is created and begins listening to its designated Redis queue.
4.  **Job Dispatch**: At runtime, an application service or route handler can instantiate a specific `Job` class (e.g., `new ProcessImageJob()`) and call its `dispatch(payload)` method.
5.  **Queueing**: The base `Job` class adds the job and its payload to the appropriate BullMQ queue.
6.  **Processing**: The corresponding `Worker` picks up the job from the queue and executes the `handle` method of the job class, passing the job's payload.

This architecture decouples the job definition and dispatching from the processing, allowing for a clean, module-based approach to background tasks.

### `src/middlewares/context.ts`

```typescript
import type { MiddlewareHandler } from "hono";
import type { AppBindings, AppContext } from "../core/types";

export const contextMiddleware = (
  bindings: AppBindings
): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
    // Inject all bindings into context
    Object.entries(bindings).forEach(([key, value]) => {
      c.set(key as keyof AppBindings, value);
    });

    await next();
  };
};
```
