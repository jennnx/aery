import { v } from 'convex/values';
import { mutation } from '../_generated/server';
import { _createBusinessProfile } from '../businessProfiles/mutations';
import { makeWorkOSUserId } from '../users/ids';
import { ensureQuizOwnedBy } from '../users/ownership';
import { ensureActiveBusinessProfileFor, ensureAppUser, requireAuth } from './utils';

/**
 * Returns app-specific auth fields from our Convex user
 * If the user does not exist in our db, we create a new user.
 * The name of the function is a bit misleading, since there is no explicit 'syncing' we do in terms of fields.
 * However, this function does ensure every WorkOS user has a corresponding Convex user.
 */
export const syncUser = mutation({
  args: {},
  handler: async ctx => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Called storeUser without authentication present');
    }

    const workosUserId = makeWorkOSUserId(identity.subject);

    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', workosUserId))
      .first();

    // Usual, routine-path
    if (user !== null) {
      // No fields to sync. WorkOS is the source of truth.
      // Our db user just stores additional fields like activeBusinessProfileId.
      return {
        id: user._id,
        activeBusinessProfileId: user.activeBusinessProfileId,
        isOnboarded: user.isOnboarded,
      };
    }

    // ================================
    // NEW USER FLOW
    const convexUserId = await ctx.db.insert('users', {
      workosUserId,
      activeBusinessProfileId: null,
      isOnboarded: false,
    });

    // Lastly, every user needs a business profile.
    const activeBusinessProfileId = await _createBusinessProfile(
      ctx,
      {
        workosUserId,
        convexUserId,
        email: identity.email as string,
        first_name: identity.first_name as string | null,
        last_name: identity.last_name as string | null,
      },
      undefined,
      undefined
    );

    return {
      id: convexUserId,
      activeBusinessProfileId,
      isOnboarded: false,
    };
  },
});

// New, explicit idempotent ensure mutation; keep old syncUser for compat
export const ensureAppUserMutation = mutation({
  args: {},
  returns: v.object({
    id: v.id('users'),
    isOnboarded: v.boolean(),
  }),
  handler: async ctx => {
    const { convexUserId, isOnboarded } = await ensureAppUser(ctx);
    return { id: convexUserId, isOnboarded };
  },
});

export const bootstrapAuth = mutation({
  args: {},
  returns: v.object({
    convexUserId: v.id('users'),
    activeBusinessProfileId: v.id('businessProfiles'),
    isOnboarded: v.boolean(),
  }),
  handler: async ctx => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Unauthenticated');
    }
    const { convexUserId, isOnboarded } = await ensureAppUser(ctx);
    const activeBusinessProfileId = await ensureActiveBusinessProfileFor(ctx, {
      user: {
        workosUserId: makeWorkOSUserId(identity.subject),
        convexUserId,
      },
    });
    return { convexUserId, activeBusinessProfileId, isOnboarded };
  },
});

export const ensureActiveBusinessProfile = mutation({
  args: {},
  returns: v.id('businessProfiles'),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Authenticated identity required');
    }

    const workosUserId = makeWorkOSUserId(identity.subject);

    if (user.activeBusinessProfileId) {
      const existing = await ctx.db.get(user.activeBusinessProfileId);
      if (existing && !existing.isDeleted) {
        return existing._id;
      }
    }

    const fallbackProfiles = await ctx.db
      .query('businessProfiles')
      .withIndex('by_user_id', q => q.eq('userId', workosUserId))
      .collect();

    const fallback = fallbackProfiles.find(profile => !profile.isDeleted);

    if (fallback) {
      if (user.activeBusinessProfileId !== fallback._id) {
        await ctx.db.patch(user.convexUserId, {
          activeBusinessProfileId: fallback._id,
        });
      }
      return fallback._id;
    }

    const newProfileId = await _createBusinessProfile(
      ctx,
      {
        workosUserId,
        convexUserId: user.convexUserId,
        email: identity.email as string,
        first_name: identity.first_name as string | null,
        last_name: identity.last_name as string | null,
      },
      undefined,
      undefined
    );

    return newProfileId;
  },
});

export const completeOnboarding = mutation({
  args: {
    quizId: v.id('quizzes'),
  },
  returns: v.object({ ok: v.literal(true) }),
  handler: async (ctx, args): Promise<{ ok: true }> => {
    const user = await requireAuth(ctx);

    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    await ctx.db.patch(user.convexUserId, { isOnboarded: true });

    return { ok: true };
  },
});

// Internal mutation: set last quiz creation result for a user by WorkOS id
