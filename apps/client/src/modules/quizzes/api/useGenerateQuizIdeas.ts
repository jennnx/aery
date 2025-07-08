import { useMutation, useQueryCache } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferRequestType } from 'hono/client'
import { QUIZ_GENERATIONS_QUERY_KEY } from './useQuizGenerations'

type GenerateQuizIdeasRequest = InferRequestType<
  (typeof client.api)['quiz-idea']['generate']['$post']
>['json']

export function useGenerateQuizIdeas() {
  const cache = useQueryCache()

  return useMutation({
    mutation: async (data: GenerateQuizIdeasRequest) => {
      const response = await client.api['quiz-idea'].generate.$post({
        json: data,
      })
      if (!response.ok) {
        throw new Error('Failed to generate quiz ideas')
      }
      const { data: result } = await response.json()
      return result
    },
    onSettled: () => {
      // Invalidate generations cache after generating new ideas
      cache.invalidateQueries({ key: QUIZ_GENERATIONS_QUERY_KEY })
    },
  })
}
