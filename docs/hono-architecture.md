# Hono App Architecture

A modular Hono server that uses dependency injection (via a central bindings factory) and middleware chains to compose routes, guards, and services. Each module defines its own router and service classes; shared dependencies (Prisma, Redis, logger, env, etc.) are injected into the Hono context and passed into services for business logic.

## 1. Bootstrapping (server.ts)

- **`loadEnv()`**: Reads and validates environment variables (e.g., database URL, WorkOS keys, Redis, cron schedules).
- **`createBindings()`**: Constructs an `AppBindings` object containing:
  - `prisma`: PrismaClient
  - `redis`: Redis client
  - `logger`: pino logger
  - `env`: loaded env
  - `cron`: CronManager
  - `worker`: WorkerService
  - `llms`, `perplexity`: AI/LLM services
- **Start workers & cron jobs** before serving.
- **`createApp(bindings)`**: Returns `{ app, routes }` by wiring middleware and routers.
- **`serve({ fetch: app.fetch, port })`**: Starts HTTP server and handles graceful shutdown.

## 2. Dependency Injection & Context (core/app)

- **`createBindings()`** lives in `core/app/bindings.ts` and centralizes all external services.
- **`contextMiddleware`** (in `middlewares/context.ts`) runs early to attach each binding to Hono’s context `c` via `c.set('prisma', bindings.prisma)`, etc.
- **Types**: `AppBindings` and `AppContext` (in `core/app/types.ts`) define available `.get()` keys and enforce type safety in handlers.

## 3. Middleware Stack (app.ts)

Ordered chain for every request:

1. **Error Handler**: Catches exceptions and normalizes error responses.
2. **CORS**: Configures cross-origin settings.
3. **Context Injection**: Registers bindings and generates a `requestId`.
4. **Logger**: Logs incoming requests with context.
5. **Health & Test Routes**: `/health` and `/test` (E2E mode) before auth.
6. **Auth Guard**: Protects `/api/*` routes with WorkOS session validation.

## 4. Routing & Modules

- Routes are declared via Hono’s `.get()`, `.post()`, and `.route(path, router)` APIs in `app.ts`.
- **Module routers** (e.g., `auth.routes.ts`, `business-profile.routes.ts`, `quiz.routes.ts`) define feature-specific endpoints and delegate to their services.
- **Unauthenticated**: `/auth` (login, callback, logout).
- **Protected**: All `/api/*` paths after `authGuard()`.
- **One-off**: `/api/me` returns current user, session, active profile.

## 5. Services & Business Logic

- Each module has a `*.service.ts` class (e.g., `AuthService`, `BusinessProfileService`).
- Constructed in route handlers using `new Service(c.get('logger'), c.get('env'), c.get('prisma'), c.get('redis'))`.
- Encapsulate all DB (Prisma), cache (Redis), and external API (WorkOS) interactions.
- Ensures separation of concerns: controllers handle HTTP, services handle logic.

## 6. Auth Guard & Variables

- **`authGuard()`** (in `middlewares/auth.ts`): Verifies or refreshes the WorkOS `wos-session` cookie.
- On success, sets in context:
  - `user`: Prisma `User` record
  - `sessionId`: WorkOS session ID
  - `activeBusinessProfileId`: Retrieved or newly created via Redis + `ActiveProfileService` + `BusinessProfileService`, ensuring every session scopes data by a profile.
- Invalid/expired sessions throw `AuthError` and clear cookies.

## 7. Context Access in Handlers

Within any route handler or middleware, use:

```ts
const prisma = c.get("prisma");
const redis = c.get("redis");
const logger = c.get("logger");
const env = c.get("env");
// After auth:
const user = c.get("user");
const sessionId = c.get("sessionId");
const activeProfileId = c.get("activeBusinessProfileId");
```

## 8. Error Handling & Logging

- **`errorHandler()`**: Converts thrown exceptions into consistent JSON errors with requestId.
- **`loggerMiddleware()`**: Augments each request with structured logging and request timing.

---

This overview should help you trace a request from HTTP entry through middleware, routing, service invocation, to database/cache interactions and back.
