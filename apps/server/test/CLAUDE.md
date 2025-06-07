# The common `test` directory

In most cases, you should prefer testing app-specific code in the `modules/` directory. We prefer colocating tests with the code they test.

This global test directory is used for:

- Defining factories (so other tests have one central place to look)
- Defining shared test utilities and fixtures
- Testing truly global and shared code (e.g. the `core` modules)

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
