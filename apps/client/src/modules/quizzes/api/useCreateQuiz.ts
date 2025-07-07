import { useMutation, useQueryCache } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferRequestType } from 'hono/client'
import { QUIZ_GENERATIONS_QUERY_KEY } from './useQuizGenerations'

type CreateQuizRequest = InferRequestType<
  (typeof client.api.quiz.$post)
>['json']

export function useCreateQuiz() {
  const cache = useQueryCache()

  /**
   * Creates a new quiz given an Idea ID.
   * @returns mutation returns the id of the newly created quiz.
   */
  return useMutation({
    mutation: async (data: CreateQuizRequest) => {
      const response = await client.api.quiz.$post({
        json: data
      })
      if (!response.ok) {
        throw new Error('Failed to generate quiz')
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
