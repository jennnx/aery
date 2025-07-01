# Hono Testing Patterns Research - January 30, 2025

## Executive Summary

This document compares official Hono testing patterns with our current testing approach in the Aery Zen codebase. After reviewing both the official documentation and our implementation, I've identified key areas where we can improve our testing strategy, particularly for route testing.

## Official Hono Testing Patterns

### 1. Basic Route Testing with `app.request()`

Hono's primary testing approach uses the `app.request()` method:

```typescript
describe('Example', () => {
  test('GET /posts', async () => {
    const res = await app.request('/posts')
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('Many posts')
  })

  test('POST /posts', async () => {
    const res = await app.request('/posts', {
      method: 'POST',
      body: JSON.stringify({ message: 'hello hono' }),
      headers: new Headers({ 'Content-Type': 'application/json' }),
    })
    expect(res.status).toBe(201)
    expect(res.headers.get('X-Custom')).toBe('Thank you')
    expect(await res.json()).toEqual({
      message: 'Created',
    })
  })
})
```

### 2. Type-Safe Testing with `testClient`

Hono provides a `testClient` helper for type-safe testing:

```typescript
import { testClient } from 'hono/testing'

describe('Search Endpoint', () => {
  const client = testClient(app)
  
  it('should return search results', async () => {
    const res = await client.search.$get({
      query: { q: 'hono' },
    })
    
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      query: 'hono',
      results: ['result1', 'result2'],
    })
  })
})
```

**Important:** For type inference to work, routes must be defined using chained methods directly on the Hono instance.

### 3. Cookie Testing

Hono provides cookie helpers that can be tested by examining response headers:

```typescript
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'

test('cookie operations', async () => {
  const app = new Hono()
  
  app.get('/set-cookie', (c) => {
    setCookie(c, 'session', 'abc123', {
      httpOnly: true,
      secure: true,
      sameSite: 'Strict',
      maxAge: 3600,
    })
    return c.text('Cookie set')
  })
  
  app.get('/get-cookie', (c) => {
    const value = getCookie(c, 'session')
    return c.json({ session: value })
  })
  
  // Test setting cookie
  const setRes = await app.request('/set-cookie')
  expect(setRes.headers.get('Set-Cookie')).toContain('session=abc123')
  expect(setRes.headers.get('Set-Cookie')).toContain('HttpOnly')
  
  // Test getting cookie
  const getRes = await app.request('/get-cookie', {
    headers: {
      Cookie: 'session=abc123'
    }
  })
  const data = await getRes.json()
  expect(data.session).toBe('abc123')
})
```

### 4. Mock Bindings (Environment Variables)

Hono allows passing mock environment variables as the 3rd parameter to `app.request`:

```typescript
const MOCK_ENV = {
  API_HOST: 'example.com',
  DB: {
    prepare: () => { /* mocked D1 */ },
  },
  REDIS_URL: 'redis://localhost:6379',
}

test('GET /posts with mocked env', async () => {
  const res = await app.request('/posts', {}, MOCK_ENV)
  expect(res.status).toBe(200)
})
```

### 5. Error Handling Testing

Hono uses `HTTPException` for error handling:

```typescript
import { HTTPException } from 'hono/http-exception'

test('Should handle 401 error', async () => {
  const app = new Hono()
  
  app.post('/auth', async (c) => {
    throw new HTTPException(401, { message: 'Unauthorized access' })
  })
  
  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.text(err.message, err.status)
    }
    return c.text('Internal Server Error', 500)
  })
  
  const res = await app.request('/auth', { method: 'POST' })
  
  expect(res.status).toBe(401)
  expect(await res.text()).toBe('Unauthorized access')
})
```

### 6. Middleware Testing

Middleware can be tested by verifying its effects on requests/responses:

```typescript
test('middleware adds custom header', async () => {
  const app = new Hono()
  
  // Custom middleware
  app.use('/*', async (c, next) => {
    await next()
    c.header('X-Custom-Header', 'middleware-value')
  })
  
  app.get('/test', (c) => c.text('OK'))
  
  const res = await app.request('/test')
  expect(res.headers.get('X-Custom-Header')).toBe('middleware-value')
})
```

