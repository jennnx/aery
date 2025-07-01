# Handoff Notes for Issue #6 Part 2: Middleware & Integration Testing

## Context

Part 1 is complete with 100% coverage for `auth.service.ts` and `auth.routes.ts`. This document provides guidance for implementing Part 2.

## Key Patterns Established in Part 1

### 1. Module-Level Mocking
See `apps/server/src/modules/auth/tests/auth.service.test.ts` lines 16-34 for the pattern of mocking external dependencies at module level. This keeps tests cleaner than per-test mocking.

### 2. TypeScript-Safe Mocking
We use `vi.mocked()` extensively for type safety. Example at `auth.service.test.ts` lines 178-184. This pattern prevents type errors while maintaining full IntelliSense.

### 3. Reusable Test Utilities
Created `auth.test-utils.ts` with factory functions. This pattern should be replicated for middleware tests - consider creating `apps/server/test/middleware-test-utils.ts`.

## Part 2 Scope: Middleware Testing

### 1. Auth Middleware (`apps/server/src/middlewares/auth.ts`)

**Key test scenarios:**
- Unauthenticated requests (missing cookie)
- Invalid session tokens
- Expired sessions
- Session refresh logic
- Race conditions during refresh
- WorkOS API failures during session validation

**References:**
- Use the `createMockContext()` pattern from `auth.test-utils.ts`
- Mock WorkOS `loadSealedSession` similar to how we mocked it in `auth.service.test.ts`
- The middleware injects `user` into context - test this injection

### 2. Error Middleware (`apps/server/src/middlewares/error.ts`)

**Key test scenarios:**
- AppError subclasses get properly formatted
- 500 errors get sanitized message
- Non-AppError exceptions become 500s
- Error logging behavior
- Response format consistency

**Pattern to follow:**
- Create a test app with the error middleware
- Throw various error types and verify responses
- See `auth.routes.test.ts` for app creation pattern

### 3. Integration Tests

Create `auth.service.integration.test.ts` for real WorkOS API calls:
- Use actual WorkOS test credentials (from env)
- Test the full auth flow end-to-end
- Mark as `*.integration.test.ts` to exclude from default runs
- Include rate limiting and error recovery scenarios

## Testing Infrastructure Tips

### Context Creation
The auth middleware adds user to context. You'll need to extend the mock context pattern:

```typescript
// Rough idea - adapt as needed
export function createAuthenticatedContext(user: User): Context<AppContext> {
  const ctx = createMockContext();
  ctx.get = vi.fn((key) => key === 'user' ? user : undefined);
  return ctx;
}
```

### Session Testing
WorkOS sessions are complex. Key files to reference:
- How we mocked `loadSealedSession` in `auth.service.test.ts`
- The session authenticate pattern at lines 436-446

### Middleware Composition
Test middleware in isolation AND composed together. The error middleware behavior changes based on what other middleware has run.

## Gotchas from Part 1

1. **Import Ordering**: Biome is strict. Run `pnpm check:fix` in the server directory before committing.

2. **Cookie Functions**: They're imported separately from 'hono/cookie', not from the context.

3. **Safe Pattern**: When testing services that use `safe()`, remember the return type is `[boolean, T | AppError]`.

4. **WorkOS Constructor**: It's instantiated in the constructor, so mock at module level, not in individual tests.

## Coverage Targets

- Auth middleware: Aim for >90% (it's critical infrastructure)
- Error middleware: 100% coverage is achievable and worthwhile
- Integration tests: Focus on happy path + key error scenarios

## Final Notes

- The `test/CLAUDE.md` file has been updated with current patterns
- All patterns from Part 1 are in `apps/server/src/modules/auth/tests/`
- Use `vi.mocked()` liberally for type safety
- When in doubt, follow the auth module patterns - they're now the reference implementation

Good luck! The foundation is solid, and the patterns are established. Part 2 should be straightforward to implement following these guidelines.