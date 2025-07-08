import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'

export const QUIZ_GENERATIONS_QUERY_KEY = ['quizGenerations'] as const

export type QuizGeneration = InferResponseType<
  (typeof client.api)['quiz-idea']['generations']['$get']
>['data'][number]

export function useQuizGenerations() {
  return useQuery({
    key: QUIZ_GENERATIONS_QUERY_KEY,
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
