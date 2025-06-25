import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'

export type QuizGeneration = InferResponseType<
  (typeof client.api)['quiz-idea']['generations']['$get']
>['data'][number]

export function useQuizGenerations() {
  return useQuery({
    key: ['quizGenerations'],
    query: async () => {
      const response = await client.api['quiz-idea'].generations.$get()
      if (!response.ok) {
        throw new Error('Failed to fetch quiz generations')
      }
      const { data } = await response.json()
      return data
    },
  })
}
