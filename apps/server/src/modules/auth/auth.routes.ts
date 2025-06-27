import { aery } from '$/core/app/factory';
import type { AppBindings, AppContext } from '$/core/app/types';
import { AppError } from '$/core/infrastructure/errors';
import type { Context, Hono } from 'hono';
import { AuthService } from './auth.service';

type AuthRouterContext = {
  Bindings: AppBindings;
  Variables: Omit<AppContext['Variables'], 'user'>;
};

/**
 * Helper function to retrieve auth service
 * @param c - The context
 * @returns The auth service
 */
const getAuthService = (c: Context<AuthRouterContext>) => {
  return new AuthService(
    c.get('logger'),
    c.get('env'),
    c.get('prisma'),
    c.get('redis')
  );
};

const authRouter = (aery() as unknown as Hono<AuthRouterContext>)
  .get('/login', async c => {
    const service = getAuthService(c);
    const redirectPath = c.req.query('redirect_uri');
    const redirectUri = redirectPath
      ? `${c.get('env').AERY_CLIENT_URL}${redirectPath}`
      : null;
    const loginUrl = service.getLoginUrl(redirectUri ?? '');
    return c.redirect(loginUrl);
  })
  .get('/callback', async c => {
    const service = getAuthService(c);
    const [ok, result] = await service.handleCallback(c);

    if (!ok) {
      return AppError.toResponse(c, result);
    }

    return c.redirect(result);
  })
  .get('/logout', async c => {
    const service = getAuthService(c);
    const [ok, result] = await service.logOut(c);

    if (!ok) {
      return AppError.toResponse(c, result);
    }

    // We must send the user's browser to WorkOS's logout page.
    // WorkOS will then redirect to our App's Homepage (or specified url)
    return c.redirect(result);
  });

export default authRouter;

// TODO: Add event listeners to sync user data from workos
// with our database
