# MSW Alternatives Comparison - 2025-06-30

## Executive Summary

This document compares Mock Service Worker (MSW) with various alternatives for API mocking in Vue.js/TypeScript development and testing environments.

## Comparison Table

| Tool | Setup Complexity | TypeScript Support | Vue.js Integration | Use Cases | Community | Key Limitations |
|------|-----------------|-------------------|-------------------|-----------|-----------|----------------|
| **MSW** | Medium | Excellent | Good | Dev + Testing | Large, Active | Service Worker overhead, browser-specific quirks |
| **Mirage JS** | Low-Medium | Poor-Fair | Good (Vue 2), Issues (Vue 3) | Dev + Testing | Medium | TypeScript namespace conflicts, Vue 3 compatibility issues |
| **Playwright Routes** | Low | Excellent | N/A (E2E only) | E2E Testing only | Large (part of Playwright) | Only for E2E tests, not dev environment |
| **json-server** | Very Low | Fair | Good | Dev only | Large | Requires actual server, limited to REST, no GraphQL |
| **WireMock** | High | Via wrapper libs | Poor | Testing | Large (Java ecosystem) | Java-based, requires Docker/JVM |
| **Testcontainers** | Medium-High | Good | N/A | Testing only | Growing | Requires Docker, resource intensive |
| **No Mocking** | High | Excellent | N/A | Dev + Testing | N/A | Complex setup, resource intensive, data management |

## Detailed Analysis

### 1. Mock Service Worker (MSW)

**Pros:**
- Standards-based approach using Service Worker API
- No stubbing of fetch/axios - real network requests
- Excellent TypeScript support with type-safe handlers
- Works across environments (dev, testing, Storybook)
- DevTools integration - see mocked requests in Network tab
- Supports REST and GraphQL out of the box

**Cons:**
- Service Worker setup can be complex
- Browser-specific quirks and limitations
- Initial learning curve
- Overhead of Service Worker registration

**Best for:** Teams wanting a unified mocking solution across development and testing with excellent DX.

### 2. Mirage JS

**Pros:**
- Built-in ORM and data modeling
- Relationships and factories for complex scenarios
- Serializer layer for response shaping
- Good documentation and tutorials
- Lower complexity than MSW

**Cons:**
- Poor TypeScript support (namespace conflicts)
- Vue 3 compatibility issues (open GitHub issue #1094)
- Uses monkey-patching (less clean than MSW)
- Smaller community than MSW

**Best for:** Teams using Vue 2 or JavaScript-only projects that need data modeling features.

### 3. Playwright Route Interception

**Pros:**
- Built into Playwright - no additional dependencies
- Excellent TypeScript support
- Powerful request/response modification
- WebSocket support
- HAR file recording/playback

**Cons:**
- Only works in E2E tests, not development
- Requires Playwright test runner
- Not suitable for unit/integration tests
- Can't be used for local development

**Best for:** E2E testing scenarios where you're already using Playwright.

### 4. json-server

**Pros:**
- Extremely simple setup (30 seconds)
- Zero configuration for basic CRUD
- File-based persistence
- Good for rapid prototyping
- Large community

**Cons:**
- Requires running actual HTTP server
- Limited to REST APIs (no GraphQL)
- Basic TypeScript support
- No advanced features (delays, conditional responses)
- Fair Source License (paid for 3+ users)

**Best for:** Rapid prototyping and simple CRUD applications.

### 5. WireMock

**Pros:**
- Very powerful and feature-rich
- Excellent for complex scenarios
- Good Docker integration
- Record and playback capabilities

**Cons:**
- Java-based (requires JVM or Docker)
- Complex setup for JavaScript projects
- Community JS/TS wrappers are unofficial
- Steeper learning curve

**Best for:** Enterprise teams already using Java or comfortable with Docker.

### 6. Testcontainers (No Mocking Approach)

**Pros:**
- Tests against real services
- No mock maintenance
- High confidence in tests
- Supports many databases/services
- Automatic cleanup

**Cons:**
- Requires Docker
- Resource intensive
- Slower than mocks
- Complex data management
- Not suitable for frontend-only development

**Best for:** Backend-heavy applications with complex integrations.

### 7. Real Backend (No Mocking)

**Pros:**
- Absolute confidence - testing real system
- No mock drift from real API
- Catches integration issues early
- No mock maintenance

**Cons:**
- Complex setup and maintenance
- Requires backend to be running
- Slow test execution
- Data consistency challenges
- Network dependency

**Best for:** Late-stage testing and staging environments.

## Recommendations by Scenario

### For Vue.js + TypeScript Development (Current Stack)

1. **Primary Recommendation: Stick with MSW**
   - Despite its quirks, MSW offers the best balance
   - Excellent TypeScript support
   - Works in both dev and test environments
   - Large, active community
   - Standards-based approach

2. **Alternative: Hybrid Approach**
   - MSW for development and unit tests
   - Playwright routes for E2E tests
   - Real backend for staging/integration tests

3. **If MSW is truly problematic:**
   - For development only: json-server (simple) or Docker + real backend
   - For testing: Playwright routes (E2E) + Vitest with manual mocks (unit)

### Improving Current MSW Setup

Instead of replacing MSW, consider these improvements:

1. **Better TypeScript Integration**
   ```typescript
   // Create typed handlers
   import { rest } from 'msw'
   import type { ApiResponse } from '@/types'
   
   export const handlers = [
     rest.get<never, { id: string }, ApiResponse>('/api/users/:id', (req, res, ctx) => {
       return res(ctx.json({ /* typed response */ }))
     })
   ]
   ```

2. **Centralized Mock Data**
   ```typescript
   // factories/user.ts
   export const createMockUser = (overrides?: Partial<User>): User => ({
     id: faker.datatype.uuid(),
     name: faker.name.fullName(),
     email: faker.internet.email(),
     ...overrides
   })
   ```

3. **Environment-Specific Handlers**
   ```typescript
   // Different handlers for dev vs test
   export const handlers = [
     ...commonHandlers,
     ...(process.env.NODE_ENV === 'test' ? testHandlers : devHandlers)
   ]
   ```

4. **Request Delay Utilities**
   ```typescript
   // Simulate realistic network conditions
   const withDelay = (min = 100, max = 500) => 
     ctx.delay(Math.random() * (max - min) + min)
   ```

## Conclusion

While alternatives exist, MSW remains the strongest choice for Vue.js + TypeScript projects due to its:
- Excellent TypeScript support
- Standards-based approach
- Unified dev/test experience
- Active community

Rather than replacing MSW, focus on:
1. Creating better abstractions and utilities
2. Implementing proper TypeScript types
3. Building reusable mock data factories
4. Using Playwright routes for E2E tests only

The "no mocking" approaches (Testcontainers, real backend) are valuable for integration testing but add significant complexity for day-to-day development work.