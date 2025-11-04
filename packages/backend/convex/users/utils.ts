import type { UserIdentity } from 'convex/server';
import type { GenericId } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { _createBusinessProfile } from '../businessProfiles/mutations';
import { makeWorkOSUserId, type WorkOSUserId } from './ids';

/**
 * WorkOS user identity with custom claims from our JWT
 * These fields are configured in WorkOS and included in the JWT token
 */
export type WorkOSIdentity = {
  // Custom claims from WorkOS
  email: string;
  first_name: string | null;
  last_name: string | null;
  profile_picture_url: string | null;
  subject: WorkOSUserId;
};

/** A `User` type for convenience & more natural use in our codebase */
export type User = WorkOSIdentity &
  Doc<'users'> & {
    workosUserId: WorkOSUserId;
    convexUserId: GenericId<'users'>;
  };

/**
 * @param ctx - The query context
 * @returns The WorkOS user or null if not authenticated. This version does not throw;
 * only to be used in internal auth-related functions.
 */
export const auth = async (
  ctx: QueryCtx,
  providedIdentity?: UserIdentity
): Promise<User | null> => {
  const identity = providedIdentity ?? (await ctx.auth.getUserIdentity());
  if (!identity) {
    return null;
  }

  const workosUserId = makeWorkOSUserId(identity.subject);

  // We are guarnateed this user to exist
  const convexUser = await ctx.db
    .query('users')
    .withIndex('by_workos_user_id', q => q.eq('workosUserId', workosUserId))
    .first();

  if (!convexUser) {
    return null;
  }

  // We have to cast fields directly, since Convex does not know about our custom JWT fields.
  // This is the recommended approach by Convex.
  return {
    ...convexUser,
    email: identity.email as string,
    first_name: identity.first_name as string | null,
    last_name: identity.last_name as string | null,
    profile_picture_url: identity.profile_picture_url as string | null,
    subject: workosUserId,
    workosUserId,
    convexUserId: convexUser._id,
  };
};

/**
 * @param ctx - The query context
 * @returns The WorkOS user or throws an error if not authenticated
 */
export const requireAuth = async (ctx: QueryCtx): Promise<User> => {
  const user = await auth(ctx);
  if (!user?.convexUserId) {
    throw new Error('Unauthorized');
  }

  return user;
};

/**
 * Idempotently ensure a Convex user row exists for the current identity.
 * Returns the user's Convex id and basic flags.
 */
export const ensureAppUser = async (
  ctx: MutationCtx
): Promise<{ convexUserId: Id<'users'>; isOnboarded: boolean }> => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error('Unauthenticated');
  }

  const workosUserId = makeWorkOSUserId(identity.subject);
  const existing = await ctx.db
    .query('users')
    .withIndex('by_workos_user_id', q => q.eq('workosUserId', workosUserId))
    .first();

  if (existing) {
    return { convexUserId: existing._id, isOnboarded: existing.isOnboarded };
  }

  const convexUserId = await ctx.db.insert('users', {
    workosUserId,
    activeBusinessProfileId: null,
    isOnboarded: false,
  });

  return { convexUserId, isOnboarded: false };
};

/**
 * Idempotently ensure the user has an active business profile.
 * Returns the active business profile id.
 */
export const ensureActiveBusinessProfileFor = async (
  ctx: MutationCtx,
  params?: { user?: { workosUserId: WorkOSUserId; convexUserId: Id<'users'> } }
): Promise<Id<'businessProfiles'>> => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error('Unauthenticated');
  }
  const workosUserId = makeWorkOSUserId(identity.subject);

  const userDoc =
    params?.user === undefined
      ? await ctx.db
          .query('users')
          .withIndex('by_workos_user_id', q => q.eq('workosUserId', workosUserId))
          .first()
      : null;

  const convexUserId: Id<'users'> = params?.user?.convexUserId ?? (userDoc?._id as Id<'users'>);
  const resolvedWorkosId: WorkOSUserId = params?.user?.workosUserId ?? workosUserId;

  if (!convexUserId) {
    throw new Error('User row not found');
  }

  // If an active profile exists and is valid, return it
  const current = await ctx.db.get(convexUserId);
  if (current?.activeBusinessProfileId) {
    const existing = await ctx.db.get(current.activeBusinessProfileId);
    if (existing && !existing.isDeleted) {
      return existing._id;
    }
  }

  // Try fallback: any non-deleted profile for this user
  const fallbackProfiles = await ctx.db
    .query('businessProfiles')
    .withIndex('by_user_id', q => q.eq('userId', resolvedWorkosId))
    .collect();
  const fallback = fallbackProfiles.find(p => !p.isDeleted);
  if (fallback) {
    if (current && current.activeBusinessProfileId !== fallback._id) {
      await ctx.db.patch(convexUserId, { activeBusinessProfileId: fallback._id });
    }
    return fallback._id;
  }

  // Create a new profile and set active
  const email = identity.email as string;
  const first_name = identity.first_name as string | null;
  const last_name = identity.last_name as string | null;
  const businessProfileId = await _createBusinessProfile(
    ctx,
    { workosUserId: resolvedWorkosId, convexUserId, email, first_name, last_name },
    undefined,
    undefined
  );
  return businessProfileId;
};
