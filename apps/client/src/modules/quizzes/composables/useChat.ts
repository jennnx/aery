import { Chat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import { computed, ref, useTemplateRef, type Ref } from 'vue'
import type { ValidatedUIMessage } from '@summon-aery/zen-server'
import { env } from '@/env'
import { createId } from '@paralleldrive/cuid2'
import type { PersistMessageInput } from '@summon-aery/zen-server'
import { useMessages } from '../api/useMessages'
import { toast } from 'vue-sonner'
import type QuizChatInput from '../components/editor/QuizChatInput.vue'

export function useChat(quizId: Ref<string>) {
  const input = ref('')
  const inputRef = useTemplateRef<typeof QuizChatInput>('inputRef')
  const result = useMessages(quizId)

  const transport = computed(
    () =>
      new DefaultChatTransport<ValidatedUIMessage>({
        api: `${env.VITE_API_URL}/api/quiz/${quizId.value}/chat`,
        credentials: 'include',
        prepareSendMessagesRequest: ({ messages }) => {
          const latestMessage = messages.filter((m) => m.role === 'user').at(-1)
          if (!result.data.value?.chat.id)
            throw new Error('Chat ID not found but attempted to send message')
          if (!latestMessage)
            throw new Error('Latest message not found but attempted to send message')
          return {
            body: {
              id: latestMessage.id,
              role: latestMessage.role,
              parts: latestMessage.parts,
              quizChatId: result.data.value.chat.id,
            } satisfies PersistMessageInput,
          }
        },
      }),
  )

  const chat = computed(
    () =>
      new Chat<ValidatedUIMessage>({
        generateId: () => createId(),
        transport: transport.value,
        messages: result.data.value?.messages ?? [],
        onError: (error) => {
          console.error(error)
          toast.error(error.name, { description: error.message })
        },
      }),
  )

  const handleSubmit = async () => {
    if (!result.data.value?.chat.id)
      throw new Error('Chat ID not found but attempted to send message')
    const messageInput = input.value.trim()
    if (!messageInput) return
    // Clear input for better UX
    input.value = ''
    const message = await chat.value.sendMessage({
      role: 'user',
      parts: [{ type: 'text', text: messageInput }],
      metadata: {
        createdAt: new Date(),
        quizChatId: result.data.value.chat.id,
      },
    })
    inputRef.value?.focus()
    return message
  }

  const messages = computed(() =>
    chat.value.messages.map((msg) =>
      typeof msg.metadata.createdAt === 'string'
        ? { ...msg, metadata: { ...msg.metadata, createdAt: new Date(msg.metadata.createdAt) } }
        : msg,
    ),
  )

  const status = computed(() => chat.value.status)

  const stop = () => {
    if (status.value === 'streaming') {
      chat.value.stop()
      inputRef.value?.focus()
    }
  }

  return {
    error: computed(() => chat.value.error),
    stop,
    messages,
    status,
    handleSubmit,
    input,
    inputRef,
  }
}
