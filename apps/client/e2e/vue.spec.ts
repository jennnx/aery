import { test, expect } from '@playwright/test';

test.describe('Unauthenticated access', () => {
  test('visiting the root should redirect to the login page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Sign in');
    await expect(page.locator('a[data-method="google"]')).toBeVisible();
    await expect(page.getByText('Email')).toBeVisible();
  });

  test('attempting to access protected route redirects to login', async ({ page }) => {
    await page.goto('/dashboard');
    // Should redirect to WorkOS AuthKit login page
    await expect(page).toHaveURL(/authkit\.app/);
    await expect(page.locator('h1')).toHaveText('Sign in');
  });
});
