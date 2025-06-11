import type { MiddlewareHandler } from 'hono';
import type { AppContext } from '$/core/types';
import { WorkOS } from '@workos-inc/node';
import { deleteCookie, getCookie } from 'hono/cookie';
import { AuthError } from '$/core/errors';

export const authGuard = (): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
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

    const result = await session.authenticate();
    if (!result.authenticated) {
      deleteCookie(c, 'wos-session');
      throw new AuthError('Invalid session cookie');
    }

    // User must exist here
    // NOTE: It's crucial this middleware is NOT applied to the /auth routes.
    // For certain auth routes, user may not exist yet in the db which leads to unexpected behavior.

    const user = await c.get('prisma').user.findUnique({
      where: {
        workosId: result.user.id,
      },
    });

    if (!user) {
      c.get('logger').error(
        {
          requestId: c.get('requestId'),
          workosId: result.user.id,
        },
        'User not found, but authenticated via WorkOS'
      );
      throw new AuthError('User not found');
    }

    c.set('user', user);
    c.set('sessionId', result.sessionId);

    await next();
  };
};
