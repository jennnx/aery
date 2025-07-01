# MSW Testing Patterns for Aery Zen

This document describes how to use Mock Service Worker (MSW) for testing Vue components that make API calls.

## Overview

MSW is configured to intercept HTTP requests during tests, allowing us to test components in isolation without requiring a running backend server. This setup is specifically for **frontend component/unit testing** with Vue Test Utils and Vitest.

## Architecture

### Auto-Discovery Pattern

Mock handlers are automatically discovered using Vite's glob imports. Any file matching `**/*.mock.ts` in the modules directory will be loaded automatically.

```typescript
// src/test/mocks/handlers/index.ts
const mockModules = import.meta.glob<MockModule>(
  '/src/modules/**/*.mock.ts',
  { eager: true }
)
```

### File Structure

```
src/
├── modules/
│   └── [module-name]/
│       ├── api/
│       │   ├── useMyApi.ts         # Pinia Colada composable
│       │   └── [module].mock.ts   # MSW mock handlers
│       └── __tests__/
│           └── components/
│               └── MyComponent.test.ts
└── test/
    ├── mocks/
    │   ├── handlers/
    │   │   └── index.ts    # Auto-discovers all .mock.ts files
    │   └── server.ts       # MSW server setup
    └── setup.ts            # Test setup with MSW lifecycle
```

## Creating Mock Handlers

### 1. Create a `.mock.ts` file colocated with your API module

```typescript
// src/modules/mymodule/api/mymodule.mock.ts
import { http, HttpResponse } from 'msw'
import { client } from '@/modules/core/lib/client'
import type { InferResponseType } from 'hono/client'

// Infer types from the Hono client for type safety
type MyApiResponse = InferResponseType<typeof client.api.myendpoint.$get>

export const handlers = [
  http.get('*/api/myendpoint', () => {
    const response: MyApiResponse = {
      ok: true,
      data: {
        // Your mock data here
      }
    }
    return HttpResponse.json(response)
  })
]
```

### 2. The mock will be auto-discovered

No need to manually register - the glob import will find it automatically.

## Writing Component Tests

### Basic Test Structure

```typescript
import { describe, it, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { renderComponent } from '@/test/utils/render'
import MyComponent from '../MyComponent.vue'

describe('MyComponent', () => {
  it('displays data from API', async () => {
    const wrapper = renderComponent(MyComponent)
    
    // Wait for API calls to complete
    await flushPromises()
    
    // Assert on the rendered output
    expect(wrapper.text()).toContain('Expected content')
  })
})
```

### Testing Loading States

To test loading states, you can override handlers with delays:

```typescript
import { http, HttpResponse, delay } from 'msw'
import { server } from '@/test/mocks/server'

it('displays loading state', async () => {
  // Override handler for this test only
  server.use(
    http.get('*/api/myendpoint', async () => {
      // Keep in loading state indefinitely
      await delay('infinite')
      return HttpResponse.json({ data: [] })
    })
  )
  
  const wrapper = renderComponent(MyComponent)
  await wrapper.vm.$nextTick()
  
  // Assert loading UI is shown
  expect(wrapper.find('[data-loading]').exists()).toBe(true)
})
```

### Testing Error States

```typescript
it('handles API errors', async () => {
  server.use(
    http.get('*/api/myendpoint', () => {
      return HttpResponse.error()
    })
  )
  
  const wrapper = renderComponent(MyComponent)
  await flushPromises()
  
  expect(wrapper.text()).toContain('Error loading data')
})
```

## Best Practices

1. **Type Safety**: Always use `InferResponseType` from Hono client to ensure mock data matches backend types
2. **Colocation**: Place `.mock.ts` files next to their corresponding API modules
3. **Test Organization**: Place component tests in `__tests__/components/` directories
4. **Isolation**: Use `server.use()` to override handlers for specific test cases
5. **Async Handling**: Always use `flushPromises()` or `nextTick()` to wait for async operations

## Common Patterns

### Mocking Pinia Colada Queries

Components using Pinia Colada will automatically use MSW mocks:

```typescript
// Component uses this composable
const { data, isLoading } = useMyQuery()

// MSW will intercept the underlying HTTP call
// No special setup needed in tests
```

### Dynamic Response Based on Request

```typescript
http.post('*/api/items', async ({ request }) => {
  const body = await request.json()
  
  return HttpResponse.json({
    ok: true,
    data: {
      id: 'generated-id',
      ...body
    }
  })
})
```

### Conditional Responses

```typescript
let callCount = 0

http.get('*/api/data', () => {
  callCount++
  
  // First call returns empty, subsequent calls return data
  if (callCount === 1) {
    return HttpResponse.json({ data: [] })
  }
  
  return HttpResponse.json({ 
    data: [{ id: 1, name: 'Item' }] 
  })
})
```

## Troubleshooting

### Loading States Not Visible

If loading states flash by too quickly:
- Add delays to mock responses
- Use `delay('infinite')` to freeze in loading state
- Check if component uses correct loading indicator (e.g., `isPending` vs `isLoading` in Pinia Colada)

### Types Don't Match

Always verify mock response structure matches server implementation:
- Check the actual server route implementation
- Use `InferResponseType` for type safety
- Include all required fields in mock data

### Handlers Not Found

If MSW doesn't intercept requests:
- Verify the URL pattern matches (use `*` wildcard for base URL)
- Check that `.mock.ts` file exports `handlers` array
- Ensure mock file is in a location covered by glob pattern

## See Also

- [MSW Documentation](https://mswjs.io/)
- [Vue Test Utils](https://test-utils.vuejs.org/)
- [Vitest Documentation](https://vitest.dev/)