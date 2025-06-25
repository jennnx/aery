import { useQuery, useMutation, useQueryCache } from '@pinia/colada'
import type { Ref } from 'vue'
import { client } from '@core/lib/client'
import type { InferRequestType } from 'hono/client'
import z from 'zod'

export const BUSINESS_PROFILE_QUERY_KEY = (id: string | null) => ['businessProfile', id ?? '']

export type BusinessProfileDetails = Awaited<ReturnType<typeof useBusinessProfile>>['data']

export function useBusinessProfile(profileId: Ref<string | null>) {
  return useQuery({
    key: () => BUSINESS_PROFILE_QUERY_KEY(profileId.value),
    enabled: !!profileId.value,
    query: async () => {
      if (!profileId.value) throw new Error('No profileId')
      const response = await client.api['business-profile'][':id'].$get({
        param: { id: profileId.value },
      })
      if (!response.ok) {
        throw new Error('Failed to fetch business profile')
      }
      const result = await response.json()
      if (!result.ok) {
        throw new Error('Failed to fetch business profile')
      }
      return result.data
    },
  })
}

// Unfortunately, our server only exports types, not the zod schemas.
// Thus, rather taking a schema and inferring the type, we have to
// Extract the type with helper functions then manually define the schema afterwards (inverse workflow).
export type UpdateBusinessProfile = InferRequestType<
  (typeof client.api)['business-profile'][':id']['$put']
>['json']
export const updateBusinessProfileSchema: z.ZodType<UpdateBusinessProfile> = z.object({
  name: z.string().min(1).optional(),
  logoUrl: z.string().nullable().optional(),
  websiteUrl: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  businessOverview: z.string().nullable().optional(),
  idealCustomerProfile: z.array(z.string()).optional(),
  productAndPricingSummary: z.string().nullable().optional(),
  brandVoiceTone: z.string().nullable().optional(),
})

export function useUpdateBusinessProfile() {
  const cache = useQueryCache()
  return useMutation({
    mutation: async ({ id, payload }: { id: string; payload: UpdateBusinessProfile }) => {
      const response = await client.api['business-profile'][':id'].$put({
        param: { id },
        json: payload,
      })
      if (!response.ok) {
        throw new Error('Failed to update business profile')
      }
      const result = await response.json()
      if (!result.ok) {
        throw new Error('Failed to update business profile')
      }
      return result.data
    },
    onSettled: (data) => {
      if (data) {
        cache.invalidateQueries({ key: BUSINESS_PROFILE_QUERY_KEY(data.id) })
      }
    },
  })
}
