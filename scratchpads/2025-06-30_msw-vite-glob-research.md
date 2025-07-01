# Research: Using Vite's import.meta.glob for MSW Handler Auto-Discovery

## Executive Summary

Yes, Vite's `import.meta.glob` can be used to auto-discover and register MSW mock handlers. This approach is safe for production builds when properly configured, maintains type safety, and follows patterns commonly used in the Vue/Vite ecosystem.

## 1. Vite's Glob Import Capabilities

### Current State in Codebase
- **No existing usage**: The codebase doesn't currently use `import.meta.glob`
- **MSW already configured**: Test setup exists at `apps/client/src/test/setup.ts`
- **Manual handler registration**: Currently using manual imports in `handlers/index.ts`

### How import.meta.glob Works

```typescript
// Basic usage - returns a map of dynamic imports
const modules = import.meta.glob('./modules/**/*.mock.ts')
// Result: { './modules/auth/auth.mock.ts': () => import('./modules/auth/auth.mock.ts') }

// Eager loading - imports all modules immediately
const eagerModules = import.meta.glob('./modules/**/*.mock.ts', { eager: true })
// Result: { './modules/auth/auth.mock.ts': { handlers: [...] } }

// Type-safe imports
interface MockModule {
  handlers: HttpHandler[]
}
const typedModules = import.meta.glob<MockModule>('./modules/**/*.mock.ts', { eager: true })
```

### Works in Test Setup Files
- ✅ Confirmed: TypeScript compilation succeeds with import.meta.glob in test files
- ✅ The vitest config already includes `setupFiles: ['./src/test/setup.ts']`
- ✅ Glob imports are resolved at build time by Vite

## 2. Tree-Shaking & Production Safety

### Key Safety Factors

1. **Test-only imports**: When `.mock.ts` files are only imported in test setup files, they're excluded from production builds
2. **Vite's dead code elimination**: Unused imports are automatically removed
3. **MSW is a devDependency**: The entire MSW library is excluded from production

### Verification Methods

```typescript
// In vite.config.ts, you could add explicit exclusions:
export default defineConfig({
  build: {
    rollupOptions: {
      external: [
        /\.mock\.ts$/,
        /\.test\.ts$/,
        /^msw/
      ]
    }
  }
})
```

### Current Build Safety
- The client's `package.json` shows MSW is in devDependencies
- Test files are already excluded via vitest config: `exclude: [...configDefaults.exclude, 'e2e/**']`
- Mock files would only be imported through the test setup chain

## 3. Implementation Pattern

### Recommended Approach

```typescript
// apps/client/src/test/mocks/handlers/index.ts
import { HttpHandler } from 'msw'

// Define the expected shape of mock modules
interface MockModule {
  handlers: HttpHandler[]
}

// Use eager loading for simpler setup
const mockModules = import.meta.glob<MockModule>(
  '../../modules/**/*.mock.ts',
  { eager: true }
)

// Collect all handlers with type safety
export const handlers: HttpHandler[] = Object.values(mockModules)
  .flatMap(module => module.handlers)
```

### Alternative: Lazy Loading Pattern

```typescript
// For better code splitting in large test suites
const mockModules = import.meta.glob<MockModule>('../../modules/**/*.mock.ts')

export async function loadHandlers(): Promise<HttpHandler[]> {
  const modules = await Promise.all(
    Object.values(mockModules).map(loader => loader())
  )
  return modules.flatMap(module => module.handlers)
}

// In setup.ts
import { loadHandlers } from './mocks/handlers'
const handlers = await loadHandlers()
const server = setupServer(...handlers)
```

### Module Structure Example

```typescript
// apps/client/src/modules/auth/auth.mock.ts
import { HttpResponse, http } from 'msw'
import type { HttpHandler } from 'msw'

export const handlers: HttpHandler[] = [
  http.post('/api/auth/login', () => {
    return HttpResponse.json({ token: 'mock-token' })
  }),
  http.get('/api/auth/me', () => {
    return HttpResponse.json({ id: 1, email: 'test@example.com' })
  })
]
```

## 4. Precedents & Best Practices

### Vue/Vite Ecosystem Patterns

1. **Nuxt 3**: Uses glob imports for auto-importing components and composables
2. **VitePress**: Uses glob imports for markdown file discovery
3. **Vite Plugin Pages**: Auto-generates routes from file system using glob

### Common Pattern in Test Suites

```typescript
// Similar to how Vitest discovers test files
const tests = import.meta.glob('./src/**/*.test.ts')

// Or how Storybook discovers stories
const stories = import.meta.glob('../src/**/*.stories.ts')
```

## 5. Implementation Considerations

### Pros
- ✅ **Zero configuration**: New mock files are automatically discovered
- ✅ **Type safety**: Full TypeScript support with proper interfaces
- ✅ **Co-location**: Mock files live next to their modules
- ✅ **Build-time resolution**: No runtime file system access
- ✅ **Familiar pattern**: Common in Vue/Vite ecosystem

### Cons
- ⚠️ **Glob pattern maintenance**: Need to ensure pattern matches your structure
- ⚠️ **Breaking changes**: Changing the pattern could break existing mocks
- ⚠️ **Debugging**: Slightly harder to trace which handlers are active

### Recommendations

1. **Use eager loading** for test handlers (simpler, tests load everything anyway)
2. **Maintain clear naming convention**: Stick to `*.mock.ts` pattern
3. **Add type guards** for runtime safety:

```typescript
function isValidMockModule(module: unknown): module is MockModule {
  return (
    typeof module === 'object' &&
    module !== null &&
    'handlers' in module &&
    Array.isArray((module as any).handlers)
  )
}

export const handlers = Object.values(mockModules)
  .filter(isValidMockModule)
  .flatMap(module => module.handlers)
```

4. **Document the pattern** in your test setup:

```typescript
/**
 * MSW handlers are auto-discovered from any file matching:
 * - src/modules/**/*.mock.ts
 * 
 * Each mock file must export a `handlers` array:
 * export const handlers: HttpHandler[] = [...]
 */
```

## 6. Migration Path

If you decide to implement this:

1. Keep existing manual imports as fallback
2. Add glob import alongside manual imports
3. Verify all handlers are discovered
4. Remove manual imports
5. Update documentation

```typescript
// Transitional approach
import { authHandlers } from './auth'
import { businessHandlers } from './business'

// Auto-discovered handlers
const autoHandlers = Object.values(
  import.meta.glob<MockModule>('../../modules/**/*.mock.ts', { eager: true })
).flatMap(m => m.handlers)

// Combine both during transition
export const handlers = [
  ...authHandlers,
  ...businessHandlers,
  ...autoHandlers
]
```

## Conclusion

Using `import.meta.glob` for MSW handler discovery is a viable and safe approach that:
- Won't affect production builds when properly configured
- Maintains full type safety
- Reduces boilerplate and manual imports
- Follows established patterns in the Vue/Vite ecosystem

The implementation is straightforward and the benefits (automatic discovery, co-location, reduced maintenance) outweigh the minor complexity of glob patterns.