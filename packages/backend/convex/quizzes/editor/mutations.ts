import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { internal } from '../../_generated/api';
import { ensureQuizOwnedBy } from '../../users/ownership';
import { requireAuth } from '../../users/utils';
import { zInternalMutation, zMutation } from '../../utils/zod';
import { buildQuizEditorContext, createSystemMessage } from './lib';
import { quizEditorSystemPrompt } from './prompts';

// Dummy mutation for creating and starting a thread
export const createChat = zMutation({
  args: {
    prompt: z.string(),
    quizId: zid('quizzes'),
    businessProfileId: zid('businessProfiles'),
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

export const updateChatTitle = zInternalMutation({
  args: {
    chatId: zid('quizEditChats'),
    title: z.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.chatId, {
      title: args.title,
    });
  },
});

export const insertMessage = zInternalMutation({
  args: {
    chatId: zid('quizEditChats'),
    message: z.object({
      role: z.union([z.literal('system'), z.literal('user'), z.literal('assistant')]),
      parts: z.array(z.any()),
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

export const updateChatTotalTokenCount = zInternalMutation({
  args: {
    chatId: zid('quizEditChats'),
    totalTokenCount: z.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.chatId, { totalTokenCount: args.totalTokenCount });
  },
});

// Hash registry mutations for context tracking

/**
 * Update a single context hash in the registry.
 * Creates the contextHashes object if it doesn't exist.
 */
export const updateContextHash = zInternalMutation({
  args: {
    chatId: zid('quizEditChats'),
    key: z.union([z.literal('businessSummary'), z.literal('quizSummary'), z.literal('entireQuiz')]),
    hash: z.string(),
  },
  handler: async (ctx, args) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }

    const contextHashes = chat.contextHashes ?? {};
    contextHashes[args.key] = args.hash;

    await ctx.db.patch(args.chatId, { contextHashes });
  },
});

/**
 * Clear context hashes from the registry.
 * If keys is provided, only clears specified keys.
 * If keys is omitted, clears entire contextHashes object.
 */
export const clearContextHashes = zInternalMutation({
  args: {
    chatId: zid('quizEditChats'),
    keys: z
      .array(
        z.union([z.literal('businessSummary'), z.literal('quizSummary'), z.literal('entireQuiz')])
      )
      .optional(),
  },
  handler: async (ctx, args) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }

    // If no keys specified, clear entire contextHashes
    if (!args.keys) {
      await ctx.db.patch(args.chatId, { contextHashes: undefined });
      return;
    }

    // Otherwise, clear specific keys
    const contextHashes = chat.contextHashes ?? {};
    for (const key of args.keys) {
      delete contextHashes[key];
    }

    await ctx.db.patch(args.chatId, { contextHashes });
  },
});
