# Hono Context vs Bindings Clarification

## Overview

This document clarifies the distinction between Hono's Context and Bindings, and how to properly mock them for unit testing in our Aery Zen codebase.

## Key Concepts

### 1. Context (from Hono)

The `Context` object is Hono's request/response context that gets passed to middleware and route handlers. It contains:

- **Request data**: `c.req` - The incoming HTTP request
- **Response helpers**: `c.json()`, `c.text()`, `c.html()`, etc.
- **Cookie operations**: Via `getCookie()`, `setCookie()`, `deleteCookie()` functions
- **Variables storage**: Via `c.get()` and `c.set()` methods
- **Environment bindings**: Via `c.env` (Cloudflare Workers concept)

### 2. Bindings (our app concept)

In our codebase, `AppBindings` is our custom type that defines all the dependencies our app needs:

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

### 3. How They Connect

Our `contextMiddleware` injects bindings into the Hono context:

```typescript
export const contextMiddleware = (bindings: AppBindings): MiddlewareHandler => {
  return async (c, next) => {
    // Inject all bindings into context
    c.set('prisma', bindings.prisma);
    c.set('redis', bindings.redis);
    c.set('logger', bindings.logger);
    // ... etc
  };
};
```

This allows us to access bindings in routes via `c.get('prisma')`, `c.get('logger')`, etc.

## Testing Approaches

### Approach 1: Testing Services with Mocked Context

When testing services that accept a Context parameter (like `AuthService.handleCallback(context: Context)`), you need to mock the Context object:

```typescript
import { Context } from 'hono';
import { vi } from 'vitest';

// Create a mock Context
const mockContext = {
  req: {
    query: vi.fn((key: string) => {
      if (key === 'code') return 'test-code';
      if (key === 'state') return '{"redirectTo":"/dashboard"}';
      return undefined;
    }),
    header: vi.fn(),
    path: '/auth/callback',
  },
  // Mock cookie functions by passing them as part of the context
  // Note: getCookie/setCookie are imported functions, not methods on Context
} as unknown as Context;

// For cookie operations, you'll need to mock the imported functions:
vi.mock('hono/cookie', () => ({
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));
```

### Approach 2: Testing Routes with app.request()

When testing full routes (integration testing), you have two options for providing bindings:

```typescript
// Option 1: Pass bindings when creating the app
const bindings = createMockBindings();
const { app } = createApp(bindings);
const response = await app.request('/api/health');

// Option 2: Pass bindings as the 3rd parameter to app.request()
const app = aery(); // Create app without bindings
const response = await app.request(
  '/api/health',
  undefined, // RequestInit options
  { env: bindings } // Environment bindings
);
```

**Important**: In our codebase, we use Option 1 because our `contextMiddleware` expects bindings to be passed to `createApp()`.

### Approach 3: Testing Middleware

When testing middleware, you need to create a test app with mock bindings:

```typescript
import { aery } from '$/core/app/factory';
import { createMockBindings } from '$/../test/helpers';

describe('Auth Middleware', () => {
  it('should set user in context', async () => {
    const bindings = createMockBindings();
    const app = aery()
      .use(contextMiddleware(bindings))
      .use(authGuard())
      .get('/test', (c) => c.json({ user: c.get('user') }));

    const response = await app.request('/test', {
      headers: { Cookie: 'wos-session=mock-session' }
    });
    
    expect(response.status).toBe(200);
  });
});
```

## Service Testing Pattern

For services that need Context (like AuthService), the pattern is:

1. **Mock the dependencies** the service needs (prisma, redis, logger, etc.)
2. **Create the service instance** with mocked dependencies
3. **Mock the Context object** with the specific methods the service uses
4. **Mock imported functions** like cookie operations if needed

Example for AuthService:

```typescript
import { AuthService } from './auth.service';
import { createMockBindings } from '$/../test/helpers';
import { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { vi } from 'vitest';

// Mock the cookie functions
vi.mock('hono/cookie', () => ({
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new AuthService(
      bindings.logger,
      bindings.env,
      bindings.prisma,
      bindings.redis
    );
  });

  describe('handleCallback', () => {
    it('should handle successful callback', async () => {
      // Mock Context
      const mockContext = {
        req: {
          query: vi.fn((key: string) => {
            if (key === 'code') return 'test-code';
            return undefined;
          }),
        },
      } as unknown as Context;

      // Mock WorkOS response
      vi.spyOn(service['workos'].userManagement, 'authenticateWithCode')
        .mockResolvedValue({
          sealedSession: 'sealed-session-token',
          user: { id: 'workos-id', email: 'test@example.com' }
        });

      // Test the method
      const [success, redirect] = await service.handleCallback(mockContext);

      // Verify setCookie was called
      expect(setCookie).toHaveBeenCalledWith(
        mockContext,
        'wos-session',
        'sealed-session-token',
        expect.any(Object)
      );

      expect(success).toBe(true);
      expect(redirect).toBe('http://localhost:3000/');
    });
  });
});
```

## Summary

- **Context**: Hono's request/response object containing req, res, and helper methods
- **Bindings**: Our app's dependencies (database, cache, logger, etc.)
- **Variables**: Data stored in Context via `c.get()`/`c.set()`, includes both bindings and request-specific data (user, sessionId, etc.)
- **Cookie functions**: Imported from 'hono/cookie', not methods on Context
- **Testing services**: Mock the Context object and any imported functions they use
- **Testing routes**: Use `createApp(bindings)` and `app.request()`
- **Our pattern**: We inject bindings into Context via middleware, so they're accessible via `c.get()`