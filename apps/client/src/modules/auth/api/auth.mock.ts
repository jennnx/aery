import { http, HttpResponse } from 'msw'
import type { InferResponseType } from 'hono/client'
import { client } from '@/modules/core/lib/client'

// Extract the exact response type from the Hono client
type MeResponse = InferResponseType<typeof client.api.me.$get>

// Export handlers array following the new pattern
export const handlers = [
  http.get('*/api/me', () => {
    // Create a response that matches the exact type
    const response: MeResponse = {
      user: {
        id: 'test-user-123',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        workosId: 'test-workos-id',
        profilePictureUrl: null,
        createdAt: new Date('2024-01-01').toISOString(),
        updatedAt: new Date('2024-01-01').toISOString(),
      },
      sessionId: 'test-session-id',
      activeBusinessProfileId: 'test-profile-123', // Always a string due to ensureActiveBusinessProfile
      businessProfiles: [
        {
          id: 'test-profile-123',
          name: 'Test Business',
        },
      ],
    }

    return HttpResponse.json(response)
  }),
]
