import { useMutation, useQueryCache } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferRequestType } from 'hono/client'
import { QUIZ_QUERY_KEY } from './useQuiz'
import { z } from 'zod'
import { toast } from 'vue-sonner'
import { useChat } from '../composables/useChat'
import type { Ref } from 'vue'

type UpdateQuizRequest = InferRequestType<(typeof client.api)['quiz'][':id']['$put']>['json']

export function useUpdateQuiz(id: Ref<string>) {
  const cache = useQueryCache()
  const { appendMessage } = useChat(id)

  return useMutation({
    mutation: async (data: UpdateQuizRequest) => {
      const response = await client.api['quiz'][':id'].$put({
        param: { id: id.value },
        json: data,
      })
      if (!response.ok) {
        throw new Error('Failed to update quiz')
      }
      const { data: result } = await response.json()
      return result
    },
    onSettled: (data, error) => {
      if (error) {
        toast.error('Failed to update quiz')
      }

      if (data?.quiz && !data.deltaMessage) {
        toast.success('Changes saved')
      }

      if (data?.deltaMessage) {
        // Show the delta message in the chat
        // This must be serialized because of the date field.
        appendMessage(data.deltaMessage)
      }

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
