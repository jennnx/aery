import type { HttpHandler } from 'msw'

// Type for our mock modules
interface MockModule {
  handlers: HttpHandler[]
}

// Auto-discover all .mock.ts files in the modules directory
const mockModules = import.meta.glob<MockModule>(
  '/src/modules/**/*.mock.ts',
  { eager: true }, // Load all at once for test setup
)

// Collect all handlers from discovered modules
export const handlers: HttpHandler[] = Object.entries(mockModules).flatMap(([path, module]) => {
  if (!module.handlers) {
    console.warn(`Mock file ${path} does not export handlers array`)
    return []
  }
  return module.handlers
})

// Log discovered handlers in development
if (import.meta.env.DEV) {
  console.log(
    `[MSW] Loaded ${handlers.length} handlers from ${Object.keys(mockModules).length} mock files`,
  )
}
