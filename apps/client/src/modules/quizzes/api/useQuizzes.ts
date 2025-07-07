import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'

export const useQuizzesQueryKey = () => ['quizzes']

export type Quiz = InferResponseType<(typeof client.api)['quiz']['$get']>['data']

export function useQuizzes() {
  return useQuery({
    key: () => useQuizzesQueryKey(),
    query: async () => {
      const response = await client.api['quiz'].$get()
      if (!response.ok) {
        throw new Error('Failed to fetch quizzes')
      }
      const { data } = await response.json()
      return data
    },
  })
}
