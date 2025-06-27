import { test, expect } from '@playwright/test';

// See here how to get started:
// https://playwright.dev/docs/intro
test('visiting the root should redirect to the login page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Sign in');
  await expect(page.locator('a[data-method="google"]')).toBeVisible();
  await expect(page.getByText('Email')).toBeVisible();
})
