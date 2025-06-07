import type { Logger } from 'pino';
import { WorkOS } from '@workos-inc/node';
import type { Env } from '$/core/env';
import { safe } from '$/core/safe';

export class AuthService {
  private workos: WorkOS;

  constructor(
    private logger: Logger,
    private env: Env
  ) {
    this.workos = new WorkOS(env.WORKOS_API_KEY);
  }

  // Service methods will be defined here
  getLoginUrl(redirectUri: string) {
    return this.workos.userManagement.getAuthorizationUrl({
      provider: 'authkit',
      clientId: this.env.WORKOS_CLIENT_ID,
      redirectUri,
    });
  }

  async handleCallback(code: string) {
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
      throw result;
    }

    const { user, sealedSession } = result;

    return { user, sealedSession };
  }
}
