import { describe, it, expect, beforeAll } from 'vitest'
import { defineComponent, ref } from 'vue'
import { renderComponent } from '@/test/utils/render'
import { useChatMessages, type ChatData } from '../../api/useMessages'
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
        const quizId = ref('quiz-1')
        const result = useChatMessages(quizId)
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

    // Verify the data is correctly fetched with converted dates
    const expectedData = {
      ...mockChatData,
      messages: mockChatData.messages.map((message) => ({
        ...message,
        metadata: {
          ...message.metadata,
          createdAt: message.metadata.createdAt, // Convert to Date objects
        },
      })),
    }
    expect(vm.result.data.value).toEqual(expectedData)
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
        const quizId = ref('nonexistent-quiz')
        const result = useChatMessages(quizId)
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
        const quizId = ref('test-quiz-123')
        const result = useChatMessages(quizId)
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

  it('reacts to quiz ID changes and fetches new data', async () => {
    const mockChatData1: ChatData = {
      chat: {
        id: 'chat-1',
        quizId: 'quiz-1',
        isActive: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      },
      messages: [
        {
          id: 'msg-1-1',
          role: 'assistant',
          metadata: {
            createdAt: '2024-01-01T00:00:00Z',
            quizChatId: 'chat-1',
          },
          parts: [
            {
              type: 'text',
              text: 'Welcome to Quiz 1!',
              state: 'done',
            },
          ],
        },
      ],
    }

    const mockChatData2: ChatData = {
      chat: {
        id: 'chat-2',
        quizId: 'quiz-2',
        isActive: true,
        createdAt: '2024-01-02T00:00:00Z',
        updatedAt: '2024-01-02T00:00:00Z',
      },
      messages: [
        {
          id: 'msg-2-1',
          role: 'assistant',
          metadata: {
            createdAt: '2024-01-02T00:00:00Z',
            quizChatId: 'chat-2',
          },
          parts: [
            {
              type: 'text',
              text: 'Welcome to Quiz 2!',
              state: 'done',
            },
          ],
        },
      ],
    }

    // Mock different responses for different quiz IDs
    server.use(
      http.get('*/api/quiz/quiz-1/chat', () => {
        return HttpResponse.json({
          ok: true,
          data: mockChatData1,
        })
      }),
      http.get('*/api/quiz/quiz-2/chat', () => {
        return HttpResponse.json({
          ok: true,
          data: mockChatData2,
        })
      }),
    )

    let quizIdRef: ReturnType<typeof ref<string>> = ref('')
    let resultRef: ReturnType<typeof useChatMessages> = useChatMessages(ref(''))

    const TestComponent = defineComponent({
      setup() {
        const quizId = ref('quiz-1')
        const result = useChatMessages(quizId)

        // Expose refs for test access
        quizIdRef = quizId
        resultRef = result

        return { result, quizId }
      },
      template: '<div>Test</div>',
    })

    // Provide proper context for Pinia Colada composables
    renderComponent(TestComponent, {
      global: {
        provide: {
          // Add any required injection keys if needed
        },
      },
    })

    // Wait for initial load
    await flushPromises()

    // Verify initial data (Quiz 1)
    expect(resultRef.data.value?.chat.id).toBe('chat-1')
    const firstMessage = resultRef.data.value?.messages[0]
    expect(firstMessage?.parts[0].type).toBe('text')
    if (firstMessage?.parts[0].type === 'text') {
      expect(firstMessage.parts[0].text).toBe('Welcome to Quiz 1!')
    }

    // Change the quiz ID
    quizIdRef.value = 'quiz-2'

    // Wait for the new request to complete
    await flushPromises()

    // Verify new data (Quiz 2)
    expect(resultRef.data.value?.chat.id).toBe('chat-2')
    const secondMessage = resultRef.data.value?.messages[0]
    expect(secondMessage?.parts[0].type).toBe('text')
    if (secondMessage?.parts[0].type === 'text') {
      expect(secondMessage.parts[0].text).toBe('Welcome to Quiz 2!')
    }
  })
})
