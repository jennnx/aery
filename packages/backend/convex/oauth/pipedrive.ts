import { generateState, OAuth2Client, OAuth2RequestError } from 'oslo/oauth2';
import { z } from 'zod';
import { internal } from '../_generated/api';
import { httpAction } from '../_generated/server';
import { encrypt } from '../lib/encrypt';
import { env } from '../lib/env';

const PIPEDRIVE_AUTH_ENDPOINT = 'https://oauth.pipedrive.com/oauth/authorize';
const PIPEDRIVE_TOKEN_ENDPOINT = 'https://oauth.pipedrive.com/oauth/token';

// Pipedrive OAuth scopes
const PIPEDRIVE_SCOPES = [
  'contacts:full', // Persons, organizations, notes (read/write)
  'admin', // Custom fields (create/update/delete)
];

// Zod schemas for Pipedrive API responses (type-safe, no `as` assertions)
const PipedriveFieldSchema = z.object({
  name: z.string(),
  key: z.string(),
});

const PipedriveFieldsResponseSchema = z.object({
  success: z.boolean(),
  data: z.array(PipedriveFieldSchema).optional(),
});

export const client = new OAuth2Client(
  env.PIPEDRIVE_CLIENT_ID,
  PIPEDRIVE_AUTH_ENDPOINT,
  PIPEDRIVE_TOKEN_ENDPOINT,
  {
    redirectURI: env.PIPEDRIVE_REDIRECT_URI,
  }
);

/**
 * Generate Pipedrive authorization URL and OAuth state.
 * Returns the URL and state for the mutation to store in the database.
 */
export const createPipedriveAuthorizationURL = async (): Promise<{
  url: string;
  state: string;
  expiresAt: number;
}> => {
  const state = generateState();

  const url = await client.createAuthorizationURL({
    state,
    scopes: PIPEDRIVE_SCOPES,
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
 * Pipedrive token response structure.
 * CRITICAL: Pipedrive rotates refresh tokens on every refresh!
 */
interface PipedriveTokenResponse {
  access_token: string;
  refresh_token: string; // Required (always present)
  expires_in: number; // Seconds until expiration (typically 3599 for Pipedrive = 1 hour)
  token_type: string;
  scope: string;
  api_domain: string; // Company-specific API domain (e.g., "mycompany.pipedrive.com")
}

/**
 * Exchange authorization code for access/refresh tokens.
 * State validation should be done by the caller before calling this function.
 *
 * CRITICAL: Pipedrive uses Basic auth with base64(client_id:client_secret) for token exchange.
 */
export const exchangePipedriveCodeForToken = async (
  code: string
): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  apiDomain: string;
}> => {
  try {
    console.log('[Pipedrive] Starting token exchange, code:', `${code.substring(0, 10)}...`);
    console.log('[Pipedrive] Calling validateAuthorizationCode...');

    const tokens = await client.validateAuthorizationCode<PipedriveTokenResponse>(code, {
      credentials: env.PIPEDRIVE_CLIENT_SECRET,
      authenticateWith: 'request_body',
    });

    console.log('[Pipedrive] Token response received:', {
      hasAccessToken: !!tokens.access_token,
      hasRefreshToken: !!tokens.refresh_token,
      expiresIn: tokens.expires_in,
      apiDomain: tokens.api_domain,
    });

    if (!tokens.refresh_token) {
      throw new Error('Pipedrive did not return refresh_token');
    }

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresIn: tokens.expires_in,
      apiDomain: tokens.api_domain,
    };
  } catch (e) {
    if (e instanceof OAuth2RequestError) {
      const { message, description } = e;
      console.error('[Pipedrive] OAuth2RequestError details:', {
        message,
        description,
        request: e.request,
      });
      throw new Error(`Pipedrive OAuth error: ${message} - ${description}`);
    } else {
      console.error('[Pipedrive] Token exchange error:', {
        error: e,
        message: e instanceof Error ? e.message : 'Unknown',
        stack: e instanceof Error ? e.stack : undefined,
      });
      throw e;
    }
  }
};

/**
 * Refreshes an expired Pipedrive access token using the refresh token.
 * Returns new access token, refresh token, and expiration time.
 *
 * CRITICAL: Pipedrive ROTATES refresh tokens! The old refresh token becomes invalid.
 * You MUST store the new refresh_token returned from this call.
 */
export const refreshPipedriveToken = async (
  refreshToken: string
): Promise<{
  accessToken: string;
  refreshToken: string; // NEW token (old one is now invalid)
  expiresIn: number;
}> => {
  try {
    const tokens = await client.refreshAccessToken<PipedriveTokenResponse>(refreshToken, {
      credentials: env.PIPEDRIVE_CLIENT_SECRET,
      authenticateWith: 'request_body',
    });

    if (!tokens.refresh_token) {
      throw new Error('Pipedrive token refresh did not return new refresh_token');
    }

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token, // NEW refresh token
      expiresIn: tokens.expires_in,
    };
  } catch (e) {
    if (e instanceof OAuth2RequestError) {
      const { message, description } = e;
      console.error(`Pipedrive token refresh error: ${message} (${description})`);
      throw new Error('Pipedrive token refresh failed');
    } else {
      throw new Error('Unknown error during token refresh');
    }
  }
};

