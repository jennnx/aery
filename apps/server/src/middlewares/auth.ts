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

    c.set('user', result);

    await next();
  };
};
