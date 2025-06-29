import { test as base } from '@playwright/test';
import type { Page, BrowserContext } from '@playwright/test';
import { createAuthenticatedContext } from '../helpers/auth.helper';
import { TEST_USERS } from '../helpers/test-users';
import type { TestUser } from '../helpers/auth.helper';

// Define custom fixtures
export type AuthFixtures = {
  authenticatedPage: Page;
  testUser: TestUser;
  adminUser: TestUser;
  authenticatedContext: BrowserContext;
};

// Extend base test with auth fixtures
export const authTest = base.extend<AuthFixtures>({
  // Use pre-seeded regular test user
  // oxlint-disable-next-line no-empty-pattern
  testUser: async ({}, use: (value: TestUser) => Promise<void>) => {
    await use(TEST_USERS.regularUser);
  },

  // Use pre-seeded admin test user  
  // oxlint-disable-next-line no-empty-pattern
  adminUser: async ({}, use: (value: TestUser) => Promise<void>) => {
    await use(TEST_USERS.adminUser);
  },

  // Create an authenticated browser context
  authenticatedContext: async ({ browser, testUser }, use) => {
    const context = await createAuthenticatedContext(browser, testUser);
    await use(context);
    await context.close();
  },

  // Create an authenticated page
  authenticatedPage: async ({ authenticatedContext }, use) => {
    const page = await authenticatedContext.newPage();
    await use(page);
    await page.close();
  },
});

// Export expect for convenience
export { expect } from '@playwright/test';