import type { Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import type { WorkOSUserId } from './ids';

type DbCtx = QueryCtx | MutationCtx;

export const ensureBusinessProfileOwnedBy = async (
  ctx: DbCtx,
  businessProfileId: Id<'businessProfiles'>,
  ownerId: WorkOSUserId
) => {
  const profile = await ctx.db.get(businessProfileId);
  if (!profile) {
    throw new Error('Business profile not found');
  }
  if (profile.userId !== ownerId) {
    throw new Error('Unauthorized');
  }
  return profile;
};

export const ensureQuizOwnedBy = async (
  ctx: DbCtx,
  quizId: Id<'quizzes'>,
  ownerId: WorkOSUserId
) => {
  const quiz = await ctx.db.get(quizId);
  if (!quiz) {
    throw new Error('Quiz not found');
  }
  if (quiz.userId !== ownerId) {
    throw new Error('Unauthorized');
  }
  return quiz;
};

// Convenience: return null instead of throwing when not found or unauthorized
export const getOwnedQuizOrNull = async (
  ctx: DbCtx,
  quizId: Id<'quizzes'>,
  ownerId: WorkOSUserId
) => {
  try {
    return await ensureQuizOwnedBy(ctx, quizId, ownerId);
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message === 'Quiz not found' ||
        error.message === 'Unauthorized'
      ) {
        return null;
      }
    }
    throw error;
  }
};

// Convenience: return null instead of throwing when not found or unauthorized
export const getOwnedBusinessProfileOrNull = async (
  ctx: DbCtx,
  businessProfileId: Id<'businessProfiles'>,
  ownerId: WorkOSUserId
) => {
  try {
    return await ensureBusinessProfileOwnedBy(ctx, businessProfileId, ownerId);
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message === 'Business profile not found' ||
        error.message === 'Unauthorized'
      ) {
        return null;
      }
    }
    throw error;
  }
};
