import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'
import { computed, toValue } from 'vue'
import type { MaybeRef } from 'vue'

export const useQuizQueryKey = (id: MaybeRef<string | undefined>) => {
  const unwrappedId = toValue(id)
  return unwrappedId ? ['quizzes', unwrappedId] : ['quizzes']
}

export type QuizDetail = InferResponseType<
  (typeof client.api.quiz)[':id']['$get']
>['data']

export function useQuiz(id: MaybeRef<string | undefined>) {
  const enabled = computed(() => !!toValue(id))
  return useQuery({
    key: () => useQuizQueryKey(id),
    query: async () => {
      const unwrappedId = toValue(id)
      if (!unwrappedId) {
        // Should not happen with enabled=false but for type safety
        return null
      }
      const response = await client.api.quiz[':id'].$get({
        param: { id: unwrappedId },
      })
      if (!response.ok) {
        throw new Error('Failed to fetch quiz')
      }
      const { data } = await response.json()
      return data
    },
    enabled,
  })
} 