## Comparison with Our Current Approach

### Current Testing Strategy (from our docs/testing.md)

Our current approach focuses on:
1. **Service/Repository Testing**: Unit tests for business logic
2. **Real Database Integration**: Repository tests use actual database
3. **Mocked Dependencies**: Services tested with mocked bindings
4. **Limited Route Testing**: Routes considered "optional" integration tests

### Key Differences

| Aspect | Official Hono | Our Current Approach |
|--------|---------------|---------------------|
| **Primary Focus** | Route/HTTP testing | Service/business logic |
| **Route Testing** | Core testing approach | Optional/integration only |
| **Type Safety** | `testClient` helper | Manual mocking |
| **Cookie Testing** | Direct header inspection | Not documented |
| **Error Testing** | HTTPException patterns | Service-level errors |
| **Middleware** | Direct testing support | Not explicitly covered |

## Recommendations for Auth Route Testing

Based on the official patterns, here's how we should test auth routes:

### 1. Basic Auth Route Tests

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { testClient } from 'hono/testing'
import { createApp } from '../../app'
import { createMockBindings } from '../../../test/helpers'
import type { AppBindings } from '../../core/types'

describe('Auth Routes', () => {
  let app: ReturnType<typeof createApp>
  let bindings: AppBindings
  let client: ReturnType<typeof testClient>

  beforeEach(() => {
    bindings = createMockBindings({
      // Mock WorkOS for auth
      workos: {
        userManagement: {
          authenticateWithPassword: vi.fn(),
          createUser: vi.fn(),
        }
      }
    })
    app = createApp(bindings)
    client = testClient(app)
  })

  describe('POST /auth/login', () => {
    it('should set session cookie on successful login', async () => {
      // Mock successful authentication
      bindings.workos.userManagement.authenticateWithPassword.mockResolvedValue({
        user: { id: 'user_123', email: 'test@example.com' }
      })

      const res = await app.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        }),
        headers: new Headers({ 'Content-Type': 'application/json' }),
      })

      expect(res.status).toBe(200)
      
      // Check session cookie
      const setCookie = res.headers.get('Set-Cookie')
      expect(setCookie).toContain('session=')
      expect(setCookie).toContain('HttpOnly')
      expect(setCookie).toContain('Secure')
      expect(setCookie).toContain('SameSite=Strict')
    })

    it('should return 401 for invalid credentials', async () => {
      bindings.workos.userManagement.authenticateWithPassword.mockRejectedValue(
        new Error('Invalid credentials')
      )

      const res = await app.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'wrong'
        }),
        headers: new Headers({ 'Content-Type': 'application/json' }),
      })

      expect(res.status).toBe(401)
      expect(await res.json()).toMatchObject({
        error: expect.stringContaining('Invalid')
      })
    })
  })

  describe('POST /auth/logout', () => {
    it('should delete session cookie', async () => {
      const res = await app.request('/auth/logout', {
        method: 'POST',
        headers: {
          Cookie: 'session=abc123'
        }
      })

      expect(res.status).toBe(200)
      
      // Check cookie deletion
      const setCookie = res.headers.get('Set-Cookie')
      expect(setCookie).toContain('session=')
      expect(setCookie).toContain('Max-Age=0') // Cookie deletion
    })
  })

  describe('GET /auth/me', () => {
    it('should return user data with valid session', async () => {
      // Mock session validation
      bindings.redis.get.mockResolvedValue(JSON.stringify({
        userId: 'user_123',
        email: 'test@example.com'
      }))

      const res = await app.request('/auth/me', {
        headers: {
          Cookie: 'session=valid_session_id'
        }
      })

      expect(res.status).toBe(200)
      expect(await res.json()).toMatchObject({
        userId: 'user_123',
        email: 'test@example.com'
      })
    })

    it('should return 401 without session', async () => {
      const res = await app.request('/auth/me')
      
      expect(res.status).toBe(401)
    })
  })
})
```

### 2. Cookie Helper Mocking

For testing cookie operations in isolation:

```typescript
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { Context } from 'hono'

