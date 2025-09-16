import { mutation } from '../_generated/server';
import { _createBusinessProfile } from '../businessProfiles/mutations';
import { makeWorkOSUserId } from '../users/ids';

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
      .unique();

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
