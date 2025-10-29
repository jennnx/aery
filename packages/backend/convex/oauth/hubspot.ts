import { zid } from 'convex-helpers/server/zod';
import { parseCookies, serializeCookie } from 'oslo/cookie';
import { generateState, OAuth2Client, OAuth2RequestError } from 'oslo/oauth2';
import z from 'zod';
import { internal } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import { httpAction } from '../_generated/server';
import { encrypt } from '../lib/encrypt';
import { env } from '../lib/env';

const HUBSPOT_AUTH_ENDPOINT = 'https://app.hubspot.com/oauth/authorize';
const HUBSPOT_TOKEN_ENDPOINT = 'https://api.hubapi.com/oauth/v1/token';

const HUBSPOT_COOKIE_NAME = 'aery:oauth_state:hubspot';

// HubSpot OAuth scopes (excluding the auto-added 'oauth' base scope)
const HUBSPOT_SCOPES = [
  'crm.objects.contacts.read',
  'crm.objects.contacts.write',
  'crm.objects.companies.read',
  'crm.objects.companies.write',
  'crm.schemas.contacts.write',
  'crm.schemas.companies.write',
];

export const client = new OAuth2Client(
  env.HUBSPOT_CLIENT_ID,
  HUBSPOT_AUTH_ENDPOINT,
  HUBSPOT_TOKEN_ENDPOINT,
  {
    redirectURI: env.HUBSPOT_REDIRECT_URI,
  }
);

/**
 * OAuth state cookie payload structure.
 * Contains both the OAuth state and the businessProfileId for associating
 * the connection after callback.
 */
interface OAuthCookiePayload {
  state: string;
  businessProfileId: Id<'businessProfiles'>;
}

/**
 * Zod schema for validating OAuth cookie payload.
 * Uses zid() to properly validate businessProfileId as Convex ID type.
 */
const OAuthCookiePayloadSchema = z.object({
  state: z.string().min(1),
  businessProfileId: zid('businessProfiles'),
});

export const createHubspotAuthorizationURL = async (
  businessProfileId: Id<'businessProfiles'>
): Promise<Response> => {
  const state = generateState();

  const url = await client.createAuthorizationURL({
    state,
    scopes: HUBSPOT_SCOPES,
  });

  // Serialize both state and businessProfileId into cookie
  const cookiePayload: OAuthCookiePayload = {
    state,
    businessProfileId,
  };

  const cookie = serializeCookie(HUBSPOT_COOKIE_NAME, JSON.stringify(cookiePayload), {
    maxAge: 60 * 60, // 1 hour
    path: '/',
    httpOnly: true,
    secure: !env.DEV,
    sameSite: 'lax',
  });

  const response = new Response(null, {
    status: 302,
    headers: {
      Location: url.href,
      'Set-Cookie': cookie,
    },
  });

  return response;
};

/**
 * HubSpot token response structure.
 * Extends the base TokenResponseBody with HubSpot-specific fields.
 */
interface HubSpotTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number; // Seconds until expiration (typically 21600 for HubSpot = 6 hours)
  token_type: string;
}

export const exchangeHubspotCodeForToken = async (
  request: Request
): Promise<{
  accessToken: string;
  refreshToken: string | null;
  businessProfileId: Id<'businessProfiles'>;
  expiresIn: number | null;
}> => {
  const cookies = request.headers.get('Cookie');
  if (!cookies) {
    throw new Error('No cookies found');
  }

  const cookieValue = parseCookies(cookies).get(HUBSPOT_COOKIE_NAME);
  if (!cookieValue) {
    throw new Error('No OAuth state cookie found');
  }

  // Parse and validate the cookie payload
  let parsed: z.infer<typeof OAuthCookiePayloadSchema>;
  try {
    const jsonData = JSON.parse(cookieValue);
    const result = OAuthCookiePayloadSchema.safeParse(jsonData);

    if (!result.success) {
      throw new Error('Invalid OAuth state cookie format');
    }

    parsed = result.data;
  } catch {
    throw new Error('Invalid OAuth state cookie format');
  }

  const payload: OAuthCookiePayload = {
    state: parsed.state,
    businessProfileId: parsed.businessProfileId,
  };

  try {
    const tokens = await client.validateAuthorizationCode<HubSpotTokenResponse>(payload.state, {
      credentials: env.HUBSPOT_CLIENT_SECRET,
      authenticateWith: 'request_body',
    });

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? null,
      businessProfileId: payload.businessProfileId,
      expiresIn: tokens.expires_in ?? null,
    };
  } catch (e) {
    if (e instanceof OAuth2RequestError) {
      const { message, description } = e;
      console.error(`HubSpot OAuth error: ${message} (${description})`);
      throw new Error('HubSpot OAuth error');
    } else {
      throw new Error('Unknown error');
    }
  }
};

