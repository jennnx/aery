# Issue #6 - Auth Module Testing Plan (Part 1) - REVISED

[GitHub Issue #6](https://github.com/summon-aery/zen/issues/6)

## Overview

This revised plan incorporates research findings on WorkOS mocking and Hono testing patterns for Part 1 of the auth testing task.

## Key Updates from Research

### 1. WorkOS Mocking Strategy
Based on research (see `scratchpads/2025-01-30_workos-mocking-research.md`):
- We'll use the **Mock Object with Type Casting** approach
- This follows existing patterns in `test/helpers.ts` using `as unknown as WorkOS`
- We'll mock at the module level using `vi.mock()`
- Future consideration: Refactor AuthService to accept WorkOS as optional dependency

### 2. Hono Testing Patterns
Based on research (see `scratchpads/2025-01-30_hono-testing-patterns.md`):
- Adopt route testing as first-class strategy (not just integration tests)
- Use `app.request()` for HTTP-level testing
- Test cookies through header inspection
- Mock bindings via third parameter to `app.request()`

## Updated Testing Strategy

### Phase 1: WorkOS Mock Implementation

Create a comprehensive WorkOS mock that matches the SDK structure:

```typescript
// Module-level mock
vi.mock('@workos-inc/node', () => ({
  WorkOS: vi.fn().mockImplementation(() => ({
    userManagement: {
      getAuthorizationUrl: vi.fn(),
      authenticateWithCode: vi.fn(),
      updateUser: vi.fn(),
      loadSealedSession: vi.fn().mockReturnValue({
        authenticate: vi.fn(),
        getLogoutUrl: vi.fn(),
      }),
    },
  })),
}));
```

### Phase 2: AuthService Unit Tests

#### Test Structure
- Set up WorkOS mock before each test
- Create service instance with mocked dependencies
- Test each method with success and failure scenarios

#### Updated Test Cases
Same as original plan, but with proper WorkOS mocking:
- `getLoginUrl()`: 3 test cases
- `handleCallback()`: 8 test cases  
- `logOut()`: 4 test cases
- `#handleSessionUser()`: 6 test cases

### Phase 3: Auth Routes HTTP Tests

#### Test Structure
Following Hono patterns:
```typescript
describe('Auth Routes', () => {
  let app: Hono<AppContext>;
  let mockBindings: AppBindings;

  beforeEach(() => {
    mockBindings = createMockBindings();
    app = createApp(mockBindings);
  });

  // Test with app.request()
});
```

#### Cookie Testing
Test cookies through headers:
```typescript
// Set cookie in request
const res = await app.request('/api/auth/callback?code=test', {
  method: 'GET',
  headers: {
    Cookie: 'wos-session=sealed-session-data',
  },
});

// Verify cookie in response
const setCookie = res.headers.get('Set-Cookie');
expect(setCookie).toContain('wos-session=');
```

#### Error Response Testing
```typescript
// Test error responses
const res = await app.request('/api/auth/callback', {
  method: 'GET', // Missing code parameter
});

expect(res.status).toBe(400);
const json = await res.json();
expect(json).toEqual({
  ok: false,
  error: {
    code: 'MISSING_CALLBACK_CODE',
    message: 'Missing callback code',
  },
});
```

## Implementation Details

### 1. WorkOS Mock Factory
Create helper function for WorkOS mocks:

```typescript
function createMockWorkOS(overrides = {}) {
  return {
    userManagement: {
      getAuthorizationUrl: vi.fn().mockReturnValue('https://auth.workos.com/...'),
      authenticateWithCode: vi.fn().mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: createWorkOSUser(),
      }),
      updateUser: vi.fn().mockResolvedValue({ success: true }),
      loadSealedSession: vi.fn().mockReturnValue({
        authenticate: vi.fn().mockResolvedValue({
          authenticated: true,
          sessionId: 'session-123',
          user: createWorkOSUser(),
        }),
        getLogoutUrl: vi.fn().mockResolvedValue('https://auth.workos.com/logout'),
      }),
      ...overrides.userManagement,
    },
    ...overrides,
  };
}
```

### 2. Test Data Factories
Extend existing user factory:

```typescript
function createWorkOSUser(overrides = {}) {
  return {
    id: 'workos_user_123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    profilePictureUrl: null,
    ...overrides,
  };
}
```

### 3. Service Test Helpers
Helper to create service with mocked dependencies:

```typescript
function createAuthService(overrides = {}) {
  const bindings = createMockBindings(overrides);
  return new AuthService(
    bindings.logger,
    bindings.env,
    bindings.prisma,
    bindings.redis
  );
}
```

## Technical Considerations

### Mocking BusinessProfileService
Since AuthService instantiates BusinessProfileService internally, we'll need to mock it at the module level:

```typescript
vi.mock('../business-profile/business-profile.service', () => ({
  BusinessProfileService: vi.fn().mockImplementation(() => ({
    findOrCreateForUser: vi.fn().mockResolvedValue([true, { id: 'profile-123' }]),
    clearActive: vi.fn().mockResolvedValue(undefined),
  })),
}));
```

### Context Mocking for Service Tests
For methods that accept Hono Context, create mock context:

```typescript
function createMockContext(overrides = {}) {
  return {
    req: {
      query: vi.fn(),
    },
    ...overrides,
  };
}
```

### Route Testing with Bindings
Mock bindings are passed as third parameter:

```typescript
const res = await app.request('/api/auth/login', {
  method: 'GET',
}, {
  bindings: mockBindings,
});
```

## Success Criteria

1. **Coverage**: Auth module reaches 85%+ coverage
2. **Type Safety**: No `any` types or unsafe casts (except test mocks)
3. **Pattern Compliance**: Tests follow Hono and existing patterns
4. **Reliability**: All tests pass consistently
5. **Maintainability**: Clear, well-documented tests

## Implementation Order

1. Set up WorkOS and BusinessProfileService mocks
2. Implement AuthService unit tests
3. Implement Auth Routes HTTP tests
4. Run coverage and ensure 85%+ target
5. Clean up and document

## Next Steps

After approval:
1. Create detailed TODO list with checkpoints
2. Implement mocks and helpers first
3. Write service tests incrementally
4. Write route tests following Hono patterns
5. Verify coverage and quality