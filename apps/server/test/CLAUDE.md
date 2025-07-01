# Testing Patterns

Tests live in `modules/*/tests/` directories, colocated with the code they test. This directory contains shared test utilities and factories.

## Test Categories

**Unit Tests** (`*.test.ts`): Run by default with `pnpm test`. Mock all dependencies.

**Integration Tests** (`*.integration.test.ts`): Run with `pnpm test:integration`. Make real API calls (LLMs, WorkOS, etc).

## Module Test Structure

```
modules/auth/
├── auth.service.ts
├── auth.routes.ts
└── tests/
    ├── auth.service.test.ts    # Service unit tests
    ├── auth.routes.test.ts     # Route integration tests
    └── auth.test-utils.ts      # Module-specific test helpers
```

## Mocking Patterns

### Module-Level Mocks

```typescript
// Mock external dependencies at module level
const mockWorkOS = createMockWorkOS();
vi.mock('@workos-inc/node', () => ({
  WorkOS: vi.fn().mockImplementation(() => mockWorkOS),
}));

// Mock other services
vi.mock('$/modules/business-profile/business-profile.service', () => ({
  BusinessProfileService: vi.fn().mockImplementation(() => mockBusinessProfileService),
}));
```

### TypeScript-Safe Mocking

```typescript
// Use vi.mocked() for type-safe assertions
vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(mockUser);
vi.mocked(mockWorkOS.userManagement).authenticateWithCode.mockResolvedValue(result);
```

### Extending Mock Bindings

```typescript
// Add Prisma model methods to mock bindings
const prismaOverrides = {
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
} as unknown as Partial<PrismaClient>;

const bindings = createMockBindings({ prisma: prismaOverrides });
```

## Hono Testing

### Route Testing

```typescript
// Create app with mock bindings
const mockBindings = createMockBindings();
const { app } = createApp(mockBindings);

// Test HTTP endpoints
const res = await app.request('/auth/login?redirect_uri=/dashboard');
expect(res.status).toBe(302);
```

### Context Mocking

```typescript
// Create minimal Hono context for service methods
export function createMockContext(options: MockContextOptions = {}): Context<AppContext> {
  const { query = {} } = options;
  
  return {
    req: {
      query: vi.fn((key: string) => query[key]),
    } as unknown as Context<AppContext>['req'],
  } as unknown as Context<AppContext>;
}
```

### Cookie Testing

```typescript
// Mock Hono cookie functions
vi.mock('hono/cookie', () => ({
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));
```

## Error Handling

```typescript
// Test both success and failure paths
const [ok, result] = await service.handleCallback(context);

if (!ok) {
  expect(result).toBeInstanceOf(AppError);
  expect(result.code).toBe('MISSING_CALLBACK_CODE');
}
```

## Reference Implementation

See `modules/auth/tests/` for complete examples of:
- Service unit testing with mocked dependencies
- Route integration testing with full app instance
- Reusable test utilities and mock factories
- Type-safe mocking patterns

## Coverage

Run coverage for specific modules:
```bash
pnpm test src/modules/auth --coverage
```
