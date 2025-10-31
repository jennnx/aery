import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { decrypt } from '../lib/encrypt';
import type { Id } from '../types';
import { makeWorkOSUserId } from '../users/ids';
import { ensureBusinessProfileOwnedBy } from '../users/ownership';
import { requireOwnerOrAdminForBusinessProfile } from '../users/permissions';
import { zQuery } from '../utils/zod';

// OAuth provider validator - single source of truth
export const OAuthProviderSchema = z.enum(['hubspot', 'pipedrive']);
export type IntegrationOAuthProviders = z.infer<typeof OAuthProviderSchema>;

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
 * Note: This function performs its own authorization check.
 * - When ownerWorkosUserId is provided (internal/scheduled contexts), it verifies
 *   ownership via ensureBusinessProfileOwnedBy without relying on auth.
 * - Otherwise, it requires an authenticated caller with access via
 *   requireOwnerOrAdminForBusinessProfile.
 */
export async function getTokensForProvider(
  ctx: QueryCtx | MutationCtx,
  businessProfileId: Id<'businessProfiles'>,
  providerId: IntegrationOAuthProviders,
  ownerWorkosUserId?: string
) {
  // Permission check
  if (ownerWorkosUserId) {
    // For internal/scheduled contexts: verify ownership explicitly without auth context
    await ensureBusinessProfileOwnedBy(ctx, businessProfileId, makeWorkOSUserId(ownerWorkosUserId));
  } else {
    await requireOwnerOrAdminForBusinessProfile(ctx, businessProfileId);
  }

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
export const getTokensForProviderDecrypted = zQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
    providerId: OAuthProviderSchema,
    // Optional explicit owner id for internal/scheduled contexts where auth is absent
    ownerWorkosUserId: z.string().optional(),
  },
  handler: async (ctx, { businessProfileId, providerId, ownerWorkosUserId }) => {
    const row = await getTokensForProvider(ctx, businessProfileId, providerId, ownerWorkosUserId);

    if (!row) {
      return null;
    }

    return {
      ...row,
      accessToken: await decryptToken(row.encryptedAccessToken),
      refreshToken: row.encryptedRefreshToken
        ? await decryptToken(row.encryptedRefreshToken)
        : null,
    };
  },
});
