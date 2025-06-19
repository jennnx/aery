import { useMutation } from '@pinia/colada'
import { client } from '@core/lib/client'
import { type BusinessProfile, useAuth } from '@auth/stores/auth.store'

export function useDeleteBusinessProfile() {
  const auth = useAuth()

  return useMutation({
    mutation: async (profileId: string) => {
      const response = await client.api['business-profile'][':id'].$delete({
        param: { id: profileId },
      })
      if (!response.ok) {
        throw new Error('Failed to delete business profile')
      }
      return profileId
    },
    onSuccess: async (deletedProfileId) => {
      const newProfiles = auth.businessProfiles.filter(
        (p: BusinessProfile) => p.id !== deletedProfileId,
      )
      auth.businessProfiles = newProfiles

      if (auth.activeBusinessProfileId === deletedProfileId) {
        const nextProfileId = newProfiles[0]?.id ?? null
        auth.activeBusinessProfileId = nextProfileId
        if (nextProfileId) {
          await auth.setActiveBusinessProfile(nextProfileId)
        }
      }
    },
    onError: (error) => {
      // TODO: show a toast notification
      console.error('Failed to delete business profile', error)
    },
  })
} 