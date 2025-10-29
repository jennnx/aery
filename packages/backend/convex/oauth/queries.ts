import { v } from 'convex/values';
import { zid } from 'convex-helpers/server/zod';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { decrypt } from '../lib/encrypt';
import type { Id } from '../types';
import { requireOwnerOrAdminForBusinessProfile } from '../users/permissions';
import { zQuery } from '../utils/zod';

// OAuth provider validator - single source of truth
export const OAuthProviderValidator = v.union(v.literal('hubspot'));
export type IntegrationOAuthProviders = 'hubspot';

/**
 * Helper to decrypt a token stored in "encrypted:iv" format.
 */
async function decryptToken(encryptedWithIv: string): Promise<string> {
  const [encrypted, iv] = encryptedWithIv.split(':');
  if (!encrypted || !iv) {
    throw new Error('Invalid encrypted token format');
  }
  return await decrypt(encrypted, iv);
}

export const getOAuthConnectionsForProfile = zQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
  },
  handler: async (ctx, { businessProfileId }) => {
    // Permission check
    await requireOwnerOrAdminForBusinessProfile(ctx, businessProfileId);

    const connections = await ctx.db
      .query('oauthProviders')
      .withIndex('by_business_profile', q => q.eq('businessProfileId', businessProfileId))
      .collect();

    // Decrypt tokens for each connection
    return await Promise.all(
      connections.map(async conn => ({
        ...conn,
        accessToken: await decryptToken(conn.encryptedAccessToken),
        refreshToken: conn.encryptedRefreshToken
          ? await decryptToken(conn.encryptedRefreshToken)
          : null,
      }))
    );
  },
});
/**
 * Helper for mutations that need raw encrypted data (e.g., to check existence and get _id for patching).
 * Does NOT decrypt tokens - use getTokensForProviderDecrypted() if you need decrypted tokens.
 *
 * Note: This function performs its own auth check via requireOwnerOrAdminForBusinessProfile.
 */
export async function getTokensForProvider(
  ctx: QueryCtx | MutationCtx,
  businessProfileId: Id<'businessProfiles'>,
  providerId: IntegrationOAuthProviders
) {
  // Permission check
  await requireOwnerOrAdminForBusinessProfile(ctx, businessProfileId);

  const tokens = await ctx.db
    .query('oauthProviders')
    .withIndex('by_business_profile_and_provider', q =>
      q.eq('businessProfileId', businessProfileId).eq('provider', providerId)
    )
    .first();

  return tokens;
}

/**
 * Gets OAuth tokens for a specific provider and returns them DECRYPTED.
 * Use this when you need to actually use the tokens (e.g., making API calls).
 */
export async function getTokensForProviderDecrypted(
  ctx: QueryCtx | MutationCtx,
  businessProfileId: Id<'businessProfiles'>,
  providerId: IntegrationOAuthProviders
) {
  const row = await getTokensForProvider(ctx, businessProfileId, providerId);

  if (!row) {
    return null;
  }

  return {
    ...row,
    accessToken: await decryptToken(row.encryptedAccessToken),
    refreshToken: row.encryptedRefreshToken ? await decryptToken(row.encryptedRefreshToken) : null,
  };
}
