import { useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { Ref } from 'vue'

export const PROFILING_STATUS_QUERY_KEY = (id: string | null) => ['profilingStatus', id]

export function useProfilingStatus(
  profileId: Ref<string | null>,
  options: { enabled: Ref<boolean> },
) {
  return useQuery({
    // Key and Enabled must be passed in as functions to let the query know these are reactive values
    key: () => PROFILING_STATUS_QUERY_KEY(profileId.value),
    enabled: options.enabled,
    staleTime: 1500,
    autoRefetch: options.enabled,
    retry: {
      retry: 3,
    },
    query: async () => {
      if (!profileId.value) throw new Error('No profileId')
      const response = await client.api['business-profile'][':id']['profiling-status'].$get({
        param: { id: profileId.value },
      })
      if (!response.ok) {
        throw new Error('Failed to fetch profiling status')
      }
      const { data } = await response.json()
      return data
    },
  })
}
