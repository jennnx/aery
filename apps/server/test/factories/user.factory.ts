import type { User } from '$/generated/prisma/client';
import { faker } from '@faker-js/faker';
import { Factory } from 'fishery';

/**
 * User factory using Fishery
 */
const userFactory = Factory.define<User>(({ onCreate }) => {
  onCreate(user => user);

  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();

  return {
    id: faker.string.uuid(),
    workosId: `test_workos_${faker.string.alphanumeric(16)}`,
    email: faker.internet.email({ firstName, lastName }),
    firstName,
    lastName,
    profilePictureUrl: faker.image.avatar(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
});

/**
 * Create a test user object with realistic fake data
 * @param overrides - Partial user properties to override defaults
 * @returns A complete User object
 */
export function createTestUser(overrides: Partial<User> = {}): User {
  return userFactory.build(overrides);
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
  return userFactory.buildList(count, overrides);
}

/**
 * Create a test user with a specific role
 * Useful for testing authorization scenarios
 */
export function createAdminUser(overrides: Partial<User> = {}): User {
  return userFactory.build({
    email: 'admin@test.aery.io',
    ...overrides,
  });
}

export function createRegularUser(overrides: Partial<User> = {}): User {
  return userFactory.build({
    email: 'user@test.aery.io',
    ...overrides,
  });
}
