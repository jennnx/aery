import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'

export const MESSAGES_QUERY_KEY = (quizId: string) => {
  return ['quizzes', quizId, 'messages']
}

export type ChatData = InferResponseType<(typeof client.api.quiz)[':id']['chat']['$get']>['data']

export function useMessages(quizId: string) {
  return useQuery({
    key: () => MESSAGES_QUERY_KEY(quizId),
    query: async () => {
      const response = await client.api.quiz[':id'].chat.$get({
        param: { id: quizId },
      })
      if (!response.ok) {
        throw new Error('Failed to fetch chat messages')
      }
      const { data } = await response.json()
      return data
    },
  })
}
