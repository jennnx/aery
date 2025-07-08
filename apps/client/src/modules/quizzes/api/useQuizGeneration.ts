import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'
import { QUIZ_GENERATIONS_QUERY_KEY } from './useQuizGenerations'

export const QUIZ_GENERATION_QUERY_KEY = (id: string | undefined) => [
  ...QUIZ_GENERATIONS_QUERY_KEY,
  id ?? 'unknown',
]

export type QuizGenerationWithIdeas = InferResponseType<
  (typeof client.api)['quiz-idea']['generations'][':id']['$get']
>['data']

export function useQuizGeneration(id: string | undefined) {
  return useQuery({
    key: () => QUIZ_GENERATION_QUERY_KEY(id),
    query: async () => {
      if (!id) return null
      const response = await client.api['quiz-idea']['generations'][':id'].$get({
        param: { id },
      })
      if (!response.ok) {
        throw new Error('Failed to fetch quiz generation')
      }
      const { data } = await response.json()
      return data
    },
  })
}
