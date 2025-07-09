import { useMutation, useQueryCache } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferRequestType } from 'hono/client'
import { QUIZ_QUERY_KEY } from './useQuiz'
import { z } from 'zod'

type UpdateQuizRequest = InferRequestType<
  (typeof client.api)['quiz'][':id']['$put']
>['json']

export function useUpdateQuiz(id: string) {
  const cache = useQueryCache()

  return useMutation({
    mutation: async (data: UpdateQuizRequest) => {
      const response = await client.api['quiz'][':id'].$put({
        param: { id },
        json: data,
      })
      if (!response.ok) {
        throw new Error('Failed to update quiz')
      }
      const { data: result } = await response.json()
      return result
    },
    onSettled: () => {
      // Invalidate quiz cache after updating quiz
      cache.invalidateQueries({ key: QUIZ_QUERY_KEY(id) })
    },
  })
}

export const updateQuizSettingsSchema = z.object({
  title: z.string().min(1).optional(),
  campaignObjective: z.string().optional(),
  quizObjective: z.string().optional(),
  targetAudience: z.string().optional(),
}) satisfies z.ZodType<UpdateQuizRequest>