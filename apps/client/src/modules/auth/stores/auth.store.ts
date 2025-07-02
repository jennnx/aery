import { defineStore } from 'pinia'
import { useQueryCache } from '@pinia/colada'
import { client } from '@core/lib/client'
import type { InferResponseType } from 'hono/client'

export type User = InferResponseType<typeof client.api.me.$get>['user']
export type SessionId = InferResponseType<typeof client.api.me.$get>['sessionId']
export type BusinessProfile = InferResponseType<
  typeof client.api.me.$get
>['businessProfiles'][number]

export const useAuth = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    sessionId: null as SessionId | null,
    activeBusinessProfileId: null as string | null,
    businessProfiles: [] as BusinessProfile[],
    isInitialized: false,
  }),

  getters: {
    isAuthenticated: (state): boolean => state.user !== null,
    activeBusinessProfile: (state): BusinessProfile | null => {
      return state.businessProfiles.find((bp) => bp.id === state.activeBusinessProfileId) ?? null
    },
  },

  actions: {
    /**
     * Redirects to the login page via window.location.href.
     * @param redirectPath - Optional, the path to redirect to after login.
     */
    redirectToLogin(redirectPath?: string) {
      const loginUrl = client.auth.login.$url()
      const url = new URL(loginUrl)

      if (redirectPath) {
        url.searchParams.set('redirect_uri', redirectPath)
      }

      window.location.href = url.toString()
    },

    async initialize() {
      try {
        const response = await client.api.me.$get()
        if (!response.ok) {
          // Any 401s are handled by the global fetch hook in `client.ts`,
          // which will trigger a login redirect. For other errors,
          // we just clear auth state and let the app show a logged-out state.
          this.redirectToLogin()
          return
        }

        const {
          user: userData,
          sessionId: sessionIdData,
          businessProfiles,
          activeBusinessProfileId,
        } = await response.json()
        this.user = userData
        this.sessionId = sessionIdData
        this.isInitialized = true
        this.businessProfiles = businessProfiles
        this.activeBusinessProfileId = activeBusinessProfileId
      } catch (error) {
        console.error(error)
        this.redirectToLogin()
      }
    },

    clearAuth() {
      this.user = null
      this.sessionId = null
    },

    /**
     * Logs out the user by making a request to the logout endpoint.
     * Clears the auth state and redirects to the login page.
     */
    async logOut() {
      /**
       * The server logout endpiont redirects the user to WorkOS via a 302
       * This means we don't need to clear auth state, since browser redirects will
       * destroy the Javascript context.
       */
      window.location.href = new URL(client.auth.logout.$url()).toString()
    },

    /**
     * Switch the user's active business profile both locally and on the server.
     * @param profileId - The business profile ID to switch to
     */
    async setActiveBusinessProfile(profileId: string) {
      if (this.activeBusinessProfileId === profileId) {
        return
      }

      try {
        const response = await client.api['business-profile'][':id']['set-active'].$post({
          param: { id: profileId },
        })

        if (!response.ok) {
          throw new Error('Failed to set active business profile')
        }

        this.activeBusinessProfileId = profileId

        // Invalidate all queries when switching business profiles
        const queryCache = useQueryCache()
        queryCache.invalidateQueries({ active: null })
      } catch (error) {
        console.error(error)
      }
    },
  },
})
