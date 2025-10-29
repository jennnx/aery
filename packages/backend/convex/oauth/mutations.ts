import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import { requireOwnerOrAdminForBusinessProfile } from '../users/permissions';
import { _getTokensForProvider } from './queries';

/**
 * Stores OAuth provider tokens for a business profile.
 * This is an internal mutation called from the OAuth callback handler.
 *
 * Upserts the connection: if a connection already exists for the same
 * businessProfileId + provider combination, it will be replaced.
 */
export const storeOAuthTokens = internalMutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    provider: v.union(v.literal('hubspot')),
    encryptedAccessToken: v.string(),
    encryptedRefreshToken: v.union(v.string(), v.null()),
    expiresAt: v.union(v.number(), v.null()),
  },
  handler: async (ctx, args) => {
    await requireOwnerOrAdminForBusinessProfile(ctx, args.businessProfileId);
    const existingOAuthRow = await _getTokensForProvider(
      ctx,
      args.businessProfileId,
      args.provider
    );

    if (existingOAuthRow) {
      await ctx.db.patch(existingOAuthRow._id, {
        encryptedAccessToken: args.encryptedAccessToken,
        encryptedRefreshToken: args.encryptedRefreshToken,
        expiresAt: args.expiresAt,
      });
    } else {
      await ctx.db.insert('oauthProviders', {
        businessProfileId: args.businessProfileId,
        provider: args.provider,
        encryptedAccessToken: args.encryptedAccessToken,
        encryptedRefreshToken: args.encryptedRefreshToken,
        expiresAt: args.expiresAt,
      });
    }
  },
});
