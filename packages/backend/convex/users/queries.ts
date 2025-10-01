import { query } from '../_generated/server';
import { auth, requireAuth } from './utils';
import { v } from 'convex/values';
import type { Id, Doc } from '../_generated/dataModel';

export const isOnboarded = query({
  args: {},
  returns: v.boolean(),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    return user.isOnboarded;
  },
});

export const authState = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      convexUserId: v.id('users'),
      activeBusinessProfileId: v.union(v.id('businessProfiles'), v.null()),
      activeBusinessProfile: v.union(v.any(), v.null()),
      isOnboarded: v.boolean(),
    })
  ),
  handler: async (
    ctx
  ): Promise<{
    convexUserId: Id<'users'>;
    activeBusinessProfileId: Id<'businessProfiles'> | null;
    activeBusinessProfile: Doc<'businessProfiles'> | null;
    isOnboarded: boolean;
  } | null> => {
    const user = await auth(ctx);
    if (!user) return null;
    const activeProfileRaw = user.activeBusinessProfileId
      ? await ctx.db.get(user.activeBusinessProfileId)
      : null;
    const activeProfile =
      activeProfileRaw && !activeProfileRaw.isDeleted ? activeProfileRaw : null;
    const activeProfileId = activeProfile ? activeProfile._id : null;
    return {
      convexUserId: user.convexUserId,
      activeBusinessProfileId: activeProfileId,
      activeBusinessProfile: activeProfile,
      isOnboarded: user.isOnboarded,
    };
  },
});

// Helper query for `requireAuth` in contexts like workflows where we don't have direct access to the convex context.
export const me = query({
  args: {},
  returns: v.any(),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    return user;
  },
});