/**
 * Helper to log Pipedrive API errors with consistent format.
 * DRY helper to avoid duplicating error logging pattern.
 */
async function logPipedriveApiError(response: Response, context: string): Promise<void> {
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Pipedrive: ${context}`, {
      status: response.status,
      statusText: response.statusText,
      body: errorText,
    });
  }
}

/**
 * Fetches existing field names from Pipedrive API.
 * DRY helper to avoid duplicating field-fetching logic for person vs organization fields.
 */
async function fetchExistingFieldNames(
  accessToken: string,
  endpoint: 'personFields' | 'organizationFields'
): Promise<Set<string>> {
  try {
    const response = await fetch(`https://api.pipedrive.com/v1/${endpoint}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (response.ok) {
      const result = PipedriveFieldsResponseSchema.safeParse(await response.json());
      if (result.success && result.data.success && result.data.data) {
        return new Set(result.data.data.map(f => f.name));
      }
    }
  } catch (e) {
    console.warn(`Pipedrive: failed to list ${endpoint}`, e);
  }
  return new Set();
}

/**
 * Fetches all person fields from Pipedrive and returns a mapping of field names to their hash keys.
 * This is needed because Pipedrive custom fields are accessed via hash keys, not human-readable names.
 */
async function getPipedrivePersonFieldKeys(accessToken: string): Promise<Record<string, string>> {
  try {
    const response = await fetch('https://api.pipedrive.com/v1/personFields', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch person fields: ${response.status}`);
    }

    const result = PipedriveFieldsResponseSchema.safeParse(await response.json());
    if (!result.success) {
      throw new Error('Invalid Pipedrive API response for person fields');
    }

    const { success, data } = result.data;
    if (!success || !data) {
      throw new Error('Pipedrive API returned unsuccessful response');
    }

    // Build mapping: { "aery_last_submission_id": "<hash-key>", ... }
    const keyMap: Record<string, string> = {};
    for (const field of data) {
      if (field.name.startsWith('aery_')) {
        keyMap[field.name] = field.key;
      }
    }

    return keyMap;
  } catch (e) {
    console.error('Pipedrive: failed to fetch person field keys', e);
    throw e;
  }
}

/**
 * Fetches all organization fields from Pipedrive and returns a mapping of field names to their hash keys.
 */
async function getPipedriveOrgFieldKeys(accessToken: string): Promise<Record<string, string>> {
  try {
    const response = await fetch('https://api.pipedrive.com/v1/organizationFields', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch organization fields: ${response.status}`);
    }

    const result = PipedriveFieldsResponseSchema.safeParse(await response.json());
    if (!result.success) {
      throw new Error('Invalid Pipedrive API response for organization fields');
    }

    const { success, data } = result.data;
    if (!success || !data) {
      throw new Error('Pipedrive API returned unsuccessful response');
    }

    // Build mapping: { "domain": "<hash-key>", ... }
    const keyMap: Record<string, string> = {};
    for (const field of data) {
      // We're looking for our custom "Domain" field
      if (field.name === 'Domain') {
        keyMap.domain = field.key;
      }
    }

    return keyMap;
  } catch (e) {
    console.error('Pipedrive: failed to fetch organization field keys', e);
    throw e;
  }
}

