import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'

export const QUIZ_IDEAS_QUERY_KEY = ['quizIdeas'] as const

export type QuizIdea = InferResponseType<(typeof client.api)['quiz-idea']['$get']>['data'][number]

export function useQuizIdeas() {
  return useQuery({
    key: QUIZ_IDEAS_QUERY_KEY,
    query: async () => {
      const response = await client.api['quiz-idea'].$get()
      if (!response.ok) {
        throw new Error('Failed to fetch quiz ideas')
      }
      const { data } = await response.json()
      return data
    },
  })
}
