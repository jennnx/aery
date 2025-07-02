import type { AppContext } from '$/core/app/types';
import type { User as WorkOSUser } from '@workos-inc/node';
import type { Context } from 'hono';
import { vi } from 'vitest';

// Mock data factories
export function createMockWorkOSUser(
  overrides: Partial<WorkOSUser> = {}
): WorkOSUser {
  return {
    object: 'user',
    id: 'user_01HQJVMQFS2H7MZQH6ZGD9MSAZ',
    email: 'test@example.com',
    emailVerified: true,
    profilePictureUrl: null,
    firstName: 'Test',
    lastName: 'User',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  } as WorkOSUser;
}

// Create WorkOS mock instance
export function createMockWorkOS() {
  return {
    userManagement: {
      getAuthorizationUrl: vi.fn(),
      authenticateWithCode: vi.fn(),
      updateUser: vi.fn(),
      loadSealedSession: vi.fn(),
    },
  };
}

// Create mock session object for WorkOS
export function createMockSession() {
  return {
    authenticate: vi.fn(),
    refresh: vi.fn(),
    getLogoutUrl: vi.fn(),
  };
}

// Create BusinessProfileService mock
export function createMockBusinessProfileService() {
  return {
    findOrCreateForUser: vi.fn(),
    clearActive: vi.fn(),
  };
}

// Create mock Hono Context for testing
interface MockContextOptions {
  query?: Record<string, string | undefined>;
}

export function createMockContext(
  options: MockContextOptions = {}
): Context<AppContext> {
  const { query = {} } = options;

  return {
    req: {
      query: vi.fn((key: string) => query[key]),
    } as unknown as Context<AppContext>['req'],
  } as unknown as Context<AppContext>;
}

// Create mock Prisma user
export function createMockPrismaUser(overrides = {}) {
  return {
    id: 'user-123',
    workosId: 'user_01HQJVMQFS2H7MZQH6ZGD9MSAZ',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    profilePictureUrl: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}