/**
 * Ensures required custom person fields exist in Pipedrive.
 * - Creates 9 person fields for Aery data
 * - Creates 1 organization field for domain
 * - Returns field key mappings for storage in database
 */
async function ensurePipedriveCustomFields(accessToken: string): Promise<{
  personKeys: Record<string, string>;
  orgKeys: Record<string, string>;
}> {
  // 1) Define required person fields
  type PersonFieldSpec = {
    name: string;
    field_type: 'varchar' | 'double';
    add_visible_flag: boolean;
  };

  const REQUIRED_PERSON_FIELDS: PersonFieldSpec[] = [
    {
      name: 'aery_last_submission_id',
      field_type: 'varchar',
      add_visible_flag: true,
    },
    {
      name: 'aery_last_quiz_title',
      field_type: 'varchar',
      add_visible_flag: true,
    },
    {
      name: 'aery_lead_score_num',
      field_type: 'double',
      add_visible_flag: true,
    },
    {
      name: 'aery_lead_score_label',
      field_type: 'varchar',
      add_visible_flag: true,
    },
    {
      name: 'aery_utm_source',
      field_type: 'varchar',
      add_visible_flag: true,
    },
    {
      name: 'aery_utm_medium',
      field_type: 'varchar',
      add_visible_flag: true,
    },
    {
      name: 'aery_utm_campaign',
      field_type: 'varchar',
      add_visible_flag: true,
    },
    {
      name: 'aery_utm_content',
      field_type: 'varchar',
      add_visible_flag: true,
    },
    {
      name: 'aery_utm_term',
      field_type: 'varchar',
      add_visible_flag: true,
    },
  ];

  // 2) Fetch existing person fields using DRY helper
  const existingPersonFields = await fetchExistingFieldNames(accessToken, 'personFields');

  // 3) Create missing person fields
  for (const spec of REQUIRED_PERSON_FIELDS) {
    if (existingPersonFields.has(spec.name)) continue;

    try {
      const response = await fetch('https://api.pipedrive.com/v1/personFields', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(spec),
      });

      await logPipedriveApiError(response, `failed to create person field ${spec.name}`);
    } catch (e) {
      console.warn(`Pipedrive: failed to create person field ${spec.name}`, e);
    }
  }

  // 4) Fetch existing organization fields using DRY helper
  const existingOrgFields = await fetchExistingFieldNames(accessToken, 'organizationFields');

  // 5) Create organization "Domain" field if missing
  if (!existingOrgFields.has('Domain')) {
    try {
      const response = await fetch('https://api.pipedrive.com/v1/organizationFields', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Domain',
          field_type: 'varchar',
          add_visible_flag: true,
        }),
      });

      await logPipedriveApiError(response, 'failed to create org Domain field');
    } catch (e) {
      console.warn('Pipedrive: failed to create org Domain field', e);
    }
  }

  // 6) Fetch field keys for all created fields
  const personKeys = await getPipedrivePersonFieldKeys(accessToken);
  const orgKeys = await getPipedriveOrgFieldKeys(accessToken);

  return { personKeys, orgKeys };
}

/**
 * HTTP callback handler for Pipedrive OAuth flow.
 * This is the endpoint Pipedrive redirects to after user authorization.
 *
 * Flow:
 * 1. Extract authorization code and state from query params
 * 2. Look up state in database to get businessProfileId
 * 3. Exchange code for access/refresh tokens
 * 4. Encrypt tokens for secure storage
 * 5. Create custom fields and cache field keys
 * 6. Store tokens + field keys in database via internal mutation
 * 7. Delete state record from database
 * 8. Redirect user back to app with success indicator
 *
 * CRITICAL: Pipedrive refresh tokens rotate, so we must store the new refresh token.
 */
