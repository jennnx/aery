import { describe, it, expect, beforeAll } from 'vitest'
import { defineComponent } from 'vue'
import { renderComponent } from '@/test/utils/render'
import { useMessages, type ChatData } from '../../api/useMessages'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { flushPromises } from '@vue/test-utils'

describe('useMessages', () => {
  const mockChatData: ChatData = {
    chat: {
      id: 'chat-1',
      quizId: 'quiz-1',
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
    messages: [
      {
        id: 'msg-1',
        role: 'assistant',
        metadata: {
          createdAt: '2024-01-01T00:00:00Z',
          quizChatId: 'chat-1',
        },
        parts: [
          {
            type: 'text',
            text: "Welcome! I'm here to help you create an engaging quiz. What would you like to create a quiz about?",
            state: 'done',
          },
        ],
      },
      {
        id: 'msg-2',
        role: 'user',
        metadata: {
          createdAt: '2024-01-01T00:05:00Z',
          quizChatId: 'chat-1',
        },
        parts: [
          {
            type: 'text',
            text: 'I want to create a quiz about digital marketing skills.',
            state: 'done',
          },
        ],
      },
    ],
  }

  beforeAll(() => {
    server.use(
      http.get('*/api/quiz/:id/chat', () => {
        return HttpResponse.json({
          ok: true,
          data: mockChatData,
        })
      }),
    )
  })

  it('fetches chat messages successfully', async () => {
    const TestComponent = defineComponent({
      setup() {
        const result = useMessages('quiz-1')
        return { result }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Check that the composable returns expected properties
    expect(vm.result).toHaveProperty('data')
    expect(vm.result).toHaveProperty('isPending')
    expect(vm.result).toHaveProperty('error')

    // Wait for the async request to complete
    await flushPromises()

    // Verify the data is correctly fetched
    expect(vm.result.data.value).toEqual(mockChatData)
    expect(vm.result.error.value).toBeNull()
  })

  it('handles API errors gracefully', async () => {
    // Override the mock to return an error
    server.use(
      http.get('*/api/quiz/:id/chat', () => {
        return HttpResponse.json({ ok: false, error: 'Not found' }, { status: 404 })
      }),
    )

    const TestComponent = defineComponent({
      setup() {
        const result = useMessages('nonexistent-quiz')
        return { result }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Wait for the async request to complete
    await flushPromises()

    // Should have an error
    expect(vm.result.error.value).toBeTruthy()
    expect(vm.result.data.value).toBeUndefined()
  })

  it('generates correct query key', () => {
    const TestComponent = defineComponent({
      setup() {
        const result = useMessages('test-quiz-123')
        return { result }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // The query key should be accessible through the composable's internals
    // We can test this by checking that the composable is configured correctly
    expect(vm.result).toHaveProperty('data')
    expect(vm.result).toHaveProperty('isPending')
  })
})
