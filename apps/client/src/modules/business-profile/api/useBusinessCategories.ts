import { defineQuery, useQuery } from '@pinia/colada'
import { client } from '@core/lib/client'

export const BUSINESS_CATEGORIES_QUERY_KEY = ['businessCategories'] as const

export const useBusinessCategories = defineQuery(() => {
  return useQuery({
    key: BUSINESS_CATEGORIES_QUERY_KEY,
    query: async () => {
      const response = await client.api['business-profile'].categories.$get()
      if (!response.ok) {
        throw new Error('Failed to fetch categories')
      }
      return (await response.json()).data
    },
  })
} )
