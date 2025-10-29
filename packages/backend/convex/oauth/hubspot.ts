import { generateState, OAuth2Client, OAuth2RequestError } from 'oslo/oauth2';
import { internal } from '../_generated/api';
import { httpAction } from '../_generated/server';
import { encrypt } from '../lib/encrypt';
import { env } from '../lib/env';

const HUBSPOT_AUTH_ENDPOINT = 'https://app.hubspot.com/oauth/authorize';
const HUBSPOT_TOKEN_ENDPOINT = 'https://api.hubapi.com/oauth/v1/token';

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
 * Generate HubSpot authorization URL and OAuth state.
 * Returns the URL and state for the mutation to store in the database.
 */
export const createHubspotAuthorizationURL = async (): Promise<{
  url: string;
  state: string;
  expiresAt: number;
}> => {
  const state = generateState();

  const url = await client.createAuthorizationURL({
    state,
    scopes: HUBSPOT_SCOPES,
  });

  // OAuth state expires in 1 hour
  const expiresAt = Date.now() + 60 * 60 * 1000;

  return {
    url: url.href,
    state,
    expiresAt,
  };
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

/**
 * Exchange authorization code for access/refresh tokens.
 * State validation should be done by the caller before calling this function.
 */
export const exchangeHubspotCodeForToken = async (
  code: string
): Promise<{
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number | null;
}> => {
  try {
    const tokens = await client.validateAuthorizationCode<HubSpotTokenResponse>(code, {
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
 * 1. Extract authorization code and state from query params
 * 2. Look up state in database to get businessProfileId
 * 3. Exchange code for access/refresh tokens
 * 4. Encrypt tokens for secure storage
 * 5. Store tokens in database via internal mutation
 * 6. Delete state record from database
 * 7. Redirect user back to app with success indicator
 */
export const handleHubspotCallback = httpAction(async (ctx, request) => {
  try {
    // Extract authorization code and state from query params
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');

    if (!code) {
      return new Response('Missing authorization code', { status: 400 });
    }

    if (!state) {
      return new Response('Missing OAuth state', { status: 400 });
    }

    // Look up state in database via internal mutation
    const oauthCode = await ctx.runMutation(internal.oauth.mutations._lookupOAuthCode, {
      code: state,
    });

    if (!oauthCode) {
      return new Response('Invalid or expired OAuth state', { status: 400 });
    }

    const businessProfileId = oauthCode.businessProfileId;

    // Exchange code for tokens
    const { accessToken, refreshToken, expiresIn } = await exchangeHubspotCodeForToken(code);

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

    // Clean up state record
    await ctx.runMutation(internal.oauth.mutations._deleteOAuthCode, {
      id: oauthCode._id,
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
