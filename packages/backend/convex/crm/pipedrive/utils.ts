import { api, internal } from '../../_generated/api';
import type { ActionCtx } from '../../_generated/server';
import { encrypt } from '../../lib/encrypt';
import { refreshPipedriveToken } from '../../oauth/pipedrive';
import type { Id } from '../../types';

export const ensureFreshPipedriveToken = async (
  ctx: ActionCtx,
  businessProfileId: Id<'businessProfiles'>,
  ownerWorkosUserId: string
): Promise<{
  accessToken: string;
  customFieldKeys: { person: Record<string, string>; org: Record<string, string> };
}> => {
  const tokens = await ctx.runQuery(api.oauth.queries.getTokensForProviderDecrypted, {
    businessProfileId,
    providerId: 'pipedrive',
    ownerWorkosUserId,
  });

  if (!tokens) {
    throw new Error('No Pipedrive tokens found for the given business profile');
  }

  // Parse cached custom field keys
  let customFieldKeys = { person: {}, org: {} };
  if (tokens.customFieldKeysJson) {
    try {
      customFieldKeys = JSON.parse(tokens.customFieldKeysJson);
    } catch {
      // If parsing fails, will use empty object (fields won't sync but won't break)
      console.warn('Pipedrive: failed to parse customFieldKeysJson');
    }
  }

  const now = Date.now();
  const isExpired = !tokens.expiresAt || tokens.expiresAt < now;

  if (!isExpired) {
    return { accessToken: tokens.accessToken, customFieldKeys };
  }

  if (!tokens.refreshToken) {
    // This connection is no longer usable. We should remove from account.
    // Ideally should never get here
    await ctx.runMutation(internal.oauth.mutations._deletedCorruptedOAuthConnection, {
      id: tokens._id,
    });
    throw new Error('Invalid connection');
  }

  // Refresh
  // CRITICAL: Pipedrive rotates refresh tokens on every refresh
  const { accessToken, refreshToken, expiresIn } = await refreshPipedriveToken(tokens.refreshToken);

  // Encrypt tokens for secure storage
  const encryptedAccess = await encrypt(accessToken);
  const encryptedRefresh = await encrypt(refreshToken);

  // Calculate expiration timestamp (Pipedrive tokens expire in 1 hour)
  const expiresAt = Date.now() + expiresIn * 1000;

  // Store encrypted tokens in database
  // Format: store IV alongside encrypted data as "encrypted:iv"
  // CRITICAL: Must update BOTH access and refresh tokens (Pipedrive rotates refresh token)
  await ctx.runMutation(internal.oauth.mutations.storeOAuthTokens, {
    businessProfileId,
    provider: 'pipedrive',
    encryptedAccessToken: `${encryptedAccess.encrypted}:${encryptedAccess.iv}`,
    encryptedRefreshToken: `${encryptedRefresh.encrypted}:${encryptedRefresh.iv}`,
    expiresAt,
    customFieldKeysJson: tokens.customFieldKeysJson, // Preserve field keys
  });

  return { accessToken, customFieldKeys };
};
