import type { Page, BrowserContext, Browser } from '@playwright/test';

export interface TestUser {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}

/**
 * Set up authenticated state for a test user
 * This sets a test cookie that our test-mode auth middleware will recognize
 * 
 * @param page - The Playwright page instance
 * @param user - The test user to authenticate as
 */
export async function loginAs(page: Page, user: TestUser): Promise<void> {
  await page.context().addCookies([
    {
      name: 'test-auth-user-id',
      value: user.id,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false, // localhost doesn't use HTTPS
      sameSite: 'Lax',
    },
  ]);
}

/**
 * Clear authentication state
 * 
 * @param page - The Playwright page instance
 */
export async function logout(page: Page): Promise<void> {
  await page.context().clearCookies();
}

/**
 * Create a new browser context with authentication already set up
 * Useful for tests that need to start in an authenticated state
 * 
 * @param browser - The Playwright browser instance
 * @param user - The test user to authenticate as
 * @returns A new authenticated browser context
 */
export async function createAuthenticatedContext(
  browser: Browser,
  user: TestUser
): Promise<BrowserContext> {
  const context = await browser.newContext();
  
  await context.addCookies([
    {
      name: 'test-auth-user-id',
      value: user.id,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
    },
  ]);
  
  return context;
}

/**
 * Verify that a page is in an authenticated state
 * This is useful for test assertions
 * 
 * @param page - The Playwright page instance
 * @returns True if the page has authentication cookies
 */
export async function isAuthenticated(page: Page): Promise<boolean> {
  const cookies = await page.context().cookies();
  return cookies.some(cookie => cookie.name === 'test-auth-user-id');
}

/**
 * Get the current authenticated user ID from cookies
 * 
 * @param page - The Playwright page instance
 * @returns The user ID if authenticated, null otherwise
 */
export async function getAuthenticatedUserId(page: Page): Promise<string | null> {
  const cookies = await page.context().cookies();
  const authCookie = cookies.find(cookie => cookie.name === 'test-auth-user-id');
  return authCookie?.value ?? null;
}

/**
 * Helper to wait for authentication redirect
 * Useful when testing login/logout flows
 * 
 * @param page - The Playwright page instance
 * @param expectedUrl - The URL pattern to wait for
 */
export async function waitForAuthRedirect(
  page: Page,
  expectedUrl: string | RegExp
): Promise<void> {
  await page.waitForURL(expectedUrl, { timeout: 10000 });
}