import type { DataModel, Id } from '../_generated/dataModel';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore: Node types available at runtime; build provides @types/node in repo
declare const process: { env: Record<string, string | undefined> };

import type { GenericActionCtx } from 'convex/server';
import { api } from '../_generated/api';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import {
  ensureBusinessProfileOwnedBy,
  ensureQuizEditChatOwnedBy,
  ensureQuizOwnedBy,
} from './ownership';
import { requireAuth, type User } from './utils';

type DbCtx = QueryCtx | MutationCtx;

export function isAdmin(user: User): boolean {
  const env = process.env.ADMIN_EMAILS ?? '';
  const allowed = env
    .split(',')
    .map((value: string) => value.trim().toLowerCase())
    .filter((value: string) => Boolean(value));
  return allowed.includes(user.email.toLowerCase());
}

export async function requireAdmin(ctx: QueryCtx): Promise<User> {
  const user = await requireAuth(ctx);
  if (!isAdmin(user)) {
    throw new Error('Forbidden');
  }
  return user;
}

export async function requireOwnerOrAdminForQuiz(
  ctx: DbCtx,
  quizId: Id<'quizzes'>
) {
  const user = await requireAuth(ctx as QueryCtx);
  if (isAdmin(user)) {
    const quiz = await ctx.db.get(quizId);
    if (!quiz) throw new Error('Quiz not found');
    return quiz;
  }
  return ensureQuizOwnedBy(ctx, quizId, user.workosUserId);
}

export async function requireOwnerOrAdminForBusinessProfile(
  ctx: DbCtx,
  businessProfileId: Id<'businessProfiles'>
) {
  const user = await requireAuth(ctx as QueryCtx);
  if (isAdmin(user)) {
    const profile = await ctx.db.get(businessProfileId);
    if (!profile) throw new Error('Business profile not found');
    return profile;
  }
  return ensureBusinessProfileOwnedBy(
    ctx,
    businessProfileId,
    user.workosUserId
  );
}

export async function requireOwnerOrAdminForQuizEditChat(
  ctx: DbCtx,
  chatId: Id<'quizEditChats'>
) {
  const user = await requireAuth(ctx as QueryCtx);
  if (isAdmin(user)) {
    const chat = await ctx.db.get(chatId);
    if (!chat) throw new Error('Quiz edit chat not found');
    return chat;
  }
  return ensureQuizEditChatOwnedBy(ctx, chatId, user.workosUserId);
}

export async function getHttpUserOrNull(
  ctx: GenericActionCtx<DataModel>
): Promise<User | null> {
  try {
    // `me` throws if unauthenticated; catch and return null
    const user = (await ctx.runQuery(
      api.users.queries.me,
      {}
    )) as unknown as User;
    return user ?? null;
  } catch {
    return null;
  }
}
