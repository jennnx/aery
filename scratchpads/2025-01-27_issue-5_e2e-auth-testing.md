# E2E Authentication Testing Implementation Plan

**Issue:** [#5 - Set up authentication utilities for E2E testing](https://github.com/summon-aery/zen/issues/5)

## Research Summary

### Current Authentication Architecture

1. **WorkOS Integration**
   - Uses WorkOS for authentication with sealed sessions stored in cookies
   - Cookie name: `wos-session` (httpOnly, secure, sameSite='lax')
   - Sessions are encrypted/sealed by WorkOS using `WORKOS_COOKIE_PASSWORD`
   - No server-side session storage - WorkOS validates the sealed session
   - Sessions expire after 7 days, automatically refreshed on access

2. **Session Management**
   - Active business profile IDs stored in Redis: `session:{sessionId}:activeProfileId`
   - User lookup via `workosId` field in database
   - Auth guard middleware validates session on every protected route

3. **Auth Flow**
   - Login: Redirects to WorkOS → callback sets sealed session cookie
   - Each request: `authGuard` validates session, refreshes if needed
   - Logout: Revokes session and clears cookies

### Playwright Authentication Capabilities

1. **Browser Context Isolation** - Tests run in isolated contexts
2. **Storage State Management** - Save/load cookies, localStorage, IndexedDB
3. **Authentication State Persistence** - Reuse auth state across tests
4. **Multiple Role Support** - Different auth states for different test scenarios

### E2E Auth Testing Best Practices

1. **Avoid Real OAuth Flows** - Mock authentication for speed and reliability
2. **Session Caching** - Reuse sessions to avoid repeated auth
3. **Storage State** - Use Playwright's storage state feature
4. **Security** - Never commit auth files to git

## Challenges with WorkOS Sealed Sessions

The main challenge is that WorkOS uses **sealed sessions** which are encrypted cookies that can only be validated by WorkOS itself. This presents unique challenges:

1. **Cannot Create Valid Sessions Manually** - We can't forge a valid sealed session
2. **Requires WorkOS API** - Session validation requires WorkOS API calls
3. **Complex Mocking** - Need to mock both cookie handling and WorkOS client

## Proposed Solution

### Approach 1: Mock at the Middleware Level (Recommended)

Create a test-specific auth middleware that bypasses WorkOS in test environments:

```typescript
// apps/client/e2e/helpers/auth.helper.ts
export async function setupAuthenticatedState(page: Page, userId: string) {
  // Set a test cookie that our test middleware will recognize
  await page.context().addCookies([{
    name: 'test-auth',
    value: userId,
    domain: 'localhost',
    path: '/',
    httpOnly: true,
    secure: false, // localhost
    sameSite: 'Lax'
  }]);
}
```

Then modify the auth middleware to check for test mode:

```typescript
// In authGuard middleware
if (process.env.NODE_ENV === 'test' && getCookie(c, 'test-auth')) {
  // Skip WorkOS validation and use test user
  const testUserId = getCookie(c, 'test-auth');
  const user = await c.get('prisma').user.findUnique({
    where: { id: testUserId }
  });
  // Set context variables
  c.set('user', user);
  c.set('sessionId', `test-session-${testUserId}`);
  // ... continue
}
```

### Approach 2: Mock WorkOS Client (Alternative)

Mock the WorkOS client to return predetermined responses:

```typescript
// Test setup
vi.mock('@workos-inc/node', () => ({
  WorkOS: vi.fn().mockImplementation(() => ({
    userManagement: {
      loadSealedSession: () => ({
        authenticate: () => ({ authenticated: true, user: { id: 'test-workos-id' }, sessionId: 'test-session' }),
        refresh: () => ({ authenticated: true, sealedSession: 'test-sealed', sessionId: 'test-session' })
      })
    }
  }))
}));
```

### Approach 3: Real WorkOS Test Account (Not Recommended)

Use a real WorkOS test account, but this has drawbacks:
- Slower tests
- External dependency
- Rate limits
- Complexity in CI/CD

## Implementation Plan

### Phase 1: Core Test Infrastructure

1. **Create Test User Factory**
   ```typescript
   // apps/server/test/factories/user.factory.ts
   export function createTestUser(overrides?: Partial<User>): User
   ```

2. **Create Auth Test Helpers**
   ```typescript
   // apps/client/e2e/helpers/auth.helper.ts
   export async function loginAs(page: Page, user: User): Promise<void>
   export async function logout(page: Page): Promise<void>
   export async function createAuthenticatedContext(browser: Browser, user: User): Promise<BrowserContext>
   ```

3. **Modify Auth Middleware for Test Mode**
   - Add conditional logic to bypass WorkOS in test environment
   - Use test cookies to identify test sessions

### Phase 2: Playwright Integration

1. **Global Setup File**
   ```typescript
   // apps/client/e2e/global-setup.ts
   export default async function globalSetup() {
     // Create test users in database
     // Set up test environment variables
   }
   ```

2. **Auth Fixtures**
   ```typescript
   // apps/client/e2e/fixtures/auth.fixture.ts
   export const authTest = test.extend<{
     authenticatedPage: Page;
     testUser: User;
   }>({
     // Fixture implementation
   });
   ```

### Phase 3: Test Examples

1. **Authenticated Route Test**
   ```typescript
   authTest('should access dashboard when authenticated', async ({ authenticatedPage }) => {
     await authenticatedPage.goto('/dashboard');
     await expect(authenticatedPage.locator('h1')).toContainText('Dashboard');
   });
   ```

2. **Multi-Role Test**
   ```typescript
   test('should handle different user roles', async ({ browser }) => {
     const adminContext = await createAuthenticatedContext(browser, adminUser);
     const userContext = await createAuthenticatedContext(browser, regularUser);
     // Test different permissions
   });
   ```

## Benefits of This Approach

1. **Fast** - No real OAuth flows or API calls
2. **Reliable** - No external dependencies
3. **Flexible** - Easy to test different user states
4. **Secure** - No real credentials in tests
5. **CI-Friendly** - Works in any environment

## Next Steps

1. Implement test user factory
2. Create auth helper functions
3. Modify auth middleware for test mode
4. Create Playwright fixtures
5. Write example tests
6. Document usage for team