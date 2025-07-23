# Testing Guide

> Last updated: January 29, 2025

## Quick Start

```bash
pnpm test              # Run unit tests (fast, mocked)
pnpm test:integration  # Run integration tests (slow, real APIs)
pnpm test:all          # Run everything
pnpm test:watch        # Watch mode for unit tests
pnpm test:coverage     # Run tests with coverage
pnpm test:verbose      # Run tests with verbose logging
```

## Test Organization

Tests live alongside the code they test:

- `src/modules/auth/tests/auth.routes.test.ts` - Unit test
- `src/modules/auth/tests/auth.integration.test.ts` - Integration test

## Core Testing Patterns

### 1. Testing Routes

```typescript
import { createAuthenticatedTestApp } from "$/../test/helpers";
import { createTestUser } from "$/../test/factories";

const user = createTestUser();
const { app } = createAuthenticatedTestApp(user, "profile-123");

// Mount your routes
app.route("/api/quiz-idea", quizIdeaRouter);

// Test away
const res = await app.request("/api/quiz-idea");
```

### 2. Testing Middleware

```typescript
import { createMiddlewareTestApp, createMockBindings } from "$/../test/helpers";

const bindings = createMockBindings();
const { app } = createMiddlewareTestApp(authGuard(), bindings);

const res = await app.request("/test");
```

### 3. Mocking Services

When testing code that depends on one of our services (e.g., a route handler that uses `AuthService`), we need to mock the service to isolate the unit under test. We use Vitest's class mocking capabilities.

This is particularly important for services that are instantiated within route handlers, as it allows us to control the service's behavior for each test without needing a direct handle on the instance.

**The Pattern**

1.  **Mock the module**: Use `vi.mock()` with a factory function to replace the service class with a mock constructor. On this constructor, mock the instance methods on its `.prototype`.

2.  **Configure in tests**: In each test (`it` block), configure the behavior of the prototype methods for that specific test case using `vi.mocked(...).mockResolvedValue(...)` or other mock implementations.

3.  **Assert calls**: Check that the service methods were called correctly by asserting against the prototype method mock.

**Example**

```typescript
// At the top of your test file (e.g., auth.routes.test.ts)
import { AuthService } from "../auth.service";

vi.mock("../auth.service", () => {
  const AuthService = vi.fn();
  AuthService.prototype.getLoginUrl = vi.fn();
  AuthService.prototype.handleCallback = vi.fn();
  return { AuthService };
});

describe("Auth Routes", () => {
  let app;

  beforeEach(() => {
    vi.clearAllMocks();
    // app setup...
  });

  it("should redirect to the login URL", async () => {
    const mockUrl = "https://example.com/login";
    // 1. Configure the mock for this test
    vi.mocked(AuthService.prototype.getLoginUrl).mockReturnValue(mockUrl);

    // 2. Make the request that triggers the service
    const res = await app.request("/auth/login");

    // 3. Assert the result and the mock call
    expect(res.headers.get("Location")).toBe(mockUrl);
    expect(AuthService.prototype.getLoginUrl).toHaveBeenCalled();
  });
});
```

### 4. Using Factories

