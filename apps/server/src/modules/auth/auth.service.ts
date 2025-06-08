import type { Logger } from 'pino';
import { WorkOS } from '@workos-inc/node';
import type { Env } from '$/core/env';
import { safe, type Safe } from '$/core/safe';
import { AppError, ForbiddenError } from '$/core/errors';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

export class AuthService {
  private workos: WorkOS;

  constructor(
    private logger: Logger,
    private env: Env
  ) {
    this.workos = new WorkOS(env.WORKOS_API_KEY, {
      clientId: env.WORKOS_CLIENT_ID,
    });
  }

  // Service methods will be defined here
  getLoginUrl(redirectUri: string) {
    return this.workos.userManagement.getAuthorizationUrl({
      provider: 'authkit',
      clientId: this.env.WORKOS_CLIENT_ID,
      redirectUri,
    });
  }

  async handleCallback(context: Context): Promise<Safe<null>> {
    const code = context.req.query('code');

    if (!code) {
      return [
        false,
        new AppError('MISSING_CALLBACK_CODE', 'Missing callback code', 400),
      ];
    }

    const [success, result] = await safe(
      this.workos.userManagement.authenticateWithCode({
        clientId: this.env.WORKOS_CLIENT_ID,
        code,
        session: {
          sealSession: true,
          cookiePassword: this.env.WORKOS_COOKIE_PASSWORD,
        },
      })
    );

    if (!success) {
      return [false, result];
    }

    const { sealedSession } = result;

    if (sealedSession) {
      setCookie(context, 'wos-session', sealedSession, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    return [true, null];
  }

  /**
   * Revoke a session (logout)
   * @param sessionData - The session data to revoke
   * @returns The URL to redirect to after logging out
   */
  async logOut(context: Context): Promise<Safe<string>> {
    const sessionData = getCookie(context, 'wos-session');

    if (!sessionData) {
      return [false, new ForbiddenError()];
    }

    const session = this.workos.userManagement.loadSealedSession({
      sessionData,
      cookiePassword: this.env.WORKOS_COOKIE_PASSWORD,
    });

    const url = await session.getLogoutUrl();

    deleteCookie(context, 'wos-session');

    return [true, url];
  }
}
