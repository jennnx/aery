import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'
import type { SerializedValidatedUIMessage } from '@summon-aery/zen-server'
import type { Ref } from 'vue'

export const MESSAGES_QUERY_KEY = (quizId: string) => {
  return ['quizzes', quizId, 'messages']
}

export type ChatData = InferResponseType<(typeof client.api.quiz)[':id']['chat']['$get']>['data']

export function useChatMessages(quizId: Ref<string>) {
  return useQuery<{
    chat: ChatData['chat']
    messages: SerializedValidatedUIMessage[]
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

      return {
        chat: data.chat,
        messages: data.messages,
      }
    },
  })
}
