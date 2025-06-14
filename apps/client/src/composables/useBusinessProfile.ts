import { useQuery, useMutation, useQueryCache } from '@pinia/colada'
import { client } from '@/lib/client'

export const BUSINESS_PROFILE_QUERY_KEY = (id: string | null) => ['businessProfile', id]

export function useBusinessProfile(profileId: string | null) {
  return useQuery({
    key: BUSINESS_PROFILE_QUERY_KEY(profileId || ''),
    enabled: !!profileId,
    query: async () => {
      if (!profileId) throw new Error('No profileId')
      const response = await client.api['business-profile'][':id'].$get({ param: { id: profileId } })
      if (!response.ok) {
        throw new Error('Failed to fetch business profile')
      }
      const { data } = await response.json() as { data: any }
      return data
    },
  })
}

export function useUpdateBusinessProfile() {
  const cache = useQueryCache()
  return useMutation({
    mutation: async ({ id, payload }: { id: string; payload: Record<string, unknown> }) => {
      const response = await client.api['business-profile'][':id'].$put({
        param: { id },
        json: payload,
      })
      if (!response.ok) {
        throw new Error('Failed to update business profile')
      }
      const { data } = await response.json() as { data: any }
      return data
    },
    onSettled: (data: any) => {
      if (data) {
        cache.invalidateQueries({ key: BUSINESS_PROFILE_QUERY_KEY(data.id) })
      }
    },
  })
} 