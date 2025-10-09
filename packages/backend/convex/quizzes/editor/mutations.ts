import { v } from 'convex/values';
import { internal } from '../../_generated/api';
import { internalMutation, mutation } from '../../_generated/server';
import { ensureQuizOwnedBy } from '../../users/ownership';
import { requireAuth } from '../../users/utils';
import { buildQuizEditorContext, createSystemMessage } from './lib';
import { quizEditorSystemPrompt } from './prompts';

// Dummy mutation for creating and starting a thread
export const createChat = mutation({
  args: {
    prompt: v.string(),
    quizId: v.id('quizzes'),
    businessProfileId: v.id('businessProfiles'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    const chatId = await ctx.db.insert('quizEditChats', {
      quizId: args.quizId,
      title: 'New chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      totalTokenCount: 0,
      lastBusinessSummaryHash: null,
      lastQuizPurposeHash: null,
      lastQuestionsOutlineHash: null,
    });

    const systemPromptArgs = await buildQuizEditorContext(ctx, args);
    const systemPrompt = quizEditorSystemPrompt(
      systemPromptArgs.businessSummary,
      systemPromptArgs.quizSummaryTemplate
    );

    await ctx.db.insert('messages', {
      ...createSystemMessage(systemPrompt),
      chatId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.quizzes.editor.actions._internalGenerateChatSummary, {
      chatId,
      prompt: args.prompt,
      userId: user.workosUserId,
    });

    return { chatId };
  },
});

export const updateChatTitle = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.chatId, {
      title: args.title,
    });
  },
});

export const insertMessage = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    message: v.object({
      role: v.union(v.literal('system'), v.literal('user'), v.literal('assistant')),
      parts: v.array(v.any()),
    }),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert('messages', {
      ...args.message,
      chatId: args.chatId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const updateChatTotalTokenCount = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    totalTokenCount: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.chatId, { totalTokenCount: args.totalTokenCount });
  },
});