describe('Cookie operations', () => {
  let mockContext: Context

  beforeEach(() => {
    // Create a minimal mock context for cookie testing
    mockContext = {
      req: {
        header: vi.fn((name) => {
          if (name === 'Cookie') return 'test=value; session=abc123'
          return undefined
        }),
        raw: {
          headers: new Headers({
            'Cookie': 'test=value; session=abc123'
          })
        }
      },
      header: vi.fn(),
      res: {
        headers: new Headers()
      }
    } as unknown as Context
  })

  it('should get cookie value', () => {
    const value = getCookie(mockContext, 'session')
    expect(value).toBe('abc123')
  })

  it('should set cookie with options', () => {
    setCookie(mockContext, 'new_session', 'xyz789', {
      httpOnly: true,
      secure: true,
      maxAge: 3600
    })

    expect(mockContext.header).toHaveBeenCalledWith(
      'Set-Cookie',
      expect.stringContaining('new_session=xyz789')
    )
  })
})
```

### 3. Error Response Testing Pattern

```typescript
describe('Error handling', () => {
  it('should handle validation errors', async () => {
    const res = await app.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'invalid-email', // Bad format
        password: '123' // Too short
      }),
      headers: new Headers({ 'Content-Type': 'application/json' }),
    })

    expect(res.status).toBe(400)
    const error = await res.json()
    expect(error).toMatchObject({
      error: 'Validation failed',
      details: expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
        expect.objectContaining({ field: 'password' })
      ])
    })
  })

  it('should handle rate limiting', async () => {
    // Mock rate limit exceeded
    bindings.redis.get.mockResolvedValue('10') // Attempts count

    const res = await app.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'password123'
      }),
      headers: new Headers({ 
        'Content-Type': 'application/json',
        'X-Forwarded-For': '192.168.1.1'
      }),
    })

    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBeDefined()
  })
})
```

## Integration with Our Codebase

### Adapting to Our Architecture

Given our dependency injection pattern with `aery()` factory:

```typescript
// In our test setup
import { aery } from '../../../core/app/factory'
import { testClient } from 'hono/testing'

describe('Auth Routes with DI', () => {
  let app: ReturnType<typeof aery>
  
  beforeEach(() => {
    app = aery()
    
    // Set up middleware with mocked bindings
    app.use('*', async (c, next) => {
      c.set('prisma', mockPrisma)
      c.set('redis', mockRedis)
      c.set('workos', mockWorkOS)
      c.set('logger', mockLogger)
      await next()
    })
    
    // Register routes
    app.route('/auth', authRoutes)
  })
  
  // Tests using app.request() as shown above
})
```

## Specific Recommendations

### 1. Adopt Route Testing as Primary Strategy
- Move from optional to mandatory route testing
- Test the full HTTP request/response cycle
- Validate headers, cookies, and status codes

### 2. Use Hono Testing Utilities
- Implement `testClient` for type-safe testing
- Use `app.request()` for integration tests
- Mock bindings via the 3rd parameter

### 3. Cookie Testing Strategy
- Test cookie setting/deletion via headers
- Validate cookie attributes (HttpOnly, Secure, SameSite)
- Test session management flows

### 4. Error Testing Patterns
- Use HTTPException for consistent error handling
- Test all error scenarios at the route level
- Validate error response format and status codes

### 5. Middleware Testing
- Test auth middleware separately
- Verify middleware ordering and effects
- Test middleware error handling

## Conclusion

Our current testing approach is solid for business logic but lacks comprehensive HTTP-level testing. By adopting Hono's official patterns, we can:

1. Achieve better test coverage for routes
2. Catch integration issues earlier
3. Ensure proper HTTP semantics (headers, cookies, status codes)
4. Leverage type-safe testing with `testClient`

The key shift is treating route tests as first-class citizens rather than optional integration tests. This aligns with Hono's design philosophy and provides better confidence in our API behavior.