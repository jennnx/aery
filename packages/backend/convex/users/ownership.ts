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
  if (quiz.isDeleted === true) {
    throw new Error('Quiz not found');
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
    if (
      error instanceof Error &&
      (error.message === 'Quiz not found' || error.message === 'Unauthorized')
    ) {
      return null;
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
    if (
      error instanceof Error &&
      (error.message === 'Business profile not found' || error.message === 'Unauthorized')
    ) {
      return null;
    }
    throw error;
  }
};

export const ensureQuizEditChatOwnedBy = async (
  ctx: DbCtx,
  chatId: Id<'quizEditChats'>,
  ownerId: WorkOSUserId
) => {
  const chat = await ctx.db.get(chatId);
  if (!chat) {
    throw new Error('Quiz edit chat not found');
  }

  // Get the quiz to check ownership
  const quiz = await ctx.db.get(chat.quizId);
  if (!quiz) {
    throw new Error('Quiz not found');
  }

  if (quiz.userId !== ownerId) {
    throw new Error('Unauthorized');
  }

  return chat;
};

// Convenience: return null instead of throwing when not found or unauthorized
export const getOwnedQuizEditChatOrNull = async (
  ctx: DbCtx,
  chatId: Id<'quizEditChats'>,
  ownerId: WorkOSUserId
) => {
  try {
    return await ensureQuizEditChatOwnedBy(ctx, chatId, ownerId);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'Quiz edit chat not found' ||
        error.message === 'Quiz not found' ||
        error.message === 'Unauthorized')
    ) {
      return null;
    }
    throw error;
  }
};
