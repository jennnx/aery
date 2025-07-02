# Auth Testing Plan Assumptions Verification

Date: 2025-01-30

## Purpose
Verify specific assumptions in the auth testing plan to ensure patterns are correctly understood.

## Assumptions to Verify

### 1. WorkOS Mock Structure

### 2. Service Instantiation

### 3. BusinessProfileService

### 4. Test Patterns

### 5. Cookie Function Imports

---

## Investigation Results

### 1. WorkOS Mock Structure

- ✅ VERIFIED: `authenticateWithCode()` returns an object with `{ sealedSession, user }` where user is of type `WorkOSUser` (line 77 of auth.service.ts)
- ✅ VERIFIED: `loadSealedSession()` returns an object that has `authenticate()` method (line 193 of auth.service.ts) and `getLogoutUrl()` method (line 198)
- ✅ VERIFIED: The `authenticate()` method returns an object with `authenticated` boolean property (line 194)
- ✅ VERIFIED: WorkOS User type is imported as `type User as WorkOSUser` from '@workos-inc/node' (line 5)

The WorkOS session object structure:
```typescript
const session = workos.userManagement.loadSealedSession({
  sessionData: sessionCookie,
  cookiePassword: env.WORKOS_COOKIE_PASSWORD,
});
const authResult = await session.authenticate(); // returns { authenticated: boolean, ... }
const url = await session.getLogoutUrl();
```

### 2. Service Instantiation

- ✅ VERIFIED: AuthService DOES create WorkOS in its constructor (line 21-23)
- ✅ VERIFIED: BusinessProfileService is also created in the constructor (line 24-28)
- ⚠️ UNCERTAIN: Module-level mocking with vi.mock() might be needed since these are instantiated in the constructor
- ✅ VERIFIED: Constructor accepts `logger, env, prisma, redis` parameters (lines 16-19)

### 3. BusinessProfileService

- ✅ VERIFIED: BusinessProfileService IS imported in auth.service.ts (line 10)
- ✅ VERIFIED: It's instantiated in the constructor with `prisma, logger, redis` (lines 24-28)
- ✅ VERIFIED: Module-level mocking would be appropriate since it's imported at the top

### 4. Test Patterns

- ✅ VERIFIED: `createApp()` function exists in app.ts and accepts `bindings: AppBindings` parameter (line 15)
- ✅ VERIFIED: The app.ts exports the createApp function
- ❌ INCORRECT: The testing.md shows a different pattern than what I assumed:
  - It shows `createMockBindings()` helper function, not direct bindings injection
  - The example shows: `app = createApp(bindings)` where bindings come from `createMockBindings()`
- ⚠️ UNCERTAIN: The actual test file (auth.service.test.ts) has commented-out code, suggesting the patterns aren't fully implemented yet

### 5. Cookie Function Imports

- ✅ VERIFIED: `getCookie`, `setCookie`, and `deleteCookie` ARE imported from 'hono/cookie' in both:
  - auth.service.ts (line 7)
  - auth.ts middleware (line 8)
- ✅ VERIFIED: They are used as standalone functions, not methods on Context:
  - `setCookie(context, 'wos-session', sealedSession, {...})` (line 82)
  - `getCookie(context, 'wos-session')` (line 183)
  - `deleteCookie(context, 'wos-session')` (line 200)

---

## Key Findings

1. **WorkOS Mocking Challenge**: Since WorkOS is instantiated in the constructor, we'll need to either:
   - Use vi.mock() at the module level to mock the WorkOS import
   - OR refactor to accept WorkOS as a dependency (but this would change production code)

2. **Test Patterns**: The testing.md suggests using a `createMockBindings()` helper that isn't implemented yet. We'd need to create this or use a different approach.

3. **Cookie Functions**: Confirmed they are standalone imports, not Context methods, which matches the plan.

4. **BusinessProfileService**: The service creates its own instance in the constructor, so module mocking would be needed unless we refactor.
