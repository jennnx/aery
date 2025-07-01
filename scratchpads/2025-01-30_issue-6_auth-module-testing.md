# Issue #6 - Auth Module Testing Plan (Part 1)

[GitHub Issue #6](https://github.com/summon-aery/zen/issues/6)

## Overview

This plan covers Part 1 of the auth testing task, which focuses on:
- Unit tests for `auth.service.ts` (all methods)
- HTTP route tests for `auth.routes.ts` (all endpoints)
- Mock all external dependencies (WorkOS, Prisma, Redis)
- Target: Bring auth module from 0% to ~85% coverage

## Current State Analysis

### Files to Test
1. **AuthService** (`apps/server/src/modules/auth/auth.service.ts`)
   - `getLoginUrl(redirectTo: string)`: Generates WorkOS auth URL
   - `handleCallback(context: Context)`: Processes WorkOS callback, creates/updates users
   - `logOut(context: Context)`: Revokes session and clears data
   - `#handleSessionUser(user: WorkOSUser)`: Private method for user sync

2. **Auth Routes** (`apps/server/src/modules/auth/auth.routes.ts`)
   - GET `/login`: Redirects to WorkOS login page
   - GET `/callback`: Handles OAuth callback from WorkOS
   - GET `/logout`: Logs out user and redirects

### Key Dependencies to Mock
- **WorkOS SDK**: For authentication methods
- **Prisma**: For user database operations
- **Redis**: For session storage
- **Logger**: For error logging
- **BusinessProfileService**: For profile creation on new user
- **Hono Context**: For cookie operations

## Testing Strategy

### 1. AuthService Unit Tests

#### `getLoginUrl()` Tests
- ✅ Should generate correct WorkOS authorization URL
- ✅ Should handle empty redirectTo parameter
- ✅ Should handle non-empty redirectTo parameter

#### `handleCallback()` Tests
**Success cases:**
- ✅ Should handle new user creation successfully
- ✅ Should handle existing user update successfully
- ✅ Should set session cookie on success
- ✅ Should parse and use redirect state when valid
- ✅ Should use default redirect when state is invalid

**Error cases:**
- ✅ Should return error when code is missing
- ✅ Should handle WorkOS authentication failure
- ✅ Should handle business profile creation failure gracefully

#### `logOut()` Tests
- ✅ Should successfully log out authenticated user
- ✅ Should return error when no session cookie exists
- ✅ Should return error when session is invalid
- ✅ Should clear business profile on logout

#### `#handleSessionUser()` Tests
- ✅ Should create new user when not exists
- ✅ Should update existing user when data changed
- ✅ Should not update when user data unchanged
- ✅ Should sync user ID to WorkOS after creation
- ✅ Should handle WorkOS sync failure
- ✅ Should create business profile for new user

### 2. Auth Routes HTTP Tests

#### GET `/login` Tests
- ✅ Should redirect to WorkOS login URL
- ✅ Should include redirect_uri query parameter when provided
- ✅ Should work without redirect_uri parameter

#### GET `/callback` Tests
- ✅ Should process callback and redirect on success
- ✅ Should return error response on service failure

#### GET `/logout` Tests
- ✅ Should redirect to WorkOS logout URL on success
- ✅ Should return error response on service failure

## Implementation Approach

### Phase 1: Setup and Mocking
1. Create WorkOS mock factory
2. Extend test helpers with WorkOS support
3. Set up test structure for both service and routes

### Phase 2: Service Tests
1. Implement all AuthService unit tests
2. Focus on thorough edge case coverage
3. Ensure private method testing via public interfaces

### Phase 3: Route Tests
1. Create auth routes test file
2. Implement HTTP-level tests using app.request()
3. Verify proper error handling and responses

### Phase 4: Verification
1. Run coverage reports
2. Ensure all critical paths are tested
3. Clean up and refactor tests as needed

## Technical Considerations

### WorkOS Mock Structure
Since WorkOS isn't in the default test helpers, we'll need to create comprehensive mocks:

```typescript
const mockWorkOS = {
  userManagement: {
    getAuthorizationUrl: vi.fn(),
    authenticateWithCode: vi.fn(),
    updateUser: vi.fn(),
    loadSealedSession: vi.fn(() => ({
      authenticate: vi.fn(),
      getLogoutUrl: vi.fn(),
    })),
  },
};
```

### Cookie Mocking for Routes
For route tests, we'll need to properly mock Hono's cookie functions:
- `getCookie`
- `setCookie`
- `deleteCookie`

### Test Data Factories
Leverage existing user factory for consistent test data:
- Use `createTestUser()` for user objects
- Create WorkOS user objects that match the SDK types

## Success Criteria

1. **Coverage**: Auth module coverage increases from 0% to 85%+
2. **Quality**: Tests are meaningful, not just for coverage
3. **Maintainability**: Tests follow existing patterns and are easy to understand
4. **Reliability**: Tests pass consistently without flakiness

## Alternative Approaches Considered

### Option A: Mock at HTTP Level with MSW
- **Pros**: More realistic, tests actual HTTP interactions
- **Cons**: More complex setup, harder to test edge cases
- **Decision**: Not chosen - MSW is set up for frontend, not backend

### Option B: Integration Tests with Real WorkOS
- **Pros**: Real API validation
- **Cons**: Requires API keys, slow, costs money
- **Decision**: Save for Part 2 as separate integration tests

### Option C: Unit Tests with Mocked Dependencies (Chosen)
- **Pros**: Fast, deterministic, easy edge case testing
- **Cons**: Doesn't test real integrations
- **Decision**: Best for Part 1 focus on business logic

## Next Steps

After user approval, I will:
1. Create detailed TODO list with checkpoints
2. Implement tests incrementally
3. Run coverage reports after each phase
4. Ensure all tests pass before marking complete