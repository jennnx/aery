import { useMutation } from '@pinia/colada'
import { client } from '@core/lib/client'

export function useStartProfilingJob() {
  return useMutation({
    mutation: async ({ id }: { id: string }) => {
      const response = await client.api['business-profile'][':id']['start-profiling'].$post({
        param: { id },
      })
      if (!response.ok) {
        throw new Error('Failed to start profiling job')
      }
      const data = await response.json()
      if (!data.ok) {
        throw new Error('Failed to start profiling job')
      }
      return data.data
    },
  })
}
