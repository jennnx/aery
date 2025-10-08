import { query } from '../../_generated/server';
import { v } from 'convex/values';
import {
  requireOwnerOrAdminForQuiz,
  requireOwnerOrAdminForQuizEditChat,
} from '../../users/permissions';

export const getChatInfo = query({
  args: {
    chatId: v.id('quizEditChats'),
  },
  handler: async (ctx, args) => {
    return await requireOwnerOrAdminForQuizEditChat(ctx, args.chatId);
  },
});

export const getMessagesForChat = query({
  args: {
    chatId: v.id('quizEditChats'),
  },
  handler: async (ctx, args) => {
    await requireOwnerOrAdminForQuizEditChat(ctx, args.chatId);

    const messages = await ctx.db
      .query('messages')
      .withIndex('by_chat_and_created_at', q => q.eq('chatId', args.chatId))
      .order('asc')
      .collect();

    return messages.map(m => ({ ...m, id: m._id })) ?? [];
  },
});

export const listChatsByQuizId = query({
  args: {
    quizId: v.id('quizzes'),
  },
  handler: async (ctx, args) => {
    // Throws if unauthorized
    await requireOwnerOrAdminForQuiz(ctx, args.quizId);

    const chats = await ctx.db
      .query('quizEditChats')
      .withIndex('by_quiz_and_updated_at', q => q.eq('quizId', args.quizId))
      .order('desc')
      .collect();

    return chats ?? [];
  },
});
