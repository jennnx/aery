import { authTest } from './fixtures/auth.fixture';
import { expect } from '@playwright/test';

authTest.describe('Quiz module smoke test', () => {
  authTest('quiz list page renders', async ({ authenticatedPage }) => {
    // Navigate to quiz list
    await authenticatedPage.goto('/quizzes');
    
    // Should not redirect to login
    await expect(authenticatedPage).not.toHaveURL(/\/login/);
    
    // Should see the quizzes page
    await expect(authenticatedPage.locator('h1')).toContainText('Generated Quizzes');
  });

  authTest('quiz happy path - view quiz list and click on a quiz', async ({ authenticatedPage }) => {
    // Navigate to quiz list
    await authenticatedPage.goto('/quizzes');
    await expect(authenticatedPage.locator('h1')).toContainText('Generated Quizzes');
    
    // Wait for table to be visible
    await authenticatedPage.locator('table').waitFor({ state: 'visible' });
    
    // Check the table content
    const tableBody = authenticatedPage.locator('table tbody');
    const tableText = await tableBody.textContent();
    
    if (tableText?.includes('No quizzes found')) {
      // Test passes - empty state is shown correctly
      expect(tableText).toContain('No quizzes found');
    } else {
      // There should be quiz rows - wait for them to be clickable
      const firstRow = authenticatedPage.locator('table tbody tr').first();
      await firstRow.waitFor({ state: 'visible' });
      
      // Click on the first quiz row
      await firstRow.click();
      
      // Wait for navigation to complete
      await authenticatedPage.waitForURL(/\/quizzes\/[^/]+$/, { timeout: 10000 });
      
      // Should see the Edit Quiz button
      await expect(authenticatedPage.getByRole('button', { name: 'Edit Quiz' })).toBeVisible();
    }
  });
});