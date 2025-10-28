import { v } from 'convex/values';
import { api, internal } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import { internalMutation, mutation } from '../_generated/server';
import type { WorkOSUserId } from '../users/ids';
import { ensureBusinessProfileOwnedBy } from '../users/ownership';
import { requireAuth } from '../users/utils';

export const setActiveBusinessProfile = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
  },
  handler: async (ctx, args) => {
    const { businessProfileId } = args;

    const user = await requireAuth(ctx);

    await ensureBusinessProfileOwnedBy(ctx, businessProfileId, user.workosUserId);

    await ctx.db.patch(user.convexUserId, {
      activeBusinessProfileId: businessProfileId,
    });
  },
});

const deleteCurrentProfileLogos = async (
  ctx: MutationCtx,
  businessProfileId: Id<'businessProfiles'>
) => {
  const doc = await ctx.db.get(businessProfileId);
  if (!doc) {
    return;
  }
  // First, attempt to delete the logo from the storage
  if (doc.logoStorageId) {
    try {
      await ctx.storage.delete(doc.logoStorageId);
    } catch {
      // best-effort cleanup
    }
  }
  // Then, clear the logoId + any Url from the business profile
  await ctx.db.patch(businessProfileId, {
    logoUrl: undefined,
    logoStorageId: undefined,
  });
};

export const setBusinessProfileLogoURL = mutation({
  args: v.object({
    businessProfileId: v.id('businessProfiles'),
    logoUrl: v.string(),
  }),
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);

    const { logoUrl } = args;
    try {
      const parsed = new URL(logoUrl);
      if (!(parsed.protocol === 'http:' || parsed.protocol === 'https:')) {
        return null;
      }
    } catch {
      return null;
    }

    await deleteCurrentProfileLogos(ctx, args.businessProfileId);

    await ctx.db.patch(args.businessProfileId, { logoUrl });
    return null;
  },
});

export const setBusinessProfileLogoId = mutation({
  args: v.object({
    businessProfileId: v.id('businessProfiles'),
    storageId: v.id('_storage'),
  }),
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);

    await deleteCurrentProfileLogos(ctx, args.businessProfileId);

    await ctx.db.patch(args.businessProfileId, {
      logoStorageId: args.storageId,
    });
  },
});

export const updateBusinessResearch = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    research: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    await ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);

    await ctx.db.patch(args.businessProfileId, {
      research: args.research,
    });
  },
});

export const setBusinessSummary = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    await ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);

    await ctx.db.patch(args.businessProfileId, {
      summary: args.summary,
    });
  },
});

/**
 * Creates a new business profile for the user.
 */
export const createBusinessProfile = mutation({
  args: {
    name: v.string(),
    websiteUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const id = await _createBusinessProfile(ctx, user, args.name, args.websiteUrl);
    return id;
  },
});

// Refactor so this can be re-used by other mutations
export const _createBusinessProfile = async (
  ctx: MutationCtx,
  // Looser user types so easier when we create new entities.
  user: {
    workosUserId: WorkOSUserId;
    convexUserId: Id<'users'>;
    email: string;
    first_name: string | null;
    last_name: string | null;
  },
  businessProfileName?: string,
  websiteUrl?: string
) => {
  const businessProfileId = await ctx.db.insert('businessProfiles', {
    userId: user.workosUserId,
    name: businessProfileName ?? generateName(user),
    websiteUrl: websiteUrl ?? '',
    isDeleted: false,
  });

  await ctx.db.patch(user.convexUserId, {
    activeBusinessProfileId: businessProfileId,
  });

  return businessProfileId;
};

const generateName = (user: {
  first_name: string | null;
  last_name: string | null;
  email: string;
}) => {
  if (user.first_name && user.last_name) {
    return `${user.first_name} ${user.last_name}'s Business`;
  }

  if (user.first_name) {
    return `${user.first_name}'s Business`;
  }

  return `${user.email}'s Business`;
};

export const saveBusinessResearchAndSummary = internalMutation({
  args: {
    userId: v.string(),
    name: v.string(),
    businessProfileId: v.id('businessProfiles'),
    research: v.string(),
    summary: v.string(),
    websiteUrl: v.union(v.string(), v.null()),
  },
  handler: async (ctx, args) => {
    const { businessProfileId, research, summary, websiteUrl } = args;
    const profile = await ctx.db.get(businessProfileId);
    if (!profile || profile.userId !== args.userId) {
      return null;
    }

    await ctx.db.patch(profile._id, {
      research,
      summary,
      name: args.name,
      websiteUrl: websiteUrl ?? undefined,
    });
  },
});

export const saveProfileFromResearch = internalMutation({
  args: {
    userId: v.string(),
    name: v.string(),
    websiteUrl: v.union(v.string(), v.null()),
    research: v.string(),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const profileId = await ctx.db.insert('businessProfiles', {
      userId: args.userId,
      name: args.name,
      websiteUrl: args.websiteUrl ?? undefined,
      research: args.research,
      summary: args.summary,
      isDeleted: false,
    });

    // Optionally set as active for the user if one exists
    const userRow = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', args.userId))
      .first();
    if (userRow) {
      await ctx.db.patch(userRow._id, { activeBusinessProfileId: profileId });
    }

    // Consume credits for paid profile creation
    // Skip billing for onboarding profiles (user.isOnboarded === false)
    if (userRow?.isOnboarded) {
      await ctx.runMutation(internal.billing.usage.mutations.consume, {
        event: {
          eventType: 'PROFILE_CREATE',
          userId: args.userId,
          idempotencyKey: `profile-create-${profileId}`,
        },
      });
    }

    return profileId;
  },
});

// Public mutation: starts profiling by scheduling the internal action immediately
export const startBusinessProfiling = mutation({
  args: {
    name: v.string(),
    websiteUrl: v.optional(v.string()),
    category: v.string(),
    summary: v.string(),
    overwriteExisting: v.union(v.literal(true), v.null()),
    businessProfileId: v.optional(v.id('businessProfiles')),
  },
  returns: v.union(v.id('_scheduled_functions'), v.null()),
  handler: async (ctx, args): Promise<Id<'_scheduled_functions'> | null> => {
    const user = await requireAuth(ctx);

    // If a job is already running for this user, no-op
    const runningId = await ctx.runQuery(api.businessProfiles.queries.getRunningProfilingJobId, {});
    if (runningId) return null;

    if (args.businessProfileId) {
      await ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);
    }

    if (args.overwriteExisting && !args.businessProfileId) {
      throw new Error('businessProfileId is required when overwriteExisting is true');
    }

    const scheduledId = await ctx.scheduler.runAfter(
      0,
      internal.businessProfiles.actions.runBusinessProfiling,
      {
        userId: user.workosUserId,
        name: args.name,
        websiteUrl: args.websiteUrl ?? null,
        category: args.category,
        summary: args.summary,
        overwriteExisting: args.overwriteExisting,
        businessProfileId: args.businessProfileId ?? null,
      }
    );
    // Store scheduled id on user for fast lookup
    const me = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', user.workosUserId))
      .first();
    if (me) {
      const arr = me.profilingJobIds ?? [];
      await ctx.db.patch(me._id, { profilingJobIds: [...arr, scheduledId] });
    }
    return scheduledId;
  },
});
