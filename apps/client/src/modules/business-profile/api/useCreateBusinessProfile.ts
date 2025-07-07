import { useMutation, useQueryCache } from '@pinia/colada'
import { client } from '@core/lib/client'
import { BUSINESS_PROFILE_QUERY_KEY } from './useBusinessProfile'
import { ME_QUERY_KEY } from '@/modules/auth/api/constants'

export function useCreateBusinessProfile() {
  const cache = useQueryCache()
  return useMutation({
    mutation: async ({ name, websiteUrl }: { name: string; websiteUrl: string }) => {
      const response = await client.api['business-profile'].$post({
        json: { name, websiteUrl },
      })
      if (!response.ok) {
        throw new Error('Failed to create business profile')
      }
      const { data } = await response.json()
      return data
    },
    onSettled: (data) => {
      if (data?.id) {
        cache.invalidateQueries({ key: BUSINESS_PROFILE_QUERY_KEY(data.id) })
        cache.invalidateQueries({ key: ME_QUERY_KEY }) // refresh auth queries possibly
      }
    },
  })
}
