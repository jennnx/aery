import { Chat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import { computed, ref, useTemplateRef, watch, type Ref } from 'vue'
import type { SerializedValidatedUIMessage, ValidatedUIMessage } from '@summon-aery/zen-server'
import { env } from '@/env'
import { createId } from '@paralleldrive/cuid2'
import type { PersistMessageInput } from '@summon-aery/zen-server'
import { useChatMessages } from '../api/useMessages'
import type QuizChatInput from '../components/editor/QuizChatInput.vue'
import { toast } from 'vue-sonner'

export const deserializeMessage = (
  message: SerializedValidatedUIMessage | ValidatedUIMessage,
): ValidatedUIMessage => {
  if (typeof message.metadata.createdAt === 'string') {
    return {
      ...message,
      metadata: {
        ...message.metadata,
        createdAt: new Date(message.metadata.createdAt),
      },
    }
  }
  return message as ValidatedUIMessage
}

const createTransport = (quizId: string, chatId: string) =>
  new DefaultChatTransport<SerializedValidatedUIMessage>({
    api: `${env.VITE_API_URL}/api/quiz/${quizId}/chat`,
    credentials: 'include',
    prepareSendMessagesRequest: ({ messages }) => {
      const latestMessage = messages.filter((m) => m.role === 'user').at(-1)
      if (!latestMessage) throw new Error('Latest message not found but attempted to send message')
      return {
        body: {
          id: latestMessage.id,
          role: latestMessage.role,
          parts: latestMessage.parts,
          quizChatId: chatId,
          isSystemMessage: false,
          partialMessage: false,
        } satisfies PersistMessageInput,
      }
    },
  })

// Singleton chat reference; app should use one chat at a time.

export function useChat(quizId: Ref<string>) {
  const input = ref('')
  const inputRef = useTemplateRef<typeof QuizChatInput>('inputRef')

  const chatData = useChatMessages(quizId)
  const chatId = computed(() => chatData.data.value?.chat.id)

  const chat = computed(() =>
    chatId.value && quizId.value
      ? new Chat<SerializedValidatedUIMessage>({
          generateId: () => createId(),
          transport: createTransport(quizId.value, chatId.value),
          onError: (error) => {
            console.error(error)
            toast.error('Error sending message', {
              description:
                'There was an error sending your message. Please try again or refresh the page.',
            })
          },
        })
      : null,
  )

  /**
   * Ideally, we would generate and regenerate the entire chat object when the quizId or chatId changes in a watch block.
   * However, there is an issue with the ai-sdk/vue library where it behaves wrongly in a watch block, but fine in a computed block.
   *  */
  watch(
    [quizId, chatId],
    () => {
      if (chat.value) {
        chat.value.messages = chatData.data.value?.messages ?? []
      }
    },
    { immediate: true },
  )

  const handleSubmit = async () => {
    if (!chat.value || !chatId.value) return

    const messageInput = input.value.trim()
    if (!messageInput) return
    // Clear input for better UX
    input.value = ''
    const message = await chat.value.sendMessage({
      role: 'user',
      parts: [{ type: 'text', text: messageInput }],
      metadata: {
        createdAt: new Date().toISOString(),
        quizChatId: chatId.value,
      },
    })
    inputRef.value?.focus()
    return message
  }

  // messages itself is *already* reactive. However, we still need to wrap it to deserialize the messages
  // that come directly as a result of the chat.sendMessage() call.
  const messages = computed(() => chat.value?.messages?.map(deserializeMessage) ?? [])

  const appendMessage = (message: SerializedValidatedUIMessage) => {
    if (!chat.value) return
    chat.value?.messages?.push(message)
  }

  const deleteMessage = (id: string) => {
    if (!chat.value) return
    chat.value.messages = chat.value.messages?.filter((msg) => msg.id !== id) ?? []
  }

  const status = computed(() => chat.value?.status ?? null)

  const stop = () => {
    if (!chat.value) return

    if (status.value === 'streaming') {
      chat.value.stop()
      inputRef.value?.focus()
    }
  }

  return {
    error: computed(() => chat.value?.error ?? null),
    stop,
    messages,
    status,
    handleSubmit,
    input,
    inputRef,
    appendMessage,
    deleteMessage,
    generateId: chat.value?.generateId ?? createId,
  }
}
