import { api, internal } from '../../_generated/api';
import type { ActionCtx } from '../../_generated/server';
import { encrypt } from '../../lib/encrypt';
import { refreshHubspotToken } from '../../oauth/hubspot';
import type { Id } from '../../types';

export const ensureFreshHubspotToken = async (
  ctx: ActionCtx,
  businessProfileId: Id<'businessProfiles'>,
  ownerWorkosUserId: string
): Promise<{
  accessToken: string;
}> => {
  const tokens = await ctx.runQuery(api.oauth.queries.getTokensForProviderDecrypted, {
    businessProfileId,
    providerId: 'hubspot',
    ownerWorkosUserId,
  });

  if (!tokens) {
    throw new Error('No HubSpot tokens found for the given business profile');
  }

  const now = Date.now();
  const isExpired = !tokens.expiresAt || tokens.expiresAt < now;

  if (!isExpired) {
    return { accessToken: tokens.accessToken };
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
  const { accessToken, refreshToken, expiresIn } = await refreshHubspotToken(tokens.refreshToken);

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

  return { accessToken };
};
