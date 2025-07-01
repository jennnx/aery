import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { createRouter, createMemoryHistory } from 'vue-router'
import { vi } from 'vitest'
import type { Component } from 'vue'
import type { ComponentMountingOptions } from '@vue/test-utils'

interface RenderOptions<T> extends ComponentMountingOptions<T> {
  initialState?: Record<string, unknown>
}

/**
 * Render a Vue component with all necessary providers for testing
 * This includes Pinia store and Vue Router
 */
export function renderComponent<T>(component: Component<T>, options: RenderOptions<T> = {}) {
  // Create a minimal router for testing
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        name: 'home',
        component: { template: '<div>Home</div>' },
      },
    ],
  })

  return mount(component, {
    ...options,
    global: {
      ...options.global,
      plugins: [
        // Create testing pinia with stubActions: false to allow real API calls
        createTestingPinia({
          createSpy: vi.fn,
          stubActions: false,
          initialState: options.initialState,
        }),
        router,
        ...(options.global?.plugins || []),
      ],
    },
  })
}