/**
 * Refreshes an expired HubSpot access token using the refresh token.
 * Returns new access token, refresh token, and expiration time.
 */
export const refreshHubspotToken = async (
  refreshToken: string
): Promise<{
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number | null;
}> => {
  try {
    const tokens = await client.refreshAccessToken<HubSpotTokenResponse>(refreshToken, {
      credentials: env.HUBSPOT_CLIENT_SECRET,
      authenticateWith: 'request_body',
    });

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? null,
      expiresIn: tokens.expires_in ?? null,
    };
  } catch (e) {
    if (e instanceof OAuth2RequestError) {
      const { message, description } = e;
      console.error(`HubSpot token refresh error: ${message} (${description})`);
      throw new Error('HubSpot token refresh failed');
    } else {
      throw new Error('Unknown error during token refresh');
    }
  }
};

/**
 * HTTP callback handler for HubSpot OAuth flow.
 * This is the endpoint HubSpot redirects to after user authorization.
 *
 * Flow:
 * 1. Extract authorization code from query params
 * 2. Exchange code for access/refresh tokens (validates state from cookie)
 * 3. Encrypt tokens for secure storage
 * 4. Store tokens in database via internal mutation
 * 5. Redirect user back to app with success indicator
 */
export const handleHubspotCallback = httpAction(async (ctx, request) => {
  try {
    // Extract authorization code from query params
    const url = new URL(request.url);
    const code = url.searchParams.get('code');

    if (!code) {
      return new Response('Missing authorization code', { status: 400 });
    }

    // Exchange code for tokens (also validates state and extracts businessProfileId from cookie)
    const { accessToken, refreshToken, businessProfileId, expiresIn } =
      await exchangeHubspotCodeForToken(request);

    // Encrypt tokens for secure storage
    const encryptedAccess = await encrypt(accessToken);
    const encryptedRefresh = refreshToken ? await encrypt(refreshToken) : null;

    // Calculate expiration timestamp
    const expiresAt = expiresIn ? Date.now() + expiresIn * 1000 : null;

    // Store encrypted tokens in database
    // Format: store IV alongside encrypted data as "encrypted:iv"
    await ctx.runMutation(internal.oauth.mutations.storeOAuthTokens, {
      businessProfileId,
      provider: 'hubspot',
      encryptedAccessToken: `${encryptedAccess.encrypted}:${encryptedAccess.iv}`,
      encryptedRefreshToken: encryptedRefresh
        ? `${encryptedRefresh.encrypted}:${encryptedRefresh.iv}`
        : null,
      expiresAt,
    });

    // Redirect to success page
    const redirectUrl = new URL('/settings/integrations', env.CLIENT_ORIGIN);
    redirectUrl.searchParams.set('connected', 'hubspot');

    return new Response(null, {
      status: 302,
      headers: {
        Location: redirectUrl.href,
      },
    });
  } catch (error) {
    console.error('HubSpot OAuth callback error:', error);

    // Redirect to error page
    const redirectUrl = new URL('/settings/integrations', env.CLIENT_ORIGIN);
    redirectUrl.searchParams.set('error', 'oauth_failed');

    return new Response(null, {
      status: 302,
      headers: {
        Location: redirectUrl.href,
      },
    });
  }
});
