# The common `test` directory

In most cases, you should prefer testing app-specific code in the `modules/` directory. We prefer colocating tests with the code they test.

This global test directory is used for:

- Defining factories (so other tests have one central place to look)
- Defining shared test utilities and fixtures
- Testing truly global and shared code (e.g. the `core` modules)

## Test Organization

Tests are organized into two categories based on their naming convention:

### Unit Tests (*.test.ts)
- Fast, isolated tests with mocked dependencies
- Run by default with `pnpm test`
- Should complete in milliseconds
- Mock all external services (databases, APIs, etc.)

### Integration Tests (*.integration.test.ts)
- Tests that make real API calls or interact with external services
- Only run with `pnpm test:integration` or `pnpm test:all`
- May take several seconds and cost money (LLM APIs, etc.)
- Examples: LLM tests, Perplexity API tests, WorkOS API tests

### Running Tests

```bash
# Run only unit tests (fast, default)
pnpm test

# Run only integration tests (slow, uses real APIs)
pnpm test:integration

# Run all tests (unit + integration)
pnpm test:all

# Watch mode for unit tests
pnpm test:watch

# Watch mode for integration tests
pnpm test:watch:integration
```

### Converting to Integration Tests

To mark a test as an integration test, simply rename it from `*.test.ts` to `*.integration.test.ts`. The test will automatically be excluded from default test runs.

## Core Utilities

### safe.ts

The `safe()` function is our preferred error handling pattern. Use it instead of try/catch blocks:

```typescript
// Sync: parse JSON safely
const [ok, data] = safe(() => JSON.parse(jsonString));

// Async: database query safely
const [ok, user] = await safe(prisma.user.findFirst());
```

See `test/core/safe.test.ts` for comprehensive usage examples.
