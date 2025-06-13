import type { Env } from '$/core/env';
import { AppError, ForbiddenError } from '$/core/errors';
import { type Safe, safe } from '$/core/safe';
import type { PrismaClient } from '$/generated/prisma';
import { WorkOS, type User as WorkOSUser } from '@workos-inc/node';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import { BusinessProfileService } from '../business-profile/business-profile.service';
export class AuthService {
  private workos: WorkOS;
  private businessProfileService: BusinessProfileService;

  constructor(
    private logger: Logger,
    private env: Env,
    private prisma: PrismaClient,
    private redis: Redis
  ) {
    this.workos = new WorkOS(env.WORKOS_API_KEY, {
      clientId: env.WORKOS_CLIENT_ID,
    });
    this.businessProfileService = new BusinessProfileService(
      prisma,
      logger,
      redis
    );
  }

  // Service methods will be defined here
  getLoginUrl(redirectTo: string) {
    return this.workos.userManagement.getAuthorizationUrl({
      provider: 'authkit',
      clientId: this.env.WORKOS_CLIENT_ID,
      redirectUri: '',
      state: JSON.stringify({
        redirectTo,
      }),
    });
  }

  /**
   * Handle the callback from the WorkOS authentication
   * If user does not exist, create a new user
   * If user exists, update the user
   * In both cases, set session cookie in browser
   * @param context - The context of the request
   * @returns String to redirect to
   */
  async handleCallback(context: Context): Promise<Safe<string>> {
    const code = context.req.query('code');
    const state = context.req.query('state');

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

    const { sealedSession, user } = result;

    await this.#handleSessionUser(user);

    if (sealedSession) {
      setCookie(context, 'wos-session', sealedSession, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    let redirect = `${this.env.AERY_CLIENT_URL}/`;
    console.log('state', state);
    console.log(sealedSession);

    // See if state exists
    if (state) {
      // Try parse JSON
      const [ok, result] = safe(() => JSON.parse(state));
      if (ok) {
        const { redirectTo } = result as { redirectTo: string };
        const [ok, urlResult] = safe(() => new URL(redirectTo));
        if (ok) {
          redirect = urlResult.toString();
        }
      }
    }

    return [true, redirect];
  }

  /**
   * Private method: Given a WorkOS user, create or update a user in the database
   * @param user - The user from the session
   * @returns void
   */
  async #handleSessionUser(user: WorkOSUser): Promise<void> {
    const { id, firstName, lastName, email, profilePictureUrl } = user;
    const aeryUser = await this.prisma.user.findUnique({
      where: {
        workosId: id,
      },
    });

    if (aeryUser) {
      // see if we need to update any fields
      if (
        aeryUser.firstName !== firstName ||
        aeryUser.lastName !== lastName ||
        aeryUser.email !== email ||
        aeryUser.profilePictureUrl !== profilePictureUrl
      ) {
        await this.prisma.user.update({
          where: { id: aeryUser.id },
          data: {
            firstName: firstName ?? aeryUser.firstName,
            lastName: lastName ?? aeryUser.lastName,
            email: email ?? aeryUser.email,
            profilePictureUrl: profilePictureUrl ?? aeryUser.profilePictureUrl,
          },
        });
      }
      return;
    }

    // Handle new user creation
    const newUserId = crypto.randomUUID();

    // Sync user data to WorkOS
    const [success, result] = await safe(
      this.workos.userManagement.updateUser({
        userId: id,
        externalId: newUserId,
      })
    );
    if (!success) {
      this.logger.error(result, 'Failed to Create user in WorkOS');
      throw result;
    }

    const newUser = await this.prisma.user.create({
      data: {
        id: newUserId,
        workosId: id,
        firstName,
        lastName,
        email,
      },
    });

    const [ok] = await safe(
      this.businessProfileService.findOrCreateForUser(newUser)
    );
    if (!ok) {
      this.logger.error(
        { userId: newUser.id },
        'Failed to find or create initial business profile'
      );
    }
  }

  /**
   * Revoke a session (logout)
   * @param sessionData - The session data to revoke
   * @returns The URL to redirect to after logging out
   */
  async logOut(context: Context): Promise<Safe<string>> {
    const sessionCookie = getCookie(context, 'wos-session');

    if (!sessionCookie) {
      return [false, new ForbiddenError()];
    }

    const session = this.workos.userManagement.loadSealedSession({
      sessionData: sessionCookie,
      cookiePassword: this.env.WORKOS_COOKIE_PASSWORD,
    });
    const sessionData = await session.authenticate();
    if (!sessionData.authenticated) {
      return [false, new ForbiddenError()];
    }

    const url = await session.getLogoutUrl();

    deleteCookie(context, 'wos-session');

    // Also clear the active business profile
    await this.businessProfileService.clearActive(sessionData.sessionId);

    return [true, url];
  }
}
