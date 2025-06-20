import { useMutation, useQuery, useQueryCache } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { Ref } from 'vue'
import { computed } from 'vue'

export const BUSINESS_PROFILE_SUMMARY_QUERY_KEY = (id: string) => ['business-profile-summary', id]

export function useBusinessProfileSummary(profileId: Ref<string | null>) {
  const cache = useQueryCache()

  const query = useQuery({
    key: () => BUSINESS_PROFILE_SUMMARY_QUERY_KEY(profileId.value!),
    enabled: () => !!profileId.value,
    query: async () => {
      if (!profileId.value) throw new Error('No profileId provided')

      const res = await client.api['business-profile'][':id'].$get({
        param: { id: profileId.value },
      })

      if (!res.ok) throw new Error('Failed to fetch business profile')
      const result = await res.json()
      if (!result.ok) {
        const errorResult = result; 
        throw new Error(errorResult.error.message);
      }

      return result.data
    },
  })

  const regenerateMutation = useMutation({
    mutation: async (id: string) => {
      const res = await client.api['business-profile'][':id']['regenerate-summary'].$post({
        param: { id },
      })
      if (!res.ok) throw new Error('Failed to regenerate summary')
      const result = await res.json()
      if (!result.ok) {
        const errorResult = result as { ok: false; error: { message: string } };
        throw new Error(errorResult.error.message)
      }
      return result.data
    },
    onSuccess: (data) => {
      if (data) {
        cache.invalidateQueries({ key: BUSINESS_PROFILE_SUMMARY_QUERY_KEY(data.id) })
      }
    },
  })

  return {
    profile: query.data,
    isLoading: computed(() => query.asyncStatus.value === 'loading'),
    isRegenerating: computed(() => regenerateMutation.asyncStatus.value === 'loading'),
    regenerateSummary: regenerateMutation.mutate,
  }
} 