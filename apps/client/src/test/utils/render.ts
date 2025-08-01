import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { createRouter, createMemoryHistory } from 'vue-router'
import { vi } from 'vitest'
import type { Component } from 'vue'
import type { ComponentMountingOptions } from '@vue/test-utils'

interface RenderOptions<T> extends ComponentMountingOptions<T> {
  initialState?: Record<string, unknown>
  routeParams?: Record<string, string>
  routePath?: string
}

/**
 * Replace route parameters in a path with actual values
 */
function replaceRouteParams(path: string, params: Record<string, string>): string {
  return path.replace(/:(\w+)/g, (match, key) => params[key] || match)
}

/**
 * Render a Vue component with all necessary providers for testing
 * This includes Pinia store and Vue Router
 */
export function renderComponent<T>(component: Component<T>, options: RenderOptions<T> = {}) {
  const { routeParams = {}, routePath = '/', ...mountOptions } = options

  // If route params are provided, start with the target route
  const initialPath =
    Object.keys(routeParams).length > 0 ? replaceRouteParams(routePath, routeParams) : '/'

  // Create a minimal router for testing
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        name: 'home',
        component: { template: '<div>Home</div>' },
      },
      {
        path: '/quiz/:id/edit',
        name: 'editQuiz',
        component: { template: '<div>Edit Quiz</div>' },
      },
    ],
  })

  // Set initial route if params are provided
  if (Object.keys(routeParams).length > 0) {
    router.replace(initialPath)
  }

  return mount(component, {
    ...mountOptions,
    global: {
      ...mountOptions.global,
      plugins: [
        // Create testing pinia with stubActions: false to allow real API calls
        createTestingPinia({
          createSpy: vi.fn,
          stubActions: false,
          initialState: mountOptions.initialState,
        }),
        router,
        ...(mountOptions.global?.plugins || []),
      ],
      mocks: {
        // Provide additional router mocking if route params are specified
        ...(Object.keys(routeParams).length > 0 && {
          $route: {
            params: routeParams,
            path: replaceRouteParams(routePath, routeParams),
            fullPath: replaceRouteParams(routePath, routeParams),
            query: {},
            hash: '',
          },
        }),
        ...mountOptions.global?.mocks,
      },
    },
  })
}
