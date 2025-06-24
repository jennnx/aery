import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'

export type QuizIdeaGenerationDetail = InferResponseType<
  typeof client.api['quiz-idea']['generations'][':id']['$get']
>['data']

export function useQuizGeneration(id: string | undefined) {
  return useQuery({
    key: () => ['quizGeneration', id ?? 'unknown'],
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