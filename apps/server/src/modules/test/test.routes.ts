import { aery } from '$/core/app/factory';
import { setCookie } from 'hono/cookie';

const testRouter = aery()
  .use('*', async (c, next) => {
    if (c.get('env').E2E_TEST_MODE !== 'true') {
      return c.notFound();
    }
    await next();
  })
  .get('/login/:userId', async c => {
    const userId = c.req.param('userId');

    // Whitelist of valid test users
    const validTestUsers = [
      'e2e-test-user-regular',
      'e2e-test-user-admin',
      'e2e-test-user-secondary',
    ];

    if (!validTestUsers.includes(userId)) {
      return c.text('Invalid test user', 400);
    }

    console.log(`🧪 E2E Test Mode: Logging in as test user ${userId}`);

    // Set the test auth cookie
    setCookie(c, 'test-auth-user-id', userId, {
      path: '/',
      httpOnly: true,
      secure: false, // localhost
      sameSite: 'lax',
    });

    // Redirect to client
    return c.redirect(c.get('env').AERY_CLIENT_URL);
  });

export default testRouter;