export const handlePipedriveCallback = httpAction(async (ctx, request) => {
  try {
    // Extract authorization code and state from query params
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');

    console.log('[Pipedrive] Callback received:', {
      hasCode: !!code,
      hasState: !!state,
      error,
      url: url.toString(),
    });

    if (error) {
      console.error('[Pipedrive] OAuth error from Pipedrive:', error);
      const redirectUrl = new URL('/settings/integrations', env.CLIENT_ORIGIN);
      redirectUrl.searchParams.set('error', 'oauth_failed');
      return new Response(null, { status: 302, headers: { Location: redirectUrl.href } });
    }

    if (!code) {
      console.error('[Pipedrive] Missing authorization code');
      return new Response('Missing authorization code', { status: 400 });
    }

    if (!state) {
      console.error('[Pipedrive] Missing OAuth state');
      return new Response('Missing OAuth state', { status: 400 });
    }

    // Look up state in database via internal mutation
    console.log('[Pipedrive] Looking up state...');
    const oauthCode = await ctx.runMutation(internal.oauth.mutations._lookupOAuthCode, {
      code: state,
    });

    if (!oauthCode) {
      console.error('[Pipedrive] Invalid or expired state');
      return new Response('Invalid or expired OAuth state', { status: 400 });
    }

    const businessProfileId = oauthCode.businessProfileId;
    console.log('[Pipedrive] State validated for profile:', businessProfileId);

    // Exchange code for tokens
    console.log('[Pipedrive] Exchanging code for tokens...');
    const { accessToken, refreshToken, expiresIn } = await exchangePipedriveCodeForToken(code);
    console.log('[Pipedrive] Token exchange successful');

    // Encrypt tokens for secure storage
    const encryptedAccess = await encrypt(accessToken);
    const encryptedRefresh = await encrypt(refreshToken);

    // Calculate expiration timestamp (Pipedrive tokens expire in 1 hour)
    const expiresAt = Date.now() + expiresIn * 1000;

    // Ensure custom fields exist and get field key mappings
    // Non-blocking: Field creation failure shouldn't prevent OAuth connection.
    // Fields can be created on first sync attempt instead.
    let customFieldKeysJson: string | undefined;
    try {
      console.log('[Pipedrive] Creating custom fields...');
      const { personKeys, orgKeys } = await ensurePipedriveCustomFields(accessToken);
      console.log('[Pipedrive] Custom fields created. Keys:', {
        personKeyCount: Object.keys(personKeys).length,
        orgKeyCount: Object.keys(orgKeys).length,
        orgKeys,
      });
      customFieldKeysJson = JSON.stringify({ person: personKeys, org: orgKeys });
    } catch (e) {
      console.error('[Pipedrive] Custom field creation failed:', e);
      console.warn('Pipedrive: ensure custom fields failed', e);
    }

    // Store encrypted tokens + field keys in database
    // Format: store IV alongside encrypted data as "encrypted:iv"
    await ctx.runMutation(internal.oauth.mutations.storeOAuthTokens, {
      businessProfileId,
      provider: 'pipedrive',
      encryptedAccessToken: `${encryptedAccess.encrypted}:${encryptedAccess.iv}`,
      encryptedRefreshToken: `${encryptedRefresh.encrypted}:${encryptedRefresh.iv}`,
      expiresAt,
      customFieldKeysJson,
    });

    // Clean up state record
    await ctx.runMutation(internal.oauth.mutations._deleteOAuthCode, {
      id: oauthCode._id,
    });

    // Redirect to success page
    const redirectUrl = new URL('/settings/integrations', env.CLIENT_ORIGIN);
    redirectUrl.searchParams.set('connected', 'pipedrive');

    console.log('[Pipedrive] OAuth flow completed successfully');
    return new Response(null, {
      status: 302,
      headers: {
        Location: redirectUrl.href,
      },
    });
  } catch (error) {
    console.error('[Pipedrive] Callback error:', {
      error,
      message: error instanceof Error ? error.message : 'Unknown',
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined,
    });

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
