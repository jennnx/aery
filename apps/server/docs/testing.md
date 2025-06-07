# TESTING.md - Aery Testing Guide

## Overview

We use Vitest for all testing, with a focus on testing business logic (services/repositories) rather than HTTP routes.

## Test Structure

```
modules/auth/tests/
├── auth.service.test.ts    # Business logic tests
├── auth.repository.test.ts # Database query tests
└── auth.routes.test.ts     # Integration tests (optional)
```

## Global Test Setup

### Configuration (`vitest.config.ts`)

```typescript
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./test/setup.ts"],
    coverage: {
      exclude: ["**/prisma/**", "**/tests/**"],
    },
  },
});
```

### Setup File (`test/setup.ts`)

```typescript
import { beforeEach, afterEach } from "vitest";
import { prisma } from "../src/core/prisma";

// Clean database between tests
beforeEach(async () => {
  await prisma.$transaction([
    prisma.user.deleteMany(),
    // ... other models
  ]);
});

// Cleanup connections
afterEach(async () => {
  await prisma.$disconnect();
});
```

## Stubbing Dependencies

### Mock Bindings Helper (`test/helpers.ts`)

```typescript
import { createBindings } from "../src/core/bindings";
import type { AppBindings } from "../src/core/types";

export function createMockBindings(
  overrides?: Partial<AppBindings>
): AppBindings {
  return createBindings({
    logger: createMockLogger(),
    redis: createMockRedis(),
    queue: createMockQueue(),
    ...overrides,
  });
}

function createMockLogger() {
  return {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  };
}
```

## Testing Patterns

### Service Testing

```typescript
describe("AuthService", () => {
  let service: AuthService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new AuthService(bindings.prisma, bindings.logger);
  });

  it("should hash password on user creation", async () => {
    const user = await service.register({
      email: "test@example.com",
      password: "password123",
    });

    expect(user.passwordHash).not.toBe("password123");
    expect(bindings.logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ userId: user.id }),
      "User registered"
    );
  });
});
```

### Repository Testing (with Real DB)

```typescript
describe("AuthRepository", () => {
  let repo: AuthRepository;

  beforeEach(() => {
    repo = new AuthRepository(prisma);
  });

  it("should find user by email", async () => {
    // Arrange: Create test data
    const testUser = await createUser({
      email: "test@example.com",
    });

    // Act
    const found = await repo.findUserByEmail("test@example.com");

    // Assert
    expect(found?.id).toBe(testUser.id);
  });
});
```

### Integration Testing (Optional)

```typescript
describe("Auth Routes", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    const bindings = createMockBindings();
    app = createApp(bindings);
  });

  it("POST /auth/login", async () => {
    const res = await app.request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test@example.com",
        password: "password123",
      }),
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });
});
```

## Test Factories

### User Factory (`test/factories/user.factory.ts`)

```typescript
import { faker } from "@faker-js/faker";
import { prisma } from "../../src/core/prisma";
import { hashPassword } from "../../src/modules/auth/auth.utils";

export async function createUser(overrides?: Partial<User>) {
  return prisma.user.create({
    data: {
      email: faker.internet.email(),
      name: faker.person.fullName(),
      passwordHash: await hashPassword("password123"),
      ...overrides,
    },
  });
}

export function buildUser(overrides?: Partial<User>): User {
  return {
    id: faker.string.uuid(),
    email: faker.internet.email(),
    name: faker.person.fullName(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}
```

## Testing Async Jobs

```typescript
describe("SyncUserJob", () => {
  it("should sync user to external service", async () => {
    const mockApi = vi.fn().mockResolvedValue({ ok: true });
    const job = {
      data: { userId: "123" },
      // ... other job properties
    };

    await syncUserJob.process(job, { api: mockApi });

    expect(mockApi).toHaveBeenCalledWith({
      userId: "123",
    });
  });
});
```

## Testing with Transactions

For tests that need isolation:

```typescript
it("should handle concurrent updates", async () => {
  await prisma.$transaction(async tx => {
    // All operations in this test use tx instead of prisma
    const repo = new AuthRepository(tx);

    // Test logic here

    // Transaction automatically rolls back
  });
});
```

## Mocking External Services

### Email Mock

```typescript
vi.mock("../../src/core/mail", () => ({
  mail: {
    send: vi.fn().mockResolvedValue({ messageId: "test-123" }),
  },
}));
```

### Redis Mock

```typescript
const mockRedis = {
  get: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  expire: vi.fn(),
};
```

## Test Utilities

### Wait Helper

```typescript
export const waitFor = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));
```

### Assert Error Helper

```typescript
export async function expectError<T extends Error>(
  fn: () => Promise<any>,
  errorClass: new (...args: any[]) => T
) {
  await expect(fn()).rejects.toBeInstanceOf(errorClass);
}

// Usage
await expectError(
  () => service.login({ email: "bad", password: "wrong" }),
  AuthError
);
```

## Best Practices

1. **Test behavior, not implementation**

   - ✅ "should send welcome email after registration"
   - ❌ "should call mail.send() method"

2. **Use descriptive test names**

   - ✅ `it('should throw AuthError when credentials are invalid')`
   - ❌ `it('login test 2')`

3. **Arrange-Act-Assert pattern**

   ```typescript
   it("should do something", async () => {
     // Arrange
     const user = await createUser();

     // Act
     const result = await service.doSomething(user.id);

     // Assert
     expect(result).toBe(expected);
   });
   ```

4. **Keep tests isolated**

   - Each test should be able to run independently
   - Use beforeEach to reset state
   - Don't rely on test execution order

5. **Mock at the right level**
   - Mock external services (email, APIs)
   - Use real database for repository tests
   - Mock repositories for service tests

## Running Tests

```bash
# Run all tests
pnpm test

# Run with coverage
pnpm test:coverage

# Run specific file
pnpm test auth.service.test.ts

# Watch mode
pnpm test:watch
```
