import { AuthError } from '$/core/errors';
import type { AppContext } from '$/core/types';
import { ActiveProfileService } from '$/modules/business-profile/active-profile.service';
import { BusinessProfileService } from '$/modules/business-profile/business-profile.service';
import { WorkOS } from '@workos-inc/node';
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie } from 'hono/cookie';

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
    // * NOTE: It's crucial this middleware is NOT applied to the /auth routes.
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
