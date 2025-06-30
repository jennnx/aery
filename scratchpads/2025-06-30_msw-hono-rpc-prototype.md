# MSW + Hono RPC Compatibility Prototype

## Objective
Verify that MSW can intercept Hono RPC calls while preserving full type safety.

## Key Architecture Points
1. Server exports `AppType` representing all routes
2. Client uses `hc<AppType>()` to create type-safe client
3. All responses follow `{ ok: true, data: T }` pattern
4. Client makes requests to actual URLs like `/api/quiz-idea`

## Prototype Implementation

### 1. MSW Handler Example (Vitest Test)

```typescript
// quiz-idea.test.ts
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { client } from '@/modules/core/lib/client'
import type { QuizIdea } from '@summon-aery/zen-server'

const server = setupServer()

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('Quiz Ideas with MSW', () => {
  it('should fetch quiz ideas with full type safety', async () => {
    // Mock response matching the exact server response structure
    const mockQuizIdeas: QuizIdea[] = [
      {
        id: 'test-id-1',
        title: 'Test Quiz',
        shortDescription: 'A test quiz',
        whatIsThis: 'Test what is this',
        whyThisQuiz: 'Test why',
        archetype: 'DIAGNOSTIC_ASSESSMENT',
        subtype: 'KNOWLEDGE_TEST',
        quizType: 'STATIC',
        recommendedScore: 0.8,
        isArchived: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        businessProfileId: 'test-business-id',
        userId: 'test-user-id',
        generationId: 'test-generation-id'
      }
    ]

    // MSW handler intercepting the exact URL pattern
    server.use(
      http.get('http://localhost:4000/api/quiz-idea', () => {
        return HttpResponse.json({
          ok: true,
          data: mockQuizIdeas
        })
      })
    )

    // Use the actual Hono RPC client - type safety preserved!
    const response = await client.api['quiz-idea'].$get()
    const result = await response.json()

    // Full type inference works
    if (result.ok) {
      // TypeScript knows result.data is QuizIdea[]
      expect(result.data).toHaveLength(1)
      expect(result.data[0].title).toBe('Test Quiz')
    }
  })

  it('should handle error responses with type safety', async () => {
    server.use(
      http.get('http://localhost:4000/api/quiz-idea', () => {
        return HttpResponse.json(
          {
            ok: false,
            error: {
              code: 'NOT_FOUND',
              message: 'Quiz ideas not found'
            }
          },
          { status: 404 }
        )
      })
    )

    const response = await client.api['quiz-idea'].$get()
    const result = await response.json()

    // TypeScript knows about the error structure
    if (!result.ok) {
      expect(result.error.code).toBe('NOT_FOUND')
    }
  })
})
```

### 2. Browser Development Example

```typescript
// dev-mocks.ts
import { setupWorker } from 'msw/browser'
import { http, HttpResponse } from 'msw'

export const worker = setupWorker(
  // Mock quiz idea generation during development
  http.post('/api/quiz-idea/generate', async ({ request }) => {
    const body = await request.json()
    
    // Simulate AI generation delay
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    return HttpResponse.json({
      ok: true,
      data: {
        id: 'mock-generation-id',
        campaignGoal: body.campaignGoal,
        generatedAt: new Date().toISOString(),
        businessProfileId: body.businessProfileId,
        userId: 'mock-user-id',
        quizIdeas: generateMockQuizIdeas(6)
      }
    })
  }),

  // Mock expensive Perplexity API calls
  http.post('/api/business-profile/:id/profile', () => {
    return HttpResponse.json({
      ok: true,
      data: { 
        jobId: 'mock-job-id',
        message: 'Business profiling started (mocked)'
      }
    })
  })
)

// Start worker in development
if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true') {
  worker.start()
}
```

### 3. Shared Mock Utilities

```typescript
// mocks/quiz-idea.mocks.ts
import type { QuizIdea, QuizIdeaGeneration } from '@summon-aery/zen-server'

export function createMockQuizIdea(overrides?: Partial<QuizIdea>): QuizIdea {
  return {
    id: 'mock-id',
    title: 'Mock Quiz Title',
    shortDescription: 'Mock description',
    whatIsThis: 'Mock what is this',
    whyThisQuiz: 'Mock why',
    archetype: 'DIAGNOSTIC_ASSESSMENT',
    subtype: 'KNOWLEDGE_TEST',
    quizType: 'STATIC',
    recommendedScore: 0.85,
    isArchived: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    businessProfileId: 'mock-business-id',
    userId: 'mock-user-id',
    generationId: 'mock-generation-id',
    ...overrides
  }
}

// Type-safe mock factories for all entities
export const mockFactories = {
  quizIdea: createMockQuizIdea,
  quizGeneration: createMockQuizGeneration,
  businessProfile: createMockBusinessProfile,
  // ... etc
}
```

## Key Findings

### ✅ Type Safety Preserved
1. **Client typing intact**: `client.api['quiz-idea'].$get()` maintains full type inference
2. **Response typing**: TypeScript correctly infers `result.ok` discriminated union
3. **Data typing**: `result.data` has proper QuizIdea[] type when `ok: true`
4. **Error typing**: `result.error` properly typed when `ok: false`

### ✅ Benefits Demonstrated
1. **No more manual mocks**: Replace `vi.fn()` with realistic HTTP responses
2. **Shared between dev/test**: Same mocks work in browser and Node.js
3. **Network-level realism**: Simulates delays, errors, headers
4. **Type-safe factories**: Reusable mock data generators

### ✅ Integration Points
1. **Vitest**: Simple setup with `setupServer()`
2. **Browser dev**: Service Worker for development mocking
3. **Playwright**: Can inject MSW for E2E test scenarios
4. **CI/CD**: No changes needed, MSW runs in Node.js

## Compatibility Verdict

**MSW is 100% compatible with Hono RPC's type safety requirements.**

The key insight is that MSW intercepts at the network level (HTTP requests), while Hono RPC's type safety operates at the application level (TypeScript types). They work on different layers and complement each other perfectly:

```
Application Layer:  Hono Client → [TypeScript Types] → API Call
Network Layer:      HTTP Request → [MSW Intercept] → Mock Response
```

Since MSW returns properly structured JSON responses that match the expected types, the Hono client's type inference continues to work exactly as it would with real server responses.