import { beforeAll, afterEach, afterAll, vi } from 'vitest'
import { server } from './mocks/server'

// Mock DOM APIs that are not implemented in JSDOM
// This prevents unhandled rejections from useAnchorToBottom composable
Object.defineProperty(window.Element.prototype, 'scrollTo', {
  writable: true,
  value: vi.fn(),
})

Object.defineProperty(window.Element.prototype, 'scrollIntoView', {
  writable: true,
  value: vi.fn(),
})

// Mock window.scrollTo as well
Object.defineProperty(window, 'scrollTo', {
  writable: true,
  value: vi.fn(),
})

// Start server before all tests
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

// Reset handlers after each test (important for test isolation)
afterEach(() => server.resetHandlers())

// Clean up after all tests are done
afterAll(() => server.close())
