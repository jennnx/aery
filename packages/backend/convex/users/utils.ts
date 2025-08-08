import type { GenericId } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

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
  subject: string;
};

/** A `User` type for convenience & more natural use in our codebase */
export type User = WorkOSIdentity & {
  userId: string;
  convexId: GenericId<"users">;
} & Pick<Doc<"users">, "activeBusinessProfileId" | "isOnboarded">;

/**
 * @param ctx - The query context
 * @returns The WorkOS user or null if not authenticated. This version does not throw;
 * only to be used in internal auth-related functions.
 */
export const auth = async (ctx: QueryCtx): Promise<User | null> => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }

  // We are guarnateed this user to exist
  const convexUser = await ctx.db
    .query("users")
    .withIndex("by_workos_user_id", (q) =>
      q.eq("workosUserId", identity.subject),
    )
    .first();

  if (!convexUser) {
    return null;
  }

  // We have to cast fields directly, since Convex does not know about our custom JWT fields.
  // This is the recommended approach by Convex.
  return {
    email: identity.email as string,
    first_name: identity.first_name as string | null,
    last_name: identity.last_name as string | null,
    profile_picture_url: identity.profile_picture_url as string | null,
    subject: identity.subject,
    userId: identity.subject,
    convexId: convexUser._id,
    isOnboarded: convexUser.isOnboarded,
    activeBusinessProfileId: convexUser.activeBusinessProfileId,
  };
};

/**
 * @param ctx - The query context
 * @returns The WorkOS user or throws an error if not authenticated
 */
export const requireAuth = async (
  ctx: QueryCtx,
): Promise<User & { convexId: GenericId<"users"> }> => {
  const user = await auth(ctx);
  if (!user || !user.convexId) {
    throw new Error("Unauthorized");
  }

  return user as User & { convexId: GenericId<"users"> };
};
