# WorkOS Mocking Strategy Research

## Date: 2025-01-30

## Summary

This document analyzes the best approach for mocking WorkOS in unit tests for the AuthService in the Aery Zen codebase. The codebase has strict rules against using `as` type casting, and WorkOS is instantiated directly in the service constructor rather than being injected.

## Current Architecture

### AuthService Implementation
- WorkOS is instantiated in the constructor: `this.workos = new WorkOS(env.WORKOS_API_KEY, { clientId: env.WORKOS_CLIENT_ID })`
- Key methods used:
  - `workos.userManagement.getAuthorizationUrl()`
  - `workos.userManagement.authenticateWithCode()`
  - `workos.userManagement.updateUser()`
  - `workos.userManagement.loadSealedSession()`

### WorkOS SDK Type Structure
The WorkOS SDK has a complex nested structure:
```typescript
// Main WorkOS class
class WorkOS {
  readonly userManagement: UserManagement;
  constructor(key?: string, options?: WorkOSOptions);
  // ... other properties
}

// UserManagement class
class UserManagement {
  getAuthorizationUrl(options: UserManagementAuthorizationURLOptions): string;
  authenticateWithCode(payload: AuthenticateWithCodeOptions): Promise<AuthenticationResponse>;
  updateUser(payload: UpdateUserOptions): Promise<User>;
  loadSealedSession(options: { sessionData: string; cookiePassword: string }): Session;
  // ... other methods
}

// Session class
class Session {
  authenticate(): Promise<AuthenticateWithSessionCookieSuccessResponse | AuthenticateWithSessionCookieFailedResponse>;
  getLogoutUrl(options?: { returnTo?: string }): Promise<string>;
  // ... other methods
}
```

## Codebase Mocking Patterns

### Current Approach (from test/helpers.ts)
The codebase uses vitest's `vi.fn()` for creating mocks and avoids direct type casting:
```typescript
const mockPrisma = {
  $connect: vi.fn().mockResolvedValue(undefined),
  $disconnect: vi.fn().mockResolvedValue(undefined),
  // ... other methods
} as unknown as PrismaClient;
```

Note: While this uses `as unknown as`, it's a two-step cast which is generally more acceptable than direct casting.

### Other Test Examples
- Services like `PerplexityService` are created via factory functions
- Mocks are created using object literals with `vi.fn()` methods
- The codebase uses `vi.mock()` for module-level mocking (e.g., 'ai' module, 'bullmq')

## Three Mocking Approaches Analysis

### Approach 1: Mock Object with Type Casting
```typescript
const mockWorkOS = {
  userManagement: {
    getAuthorizationUrl: vi.fn(),
    authenticateWithCode: vi.fn(),
    updateUser: vi.fn(),
    loadSealedSession: vi.fn(),
  }
} as unknown as WorkOS;
```

**Pros:**
- Simple and straightforward
- Follows existing patterns in test/helpers.ts
- Easy to understand and maintain

**Cons:**
- Uses type casting (though two-step is more acceptable)
- No type safety during mock creation
- Could hide type mismatches

### Approach 2: Partial Mock Extending Real Instance
```typescript
const realWorkOS = new WorkOS('fake-key');
const mockWorkOS = {
  ...realWorkOS,
  userManagement: {
    ...realWorkOS.userManagement,
    getAuthorizationUrl: vi.fn(),
    authenticateWithCode: vi.fn(),
    updateUser: vi.fn(),
    loadSealedSession: vi.fn(),
  }
};
```

**Pros:**
- Maintains real object structure
- No type casting needed
- Inherits any default behaviors

**Cons:**
- Creates unnecessary real instance
- May have side effects from constructor
- More complex and potentially brittle

### Approach 3: Mock Class Extending WorkOS Types
```typescript
class MockUserManagement implements Partial<UserManagement> {
  getAuthorizationUrl = vi.fn<[UserManagementAuthorizationURLOptions], string>();
  authenticateWithCode = vi.fn<[AuthenticateWithCodeOptions], Promise<AuthenticationResponse>>();
  updateUser = vi.fn<[UpdateUserOptions], Promise<User>>();
  loadSealedSession = vi.fn<[{ sessionData: string; cookiePassword: string }], Session>();
}

class MockWorkOS implements Partial<WorkOS> {
  userManagement = new MockUserManagement();
}
```

**Pros:**
- Type-safe mock creation
- No type casting required
- Explicitly defines mocked methods

**Cons:**
- More verbose
- Requires maintaining mock class definitions
- Still needs eventual type assertion to use as WorkOS

## Recommendation

Given the codebase constraints and patterns, I recommend **Approach 1 (Mock Object with Type Casting)** with the following justifications:

1. **Consistency**: It follows the established pattern in `test/helpers.ts` for mocking external dependencies
2. **Simplicity**: It's the most straightforward approach that developers can quickly understand
3. **Pragmatism**: The two-step cast (`as unknown as`) is already used in the codebase for test mocks
4. **Maintainability**: Requires minimal code and is easy to update when WorkOS API changes

### Alternative Consideration

If the team wants to avoid any type casting, consider refactoring AuthService to accept WorkOS as an injected dependency:

```typescript
constructor(
  private logger: Logger,
  private env: Env,
  private prisma: PrismaClient,
  private redis: Redis,
  private workos?: WorkOS  // Optional injection point
) {
  this.workos = workos ?? new WorkOS(env.WORKOS_API_KEY, {
    clientId: env.WORKOS_CLIENT_ID,
  });
  // ...
}
```

This would allow clean injection of mocks without any type casting, following true dependency injection principles.

## Implementation Example

Here's how the recommended approach would look in practice:

```typescript
// In test file
import { vi } from 'vitest';
import type { WorkOS } from '@workos-inc/node';

function createMockWorkOS(): WorkOS {
  const mockSession = {
    authenticate: vi.fn(),
    getLogoutUrl: vi.fn(),
  };

  return {
    userManagement: {
      getAuthorizationUrl: vi.fn().mockReturnValue('https://mock-auth-url'),
      authenticateWithCode: vi.fn().mockResolvedValue({
        user: { id: 'user-123', email: 'test@example.com' },
        sealedSession: 'sealed-session-data',
      }),
      updateUser: vi.fn().mockResolvedValue({ id: 'user-123' }),
      loadSealedSession: vi.fn().mockReturnValue(mockSession),
    },
  } as unknown as WorkOS;
}

// Usage in tests
const mockWorkOS = createMockWorkOS();
// Then need to find a way to inject or replace the WorkOS instance in AuthService
```

## Conclusion

The codebase's constraint against `as` type casting creates challenges for mocking third-party libraries. The recommended approach balances pragmatism with the existing patterns. For a cleaner long-term solution, consider refactoring to support dependency injection of the WorkOS instance.