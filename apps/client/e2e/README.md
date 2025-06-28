# E2E Authentication Testing

This directory contains end-to-end tests for the Aery application using Playwright.

## Authentication Testing Setup

We've implemented a test-mode authentication system that allows E2E tests to bypass WorkOS authentication while still testing authenticated flows.

### How It Works

1. **Test Mode Detection**: When `E2E_TEST_MODE=true` is set, the auth middleware checks for a special test cookie instead of WorkOS sessions.

2. **Test Cookie**: Tests set a `test-auth-user-id` cookie containing the user ID to authenticate as.

3. **Pre-seeded Test Users**: Test users must be pre-seeded in the database. See `test-users.ts` for the expected user IDs.

4. **No Database Access**: E2E tests never access the database directly - they only interact through the UI and API.

## Running Tests

### Important: Server Management

**If you have development servers running**, you must stop them before running E2E tests. Playwright needs to start the backend server with `E2E_TEST_MODE=true` enabled. If an existing server is running, it will be reused without the test mode, causing authentication to fail.

```bash
# Stop any running dev servers first
# Then run E2E tests
pnpm test:e2e

# Run tests in headed mode (see browser)
pnpm test:e2e --headed

# Run specific test file
pnpm test:e2e authenticated.spec.ts

# Debug tests
pnpm test:e2e --debug
```

## Writing Authenticated Tests

### Using Auth Fixtures

The easiest way to write authenticated tests is using our custom fixtures:

```typescript
import { authTest, expect } from './fixtures/auth.fixture';

authTest('should access protected route', async ({ authenticatedPage, testUser }) => {
  await authenticatedPage.goto('/dashboard');
  await expect(authenticatedPage.getByText(testUser.email)).toBeVisible();
});
```

### Manual Authentication

For more control, use the auth helpers directly:

```typescript
import { test } from '@playwright/test';
import { TEST_USERS } from './helpers/test-users';
import { loginAs } from './helpers/auth.helper';

test('manual auth test', async ({ page }) => {
  const user = TEST_USERS.regularUser;
  
  await loginAs(page, user);
  await page.goto('/dashboard');
  // Your test assertions
});
```

## Available Fixtures and Helpers

### Fixtures (auth.fixture.ts)

- `authenticatedPage`: A page with pre-authenticated user
- `testUser`: A test user created for the test
- `adminUser`: An admin test user
- `authenticatedContext`: A browser context with authentication

### Auth Helpers (auth.helper.ts)

- `loginAs(page, user)`: Authenticate as a specific user
- `logout(page)`: Clear authentication
- `isAuthenticated(page)`: Check if authenticated
- `createAuthenticatedContext(browser, user)`: Create pre-authenticated context

### Test Users (test-users.ts)

- `TEST_USERS.regularUser`: Pre-seeded regular user
- `TEST_USERS.adminUser`: Pre-seeded admin user  
- `TEST_USERS.secondaryUser`: Pre-seeded secondary user for multi-user tests

## Best Practices

1. **Use Pre-seeded Users**: Always use the test users defined in `test-users.ts`.

2. **No Database Access**: E2E tests should only interact through the browser and API.

3. **Test Isolation**: Each test should use different test users to avoid conflicts.

4. **True E2E**: Simulate real user behavior - no backend shortcuts.

## Environment Variables

The following environment variables are used:

- `E2E_TEST_MODE=true`: Enables test authentication mode in the backend

This is automatically set when running the backend server through Playwright's webServer configuration.

## Troubleshooting

### Tests failing with "User not found"

Ensure the test users are seeded in the database with the exact IDs specified in `test-users.ts`.

### Authentication not working

Check that `E2E_TEST_MODE=true` is set in the backend server. This should be automatic when running tests.

### Test user setup

Before running E2E tests, you must seed the test users in your database:

```bash
cd apps/server
pnpm db:seed
```

This will create the following test users:
- **Regular User**: ID `e2e-test-user-regular`, email `test-user@example.com`
- **Admin User**: ID `e2e-test-user-admin`, email `test-admin@example.com`
- **Secondary User**: ID `e2e-test-user-secondary`, email `test-user2@example.com`

The seed script is idempotent, so you can run it multiple times safely.

## CI/CD Setup

For continuous integration, make sure to seed the test users before running E2E tests:

```yaml
# Example GitHub Actions workflow
- name: Seed test users
  run: |
    cd apps/server
    pnpm db:seed
    
- name: Run E2E tests
  run: pnpm test:e2e
```

The seed script is designed to work in CI environments and will create the necessary test users automatically.