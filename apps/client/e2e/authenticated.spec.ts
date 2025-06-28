import { authTest } from './fixtures/auth.fixture';
import { loginAs, logout, isAuthenticated } from './helpers/auth.helper';
import { test, expect } from '@playwright/test';
import { TEST_USERS } from './helpers/test-users';

authTest.describe('Authenticated user flows', () => {
  authTest('should access dashboard when authenticated', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');
    
    // Should not redirect to login
    await expect(authenticatedPage).not.toHaveURL(/\/login/);
    
    // Should see personalized dashboard greeting
    await expect(authenticatedPage.locator('h1')).toContainText('Good morning, Test!');
  });

  authTest('should maintain authentication across page navigations', async ({ authenticatedPage }) => {
    // Navigate to different protected pages
    await authenticatedPage.goto('/dashboard');
    const isDashboardAuth = await isAuthenticated(authenticatedPage);
    expect(isDashboardAuth).toBe(true);
    
    await authenticatedPage.goto('/business-profiles');
    const isBusinessProfilesAuth = await isAuthenticated(authenticatedPage);
    expect(isBusinessProfilesAuth).toBe(true);
    
    // Auth cookie should persist
    await expect(authenticatedPage).not.toHaveURL(/\/login/);
  });

  authTest('should show user information when authenticated', async ({ authenticatedPage, testUser }) => {
    await authenticatedPage.goto('/dashboard');
    
    // Should see personalized greeting with user's first name
    await expect(authenticatedPage.locator('h1')).toContainText(testUser.firstName);
  });
});

test.describe('Authentication state management', () => {
  test('should be able to login and logout', async ({ page }) => {
    // Use pre-seeded test user
    const user = TEST_USERS.regularUser;

    // Start unauthenticated
    await page.goto('/');
    const isInitialAuth = await isAuthenticated(page);
    expect(isInitialAuth).toBe(false);
    
    // Login
    await loginAs(page, user);
    await page.goto('/dashboard');
    await expect(page).not.toHaveURL(/\/login/);
    const isLoggedInAuth = await isAuthenticated(page);
    expect(isLoggedInAuth).toBe(true);
    
    // Logout
    await logout(page);
    await page.goto('/dashboard');
    // Should redirect to WorkOS AuthKit after logout
    await expect(page).toHaveURL(/authkit\.app/);
    const isLoggedOutAuth = await isAuthenticated(page);
    expect(isLoggedOutAuth).toBe(false);
  });
});

authTest.describe('Multi-user scenarios', () => {
  authTest('different users should have isolated sessions', async ({ browser, testUser, adminUser }) => {
    // Create two separate browser contexts for different users
    const userContext = await browser.newContext();
    const adminContext = await browser.newContext();

    try {
      // Login as regular user in first context
      const userPage = await userContext.newPage();
      await loginAs(userPage, testUser);
      await userPage.goto('/dashboard');
      await expect(userPage.locator('h1')).toContainText(testUser.firstName);

      // Login as admin in second context
      const adminPage = await adminContext.newPage();
      await loginAs(adminPage, adminUser);
      await adminPage.goto('/dashboard');
      await expect(adminPage.locator('h1')).toContainText(adminUser.firstName);

      // Verify isolation - each should see their own greeting
      await expect(userPage.locator('h1')).toContainText(testUser.firstName);
      await expect(adminPage.locator('h1')).toContainText(adminUser.firstName);
    } finally {
      await userContext.close();
      await adminContext.close();
    }
  });
});