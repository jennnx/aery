import type { User } from '$/generated/prisma';
import { faker } from '@faker-js/faker';

/**
 * Create a test user object with realistic fake data
 * @param overrides - Partial user properties to override defaults
 * @returns A complete User object
 */
export function createTestUser(overrides: Partial<User> = {}): User {
  const firstName = overrides.firstName ?? faker.person.firstName();
  const lastName = overrides.lastName ?? faker.person.lastName();
  const email =
    overrides.email ?? faker.internet.email({ firstName, lastName });

  return {
    id: faker.string.uuid(),
    workosId: `test_workos_${faker.string.alphanumeric(16)}`,
    email,
    firstName,
    lastName,
    profilePictureUrl: faker.image.avatar(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * Create multiple test users
 * @param count - Number of users to create
 * @param overrides - Partial user properties to apply to all users
 * @returns Array of User objects
 */
export function createTestUsers(
  count: number,
  overrides: Partial<User> = {}
): User[] {
  return Array.from({ length: count }, () => createTestUser(overrides));
}

/**
 * Create a test user with a specific role
 * Useful for testing authorization scenarios
 */
export function createAdminUser(overrides: Partial<User> = {}): User {
  return createTestUser({
    ...overrides,
    email: overrides.email ?? 'admin@test.aery.io',
  });
}

export function createRegularUser(overrides: Partial<User> = {}): User {
  return createTestUser({
    ...overrides,
    email: overrides.email ?? 'user@test.aery.io',
  });
}
