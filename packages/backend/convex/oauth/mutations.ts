import { v } from 'convex/values';
import type { Id } from '../_generated/dataModel';
import { internalMutation, mutation } from '../_generated/server';
import { requireOwnerOrAdminForBusinessProfile } from '../users/permissions';
import { requireAuth } from '../users/utils';
import { createHubspotAuthorizationURL } from './hubspot';
import { OAuthProviderValidator } from './queries';

/**
 * Stores OAuth provider tokens for a business profile.
 * This is an internal mutation called from the OAuth callback handler.
 *
 * Security: No auth check needed here because:
 * 1. This is an internal mutation (not exposed to clients)
 * 2. Called only from OAuth callback after state validation
 * 3. businessProfileId comes from validated OAuth state record
 *
 * Upserts the connection: if a connection already exists for the same
 * businessProfileId + provider combination, it will be replaced.
 */
export const storeOAuthTokens = internalMutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    provider: OAuthProviderValidator,
    encryptedAccessToken: v.string(),
    encryptedRefreshToken: v.union(v.string(), v.null()),
    expiresAt: v.union(v.number(), v.null()),
  },
  handler: async (ctx, args) => {
    // Find existing connection for this provider
    const existingOAuthRow = await ctx.db
      .query('oauthProviders')
      .withIndex('by_business_profile_and_provider', q =>
        q.eq('businessProfileId', args.businessProfileId).eq('provider', args.provider)
      )
      .first();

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

/**
 * Initiates OAuth flow by generating authorization URL and storing state in database.
 * Returns the authorization URL for the frontend to navigate to.
 */
export const startOAuthFlow = mutation({
  args: {
    provider: OAuthProviderValidator,
    businessProfileId: v.id('businessProfiles'),
  },
  handler: async (ctx, args) => {
    // Verify user is authenticated
    const user = await requireAuth(ctx);

    // Verify user has access to this business profile
    await requireOwnerOrAdminForBusinessProfile(ctx, args.businessProfileId);

    // Generate authorization URL and state based on provider
    let authData: { url: string; state: string; expiresAt: number };

    switch (args.provider) {
      case 'hubspot':
        authData = await createHubspotAuthorizationURL();
        break;
      default:
        throw new Error('Invalid provider');
    }

    // Store OAuth state in database
    await ctx.db.insert('oauthCodes', {
      userWorkosId: user.workosUserId,
      businessProfileId: args.businessProfileId,
      code: authData.state,
      expiresAt: authData.expiresAt,
    });

    // Return authorization URL for frontend to navigate to
    return {
      authUrl: authData.url,
    };
  },
});

/**
 * Internal mutation to look up OAuth code by state.
 * Returns the OAuth code record or null if not found or expired.
 */
export const _lookupOAuthCode = internalMutation({
  args: {
    code: v.string(),
  },
  handler: async (
    ctx,
    args
  ): Promise<{
    _id: Id<'oauthCodes'>;
    businessProfileId: Id<'businessProfiles'>;
    expiresAt: number;
  } | null> => {
    const oauthCode = await ctx.db
      .query('oauthCodes')
      .withIndex('by_code', q => q.eq('code', args.code))
      .first();

    if (!oauthCode) {
      return null;
    }

    // Check if expired
    if (oauthCode.expiresAt < Date.now()) {
      // Clean up expired code
      await ctx.db.delete(oauthCode._id);
      return null;
    }

    return {
      _id: oauthCode._id,
      businessProfileId: oauthCode.businessProfileId,
      expiresAt: oauthCode.expiresAt,
    };
  },
});

/**
 * Internal mutation to delete OAuth code after successful exchange.
 */
export const _deleteOAuthCode = internalMutation({
  args: {
    id: v.id('oauthCodes'),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
