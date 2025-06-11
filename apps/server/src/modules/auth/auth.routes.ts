import { AppError } from '$/core/errors';
import { aery } from '$/core/factory';
import type { AppBindings, AppContext } from '$/core/types';
import { AuthService } from './auth.service';
import type { Context, Hono } from 'hono';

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
  return new AuthService(c.get('logger'), c.get('env'), c.get('prisma'));
};

const authRouter = (aery() as unknown as Hono<AuthRouterContext>)
  .get('/login', async c => {
    const authService = getAuthService(c);
    const redirectPath = c.req.query('redirect_uri');
    const redirectUri = redirectPath
      ? `${c.get('env').AERY_CLIENT_URL}${redirectPath}`
      : null;
    const loginUrl = authService.getLoginUrl(redirectUri ?? '');
    return c.redirect(loginUrl);
  })
  .get('/callback', async c => {
    const authService = getAuthService(c);
    const [ok, result] = await authService.handleCallback(c);

    if (!ok) {
      return AppError.toResponse(c, result);
    }

    return c.redirect(result);
  })
  .get('/logout', async c => {
    const authService = getAuthService(c);
    const [ok, result] = await authService.logOut(c);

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
