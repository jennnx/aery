import { useMutation } from '@pinia/colada'
import { client } from '@core/lib/client'

export function useVerifyBusinessUrl() {
  return useMutation({
    mutation: async ({ url }: { url: string }) => {
      const response = await client.api['business-profile']['verify-url'].$post({
        json: { url },
      })
      if (!response.ok) {
        throw new Error('Failed to verify URL')
      }
      const { data } = await response.json()
      return data
    },
  })
} 