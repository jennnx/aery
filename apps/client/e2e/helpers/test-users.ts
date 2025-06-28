/**
 * Test user IDs that should be pre-seeded in the database
 * These users are used for E2E authentication testing
 */

export const TEST_USERS = {
  // Regular user for basic authenticated flows
  regularUser: {
    id: 'e2e-test-user-regular',
    email: 'test-user@example.com',
    firstName: 'Test',
    lastName: 'User',
  },
  
  // Admin user for testing admin-specific features
  adminUser: {
    id: 'e2e-test-user-admin',
    email: 'test-admin@example.com',
    firstName: 'Test',
    lastName: 'Admin',
  },
  
  // Secondary user for multi-user scenarios
  secondaryUser: {
    id: 'e2e-test-user-secondary',
    email: 'test-user2@example.com',
    firstName: 'Test',
    lastName: 'User2',
  },
} as const;

export type TestUserId = keyof typeof TEST_USERS;
export type TestUser = typeof TEST_USERS[TestUserId];