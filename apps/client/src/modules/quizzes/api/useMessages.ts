import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'
import type { ValidatedUIMessage, SerializedValidatedUIMessage } from '@summon-aery/zen-server'
import type { Ref } from 'vue'

export const MESSAGES_QUERY_KEY = (quizId: string) => {
  return ['quizzes', quizId, 'messages']
}

export type ChatData = InferResponseType<(typeof client.api.quiz)[':id']['chat']['$get']>['data']

// Convert serialized messages from API to runtime format
function convertSerializedMessages(messages: SerializedValidatedUIMessage[]): ValidatedUIMessage[] {
  return messages.map((message) => ({
    ...message,
    metadata: {
      ...message.metadata,
      createdAt: new Date(message.metadata.createdAt), // Convert ISO string back to Date
    },
  }))
}

export function useMessages(quizId: Ref<string>) {
  return useQuery<{
    chat: ChatData['chat']
    messages: ValidatedUIMessage[]
  }>({
    key: () => MESSAGES_QUERY_KEY(quizId.value),
    query: async () => {
      const response = await client.api.quiz[':id'].chat.$get({
        param: { id: quizId.value },
      })
      if (!response.ok) {
        throw new Error('Failed to fetch chat messages')
      }
      const { data } = await response.json()

      // Convert serialized messages to runtime format
      return {
        ...data,
        messages: convertSerializedMessages(data.messages),
      }
    },
  })
}