We use [Fishery](https://github.com/thoughtbot/fishery) for test data:

```typescript
import { createTestUser, createTestUsers } from "$/../test/factories";
import { buildQuizIdeaBundle } from "$/../test/factories/quiz-idea.factory";

// Single user
const user = createTestUser({ email: "test@example.com" });

// Multiple users
const users = createTestUsers(5);

// Complex data with relations
const bundle = buildQuizIdeaBundle({
  quizIdeaCount: 3,
  overrides: {
    user: { email: "specific@example.com" },
    businessProfile: { name: "Test Business" },
  },
});
```

## Helper Functions

### `createMockBindings(options?)`

Creates all app dependencies with mocks. Override specific bindings as needed:

```typescript
const bindings = createMockBindings({
  prisma: {
    user: {
      findUnique: vi.fn().mockResolvedValue(mockUser),
    },
  },
  redis: {
    get: vi.fn().mockResolvedValue("cached-value"),
  },
});
```

### `createAuthenticatedTestApp(user, profileId)`

Bypasses auth middleware for testing protected routes. Sets up all auth context.

### `createMiddlewareTestApp(middleware, bindings)`

For testing individual middleware in isolation.

## FAQ

### Q: How do I test authenticated routes?

```typescript
const user = createTestUser();
const { app } = createAuthenticatedTestApp(user, "profile-123");
app.route("/api/protected", protectedRouter);
```

### Q: How do I mock Prisma queries?

```typescript
const bindings = createMockBindings({
  prisma: {
    user: {
      findMany: vi.fn().mockResolvedValue([user1, user2]),
      create: vi.fn().mockResolvedValue(newUser),
    },
  },
});
```

### Q: How do I create related test data?

Use bundle factories:

```typescript
const { user, businessProfile, generation, quizIdeas } = buildQuizIdeaBundle({
  quizIdeaCount: 5,
  overrides: {
    businessProfile: { name: "My Business" },
  },
});
```

### Q: How do I test error cases?

```typescript
mockService.doSomething.mockRejectedValue(new AuthError("Invalid token"));
// or
mockService.doSomething.mockImplementation(() => {
  throw new NotFoundError("User");
});
```

### Q: When should I write integration tests?

Write integration tests (`.integration.test.ts`) when:

- Testing real API integrations (WorkOS, LLMs, Perplexity)
- Testing complex database transactions
- Verifying end-to-end workflows

They're excluded from default test runs to save time and money.

### Q: How do I test with real APIs in integration tests?

```typescript
// quiz-idea.integration.test.ts
describe("Real API Tests", () => {
  it("should generate ideas with real LLM", async () => {
    const env = {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
      // ... other keys
    };

    const llms = createLLMs(env);
    // Test with real API calls
  }, 30000); // 30s timeout for API calls
});
```

### Q: How do I add auth context manually?

If you need fine control over auth context:

```typescript
app.use("*", async (c, next) => {
  c.set("user", user);
  c.set("activeBusinessProfileId", "profile-123");
  c.set("sessionId", "session-123");
  await next();
});
```

## Best Practices

1. **Mock at module level** - Use `vi.mock()` at the top of test files
2. **Clear mocks between tests** - Always `vi.clearAllMocks()` in `beforeEach`
3. **Type your mocks** - Define mock types for better IntelliSense
4. **Use factories** - Don't hand-craft test data
5. **Test the contract** - Focus on inputs/outputs, not implementation
6. **Keep tests fast** - Mock external dependencies in unit tests

## Common Patterns

### Testing Service Methods

The pattern described in **Mocking Services** is the standard way to test units of code (like route handlers) that depend on services.

When writing tests for a **service itself**, you don't mock the service. Instead, you instantiate it with mocked dependencies (like `PrismaClient` or other services) and test its public methods directly.

```typescript
// Example: testing MyService, which depends on OtherService
import { MyService } from "./my.service";
import { OtherService } from "./other.service";

// Mock the dependency
vi.mock("./other.service");

describe("MyService", () => {
  let myService: MyService;
  let mockOtherService: vi.Mocked<InstanceType<typeof OtherService>>;

  beforeEach(() => {
    vi.clearAllMocks();
    // Create an instance of the mocked dependency
    const OtherServiceMock = vi.mocked(OtherService);
    // You can get the instance if needed, or mock the prototype
    // depending on how it's used.

    // Instantiate the service under test with the mock
    myService = new MyService(new OtherService());
    mockOtherService = OtherServiceMock.mock.instances[0];
  });

  it("should do something that uses OtherService", async () => {
    mockOtherService.doAThing.mockResolvedValue("mocked-result");

    const result = await myService.doSomething();

    expect(result).toBe("transformed-mocked-result");
    expect(mockOtherService.doAThing).toHaveBeenCalled();
  });
});
```

### Testing Error Responses

```typescript
const res = await app.request("/api/endpoint");
expect(res.status).toBe(404);
const body = await res.json();
expect(body).toMatchObject({
  ok: false,
  error: {
    code: "NOT_FOUND",
    message: "Resource not found",
  },
});
```

### Testing with Cookies

```typescript
const res = await app.request("/auth/logout", {
  method: "GET",
  headers: {
    Cookie: "wos-session=test-session",
  },
});
```

## Debugging Tests

```bash
# Run with verbose logging
pnpm test:verbose

# Run specific test file
pnpm test auth.routes.test.ts

# Run tests matching pattern
pnpm test -t "should authenticate"
```
