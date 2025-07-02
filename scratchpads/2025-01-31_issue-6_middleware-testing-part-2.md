# Issue #6 Part 2: Middleware Testing Plan

**GitHub Issue**: [#6](https://github.com/jly-x/zen/issues/6)
**Branch**: feat/middleware-testing-part-2

## Scope

Test auth and error middlewares. Part 1 completed service/route tests with 100% coverage.

## Research: Hono Middleware Testing

Key patterns from official docs:

- Use `app.request()` for testing middleware effects
- Pass mock env as 3rd parameter: `app.request('/path', {}, mockEnv)`
- Test middleware by creating minimal apps and validating request/response
- Middleware execution order: first registered runs first (before next), last (after next)

## Files to Test

1. `apps/server/src/middlewares/auth.ts` - Session auth, refresh, E2E mode
2. `apps/server/src/middlewares/error.ts` - Error formatting, logging

## Implementation Plan

### Option 1: Module Pattern (Recommended)

```
middlewares/
├── auth.ts
├── error.ts
└── tests/
    ├── auth.middleware.test.ts
    ├── error.middleware.test.ts
    └── middleware-test-utils.ts
```

### Option 2: Test Directory Pattern

```
test/
└── middlewares/
    └── ...
```

## Task Breakdown

### Auth Middleware Tests

1. Setup test app with auth middleware
2. Test unauthenticated (no cookie, invalid session)
3. Test successful auth flow (WorkOS session → user lookup → context)
4. Test session refresh (expired → refresh → new cookie)
5. Test E2E mode (test-auth-user-id cookie)
6. Test edge cases (user not found, WorkOS failures)

### Error Middleware Tests

1. Setup test app with error middleware
2. Test AppError handling (proper formatting, status codes)
3. Test InternalError (message sanitization)
4. Test ZodError (validation details)
5. Test unknown errors (500 response)
6. Test logging behavior (error/warn levels, context)

### Integration Tests

1. Real WorkOS API calls in `auth.middleware.integration.test.ts`
2. Test full session lifecycle
3. Mark with `.integration.test.ts` suffix

## Key Patterns to Follow

From Part 1:

- Module-level mocking with `vi.mock()`
- TypeScript-safe with `vi.mocked()`
- Reusable test factories
- Mock bindings with `createMockBindings()`

Hono-specific:

- Create minimal test apps
- Use `app.request()` to test middleware
- Mock env/bindings as 3rd parameter
- Test request → middleware → response flow

## Dependencies to Mock

Auth:

- WorkOS (loadSealedSession, authenticate, refresh)
- Cookie functions (getCookie, setCookie, deleteCookie)
- Prisma (user.findUnique)
- Redis (via services)

Error:

- Logger (error, warn)
- Request context

## Coverage Targets

- Auth middleware: >90%
- Error middleware: 100%

## Next Steps

2. Implement tests following auth module patterns
3. Run `pnpm check` before commit
