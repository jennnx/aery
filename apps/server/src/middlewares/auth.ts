import type { AppContext } from '$/core/app/types';
import { AuthError } from '$/core/infrastructure/errors';
import { safe } from '$/core/infrastructure/safe';
import { ActiveProfileService } from '$/modules/business-profile/active-profile.service';
import { BusinessProfileService } from '$/modules/business-profile/business-profile.service';
import { WorkOS } from '@workos-inc/node';
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

type AuthenticationResult = {
  authenticated: true;
  sessionId: string;
  user: {
    id: string;
  };
};

/**
 * Authenticates a session with automatic refresh on expiration
 * @returns Valid authentication result
 * @throws AuthError if authentication fails
 */
async function authenticateWithRefresh(
  c: Context<AppContext>,
  session: ReturnType<WorkOS['userManagement']['loadSealedSession']>
): Promise<AuthenticationResult> {
  // Try initial authentication
  const authResult = await session.authenticate();

  if (authResult.authenticated) {
    return authResult;
  }

  // Don't attempt refresh if there's no session cookie
  if (authResult.reason === 'no_session_cookie_provided') {
    deleteCookie(c, 'wos-session');
    throw new AuthError('Authentication required');
  }

  // Attempt to refresh the expired session
  const [refreshOk, refreshResult] = await safe(
    session.refresh({
      cookiePassword: c.get('env').WORKOS_COOKIE_PASSWORD,
    })
  );

  if (!refreshOk) {
    c.get('logger').error(
      {
        requestId: c.get('requestId'),
        error: refreshResult,
      },
      'Failed to refresh session'
    );
    deleteCookie(c, 'wos-session');
    throw new AuthError('Session refresh failed');
  }

  if (!refreshResult.authenticated || !refreshResult.sealedSession) {
    deleteCookie(c, 'wos-session');
    throw new AuthError('Session refresh failed');
  }

  // Happy path: Update cookie with new sealed session
  setCookie(c, 'wos-session', refreshResult.sealedSession, {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });

  // Return the refreshed authentication data
  return refreshResult;
}

/**
 * Middleware to authenticate a request with WorkOS.
 * This middleware sets the following context values:
 * - user: The authenticated user
 * - sessionId: The WorkOS session ID
 * - activeBusinessProfileId: The ID of the active business profile
 *
 * If the user is not found, or if the session is invalid, the middleware will throw an AuthError and clear the session cookie.
 * ! It's critical that this middleware is...
 *   ! - called before any routes that require authentication
 *   ! - NOT called on the `/auth` routes, since we want to allow unauthenticated access to these routes
 */
export const authGuard = (): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
    // E2E Test Mode: Check for test authentication cookie
    if (c.get('env').E2E_TEST_MODE === 'true') {
      const testUserId = getCookie(c, 'test-auth-user-id');
      if (testUserId) {
        const user = await c.get('prisma').user.findUnique({
          where: { id: testUserId },
        });

        if (!user) {
          throw new AuthError('Test user not found');
        }

        // Set context for downstream handlers with test values
        c.set('user', user);
        c.set('sessionId', `test-session-${user.id}`);
        const activeBusinessProfileId = await ensureActiveBusinessProfileId(c);
        c.set('activeBusinessProfileId', activeBusinessProfileId);

        await next();
        return;
      }
    }

    const sessionCookie = getCookie(c, 'wos-session');
    if (!sessionCookie) {
      throw new AuthError('Authentication required');
    }

    const workos = new WorkOS(c.get('env').WORKOS_API_KEY, {
      clientId: c.get('env').WORKOS_CLIENT_ID,
    });

    const session = workos.userManagement.loadSealedSession({
      sessionData: sessionCookie,
      cookiePassword: c.get('env').WORKOS_COOKIE_PASSWORD,
    });

    // Attempt authentication. NOTE: If authentication/refresh fails, the cookie will be deleted and an AuthError will be thrown.
    const authResult = await authenticateWithRefresh(c, session);

    // Find user in our database
    const user = await c.get('prisma').user.findUnique({
      where: {
        workosId: authResult.user.id,
      },
    });

    if (!user) {
      c.get('logger').error(
        {
          requestId: c.get('requestId'),
          workosId: authResult.user.id,
        },
        'User not found, but authenticated via WorkOS'
      );
      throw new AuthError('User not found');
    }

    // Set context for downstream handlers
    c.set('user', user);
    c.set('sessionId', authResult.sessionId);
    const activeBusinessProfileId = await ensureActiveBusinessProfileId(c);
    c.set('activeBusinessProfileId', activeBusinessProfileId);

    await next();
  };
};

const ensureActiveBusinessProfileId = async (c: Context<AppContext>) => {
  const user = c.get('user');
  const sessionId = c.get('sessionId');
  const logger = c.get('logger');
  const redis = c.get('redis');
  const prisma = c.get('prisma');

  const activeProfileService = new ActiveProfileService(redis, logger);
  const businessProfileService = new BusinessProfileService(
    prisma,
    logger,
    redis
  );
  const activeBusinessProfileId = await activeProfileService.get(sessionId);

  if (activeBusinessProfileId) {
    const profile = await businessProfileService.findById(
      user.id,
      activeBusinessProfileId
    );
    if (profile) {
      // On a successful profile query, we auto-refresh the expiry
      return activeBusinessProfileId;
    }
  }

  const businessProfile =
    await businessProfileService.findOrCreateForUser(user);
  await activeProfileService.set(sessionId, businessProfile.id);
  return businessProfile.id;
};
