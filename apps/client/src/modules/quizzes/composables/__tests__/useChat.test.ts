import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { defineComponent, ref, type Ref } from 'vue'
import { renderComponent } from '@/test/utils/render'
import { useChat } from '../useChat'
import type { ChatData } from '../../api/useMessages'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { flushPromises } from '@vue/test-utils'

describe('useChat', () => {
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
            text: 'Welcome to Quiz 1 chat!',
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
            text: 'Welcome to Quiz 2 chat!',
            state: 'done',
          },
        ],
      },
    ],
  }

  beforeEach(() => {
    // Reset server handlers and set up our specific mocks
    server.resetHandlers()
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
  })

  afterEach(() => {
    // Clean up after each test
    server.resetHandlers()
  })

  it('provides reactive chat functionality', async () => {
    const TestComponent = defineComponent({
      template: '<div ref="inputRef">Test</div>',
      setup() {
        const quizId = ref('quiz-1')
        const chatComposable = useChat(quizId)
        return { chatComposable, quizId }
      },
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Wait for initial load
    await flushPromises()

    // Check that chat composable returns expected properties
    expect(vm.chatComposable).toHaveProperty('messages')
    expect(vm.chatComposable).toHaveProperty('handleSubmit')
    expect(vm.chatComposable).toHaveProperty('input')

    // Verify initial messages (Quiz 1)
    expect(vm.chatComposable.messages.value).toHaveLength(1)
    const firstMessage = vm.chatComposable.messages.value[0]
    expect(firstMessage.parts[0].type).toBe('text')
    if (firstMessage.parts[0].type === 'text') {
      expect(firstMessage.parts[0].text).toBe('Welcome to Quiz 1 chat!')
    }
  })

  it('reacts to quiz ID changes and updates chat messages', async () => {
    let quizIdRef: Ref<string> = ref('')
    let chatRef: ReturnType<typeof useChat> = useChat(ref(''))

    const TestComponent = defineComponent({
      template: '<div ref="inputRef">Test</div>',
      setup() {
        const quizId = ref('quiz-1')
        const chatComposable = useChat(quizId)

        // Expose refs for test access
        quizIdRef = quizId
        chatRef = chatComposable

        return { chatComposable, quizId }
      },
    })

    renderComponent(TestComponent)

    // Wait for initial load
    await flushPromises()

    // Verify initial data (Quiz 1)
    expect(chatRef.messages.value).toHaveLength(1)
    const firstMessage = chatRef.messages.value[0]
    expect(firstMessage.parts[0].type).toBe('text')
    if (firstMessage.parts[0].type === 'text') {
      expect(firstMessage.parts[0].text).toBe('Welcome to Quiz 1 chat!')
    }

    // Change the quiz ID
    quizIdRef.value = 'quiz-2'

    // Wait for the new request to complete
    await flushPromises()

    // Verify new data (Quiz 2)
    expect(chatRef.messages.value).toHaveLength(1)
    const secondMessage = chatRef.messages.value[0]
    expect(secondMessage.parts[0].type).toBe('text')
    if (secondMessage.parts[0].type === 'text') {
      expect(secondMessage.parts[0].text).toBe('Welcome to Quiz 2 chat!')
    }
  })
})
