# MSW (Mock Service Worker) Core Capabilities Research

## Overview

Mock Service Worker (MSW) is an API mocking library for browser and Node.js that intercepts outgoing requests, observes them, and responds with mocked responses. It advocates for a standalone API mocking layer, creating a single source of truth for network behavior across all tools.

## Core Architecture

### Browser Architecture
- Uses Service Worker API to intercept requests at the network level
- No patching of `fetch`, `axios`, or other HTTP clients
- Maintains application integrity by using standard browser APIs
- Registers a Service Worker responsible for request interception

### Node.js Architecture
- No Service Workers available in Node.js environment
- Uses **class extension** instead of module patching
- Implements low-level interception algorithm
- Uses the same request handlers as browser implementation
- Ensures tests run in environment close to production

### Unified Architecture Benefits
- Single source of truth for network behavior
- Reusable across unit, integration, and E2E testing
- Same handlers work in both browser and Node.js
- No stubbing of HTTP clients needed

## REST API Mocking Capabilities

### HTTP Methods Support
```javascript
import { http } from 'msw'

// All standard HTTP methods supported
http.get('/user/:id', resolver)
http.post('/users', resolver)
http.put('/user/:id', resolver)
http.delete('/user/:id', resolver)
http.patch('/user/:id', resolver)
http.head('/resource', resolver)
http.options('/resource', resolver)
http.all('/any-method', resolver) // Matches all methods
```

### Request Matching Patterns

1. **Exact URL Matching**
   - Strict string matching for precise control

2. **Express-like Path Syntax**
   - Path parameters: `/user/:id`
   - Parsed parameters available in `params` object

3. **Regular Expressions**
   - Flexible pattern matching
   - Supports partial matches

4. **Wildcards**
   - Can prepend wildcards to capture requests regardless of origin
   - May produce ambiguous matches

5. **Query Parameters**
   - Accessible through request URL parsing

### Response Generation

#### Basic Response Structure
```javascript
import { http, HttpResponse } from 'msw'

http.get('/product/:id', ({ params, request, cookies }) => {
  return HttpResponse.json({
    id: params.id,
    title: 'Product Name',
    price: 99.99
  })
})
```

#### Advanced Features
- Status codes configuration
- Custom headers
- Cookies
- Response delays
- Conditional responses based on request data
- Access to full client context in browser

## TypeScript Support

### Full Type Safety
MSW provides comprehensive TypeScript support through generic arguments:

```typescript
// HTTP handlers with generics
http.post<
  PathParams,
  RequestBody,
  ResponseBody,
  '/api/endpoint'
>('/api/endpoint', async ({ params, request }) => {
  const body = await request.json() // Typed as RequestBody
  return HttpResponse.json<ResponseBody>({
    // Response must satisfy ResponseBody type
  })
})
```

### Key TypeScript Features
- Generic arguments for path params, request body, and response body
- Type inference for parameters and request data
- Exported types: `HttpRequestHandler`, `GraphQLRequestHandler`
- Response resolver types: `HttpResponseResolver`, `GraphQLResponseResolver`
- Full integration with GraphQL Code Generator

## Setup Requirements & Complexity

### Time to Implement
- **Basic setup: Under 5 minutes**
- Simple 3-line server configuration
- No complex configurations or adapters needed

### Installation
```bash
npm install -D msw
# or
yarn add -D msw
```

### Basic Setup Steps
1. Install MSW package
2. Create request handlers
3. Setup server (Node.js) or worker (browser)
4. Integrate with test framework

### Vue 3 + Vitest Integration

#### Dependencies
```bash
npm install -D vitest @vue/test-utils happy-dom msw
```

#### Vitest Configuration
```javascript
// vitest.config.js
export default {
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['./src/test/setup.ts']
  }
}
```

#### Test Setup
```javascript
// src/test/setup.ts
import { beforeAll, afterEach, afterAll } from 'vitest'
import { server } from '../mocks/node'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

## Performance Considerations

### Architecture Benefits
- Uses native browser APIs (Service Workers)
- No JavaScript function patching
- Minimal overhead design
- Client-side handler processing

### Performance Characteristics
- **Browser**: Service Worker acts as lightweight intermediary
- **Node.js**: Class extension approach minimizes overhead
- **Testing**: Implicit delays negated in test environments
- Authentic network-level responses

### Note on Benchmarks
- No specific millisecond overhead measurements found in documentation
- Community reports positive performance experiences
- Architecture suggests minimal overhead due to native API usage

## Additional Features

### GraphQL Support
```javascript
import { graphql, HttpResponse } from 'msw'

graphql.query('GetUser', () => {
  return HttpResponse.json({
    data: {
      user: { id: '1', name: 'John Doe' }
    }
  })
})
```

### WebSocket Support
```javascript
import { ws } from 'msw'

const chat = ws.link('wss://chat.example.com')
chat.addEventListener('connection', ({ client }) => {
  // Handle WebSocket connections
})
```

### Advanced Features
- Request handler composition
- Dynamic handler registration
- Request assertions and debugging
- Browser DevTools integration
- Multiple handler priority (last wins)

## Key Benefits

1. **Environment Agnostic**: Works in browser and Node.js without changes
2. **Framework Agnostic**: No specific framework requirements
3. **Tool Agnostic**: Integrates with any testing framework
4. **Type Safe**: Full TypeScript support
5. **Standards-Based**: Uses Web APIs and standards
6. **Reusable**: Same mocks for development, testing, and demos
7. **Quick Setup**: Under 5 minutes for basic implementation
8. **Production-Like**: No code modifications needed

## Limitations & Considerations

1. **Service Worker Browser Support**: Requires browsers with Service Worker support
2. **HTTPS Requirement**: Service Workers require HTTPS in production (localhost exempted)
3. **Handler Organization**: Large apps may need careful handler organization
4. **Learning Curve**: Advanced patterns require understanding of handlers and interceptors

## Best Practices

1. Use `onUnhandledRequest: 'error'` to catch unmocked requests
2. Reset handlers between tests for isolation
3. Organize handlers by domain for large applications
4. Leverage TypeScript for type-safe mocks
5. Use handler composition for complex scenarios
6. Keep handlers close to feature code

## Conclusion

MSW provides a robust, standards-based approach to API mocking with minimal setup complexity. Its architecture ensures low overhead while maintaining flexibility for complex scenarios. The unified approach across environments and excellent TypeScript support make it a strong choice for modern JavaScript applications.