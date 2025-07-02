# Issue #6 - Auth Module Testing Plan (Part 1) - FINAL

[GitHub Issue #6](https://github.com/summon-aery/zen/issues/6)

## Overview

Final plan for implementing auth module tests, incorporating all research and verification findings.

## Critical Findings from Verification

1. **No existing test patterns**: All test files are stubs. We're establishing patterns.
2. **Module-level mocking required**: WorkOS and BusinessProfileService are instantiated in constructors
3. **Cookie functions are imports**: Not Context methods, need separate mocking
4. **Route testing pattern unimplemented**: Documentation exists but no actual implementation

## Implementation Strategy

### 1. Module-Level Mocks Setup

Since AuthService instantiates dependencies internally, we need module mocks:

```typescript
// At the top of auth.service.test.ts
vi.mock('@workos-inc/node', () => ({
  WorkOS: vi.fn().mockImplementation(() => mockWorkOS)
}));

vi.mock('$/modules/business-profile/business-profile.service', () => ({
  BusinessProfileService: vi.fn().mockImplementation(() => mockBusinessProfileService)
}));

vi.mock('hono/cookie', () => ({
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));
```

### 2. AuthService Unit Tests Structure

```typescript
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AuthService } from '../auth.service';
import { createMockBindings } from '$/test/helpers';
import type { AppBindings } from '$/core/app/types';

// Module mocks here (as shown above)

describe('AuthService', () => {
  let service: AuthService;
  let bindings: AppBindings;
  let mockWorkOS: any; // Will be properly typed
  let mockBusinessProfileService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Set up mock implementations
    mockWorkOS = {
      userManagement: {
        getAuthorizationUrl: vi.fn(),
        authenticateWithCode: vi.fn(),
        updateUser: vi.fn(),
        loadSealedSession: vi.fn(),
      }
    };
    
    mockBusinessProfileService = {
      findOrCreateForUser: vi.fn(),
      clearActive: vi.fn(),
    };
    
    // Create service
    bindings = createMockBindings();
    service = new AuthService(
      bindings.logger,
      bindings.env,
      bindings.prisma,
      bindings.redis
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Tests here
});
```

### 3. Context Mocking for Service Tests

For methods that accept Context:

```typescript
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

// In your test
it('should handle callback successfully', async () => {
  // Mock context
  const mockContext = {
    req: {
      query: vi.fn().mockImplementation((key: string) => {
        if (key === 'code') return 'test-code';
        if (key === 'state') return '{"redirectTo":"/dashboard"}';
        return null;
      }),
    },
  } as any; // Minimal mock for our needs

  // Set up mocks
  vi.mocked(getCookie).mockReturnValue('session-cookie');
  mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
    sealedSession: 'new-sealed-session',
    user: { id: 'user-123', email: 'test@example.com' }
  });

  // Test
  const [success, result] = await service.handleCallback(mockContext);
  
  // Assertions
  expect(success).toBe(true);
  expect(setCookie).toHaveBeenCalledWith(
    mockContext,
    'wos-session',
    'new-sealed-session',
    expect.any(Object)
  );
});
```

### 4. Route Testing Structure

Since no route testing pattern exists, we'll establish one:

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createApp } from '$/app';
import { createMockBindings } from '$/test/helpers';
import type { AppBindings } from '$/core/app/types';

// Same module mocks as service tests

describe('Auth Routes', () => {
  let app: ReturnType<typeof createApp>;
  let bindings: AppBindings;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Set up mocks (same as service tests)
    
    // Create app with mock bindings
    bindings = createMockBindings();
    app = createApp(bindings);
  });

  describe('GET /api/auth/login', () => {
    it('should redirect to WorkOS login URL', async () => {
      mockWorkOS.userManagement.getAuthorizationUrl.mockReturnValue(
        'https://auth.workos.com/login?client_id=test'
      );

      const res = await app.request('/api/auth/login?redirect_uri=/dashboard');
      
      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe('https://auth.workos.com/login?client_id=test');
    });
  });
});
```

## Test Coverage Plan

### AuthService Tests (21 tests)

1. **getLoginUrl()** - 3 tests
   - Returns WorkOS URL with empty redirectTo
   - Returns WorkOS URL with valid redirectTo
   - Passes correct parameters to WorkOS

2. **handleCallback()** - 8 tests
   - Missing code parameter returns error
   - WorkOS auth failure returns error
   - New user creation flow
   - Existing user update flow
   - Sets session cookie
   - Parses valid redirect state
   - Handles invalid redirect state
   - BusinessProfile creation failure (logs but continues)

3. **logOut()** - 4 tests
   - Missing session cookie returns error
   - Invalid session returns error
   - Valid logout returns URL
   - Clears business profile on logout

4. **#handleSessionUser()** - 6 tests
   - Creates new user when not exists
   - Syncs new user to WorkOS
   - Updates existing user when data changed
   - Skips update when data unchanged
   - Handles WorkOS sync failure
   - Creates business profile for new user

### Auth Routes Tests (6 tests)

1. **GET /login** - 2 tests
   - Redirects with redirect_uri parameter
   - Redirects without redirect_uri parameter

2. **GET /callback** - 2 tests
   - Successful callback redirects to client
   - Error response on service failure

3. **GET /logout** - 2 tests
   - Successful logout redirects
   - Error response on service failure

## Key Implementation Notes

1. **Type Safety**: Use `as unknown as Type` pattern for test mocks (accepted in test code)
2. **Mock Isolation**: Clear all mocks between tests
3. **Realistic Data**: Use consistent test data structures
4. **Error Testing**: Test both success and failure paths
5. **Cookie Testing**: Mock cookie functions at module level

## Deliverables

1. Complete `auth.service.test.ts` with all 21 tests
2. Create `auth.routes.test.ts` with all 6 tests  
3. Both files follow established patterns
4. 85%+ coverage for auth module

## No Assumptions - Only Verified Facts

- ✅ Module mocking pattern verified
- ✅ Cookie functions are imports verified
- ✅ WorkOS API structure verified
- ✅ Test helper functions verified
- ✅ No existing patterns to conflict with